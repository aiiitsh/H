import { describe, expect, it } from 'vitest'
import {
  LAST, QUESTIONS, STAGES, applySession, budgetSec, buildSession, daysLeft, doneOn, emptyDrill, passed, seeded,
} from './mentalmath'
import type { MathSession } from './types'

/** Work out a question's answer from its text, independently of the generator. */
function solve(q: string): number {
  let m = q.match(/^(\d+)%\s+of\s+(\d+)$/)
  if (m) return (+m[1] * +m[2]) / 100
  m = q.match(/^(\d+)²$/)
  if (m) return +m[1] * +m[1]
  m = q.match(/^(\d+)\s*([×+−÷])\s*(\d+)$/)
  if (!m) throw new Error(`can't read ${q}`)
  const a = +m[1], b = +m[3]
  return m[2] === '×' ? a * b : m[2] === '+' ? a + b : m[2] === '−' ? a - b : a / b
}

const session = (over: Partial<MathSession>): MathSession => ({
  id: Math.random().toString(36), day: '2026-12-02', stage: 0, correct: 20, total: 20, ms: 40000, budget: 60, passed: true, ...over,
})

describe('mental math questions', () => {
  it('every stage asks questions whose answers are right, whole and positive', () => {
    const r = seeded(7)
    for (let s = 0; s <= LAST; s++) {
      for (const p of buildSession(s, r)) {
        expect(solve(p.q)).toBe(p.a)
        expect(Number.isInteger(p.a)).toBe(true)
        expect(p.a).toBeGreaterThan(0)
      }
    }
  })
  it('starts with the 2–5 tables only', () => {
    const ps = buildSession(0, seeded(1))
    expect(ps).toHaveLength(QUESTIONS)
    for (const p of ps) expect(p.stage).toBe(0)
  })
  it('from stage 3 a quarter of the questions review earlier stages', () => {
    const ps = buildSession(6, seeded(2))
    expect(ps.filter((p) => p.stage === 6)).toHaveLength(15)
    expect(ps.filter((p) => p.stage < 6)).toHaveLength(5)
  })
  it('the final stage mixes all the skills', () => {
    const ps = buildSession(LAST, seeded(3), 200)
    expect(new Set(ps.map((p) => p.stage)).size).toBeGreaterThan(8)
    expect(ps.every((p) => p.stage < LAST)).toBe(true)
  })
  it('the time budget is the sum of each question pace', () => {
    expect(budgetSec(buildSession(0, seeded(4)))).toBe(QUESTIONS * STAGES[0].sec)
  })
})

describe('mental math progress', () => {
  it('passes at 90% inside the budget, not below or over time', () => {
    expect(passed(18, 20, 59000, 60)).toBe(true)
    expect(passed(17, 20, 30000, 60)).toBe(false)
    expect(passed(20, 20, 61000, 60)).toBe(false)
  })
  it('two passes on a stage move you up; a failed session does not count', () => {
    let d = applySession(undefined, session({ passed: true }))
    expect(d).toMatchObject({ stage: 0, passes: 1 })
    d = applySession(d, session({ passed: false }))
    expect(d).toMatchObject({ stage: 0, passes: 1 })
    d = applySession(d, session({ passed: true }))
    expect(d).toMatchObject({ stage: 1, passes: 0 })
    expect(d.history).toHaveLength(3)
  })
  it('stays on the last stage', () => {
    let d = { ...emptyDrill(), stage: LAST }
    d = applySession(d, session({ stage: LAST }))
    d = applySession(d, session({ stage: LAST }))
    expect(d.stage).toBe(LAST)
  })
  it('knows if today is done and how many days are left at best', () => {
    const d = applySession(undefined, session({ day: '2026-12-02' }))
    expect(doneOn(d, '2026-12-02')).toBe(true)
    expect(doneOn(d, '2026-12-03')).toBe(false)
    expect(daysLeft(undefined)).toBe(LAST * 2)
    expect(daysLeft(d)).toBe(LAST * 2 - 1)
  })
})
