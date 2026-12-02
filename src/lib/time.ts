// Every "day" runs from a start hour (6 am by default) to the next, in one time zone (Cairo by default), so a
// late night still counts toward the day before. Settings → Time zone can switch the zone and the start hour.
// Weeks run Monday → Sunday.

export const ZONES = [
  { id: 'Africa/Cairo', label: 'Cairo' },
  { id: 'America/Toronto', label: 'Toronto' },
] as const
export const DEFAULT_TZ = 'Africa/Cairo'
export const DEFAULT_START_HOUR = 6
/** Hours the day may start at (3 am … 8 am). */
export const START_HOURS = [4, 5, 6, 7] as const

/** The current zone and day start (minutes after midnight). Live bindings: setTimeConfig changes them. */
export let TZ: string = DEFAULT_TZ
export let DAY_START_MIN = DEFAULT_START_HOUR * 60

let dateFmt: Intl.DateTimeFormat
let partsFmt: Intl.DateTimeFormat

function buildFormatters() {
  dateFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
  partsFmt = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

/** Switch the zone and the hour the day starts. Anything unknown falls back to the defaults. */
export function setTimeConfig(tz?: string | null, startHour?: number | null) {
  TZ = ZONES.some((z) => z.id === tz) ? (tz as string) : DEFAULT_TZ
  const h = (START_HOURS as readonly number[]).includes(startHour as number) ? (startHour as number) : DEFAULT_START_HOUR
  DAY_START_MIN = h * 60
  buildFormatters()
}
buildFormatters()

/** The real calendar date in the current zone. */
const calendarDate = (at: Date | string | number) => dateFmt.format(new Date(at))

/** The day ('YYYY-MM-DD') a timestamp counts toward: the calendar date in the zone, minus one before the day start. */
export function localDate(at: Date | string | number = new Date()): string {
  const d = calendarDate(at)
  return localMinutes(at) < DAY_START_MIN ? addDays(d, -1) : d
}

/** Minutes since local midnight (0..1439) in the current zone. */
export function localMinutes(at: Date | string | number = new Date()): number {
  const p = Object.fromEntries(partsFmt.formatToParts(new Date(at)).map((x) => [x.type, x.value]))
  return Number(p.hour) * 60 + Number(p.minute)
}

/** 'HH:MM' 24-hour, in the current zone. */
export function hhmm(at: Date | string | number): string {
  return fmtClock(localMinutes(at))
}

export function fmtClock(mins: number): string {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

const toUTC = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))

export function addDays(d: string, n: number): string {
  return new Date(toUTC(d) + n * 86400000).toISOString().slice(0, 10)
}

export function daysBetween(a: string, b: string): number {
  return Math.round((toUTC(b) - toUTC(a)) / 86400000)
}

/** 0 = Sunday … 6 = Saturday */
export function dow(d: string): number {
  return new Date(toUTC(d)).getUTCDay()
}

/** The Monday that starts the week containing d. */
export function weekStart(d: string = localDate()): string {
  return addDays(d, -((dow(d) + 6) % 7))
}

export function weekDays(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function inWeek(d: string, start: string): boolean {
  const n = daysBetween(start, d)
  return n >= 0 && n < 7
}

const DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

export const dowShort = (d: string) => DOW[dow(d)]
export const monShort = (d: string) => MON[+d.slice(5, 7) - 1]

/** 'MON 26 OCT' */
export function fmtDay(d: string): string {
  return `${dowShort(d)} ${+d.slice(8, 10)} ${monShort(d)}`
}

/** '7H 15M' */
export function fmtDur(mins: number): string {
  const m = Math.max(0, Math.round(mins))
  const h = Math.floor(m / 60)
  return h ? `${h}H ${String(m % 60).padStart(2, '0')}M` : `${m}M`
}

/** '1:02:03' / '02:03' stopwatch */
export function fmtStopwatch(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export const minutesBetween = (a: string | number | Date, b: string | number | Date) =>
  (new Date(b).getTime() - new Date(a).getTime()) / 60000

export const nowIso = () => new Date().toISOString()

/** Calendar date in the current zone + 'HH:MM' → ISO timestamp (handles daylight saving). */
export function zonedIso(d: string, hm: string): string {
  const [h, m] = hm.split(':').map(Number)
  const want = toUTC(d) + (h * 60 + m) * 60000
  let t = want
  for (let i = 0; i < 2; i++) t += want - (toUTC(calendarDate(t)) + localMinutes(t) * 60000)
  return new Date(t).toISOString()
}

const startHm = () => fmtClock(DAY_START_MIN)
/** Sort key for a typed time within a day: the start hour first, one minute before it last. */
const inDay = (hm: string) => (hm < startHm() ? '1' : '0') + hm

/** A typed 'HH:MM' on day `d`: times after midnight (before the day start) are that night, on the next calendar date. */
export function dayTimeIso(d: string, hm: string): string {
  return zonedIso(hm < startHm() ? addDays(d, 1) : d, hm)
}

/** Typed start and end times on day `d`; an end at or before the start means it ran into the next day. */
export function typedSpan(d: string, from: string, to: string): { started_at: string; ended_at: string } {
  return { started_at: dayTimeIso(d, from), ended_at: dayTimeIso(inDay(to) <= inDay(from) ? addDays(d, 1) : d, to) }
}
