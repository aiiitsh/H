// Egypt trip (Dec 2026 – 15 Jan 2027). While away: no week plan (no "4 gym days a week", no Sunday swim),
// no daily protein check-in, gym is optional and simply follows the order A → C → B → D from the last
// session, and every session ends with easy cardio (he walks much less there).
// The day after `away_until` the normal Canada plan comes back on its own.
import { localDate } from './time'
import type { Data } from './store'

/** Egypt mode starts the day he asked for it (13 Dec 2026) and ends on 15 Jan 2027 (back in Canada). */
export const AWAY_FROM = '2026-12-13'
export const AWAY_UNTIL = '2027-01-15'

export const awayUntil = (data: Pick<Data, 'appState'>) => data.appState?.settings?.away_until ?? AWAY_UNTIL

/** Is `d` (local date) inside the trip? */
export const isAway = (data: Pick<Data, 'appState'>, d = localDate()) => d >= AWAY_FROM && d <= awayUntil(data)
