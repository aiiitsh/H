// The only daily metric: three solid hours — job applications, French, Farq. Each is a focus category;
// the time is the sum of that day's focus blocks with that category (plus the one running now).
import type { Data } from './store'
import { addDays, minutesBetween, localDate } from './time'
import { tagOf } from './focustags'

/** A solid hour each. */
export const DAILY_MIN = 60

export interface Daily3Item {
  key: 'jobs' | 'french' | 'farq'
  /** the focus category its time is logged under */
  cat: string
  title: string
  sub: string
  icon: string
}

export const DAILY3: Daily3Item[] = [
  { key: 'jobs', cat: 'Jobs', title: 'Job applications', sub: 'Applying, reaching out, companies', icon: 'task' },
  { key: 'french', cat: 'French', title: 'French', sub: 'One solid hour', icon: 'french' },
  { key: 'farq', cat: 'Farq', title: 'Farq', sub: 'Your startup work', icon: 'company' },
]

export const DAILY3_CATS = DAILY3.map((d) => d.cat)
export const isDaily3Cat = (cat?: string | null) => !!cat && DAILY3_CATS.includes(cat)

type Src = Pick<Data, 'focus' | 'appState'>

/** Minutes of `cat` focus on `day`: finished blocks plus the block running now (a break doesn't count). */
export function minutesOn(data: Src, day: string, cat: string, now = Date.now()): number {
  const s = data.appState?.settings
  let m = 0
  for (const b of data.focus) {
    if (b.local_date !== day || b.block_type !== 'focus') continue
    if (tagOf(s, b.id).cat === cat) m += minutesBetween(b.started_at, b.ended_at)
  }
  const f = data.appState?.focus
  if (f && f.mode === 'focus' && f.cat === cat && localDate(f.started_at) === day) {
    m += Math.max(0, (now - new Date(f.started_at).getTime()) / 60000)
  }
  return m
}

/** How many of the three hours are done on `day`. */
export function hoursDone(data: Src, day: string, now = Date.now()): number {
  return DAILY3.filter((d) => minutesOn(data, day, d.cat, now) >= DAILY_MIN).length
}

export interface DayCell { day: string; done: number }

/** The last 7 days ending on `today`, oldest first, with how many hours were done each day. */
export function weekCells(data: Src, today: string, now = Date.now()): DayCell[] {
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - 6)
    return { day, done: hoursDone(data, day, now) }
  })
}

/** Days in a row, ending today or yesterday, with all three hours done. */
export function fullDaysStreak(data: Src, today: string, now = Date.now()): number {
  let d = today
  if (hoursDone(data, d, now) < DAILY3.length) d = addDays(d, -1)
  let n = 0
  while (hoursDone(data, d, now) === DAILY3.length && n < 365) { n++; d = addDays(d, -1) }
  return n
}

/** Minutes still to go for the hour, never below zero. */
export const minutesLeft = (done: number) => Math.max(0, DAILY_MIN - done)
