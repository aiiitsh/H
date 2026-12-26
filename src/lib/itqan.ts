// The Itqan card: shown once on the first app open of each app day, before every other pop-up.
import { QUOTES, type Quote } from '../data/itqan'
import type { Settings } from './types'
import { daysBetween, localDate } from './time'

/** The first card is shown on this day; one new card each day after, then it loops. */
export const QUOTE_START = '2026-12-26'

export function quoteFor(day: string): Quote {
  const n = QUOTES.length
  return QUOTES[(((daysBetween(QUOTE_START, day)) % n) + n) % n]
}

/** True until the card has been closed today. */
export const itqanPending = (s: Settings | null | undefined, day = localDate()) => !!s && s.itqan_day !== day
