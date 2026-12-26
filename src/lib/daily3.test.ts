import { describe, expect, it } from 'vitest'
import { DAILY3, DAILY_MIN, fullDaysStreak, hoursDone, minutesLeft, minutesOn, weekCells } from './daily3'
import { itqanPending, quoteFor, QUOTE_START } from './itqan'
import { QUOTES } from '../data/itqan'
import { addDays } from './time'
import type { FocusBlock } from './types'

const day = '2026-12-27'
const iso = (d: string, hhmm: string) => `${d}T${hhmm}:00.000Z`

let n = 0
function block(d: string, from: string, to: string, type: 'focus' | 'break' = 'focus'): FocusBlock {
  return { id: `b${++n}`, user_id: 'u', local_date: d, block_type: type, kind: 'work', started_at: iso(d, from), ended_at: iso(d, to), end_reason: 'stop' }
}
/** Data with the given blocks tagged by category, and optionally a running focus. */
function data(blocks: [FocusBlock, string][], running?: { cat: string; at: string; mode?: 'focus' | 'break' }) {
  const focus_tags: Record<string, { cat: string }> = {}
  for (const [b, cat] of blocks) focus_tags[b.id] = { cat }
  return {
    focus: blocks.map(([b]) => b),
    appState: {
      settings: { focus_tags },
      focus: running ? { mode: running.mode ?? 'focus', kind: 'work', started_at: running.at, cat: running.cat } : null,
    },
  } as any
}

describe('Daily 3', () => {
  it('has the three hours, 60 minutes each', () => {
    expect(DAILY3.map((d) => d.cat)).toEqual(['Jobs', 'French', 'Farq'])
    expect(DAILY_MIN).toBe(60)
  })
  it('adds up a category across blocks, ignoring breaks, other days and other categories', () => {
    const d = data([
      [block(day, '08:00', '08:30'), 'French'],
      [block(day, '09:00', '09:20'), 'French'],
      [block(day, '09:30', '10:00', 'break'), 'French'],
      [block(day, '11:00', '12:00'), 'Farq'],
      [block(addDays(day, -1), '08:00', '09:00'), 'French'],
    ])
    expect(minutesOn(d, day, 'French')).toBe(50)
    expect(minutesOn(d, day, 'Farq')).toBe(60)
    expect(minutesOn(d, day, 'Jobs')).toBe(0)
  })
  it('counts the running block, but not a paused one', () => {
    const now = Date.parse(iso(day, '10:30'))
    expect(minutesOn(data([], { cat: 'Jobs', at: iso(day, '10:00') }), day, 'Jobs', now)).toBe(30)
    expect(minutesOn(data([], { cat: 'Jobs', at: iso(day, '10:00'), mode: 'break' }), day, 'Jobs', now)).toBe(0)
    expect(minutesOn(data([], { cat: 'Farq', at: iso(day, '10:00') }), day, 'Jobs', now)).toBe(0)
  })
  it('an hour is done at 60 minutes, not before', () => {
    const almost = data([[block(day, '08:00', '08:59'), 'Jobs']])
    expect(hoursDone(almost, day)).toBe(0)
    const full = data([[block(day, '08:00', '09:00'), 'Jobs'], [block(day, '10:00', '11:00'), 'French'], [block(day, '12:00', '13:00'), 'Farq']])
    expect(hoursDone(full, day)).toBe(3)
    expect(minutesLeft(59)).toBe(1)
    expect(minutesLeft(75)).toBe(0)
  })
  it('shows the last seven days and the streak of full days', () => {
    const full = (d: string): [FocusBlock, string][] => [[block(d, '08:00', '09:00'), 'Jobs'], [block(d, '10:00', '11:00'), 'French'], [block(d, '12:00', '13:00'), 'Farq']]
    const d = data([...full(addDays(day, -2)), ...full(addDays(day, -1)), [block(day, '08:00', '09:00'), 'Jobs']])
    const cells = weekCells(d, day)
    expect(cells).toHaveLength(7)
    expect(cells[6]).toEqual({ day, done: 1 })
    expect(cells[5].done).toBe(3)
    // today isn't finished yet, so the streak counts the days before it
    expect(fullDaysStreak(d, day)).toBe(2)
    expect(fullDaysStreak(data([]), day)).toBe(0)
  })
})

describe('Itqan card', () => {
  it('shows until it is closed today, and not before the app has loaded', () => {
    expect(itqanPending(null, day)).toBe(false)
    expect(itqanPending({} as any, day)).toBe(true)
    expect(itqanPending({ itqan_day: addDays(day, -1) } as any, day)).toBe(true)
    expect(itqanPending({ itqan_day: day } as any, day)).toBe(false)
  })
  it('starts with the card about doing everything with itqan, then one new card a day, looping', () => {
    expect(quoteFor(QUOTE_START)).toBe(QUOTES[0])
    expect(quoteFor(addDays(QUOTE_START, 1))).toBe(QUOTES[1])
    expect(quoteFor(addDays(QUOTE_START, QUOTES.length))).toBe(QUOTES[0])
    expect(quoteFor(addDays(QUOTE_START, -1))).toBe(QUOTES[QUOTES.length - 1])
  })
  it('every card has Arabic and English, and sourced cards name the source', () => {
    for (const q of QUOTES) { expect(q.ar.length).toBeGreaterThan(5); expect(q.en.length).toBeGreaterThan(5) }
    expect(QUOTES.filter((q) => q.src).map((q) => q.src)).toEqual(['Bukhari & Muslim', 'Quran 27:88', 'Quran 18:30'])
  })
})
