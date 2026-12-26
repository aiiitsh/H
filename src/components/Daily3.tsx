import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import { focusBreak, focusResume, focusStop, startFocus } from '../lib/actions'
import { DAILY3, DAILY_MIN, fullDaysStreak, isDaily3Cat, minutesLeft, minutesOn, weekCells, type Daily3Item } from '../lib/daily3'
import { askNotifications, notify } from '../lib/notify'
import { dismiss, useToasts } from '../lib/toast'
import { beep, keepAwake, unlockAudio } from '../lib/rest'
import { dowShort, fmtStopwatch, localDate } from '../lib/time'
import { Icon } from './Icon'
import { Bar, Label, Sheet, useNow } from './ui'

/** Start (or pick up) the hour for one item and open its timer right away. */
function begin(it: Daily3Item) {
  unlockAudio()
  askNotifications()
  const f = useStore.getState().appState?.focus
  if (f?.cat === it.cat && f.mode === 'focus') return
  if (f?.cat === it.cat && f.mode === 'break') focusResume()
  else startFocus({ cat: it.cat })
  // The timer is on screen; the "Focus started · Undo" toast would only sit on top of Pause and Stop.
  for (const t of useToasts.getState().toasts) dismiss(t.id)
}

const ALERT_KEY = 'h-daily3-alerted'
const alerted = (): Record<string, boolean> => {
  try { return JSON.parse(localStorage.getItem(ALERT_KEY) ?? '{}') } catch { return {} }
}

/** Rings and notifies once when a daily hour is completed, from any screen. */
export function Daily3Alarm() {
  const now = useNow(1000)
  const data = useStore()
  useEffect(() => {
    const f = data.appState?.focus
    if (!f || f.mode !== 'focus' || !isDaily3Cat(f.cat)) return
    const day = localDate(now)
    if (minutesOn(data, day, f.cat!, now) < DAILY_MIN) return
    const k = `${day}:${f.cat}`
    const seen = alerted()
    if (seen[k]) return
    try { localStorage.setItem(ALERT_KEY, JSON.stringify({ [k]: true })) } catch { /* storage blocked */ }
    unlockAudio()
    beep(6)
    void notify('Hour done', `${f.cat}: a full hour. Alhamdulillah.`)
  }, [now]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

/** Today's three hours: job applications, French, Farq. The only daily metric. */
export function Daily3() {
  const data = useStore()
  const now = useNow(1000)
  const day = localDate(now)
  const running = data.appState?.focus
  const [open, setOpen] = useState<Daily3Item | null>(null)

  const done = DAILY3.filter((d) => minutesOn(data, day, d.cat, now) >= DAILY_MIN).length
  const cells = weekCells(data, day, now)
  const streak = fullDaysStreak(data, day, now)

  return (
    <section className="panel stack" style={{ gap: 14 }}>
      <div className="row between">
        <Label>Today · 3 hours</Label>
        <span className="label">{done}/3 done{streak > 1 ? ` · ${streak}-day streak` : ''}</span>
      </div>
      <div className="list">
        {DAILY3.map((it) => {
          const m = minutesOn(data, day, it.cat, now)
          const isRunning = running?.cat === it.cat
          const paused = isRunning && running?.mode === 'break'
          const full = m >= DAILY_MIN
          return (
            <div key={it.key} className="li" style={{ alignItems: 'stretch', flexDirection: 'column', gap: 10, padding: '14px 0' }}>
              <div className="row" style={{ gap: 12 }}>
                <Icon name={it.icon} size={24} glow={!full} />
                <div className="stack grow" style={{ gap: 2 }}>
                  <span className="strong">{it.title}</span>
                  <span className="small muted">{it.sub}</span>
                </div>
                <span className="mono small strong">{full ? '✓ ' : ''}{Math.floor(m)}/{DAILY_MIN}</span>
              </div>
              <Bar value={Math.min(m, DAILY_MIN)} max={DAILY_MIN} thin />
              <button className={`btn btn-big btn-caps ${full ? '' : 'btn-filled'}`} onClick={() => { begin(it); setOpen(it) }}>
                {isRunning && !paused ? `${fmtStopwatch(minutesLeft(m) * 60000)} left` : paused ? 'Paused · resume' : full ? 'Go again' : m > 0 ? 'Continue' : 'Start the hour'}
              </button>
            </div>
          )
        })}
      </div>
      <div className="row between" aria-label="Last 7 days">
        {cells.map((c) => (
          <div key={c.day} className="stack" style={{ gap: 4, alignItems: 'center', opacity: c.day === day ? 1 : 0.75 }}>
            <span className="label" style={{ fontSize: 9 }}>{dowShort(c.day).slice(0, 1)}</span>
            <span className={`chip sm${c.done === 3 ? ' on' : ''}`} style={{ minWidth: 28, justifyContent: 'center' }}>{c.done}/3</span>
          </div>
        ))}
      </div>
      {open && <DailyTimer item={open} onClose={() => setOpen(null)} />}
    </section>
  )
}

/** The full timer for one hour: counts down what is left of today's hour, pause and stop. */
function DailyTimer({ item, onClose }: { item: Daily3Item; onClose: () => void }) {
  const data = useStore()
  const now = useNow(250)
  const f = data.appState?.focus
  const mine = f?.cat === item.cat ? f : null
  const m = minutesOn(data, localDate(now), item.cat, now)
  const left = minutesLeft(m)
  const complete = m >= DAILY_MIN

  // Screen stays on so the end-of-hour beep is heard with the phone on the desk.
  useEffect(() => {
    if (mine?.mode !== 'focus') return
    void keepAwake(true)
    return () => { void keepAwake(false) }
  }, [mine?.mode])

  return (
    <Sheet open onClose={onClose} title={item.title}>
      <div className="stack" style={{ gap: 16 }}>
        <div className="flash-lesson">
          <Label>{!mine ? 'Not running' : mine.mode === 'break' ? 'Paused' : complete ? 'Hour complete' : 'Focus'}</Label>
          <div className="timer" style={{ fontSize: 54 }}>{complete ? '✓ 60:00' : fmtStopwatch(left * 60000)}</div>
          <Bar value={Math.min(m, DAILY_MIN)} max={DAILY_MIN} thin />
          <div className="small muted">{Math.floor(m)} of {DAILY_MIN} min today · with itqan</div>
        </div>
        {!mine ? (
          <button className="btn btn-big btn-filled btn-caps" onClick={() => begin(item)}>{complete ? 'Go again' : 'Start'}</button>
        ) : (
          <div className="grid2">
            {mine.mode === 'focus'
              ? <button className="btn btn-big" onClick={() => focusBreak('break')}>Pause</button>
              : <button className="btn btn-big btn-filled" onClick={focusResume}>Resume</button>}
            <button className="btn btn-big" onClick={() => { focusStop(); onClose() }}>{complete ? 'Finish' : 'Stop'}</button>
          </div>
        )}
        <button className="btn btn-ghost" onClick={onClose}>Close (keeps running)</button>
      </div>
    </Sheet>
  )
}
