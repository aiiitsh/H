// Mental math: a daily timed drill that climbs from times tables to two-digit multiplication.
// One session a day (20 questions) shows right after the Quran revision. A session passes at 90% correct
// within the stage's time budget; two passing sessions move you to the next stage. From stage 2 on,
// a quarter of the questions review earlier stages, so old skills stay sharp (spaced, mixed practice).
import type { MathDrill, MathSession } from './types'

export interface Problem {
  q: string
  a: number
  /** seconds a fluent answer should take */
  sec: number
  /** stage index the question comes from */
  stage: number
}

export type Rng = () => number

interface Stage {
  name: string
  /** one-line method to use */
  how: string
  /** seconds per question for a passing pace */
  sec: number
  gen: (r: Rng) => [string, number]
}

const int = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))
const pick = <T,>(r: Rng, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]

export const STAGES: Stage[] = [
  {
    name: 'Times tables 2–5', sec: 3,
    how: 'Answer from memory, no counting. If you have to count, that fact needs more reps.',
    gen: (r) => { const a = int(r, 2, 5), b = int(r, 2, 12); return r() < 0.5 ? [`${a} × ${b}`, a * b] : [`${b} × ${a}`, a * b] },
  },
  {
    name: 'Times tables 6–9', sec: 3,
    how: 'The hard ones: 6×7, 6×8, 7×8, 8×9. Say the fact in your head as one word: "seven-eights-fifty-six".',
    gen: (r) => { const a = int(r, 6, 9), b = int(r, 2, 12); return r() < 0.5 ? [`${a} × ${b}`, a * b] : [`${b} × ${a}`, a * b] },
  },
  {
    name: 'All tables to 12 × 12', sec: 3,
    how: '×11 up to 9 is the digit twice; ×12 = ×10 plus ×2.',
    gen: (r) => { const a = int(r, 2, 12), b = int(r, 10, 12); return r() < 0.5 ? [`${a} × ${b}`, a * b] : [`${b} × ${a}`, a * b] },
  },
  {
    name: 'Squares 1–20', sec: 3,
    how: 'Learn them like the tables. Above 10: 13² = 10×16 + 3² = 169.',
    gen: (r) => { const n = int(r, 1, 20); return [`${n}²`, n * n] },
  },
  {
    name: 'Add two-digit numbers', sec: 4,
    how: 'Add the tens first, then the ones: 47 + 38 = 77 + 8 = 85.',
    gen: (r) => { const a = int(r, 12, 99), b = int(r, 12, 99); return [`${a} + ${b}`, a + b] },
  },
  {
    name: 'Subtract two-digit numbers', sec: 5,
    how: 'Count up from the smaller number: 83 − 47 → 47 to 50 is 3, 50 to 83 is 33, total 36.',
    gen: (r) => { const a = int(r, 30, 99), b = int(r, 11, a - 5); return [`${a} − ${b}`, a - b] },
  },
  {
    name: 'Two-digit × one-digit', sec: 6,
    how: 'Split it: 47 × 6 = 40×6 + 7×6 = 240 + 42 = 282.',
    gen: (r) => { const a = int(r, 12, 99), b = int(r, 3, 9); return [`${a} × ${b}`, a * b] },
  },
  {
    name: 'Round and adjust', sec: 6,
    how: 'Use the nearby round number: 49 × 6 = 50×6 − 6 = 294.',
    gen: (r) => { const n = pick(r, [9, 19, 29, 39, 49, 59, 99, 101, 51, 21]), b = int(r, 3, 9); return [`${n} × ${b}`, n * b] },
  },
  {
    name: 'Division', sec: 5,
    how: 'Think of the times table backwards, then split bigger numbers: 96 ÷ 4 = 80÷4 + 16÷4 = 24.',
    gen: (r) => {
      const d = int(r, 2, 12)
      const q = r() < 0.5 ? int(r, 2, 12) : int(r, 13, 30)
      return [`${d * q} ÷ ${d}`, q]
    },
  },
  {
    name: 'Percentages', sec: 6,
    how: '10% = move the decimal; 5% = half of 10%; 1% = two places; 15% = 10% + 5%; 25% = a quarter.',
    gen: (r) => {
      const p = pick(r, [10, 20, 5, 15, 25, 50, 1, 30])
      const base = p === 1 ? int(r, 1, 30) * 100 : p === 15 || p === 5 ? int(r, 1, 30) * 20 : int(r, 1, 40) * 20
      return [`${p}% of ${base}`, (p * base) / 100]
    },
  },
  {
    name: '×11 and squares ending in 5', sec: 5,
    how: '×11: write the digits apart and put their sum between (36 × 11 = 396). 65² = 6×7 then 25 = 4225.',
    gen: (r) => {
      if (r() < 0.5) { const n = int(r, 12, 99); return [`${n} × 11`, n * 11] }
      const n = pick(r, [15, 25, 35, 45, 55, 65, 75, 85, 95]); return [`${n}²`, n * n]
    },
  },
  {
    name: 'Two-digit × two-digit', sec: 15,
    how: 'Split one number: 23 × 17 = 23×10 + 23×7 = 230 + 161 = 391.',
    gen: (r) => { const a = int(r, 12, 39), b = int(r, 11, 19); return [`${a} × ${b}`, a * b] },
  },
  {
    name: 'Mixed review (all skills)', sec: 7,
    how: 'Everything so far, shuffled. This is the stage you keep doing once you reach it.',
    gen: () => ['', 0], // never used directly: built from the other stages
  },
]

export const LAST = STAGES.length - 1
export const QUESTIONS = 20
export const PASS_ACCURACY = 0.9
export const PASSES_TO_ADVANCE = 2
/** share of each session that reviews earlier stages (stage 2 onward) */
export const REVIEW_SHARE = 0.25
const KEEP = 120

export const emptyDrill = (): MathDrill => ({ stage: 0, passes: 0, history: [] })

function problem(r: Rng, stage: number): Problem {
  const [q, a] = STAGES[stage].gen(r)
  return { q, a, sec: STAGES[stage].sec, stage }
}

/** A session for a stage: mostly that stage, a quarter review of earlier ones; the last stage mixes everything. */
export function buildSession(stage: number, r: Rng = Math.random, n = QUESTIONS): Problem[] {
  const s = Math.max(0, Math.min(LAST, stage))
  const out: Problem[] = []
  if (s === LAST) {
    for (let i = 0; i < n; i++) out.push(problem(r, int(r, 0, LAST - 1)))
  } else {
    const review = s >= 2 ? Math.round(n * REVIEW_SHARE) : 0
    for (let i = 0; i < n - review; i++) out.push(problem(r, s))
    for (let i = 0; i < review; i++) out.push(problem(r, int(r, 0, s - 1)))
  }
  // shuffle so review questions are mixed in
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}

/** Seconds a passing session may take: the sum of each question's pace. */
export const budgetSec = (ps: Pick<Problem, 'sec'>[]) => ps.reduce((t, p) => t + p.sec, 0)

/** Did the session pass? 90% right, inside the time budget. */
export function passed(correct: number, total: number, ms: number, budget: number): boolean {
  return total > 0 && correct / total >= PASS_ACCURACY && ms / 1000 <= budget
}

/** Record a finished session: two passes on a stage move you up (the last stage stays). */
export function applySession(d: MathDrill | undefined, s: MathSession): MathDrill {
  const cur = d ?? emptyDrill()
  const history = [...cur.history, s].slice(-KEEP)
  if (s.stage !== cur.stage || !s.passed) return { ...cur, history }
  const passes = cur.passes + 1
  if (passes >= PASSES_TO_ADVANCE && cur.stage < LAST) return { stage: cur.stage + 1, passes: 0, history }
  return { ...cur, passes: cur.stage === LAST ? 0 : passes, history }
}

export const doneOn = (d: MathDrill | undefined, day: string) => !!d?.history.some((h) => h.day === day)

/** The fewest days left to reach the mixed-review stage (two passing sessions per stage, one session a day). */
export function daysLeft(d: MathDrill | undefined): number {
  const cur = d ?? emptyDrill()
  if (cur.stage >= LAST) return 0
  return (LAST - cur.stage) * PASSES_TO_ADVANCE - cur.passes
}

/** The last session on the same stage before this one (for "faster than last time"). */
export function previousOnStage(d: MathDrill | undefined, stage: number, beforeId?: string): MathSession | null {
  const h = (d?.history ?? []).filter((x) => x.stage === stage && x.id !== beforeId)
  return h[h.length - 1] ?? null
}

/** Sessions between two days (inclusive), for the weekly summary. */
export function sessionsBetween(d: MathDrill | undefined, from: string, to: string): MathSession[] {
  return (d?.history ?? []).filter((x) => x.day >= from && x.day <= to)
}

/** "18/20 · 1:42" */
export function sessionLine(s: MathSession): string {
  const sec = Math.round(s.ms / 1000)
  return `${s.correct}/${s.total} · ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
}

/** Seeded random numbers for tests (mulberry32). */
export function seeded(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
