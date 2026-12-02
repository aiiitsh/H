import { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { newId } from '../lib/store'
import { recordMath } from '../lib/actions'
import { localDate, fmtStopwatch } from '../lib/time'
import {
  LAST, PASSES_TO_ADVANCE, PASS_ACCURACY, QUESTIONS, STAGES, budgetSec, buildSession, daysLeft, doneOn, passed,
  previousOnStage, sessionLine, type Problem,
} from '../lib/mentalmath'
import type { MathSession } from '../lib/types'
import { Label } from './ui'

type Phase = 'intro' | 'run' | 'done'

/** Today's timed mental math session: intro → 20 questions → results. */
export function MathDrill({ onDone, onLater }: { onDone?: () => void; onLater?: () => void }) {
  const drill = useStore((s) => s.appState?.settings?.math_drill)
  const stage = drill?.stage ?? 0
  const st = STAGES[stage]
  const [phase, setPhase] = useState<Phase>('intro')
  const [qs, setQs] = useState<Problem[]>([])
  const [i, setI] = useState(0)
  const [val, setVal] = useState('')
  const [wrong, setWrong] = useState<{ q: string; a: number }[]>([])
  const [flash, setFlash] = useState<number | null>(null)
  const [start, setStart] = useState(0)
  const [now, setNow] = useState(0)
  const [result, setResult] = useState<MathSession | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const today = localDate()

  useEffect(() => {
    if (phase !== 'run') return
    const t = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(t)
  }, [phase])
  useEffect(() => { if (phase === 'run' && flash == null) input.current?.focus() }, [phase, i, flash])

  const begin = () => {
    setQs(buildSession(stage)); setI(0); setVal(''); setWrong([]); setFlash(null)
    const t = Date.now(); setStart(t); setNow(t); setPhase('run')
  }

  const finish = (missed: { q: string; a: number }[]) => {
    const ms = Date.now() - start
    const budget = budgetSec(qs)
    const correct = qs.length - missed.length
    const s: MathSession = {
      id: newId(), day: today, stage, correct, total: qs.length, ms, budget,
      passed: passed(correct, qs.length, ms, budget), missed,
    }
    recordMath(s)
    setResult(s)
    setPhase('done')
  }

  const advance = (missed: { q: string; a: number }[]) => {
    setVal('')
    if (i + 1 >= qs.length) finish(missed)
    else setI(i + 1)
  }

  const miss = () => {
    const p = qs[i]
    const next = [...wrong, { q: p.q, a: p.a }]
    setWrong(next)
    setFlash(p.a)
    window.setTimeout(() => { setFlash(null); advance(next) }, 1300)
  }

  const onChange = (v: string) => {
    const clean = v.replace(/[^\d.-]/g, '')
    setVal(clean)
    if (clean !== '' && Number(clean) === qs[i]?.a) advance(wrong)
  }

  if (phase === 'intro') {
    const today_done = doneOn(drill, today)
    const prev = previousOnStage(drill, stage)
    return (
      <div className="stack" style={{ gap: 14 }}>
        <div className="flash-lesson">
          <Label>Stage {stage + 1} of {STAGES.length} · {st.name}</Label>
          <p className="small" style={{ margin: 0 }}>{st.how}</p>
          <div className="small muted">
            {QUESTIONS} questions · about {st.sec}s each · pass = {Math.round(PASS_ACCURACY * 100)}% right in time
          </div>
          {stage < LAST && <div className="small muted">Passes on this stage: {drill?.passes ?? 0}/{PASSES_TO_ADVANCE} · at least {daysLeft(drill)} days to the final stage</div>}
          {prev && <div className="small muted">Last time on this stage: {sessionLine(prev)}{prev.passed ? ' ✓' : ''}</div>}
        </div>
        <button className="btn btn-big btn-filled" onClick={begin}>{today_done ? 'Practice again' : 'Start'}</button>
        {onLater && <button className="btn" onClick={onLater}>Later</button>}
      </div>
    )
  }

  if (phase === 'run') {
    const p = qs[i]
    const elapsed = now - start
    const budget = budgetSec(qs)
    const over = elapsed / 1000 > budget
    return (
      <div className="stack" style={{ gap: 14 }}>
        <div className="row between">
          <span className="label">{i + 1}/{qs.length}</span>
          <span className="label" style={over ? { color: 'var(--red)' } : undefined}>
            {fmtStopwatch(elapsed)} / {fmtStopwatch(budget * 1000)}
          </span>
        </div>
        <div className="flash-lesson" style={{ padding: '28px 20px' }}>
          <div className="hero-word" style={{ fontSize: 40 }}>{p.q}</div>
          {flash != null
            ? <div className="small" style={{ color: 'var(--red)' }}>= {flash}</div>
            : <div className="small muted">&nbsp;</div>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (flash == null) miss() }}>
          <input ref={input} className="field" inputMode="numeric" autoComplete="off" aria-label="Your answer"
            value={val} disabled={flash != null} onChange={(e) => onChange(e.target.value)}
            style={{ fontSize: 28, textAlign: 'center' }} />
        </form>
        <div className="small muted" style={{ textAlign: 'center' }}>The right answer moves on by itself. Enter or Skip marks it wrong and shows the answer.</div>
        <button className="btn" disabled={flash != null} onClick={miss}>Skip</button>
      </div>
    )
  }

  // done
  const r = result!
  const prev = previousOnStage(useStore.getState().appState?.settings?.math_drill, r.stage, r.id)
  const after = useStore.getState().appState?.settings?.math_drill
  const movedUp = after && after.stage > r.stage
  const sec = r.ms / 1000
  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="flash-lesson">
        <Label>{r.passed ? 'Passed' : 'Not yet'} · {STAGES[r.stage].name}</Label>
        <div className="hero-word" style={{ fontSize: 34 }}>{r.correct}/{r.total}</div>
        <div className="small">{fmtStopwatch(r.ms)} (budget {fmtStopwatch(r.budget * 1000)}) · {(sec / r.total).toFixed(1)}s per question</div>
        {prev && (
          <div className="small muted">
            Last time {sessionLine(prev)}: {r.ms < prev.ms ? `${Math.round((prev.ms - r.ms) / 1000)}s faster` : `${Math.round((r.ms - prev.ms) / 1000)}s slower`}
          </div>
        )}
        {movedUp && <div className="small">Next stage unlocked: {STAGES[after!.stage].name}</div>}
        {!movedUp && r.passed && r.stage < LAST && <div className="small muted">One more pass on this stage moves you up.</div>}
        {!r.passed && <div className="small muted">{r.correct / r.total < PASS_ACCURACY ? 'Accuracy first: aim for 18/20, speed comes after.' : 'Accurate. Now push the pace a little.'}</div>}
      </div>
      {!!r.missed?.length && (
        <div className="list">
          <Label>Fix these</Label>
          {r.missed.map((m, k) => <div key={k} className="li"><span className="grow">{m.q}</span><span className="flash-word" style={{ width: 'auto' }}>{m.a}</span></div>)}
        </div>
      )}
      <button className="btn btn-big btn-filled" onClick={() => onDone?.()}>Done</button>
    </div>
  )
}

/** Learn → Math: the whole plan, where you are, and recent sessions. */
export function MathPlan({ onPractice }: { onPractice: () => void }) {
  const drill = useStore((s) => s.appState?.settings?.math_drill)
  const stage = drill?.stage ?? 0
  const recent = [...(drill?.history ?? [])].reverse().slice(0, 7)
  return (
    <div className="stack" style={{ gap: 14 }}>
      <section className="panel stack" style={{ gap: 12 }}>
        <div className="row between"><Label>Mental math plan</Label><span className="label">{doneOn(drill, localDate()) ? '✓ today' : 'not done today'}</span></div>
        <p className="small muted" style={{ margin: 0 }}>
          One timed session a day, right after the Quran page. Pass = 18/20 inside the time budget; {PASSES_TO_ADVANCE} passes unlock the next stage.
          From stage 3 a quarter of the questions review earlier stages. Fastest finish: {daysLeft(drill)} more days.
        </p>
        <div className="list">
          {STAGES.map((s, k) => (
            <div key={k} className="li" style={{ gap: 8, opacity: k > stage ? 0.5 : 1 }}>
              <span className="label" style={{ width: 22 }}>{k < stage ? '✓' : k === stage ? '▶' : k + 1}</span>
              <span className="grow">{s.name}</span>
              <span className="small muted">{s.sec}s each</span>
            </div>
          ))}
        </div>
        <button className="btn btn-big btn-filled" onClick={onPractice}>Practice now</button>
      </section>
      {recent.length > 0 && (
        <section className="panel stack" style={{ gap: 8 }}>
          <Label>Recent sessions</Label>
          <div className="list">
            {recent.map((h) => (
              <div key={h.id} className="li" style={{ gap: 8 }}>
                <span className="small" style={{ width: 70 }}>{h.day.slice(5)}</span>
                <span className="grow small">{STAGES[h.stage]?.name}</span>
                <span className="small">{sessionLine(h)}{h.passed ? ' ✓' : ''}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
