// Weights are stored in pounds (the database columns are weight_lb), but shown and edited in kilograms
// since 1 Dec 2026 (gyms in Egypt use kg). Every place that shows or changes a weight goes through here.
export const LB_PER_KG = 2.20462

/** lb → kg, to the nearest 0.5 kg. */
export const toKg = (lb: number) => Math.round((lb / LB_PER_KG) * 2) / 2

/** kg → lb as stored (not rounded, so the kg value reads back exactly). */
export const fromKg = (kg: number) => Math.round(kg * LB_PER_KG * 1000) / 1000

/** The kg step for an exercise whose program step is in lb: machines (10 lb) → 5 kg, dumbbells and cables → 2.5 kg (dumbbell pairs go up in 2.5 kg). */
export const kgStep = (lbStep: number) => (lbStep >= 10 ? 5 : 2.5)

/** A weight in lb → the nearest real dumbbell in kg (2.5 kg steps), never more than 0.5 kg above it; down if the last session felt hard. */
export function dumbbellKg(lb: number, hard = false): number {
  const kg = lb / LB_PER_KG
  const down = Math.floor(kg / 2.5 + 1e-9) * 2.5
  const up = down + 2.5
  return Math.max(2.5, !hard && up - kg <= 0.5 ? up : down)
}

/** One step up (dir 1) or down (dir -1) in kg, returned in stored lb. Never below 0. */
export const stepW = (lb: number | null | undefined, lbStep: number, dir: 1 | -1) =>
  fromKg(Math.max(0, toKg(lb ?? 0) + dir * kgStep(lbStep)))

/** Weight display in kg. */
export function fmtW(lb: number | null | undefined, withUnit = true): string {
  if (lb == null) return 'BW'
  const kg = toKg(lb)
  const s = Number.isInteger(kg) ? String(kg) : kg.toFixed(1)
  return withUnit ? `${s} KG` : s
}

/** "16 kg" in plain text (exports, toasts). */
export const kgText = (lb: number) => `${fmtW(lb, false)} kg`

/** kg → lb on real gym steps (5 lb from 20 up, 2.5 lb below). Used for rows saved before the switch to pounds. */
export function kgToLb(kg: number): number {
  const lb = kg * 2.20462
  return lb >= 20 ? Math.round(lb / 5) * 5 : Math.round(lb / 2.5) * 2.5
}
