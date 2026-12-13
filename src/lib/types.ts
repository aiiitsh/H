export type DayCode = 'A' | 'B' | 'C' | 'D'
export type Feel = 'easy' | 'good' | 'hard'
export type Group = 'pull' | 'push' | 'arms' | 'shoulders' | 'core' | 'neck' | 'posterior'

export interface Skill {
  name: string
  level: number
  level_name: string
  pct: number
  active: boolean
}

/** What a focus block was about. Every part is optional. */
export interface FocusTag {
  /** category name, e.g. Study */
  cat?: string | null
  /** what you worked on, free text or a task title */
  what?: string | null
  /** linked to-do task */
  task?: string | null
}

export interface FocusState extends FocusTag {
  mode: 'focus' | 'break'
  kind: 'work' | 'study'
  started_at: string
}

export interface StepState {
  key: string
  swapped?: boolean
  weight?: number | null
  reps?: number
  feel?: Feel
  skipped?: boolean
  done?: boolean
  minutes?: number
  /** sets finished so far (set-by-set flow) */
  setsDone?: number
}

export interface ActiveSession {
  day: DayCode
  started_at: string
  step: number
  step_started_at: string
  steps: StepState[]
  finished?: boolean
  /** rest countdown in progress */
  rest_until?: string | null
  rest_total?: number
  rest_label?: string
  /** why some steps were left out (e.g. legs skipped after a big hike) */
  note?: string
}

export interface SwimPlan {
  /** rest between 25 m sprints */
  rest_s: number
  /** how long to keep going */
  target_min: number
}

export interface Settings {
  /** Sundays (local dates) the full life plan was read */
  plan_reads?: string[]
  /** Mondays the weekly LinkedIn round for car companies was done */
  car_connect_days?: string[]
  /** 1st-of-the-month dates the monthly check-in with Claude was done */
  month_checkins?: string[]
  /** daily protein target, grams */
  protein_g?: number
  /** last local date of a trip away from Canada (Egypt mode, see lib/away.ts) */
  away_until?: string
  show_streak_in_review?: boolean
  french_level?: string
  swim?: SwimPlan
  /** Streak counts clean days from here when there are no earlier entries. */
  streak_start?: string
  /** 30-day goal: count clean days from here (a logged time after it starts the count over) */
  streak_goal_start?: string
  /** the last week's congratulations already shown */
  streak_milestone?: { start: string; m: number }
  /** Weekly plans by week start (Monday; older plans are keyed by Saturday). */
  week_plans?: Record<string, WeekPlan>
  /** To-do list. */
  tasks?: Task[]
  /** Companies tracker: job applications and Mitacs outreach per company */
  companies?: Company[]
  /** APM List jobs hidden from the Companies feed */
  apm_hidden?: string[]
  /** Focus categories (Afflo, Study, ...). */
  focus_categories?: string[]
  /** Labels for focus blocks, by block id. */
  focus_tags?: Record<string, FocusTag>
  /** one-off: blocks logged on 24 Oct 2026 were tagged Study */
  focus_backfill_1024?: boolean
  /** Set once the after-midnight protein of 27→28 Oct was moved to the 27th. */
  protein_redate_1028?: boolean
  /** Long-term life plan (the "Life" screen). Lives here, not in the code, because the repo is public. */
  life_plan?: LifePlan
  /** Daily French song card: which card is today's and whether it was read. */
  song_daily?: SongDaily
  /** French words he added (French → English); 5 a day show after the song card */
  vocab?: VocabWord[]
  /** Today's 5 words and whether they were revised */
  vocab_daily?: VocabDaily
  /** This week's Quran revision page, shown every day until changed */
  quran_revision?: QuranRevision
  /** days (local dates) the revision page was read */
  quran_revision_days?: string[]
  /** set once the targets were moved to real kg dumbbells (1 Dec 2026) */
  kg_targets_v1?: boolean
  /** Daily mental math drill: current stage, passes on it, and past sessions. */
  math_drill?: MathDrill
  /** Time zone the app day follows ('Africa/Cairo' or 'America/Toronto'). Default Cairo. */
  tz?: string
  /** Hour the day starts at (4–7). Default 6. */
  day_start_hour?: number
}

export interface VocabWord { id: string; fr: string; en: string; added: string }
export interface VocabDaily { day: string; ids: string[]; done: boolean }
export interface QuranRevision { page: number; surah: number | null; juz: number | null; since: string }

export interface LifeStep {
  id: string
  /** short name, e.g. "Next step" */
  tag: string
  /** what this step looks like, in Ahmed's own words */
  text: string
  /** deadline, money, Quran etc., in Ahmed's own words */
  details: string
  /** date this step should be reached (local date), optional */
  due: string | null
  /** optional line under the step, e.g. a role-model quote */
  note?: string
  /** card colour (hex); defaults by step name */
  color?: string
}

/** The money road from the board: rows of circles, top to bottom. */
export interface LifeRoad {
  stages: string[][]
  /** line under the road, e.g. "Different revenue streams" */
  note?: string
  /** sticker next to it, e.g. "I should have money" */
  aside?: string
}

export interface LifePlan {
  reminder?: string
  principles?: string[]
  steps: LifeStep[]
  road?: LifeRoad
  /** index of the step Ahmed is at now */
  current: number
  updated_at?: string
}

export type CompanyJobStatus = 'to_apply' | 'applied' | 'interview' | 'offer' | 'no'
export type MitacsStatus = 'to_contact' | 'linkedin' | 'emailed' | 'replied' | 'meeting' | 'project' | 'no'
export type Pull = 'pulled' | 'neutral' | 'pushed'

export interface Company {
  id: string
  name: string
  industry?: string | null
  city?: string | null
  /** how the company felt: pulled, neutral or pushed away, with a one-line why */
  pull?: Pull | null
  pull_note?: string | null
  /** job application track (null = not applying there) */
  job?: { role?: string | null; link?: string | null; deadline?: string | null; referral?: boolean; status: CompanyJobStatus } | null
  /** Mitacs outreach track (null = not reaching out) */
  mitacs?: { contact?: string | null; status: MitacsStatus; last_contact?: string | null } | null
  /** next step and its date (shows in Today's plan when due) */
  next?: string | null
  next_on?: string | null
  priority?: Priority | null
  notes?: string | null
  /** APM List job this came from, the day it was posted, and whether it asks for an MBA */
  apm_id?: string | null
  posted?: string | null
  mba?: boolean
  /** his own call on the referral tag (else it comes from the research) */
  referral_need?: 'needs' | 'no' | 'unsure' | null
  /** his own call on whether it has a Canadian office (Mitacs needs one); else from the list */
  canada_office?: 'yes' | 'no' | 'unsure' | null
  created_at: string
}

export interface Task {
  id: string
  title: string
  /** deadline (local date), optional */
  due?: string | null
  /** hidden from Today's plan until this day ("Move to tomorrow") */
  plan_on?: string | null
  done_at?: string | null
  /** 1 = must do this week, 2 = should do, 3 = only if there's time */
  priority?: Priority | null
  created_at: string
}

export type Priority = 1 | 2 | 3

export type SlotKind = 'gym' | 'swim' | 'run' | 'hike' | 'squash' | 'cardio' | 'rest'

/** One day of the weekly plan. */
export interface PlanSlot {
  kind: SlotKind
  /** training day for gym slots */
  day?: DayCode
}

export interface WeekPlan {
  week_start: string
  created_at: string
  days: PlanSlot[]
  why: string[]
}

export interface AppState {
  user_id: string
  rotation_next: DayCode
  skills: Record<string, Skill>
  french_unit: number
  pending_bed_at: string | null
  focus: FocusState | null
  active_session: ActiveSession | null
  streak_pin_hash: string | null
  settings: Settings
  updated_at?: string
}

export interface Target {
  user_id: string
  exercise_key: string
  weight_lb: number | null
  reps: number
  last_feel: Feel | null
  times_done: number
  calibrated: boolean
  updated_at?: string
}

export interface Workout {
  id: string
  user_id: string
  local_date: string
  day_code: DayCode
  started_at: string
  ended_at: string | null
  skill_key: string | null
  skill_done: boolean
  skill_minutes: number | null
  ended_early: boolean
}

export interface WorkoutSet {
  id: string
  workout_id: string
  user_id: string
  position: number
  exercise_key: string
  name_used: string
  sets: number | null
  reps: number | null
  weight_lb: number | null
  feel: Feel | null
  skipped: boolean
  next_weight_lb: number | null
  next_reps: number | null
}

/** One stretch of sleep: Sleep → Woke up. Naps and night wake-ups are just more segments. */
export interface SleepSeg {
  id: string
  user_id: string
  start_at: string | null
  end_at: string
  wake_reason: string | null
  created_at?: string
}

export interface FocusBlock {
  id: string
  user_id: string
  local_date: string
  block_type: 'focus' | 'break'
  kind: 'work' | 'study' | null
  started_at: string
  ended_at: string
  end_reason: 'break' | 'lost_focus' | 'stop' | 'resume' | null
}

export interface Juz {
  user_id: string
  juz: number
  memorized: boolean
  last_revised: string | null
  last_memorized: string | null
}

export type LogType = 'cardio' | 'stretch' | 'flag' | 'protein' | 'quran' | 'french' | 'bodyweight' | 'photo'

export interface Log {
  id: string
  user_id: string
  logged_at: string
  local_date: string
  type: LogType
  data: Record<string, any>
}

/** Quran: one row per event so the whole history is kept. */
export interface QuranEvent {
  id: string
  user_id: string
  surah: number
  kind: 'learned' | 'memorized' | 'revised'
  at: string
  local_date: string
  note: string | null
}

export interface HabitEntry {
  id: string
  user_id: string
  entry_date: string
  count: number
  porn?: boolean
  reason: string | null
  created_at?: string
  updated_at?: string
}

export interface WeeklyReview {
  user_id: string
  week_start: string
  summary: any
  claude_notes: string | null
  created_at?: string
}

export interface SongDaily {
  /** app day (starts 6 am) the card belongs to */
  day: string
  /** card key: song id + French line */
  key: string
  /** read = done for today; again / pending = show on every app open today */
  status: 'pending' | 'read' | 'again'
}

/** One finished mental math session. */
export interface MathSession {
  id: string
  /** app day it was done */
  day: string
  /** stage index (see lib/mentalmath STAGES) */
  stage: number
  correct: number
  total: number
  /** time taken, milliseconds */
  ms: number
  /** seconds a passing session could take */
  budget: number
  passed: boolean
  /** questions answered wrong, with the right answer */
  missed?: { q: string; a: number }[]
}

export interface MathDrill {
  stage: number
  /** passing sessions on the current stage (two move you up) */
  passes: number
  history: MathSession[]
}
