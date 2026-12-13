import { fromKg as K, fromKg, dumbbellKg, fmtW, stepW } from './format'
import { pickWords, todayWords } from './vocab'
import { diffSettings, mergeSettings } from './settingsmerge'
import { amountSummary, daysDone, planReadStatus, quranStreak } from './qurandaily'
import { buildMonthText, buildText, targetLines } from './export'
import { nextCard, today as dailyToday } from './songdaily'
import { byCategory, byWhat, cleanTag } from './focustags'
import { afterEach, describe, expect, it } from 'vitest'
import { byIndustry, dueSteps, isDeadEnd, sortCompanies } from './companies'
import { canadaOfficeOf } from '../data/canadaOffices'
import { companyFromJob, jobsToAdd, type ApmJob } from './apmfeed'
import { bundleOf, shouldReload } from './update'
import { goalRun, milestoneOf, pendingMilestone, weeksAndDays } from './streakgoal'
import { POMO_ROUNDS, advancePomo, freshPomo, startBreak, startWork } from './pomodoro'
import { progress } from './progression'
import { addDays, localDate, weekStart, dow, hhmm, typedSpan, zonedIso, dayTimeIso, setTimeConfig } from './time'
import { habitStats, groupSets } from './stats'
import { trainingPlan, swimTarget, proteinOn, dayPlan, tomorrowPreview } from './plan'
import { isAway } from './away'
import { cardioCredit } from './activity'
import { generateWeekPlan } from './weekplan'
import { restAfterSet, restBetween } from './rest'
import { kgToLb } from './format'
import type { Data } from './store'
import { DAYS, EX } from '../data/program'
import type { Company, HabitEntry, Task, Workout, WorkoutSet } from './types'
import { sortTasks, splitPriority, tasksForToday } from './tasks'
import { countdownText, daysToNext, nextStep, parsePlan, quranTrack, stepColor, stepState, timelinePct } from './life'

describe('progression (7.5)', () => {
  const curl = EX.db_curl // 10–12, step 5 lb
  const knee = EX.hanging_knee_raise // 8–15 bodyweight
  const plank = EX.side_plank // 30–60 s, +5
  const thrust = EX.hip_thrust_machine // maintain

  it('Easy adds 2 reps while in range', () => {
    expect(progress(curl, { weight: 20, reps: 10, targetReps: 10, feel: 'easy', prevFeel: null })).toMatchObject({ weight: 20, reps: 12 })
  })
  it('Easy at the top bumps weight and resets reps', () => {
    expect(progress(curl, { weight: K(10), reps: 12, targetReps: 12, feel: 'easy', prevFeel: null })).toMatchObject({ weight: K(12.5), reps: 10 })
  })
  it('Good adds 1 rep, then bumps weight at the top', () => {
    expect(progress(curl, { weight: 20, reps: 11, targetReps: 11, feel: 'good', prevFeel: null })).toMatchObject({ weight: 20, reps: 12 })
    expect(progress(curl, { weight: K(10), reps: 12, targetReps: 12, feel: 'good', prevFeel: null })).toMatchObject({ weight: K(12.5), reps: 10 })
  })
  it('Hard keeps, Hard twice drops weight', () => {
    expect(progress(curl, { weight: K(12.5), reps: 10, targetReps: 10, feel: 'hard', prevFeel: 'good' })).toMatchObject({ weight: K(12.5), reps: 10 })
    expect(progress(curl, { weight: K(12.5), reps: 11, targetReps: 11, feel: 'hard', prevFeel: 'hard' })).toMatchObject({ weight: K(10), reps: 10 })
  })
  it('missed target is treated as Hard and keeps the target', () => {
    const r = progress(curl, { weight: 25, reps: 9, targetReps: 11, feel: 'easy', prevFeel: null })
    expect(r).toMatchObject({ feel: 'hard', weight: 25, reps: 11 })
  })
  it('bodyweight Easy at the top shows the harder chip', () => {
    expect(progress(knee, { weight: null, reps: 14, targetReps: 14, feel: 'easy', prevFeel: null })).toMatchObject({ reps: 15, harder: true })
  })
  it('timed moves step by 5 s', () => {
    expect(progress(plank, { weight: null, reps: 30, targetReps: 30, feel: 'good', prevFeel: null })).toMatchObject({ reps: 35 })
    expect(progress(plank, { weight: null, reps: 30, targetReps: 30, feel: 'easy', prevFeel: null })).toMatchObject({ reps: 40 })
  })
  it('maintain: only Hard lowers the weight', () => {
    expect(progress(thrust, { weight: 90, reps: 10, targetReps: 10, feel: 'easy', prevFeel: null })).toMatchObject({ weight: 90, reps: 10 })
    expect(progress(thrust, { weight: K(40), reps: 10, targetReps: 10, feel: 'hard', prevFeel: null })).toMatchObject({ weight: K(35), reps: 10 })
  })
})

describe('time', () => {
  it('weeks start on Monday', () => {
    expect(weekStart('2026-10-26')).toBe('2026-10-26') // Mon
    expect(weekStart('2026-11-01')).toBe('2026-10-26') // Sun
    expect(weekStart('2026-11-02')).toBe('2026-11-02') // next Mon
    expect(dow(weekStart('2026-03-04'))).toBe(1)
  })
  it('local date is Cairo, not UTC', () => {
    // 2026-12-02 03:30 UTC = 05:30 in Cairo (EET), before the 6 am rollover, so it still counts toward the 1st
    expect(localDate('2026-12-02T03:30:00Z')).toBe('2026-12-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('habit streak (9.7)', () => {
  const e = (d: string, count: number): HabitEntry => ({ id: d, user_id: 'u', entry_date: d, count, reason: null })
  it('counts days since the last day with count > 0', () => {
    const s = habitStats([e('2026-10-01', 1), e('2026-10-05', 2)], '2026-10-10')
    expect(s.current).toBe(5)
    expect(s.best).toBe(5)
  })
  it('is 0 when today has a positive entry', () => {
    expect(habitStats([e('2026-10-10', 1)], '2026-10-10').current).toBe(0)
  })
  it('clean days on purpose count toward the streak', () => {
    expect(habitStats([e('2026-10-08', 0)], '2026-10-10').current).toBe(3)
  })
  it('counts from the chosen start date before any entries', () => {
    expect(habitStats([], '2026-10-11', '2026-10-10').current).toBe(2)
    const s = habitStats([e('2026-10-12', 1)], '2026-10-12', '2026-10-10')
    expect(s.current).toBe(0)
    expect(s.best).toBe(2)
  })
  it('stats only look at the last 4 weeks', () => {
    const s = habitStats([e('2026-08-01', 3), e('2026-09-01', 2)], '2026-10-10')
    expect(s.times).toBe(0)
    expect(s.avgPerWeek).toBe(0)
    expect(s.cleanDays).toBe(28)
    const t = habitStats([e('2026-09-01', 2), e('2026-10-03', 1), e('2026-10-09', 2)], '2026-10-10')
    expect(t.times).toBe(3)
    expect(t.perWeek).toEqual([0, 0, 1, 2])
  })
  it('best streak looks at gaps between positive days', () => {
    expect(habitStats([e('2026-09-01', 1), e('2026-09-20', 1), e('2026-10-08', 1)], '2026-10-10').best).toBe(18)
  })
})

describe('muscle credit (7.4)', () => {
  it('skill sessions and sets credit their groups', () => {
    const w: Workout = { id: 'w', user_id: 'u', local_date: '2026-10-10', day_code: 'A', started_at: '', ended_at: null, skill_key: 'muscleup', skill_done: true, skill_minutes: 20, ended_early: false }
    const s = (key: string, skipped = false): WorkoutSet => ({ id: key, workout_id: 'w', user_id: 'u', position: 0, exercise_key: key, name_used: key, sets: EX[key].sets, reps: 10, weight_lb: 10, feel: 'good', skipped, next_weight_lb: null, next_reps: null })
    const g = groupSets([w], [s('db_curl'), s('db_oh_triceps'), s('db_lateral', true)])
    expect(g.arms).toBe(2 + 3 + 3)
    expect(g.pull).toBe(4)
    expect(g.shoulders).toBe(0)
  })
})

describe('swim distance', () => {
  const base = (): Data => ({ appState: null, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
  const swim = (d: string, meters: number, target_m: number) => ({ id: d, user_id: 'u', logged_at: `${d}T15:00:00Z`, local_date: d, type: 'cardio' as const, data: { sport: 'swim', minutes: 35, meters, target_m } })
  it('starts at 800 m', () => expect(swimTarget(base())).toBe(800))
  it('adds 100 m after making the target', () => expect(swimTarget({ ...base(), logs: [swim('2026-11-01', 800, 800)] })).toBe(900))
  it('repeats the target when short of it', () => expect(swimTarget({ ...base(), logs: [swim('2026-11-01', 700, 900)] })).toBe(900))
  it('caps at 1,500 m', () => expect(swimTarget({ ...base(), logs: [swim('2026-11-01', 1500, 1500)] })).toBe(1500))
})

describe('protein', () => {
  const base = (): Data => ({ appState: null, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
  const p = (d: string, g: number, id: string) => ({ id, user_id: 'u', logged_at: `${d}T15:00:00Z`, local_date: d, type: 'protein' as const, data: { g } })
  it('adds up the day', () => {
    const data = { ...base(), logs: [p('2026-10-26', 30, 'a'), p('2026-10-26', 45, 'b'), p('2026-10-25', 99, 'c')] }
    expect(proteinOn(data, '2026-10-26')).toBe(75)
    expect(dayPlan(data, '2026-10-26').find((i) => i.key === 'protein')).toMatchObject({ sub: '75 / 125 g today', done: false })
  })
})

describe('dynamic plan', () => {
  const base = (): Data => ({ appState: null, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
  const wo = (d: string, code: 'A' | 'B' | 'C' | 'D') => ({ id: d + code, user_id: 'u', local_date: d, day_code: code, started_at: `${d}T21:00:00Z`, ended_at: `${d}T22:00:00Z`, skill_key: null, skill_done: false, skill_minutes: null, ended_early: false })
  const log = (d: string, data: any) => ({ id: d + data.sport, user_id: 'u', logged_at: `${d}T15:00:00Z`, local_date: d, type: 'cardio' as const, data })

  it('picks the day never done (C)', () => {
    const data = { ...base(), workouts: [wo('2026-10-15', 'B'), wo('2026-10-16', 'A')] }
    expect(trainingPlan(data, '2026-10-19')).toMatchObject({ state: 'go', day: 'C' })
  })
  it('skips Day C the day after a long hike', () => {
    const data = { ...base(), workouts: [wo('2026-10-15', 'B'), wo('2026-10-16', 'A')], logs: [log('2026-10-18', { sport: 'hike', km: 21, minutes: 330 })] }
    const p = trainingPlan(data, '2026-10-19')
    expect(p.day).toBe('D') // C waits, D has never been done
    expect(p.state).toBe('rest') // a 21 km hike yesterday means rest
    expect(p.why).toMatch(/rest today/)
  })
  it('suggests recovery after two training days in a row', () => {
    const data = { ...base(), workouts: [wo('2026-10-17', 'A'), wo('2026-10-18', 'B')] }
    expect(trainingPlan(data, '2026-10-19').state).toBe('rest')
  })
  it('is done once trained today', () => {
    const data = { ...base(), workouts: [wo('2026-10-19', 'C')] }
    expect(trainingPlan(data, '2026-10-19')).toMatchObject({ state: 'done', doneDay: 'C' })
  })
})

describe('pounds', () => {
  it('converts kg to real gym steps', () => {
    expect(kgToLb(10)).toBe(20) // 22 lb → nearest 5
    expect(kgToLb(5)).toBe(10) // 11 lb → nearest 2.5
    expect(kgToLb(16)).toBe(35)
    expect(kgToLb(6)).toBe(12.5)
  })
})

describe('activity-aware plan', () => {
  const base = (): Data => ({ appState: null, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
  const wo = (d: string, code: 'A' | 'B' | 'C' | 'D') => ({ id: d + code, user_id: 'u', local_date: d, day_code: code, started_at: `${d}T21:00:00Z`, ended_at: `${d}T22:00:00Z`, skill_key: null, skill_done: false, skill_minutes: null, ended_early: false })
  const log = (d: string, data: any) => ({ id: d + data.sport, user_id: 'u', logged_at: `${d}T15:00:00Z`, local_date: d, type: 'cardio' as const, data })

  it('squash yesterday: no cardio nudge today, legs rest', () => {
    const data = { ...base(), workouts: [wo('2026-10-15', 'B'), wo('2026-10-16', 'A')], logs: [log('2026-10-20', { sport: 'squash', variant: 'match', minutes: 60 })] }
    expect(dayPlan(data, '2026-10-21').find((i) => i.key === 'cardio')).toBeUndefined()
    expect(trainingPlan(data, '2026-10-21').day).not.toBe('C')
  })
  it('any cardio today marks cardio done', () => {
    const data = { ...base(), logs: [log('2026-10-21', { sport: 'squash', variant: 'match', minutes: 45 })] }
    expect(dayPlan(data, '2026-10-21').find((i) => i.key === 'cardio')!.done).toBe(true)
  })
  it('a 21 km hike this week trims Day C to core & posture', () => {
    const data = { ...base(), workouts: [wo('2026-10-15', 'B'), wo('2026-10-16', 'A')], logs: [log('2026-10-19', { sport: 'hike', km: 21 })] }
    const p = trainingPlan(data, '2026-10-22')
    expect(p.day).toBe('C')
    expect(p.skip).toEqual(['leg_ext', 'step_down', 'leg_curl'])
  })
  it('Day C never loads the glutes', () => {
    expect(DAYS.C.keys).not.toContain('hip_thrust_machine')
    expect(DAYS.C.keys.filter((k) => EX[k].kind === 'weighted' && k !== 'suitcase_carry')).toEqual(['leg_ext', 'leg_curl'])
  })
  it('hikes count toward glutes + hams', () => {
    expect(cardioCredit({ id: 'x', user_id: 'u', logged_at: '', local_date: '', type: 'cardio', data: { sport: 'hike', km: 21 } }).posterior).toBe(5)
  })
})

describe('rest times', () => {
  it('base rest, longer after a Hard session, shorter after Easy', () => {
    expect(restAfterSet(EX.incline_curl, null, 10)).toBe(75)
    expect(restAfterSet(EX.incline_curl, 'hard', 10)).toBe(105)
    expect(restAfterSet(EX.incline_curl, 'easy', 10)).toBe(60)
    expect(restAfterSet(EX.dead_bug, null, 60)).toBe(60) // late in a long session: +15
    expect(restBetween(EX.skill_muscleup, null)).toBe(120)
    expect(restBetween(EX.warmup_A, null)).toBe(0)
  })
})

describe('rest days', () => {
  const base = (): Data => ({ appState: null, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
  const wo = (d: string, code: 'A' | 'B' | 'C' | 'D') => ({ id: d + code, user_id: 'u', local_date: d, day_code: code, started_at: `${d}T21:00:00Z`, ended_at: `${d}T22:00:00Z`, skill_key: null, skill_done: false, skill_minutes: null, ended_early: false })
  const log = (d: string, data: any) => ({ id: d + data.sport, user_id: 'u', logged_at: `${d}T15:00:00Z`, local_date: d, type: 'cardio' as const, data })
  it('says rest the day after a 21 km hike', () => {
    const data = { ...base(), logs: [log('2026-10-18', { sport: 'hike', km: 21 })] }
    expect(trainingPlan(data, '2026-10-19').state).toBe('rest')
    expect(tomorrowPreview(data, '2026-10-18')[0]).toMatch(/REST DAY/)
  })
  it('says rest after 5 active days out of 6', () => {
    const data = { ...base(), workouts: ['2026-10-14', '2026-10-15', '2026-10-17', '2026-10-19'].map((d, i) => wo(d, (['A', 'B', 'C', 'A'] as const)[i])),
      logs: [log('2026-10-16', { sport: 'squash', minutes: 60 })] }
    expect(trainingPlan(data, '2026-10-20').state).toBe('rest')
  })
  it('a normal week does not force rest', () => {
    const data = { ...base(), workouts: [wo('2026-10-15', 'A'), wo('2026-10-17', 'B')] }
    expect(trainingPlan(data, '2026-10-19').state).toBe('go')
  })
})

describe('weekly plan', () => {
  const base = (): Data => ({ appState: null, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
  const wo = (d: string, code: 'A' | 'B' | 'C' | 'D') => ({ id: d + code, user_id: 'u', local_date: d, day_code: code, started_at: `${d}T21:00:00Z`, ended_at: `${d}T22:00:00Z`, skill_key: null, skill_done: false, skill_minutes: null, ended_early: false })
  const withPlan = (data: Data, plan: any): Data => ({ ...data, appState: { user_id: 'u', rotation_next: 'A', skills: {}, french_unit: 1, pending_bed_at: null, focus: null, active_session: null, streak_pin_hash: null, settings: { week_plans: { [plan.week_start]: plan } } } })

  it('plans Mon A · Tue C · Wed rest · Thu B · Fri rest · Sat D · Sun swim', () => {
    const data = { ...base(), workouts: [wo('2026-10-15', 'B'), wo('2026-10-16', 'A')] }
    const p = generateWeekPlan(data, '2026-10-26')
    expect(p.days).toEqual([
      { kind: 'gym', day: 'A' }, { kind: 'gym', day: 'C' }, { kind: 'rest' }, { kind: 'gym', day: 'B' },
      { kind: 'rest' }, { kind: 'gym', day: 'D' }, { kind: 'swim' },
    ])
  })
  it('Monday after a Sunday swim is still Day A', () => {
    const data = { ...withPlan(base(), generateWeekPlan(base(), '2026-10-26')), logs: [{ id: 's', user_id: 'u', logged_at: '2026-10-25T15:00:00Z', local_date: '2026-10-25', type: 'cardio' as const, data: { sport: 'swim', minutes: 45, intensity: 'intense', rest_s: 45 } }] }
    expect(trainingPlan(data, '2026-10-26')).toMatchObject({ state: 'go', day: 'A' })
    expect(trainingPlan(data, '2026-10-28')).toMatchObject({ state: 'rest' })
    expect(trainingPlan(data, '2026-11-01')).toMatchObject({ state: 'off' })
  })
  it('a planned Day C after a surprise squash game switches to upper body', () => {
    const plan = { week_start: '2026-10-26', created_at: '', why: [], days: [{ kind: 'rest' }, { kind: 'gym', day: 'C' }, { kind: 'rest' }, { kind: 'gym', day: 'B' }, { kind: 'rest' }, { kind: 'gym', day: 'D' }, { kind: 'swim' }] }
    const data = { ...withPlan(base(), plan), logs: [{ id: 's', user_id: 'u', logged_at: '2026-10-26T15:00:00Z', local_date: '2026-10-26', type: 'cardio' as const, data: { sport: 'squash', minutes: 40 } }] }
    const p = trainingPlan(data, '2026-10-27')
    expect(p.day).not.toBe('C')
    expect(p.why).toMatch(/Plan said Day C/)
  })
})

describe('tasks', () => {
  const t = (id: string, due: string | null, extra: Partial<Task> = {}): Task => ({ id, title: id, due, created_at: '2026-10-20T12:00:00Z', ...extra })
  it('today shows tasks due today, tomorrow or late; not later or undated', () => {
    const list = [t('late', '2026-10-22'), t('today', '2026-10-24'), t('tmrw', '2026-10-25'), t('later', '2026-10-28'), t('nodate', null)]
    expect(tasksForToday(list, '2026-10-24').map((x) => x.id)).toEqual(['late', 'today', 'tmrw'])
  })
  it('moved to tomorrow hides it today and shows it tomorrow', () => {
    const list = [t('a', '2026-10-25', { plan_on: '2026-10-25' })]
    expect(tasksForToday(list, '2026-10-24')).toHaveLength(0)
    expect(tasksForToday(list, '2026-10-25')).toHaveLength(1)
  })
  it('done tasks leave the list; undated sort last', () => {
    expect(tasksForToday([t('d', '2026-10-24', { done_at: '2026-10-24T15:00:00Z' })], '2026-10-24')).toHaveLength(0)
    expect(sortTasks([t('n', null), t('x', '2026-11-01')]).map((x) => x.id)).toEqual(['x', 'n'])
  })
})

describe('focus categories', () => {
  const blk = (id: string, start: string, end: string, type: 'focus' | 'break' = 'focus') =>
    ({ id, user_id: 'u', local_date: '2026-10-24', block_type: type, kind: 'work', started_at: start, ended_at: end, end_reason: 'stop' }) as const
  const blocks = [
    blk('a', '2026-10-24T14:00:00Z', '2026-10-24T15:00:00Z'),
    blk('b', '2026-10-24T15:00:00Z', '2026-10-24T15:30:00Z', 'break'),
    blk('c', '2026-10-24T15:30:00Z', '2026-10-24T16:00:00Z'),
    blk('d', '2026-10-24T16:00:00Z', '2026-10-24T16:20:00Z'),
  ]
  const settings = { focus_tags: { a: { cat: 'Study', what: 'Physics' }, c: { cat: 'Afflo', what: 'physics' } } }

  it('splits focus minutes by category; breaks and untagged handled', () => {
    expect(byCategory([...blocks], settings).map((c) => [c.name, Math.round(c.min)])).toEqual([['Study', 60], ['Afflo', 30], ['No category', 20]])
  })
  it('groups what you worked on, ignoring case', () => {
    expect(byWhat([...blocks], settings).map((c) => [c.name, Math.round(c.min), c.blocks])).toEqual([['Physics', 90, 2]])
  })
  it('drops empty labels', () => {
    expect(cleanTag({ cat: null, what: '  ', task: null })).toBeNull()
    expect(cleanTag({ cat: 'Farq', what: ' plan ' })).toEqual({ cat: 'Farq', what: 'plan' })
  })
})

describe('life plan', () => {
  const step = (tag: string, due: string | null) => ({ id: tag, tag, text: '', details: '', due })
  const plan = { current: 0, steps: [step('Now', '2026-09-20'), step('Next', '2027-08-31'), step('Later', '2036-03-07')] }

  it('counts days to the step after the current one', () => {
    expect(nextStep(plan)?.tag).toBe('Next')
    expect(daysToNext(plan, '2027-08-01')).toBe(30)
    expect(daysToNext({ ...plan, current: 2 }, '2027-08-01')).toBeNull()
  })
  it('marks steps done / now / next / later', () => {
    expect([0, 1, 2].map((i) => stepState({ ...plan, current: 1 }, i))).toEqual(['done', 'now', 'next'])
  })
  it('timeline runs from the first to the last dated step', () => {
    expect(timelinePct(plan, '2026-09-20')).toBe(0)
    expect(timelinePct(plan, '2040-01-01')).toBe(1)
  })
  it('countdown reads in days, months or years', () => {
    expect(countdownText(10)).toBe('10 days')
    expect(countdownText(300)).toBe('10 months')
    expect(countdownText(-3)).toBe('3 days late')
  })
  it('parses pasted JSON and rejects junk', () => {
    let n = 0
    const p = parsePlan('{"current":9,"steps":[{"tag":"A","text":"نص","due":"2027-08-31"},{"due":"soon"}]}', () => `id${++n}`)
    expect(p.current).toBe(1)
    expect(p.steps[0]).toMatchObject({ tag: 'A', text: 'نص', due: '2027-08-31' })
    expect(p.steps[1]).toMatchObject({ tag: 'Step 2', due: null })
    expect(() => parsePlan('nope', () => 'x')).toThrow('Not valid JSON')
    expect(() => parsePlan('{"steps":[]}', () => 'x')).toThrow('No steps found')
  })
})

describe('life plan board', () => {
  const plan = parsePlan(JSON.stringify({
    road: { stages: [['Masters'], ['A', 'B'], []], note: 'n' },
    steps: [
      { tag: 'Current state', text: 'x', details: 'حافظ 3 اجزاء' },
      { tag: 'Mid-Journey', text: 'y', details: 'حافظ نص القرآن', color: '#123456' },
      { tag: 'Final Target', text: 'z', details: 'حافظ القرآن كاملا' },
    ],
  }), () => 'id')
  it('keeps the road and custom colours', () => {
    expect(plan.road).toEqual({ stages: [['Masters'], ['A', 'B']], note: 'n', aside: undefined })
    expect(stepColor(plan.steps[1], 1)).toBe('#123456')
    expect(stepColor(plan.steps[2], 2)).toBe('#9747ff')
  })
  it('reads the Quran juz goals from the steps', () => {
    expect(quranTrack(plan).map((x) => x.juz)).toEqual([3, 15, 30])
  })
})

describe('daily song card', () => {
  const card = (fr: string) => ({ fr, en: fr, words: [] })
  const songs = [{ id: 'a', title: 'A', artist: 'x', cards: [card('one'), card('two')] }, { id: 'b', title: 'B', artist: 'y', cards: [card('three')] }]
  it('loops through every card in order and wraps', () => {
    expect(nextCard(null, songs)?.key).toBe('a:one')
    expect(nextCard('a:two', songs)?.key).toBe('b:three')
    expect(nextCard('b:three', songs)?.key).toBe('a:one')
  })
  it('keeps today’s card for the day, moves on the next day, and picks up new cards', () => {
    const d1 = dailyToday(undefined, '2026-10-27', songs)!
    expect(d1).toEqual({ day: '2026-10-27', key: 'a:one', status: 'pending' })
    const read = { ...d1, status: 'read' as const }
    expect(dailyToday(read, '2026-10-27', songs)).toBe(read)
    expect(dailyToday(read, '2026-10-28', songs)?.key).toBe('a:two')
    const more = [{ ...songs[0], cards: [...songs[0].cards, card('new')] }, songs[1]]
    expect(dailyToday({ ...read, key: 'a:two' }, '2026-10-29', more)?.key).toBe('a:new')
  })
})

describe('typed focus times', () => {
  it('turns a typed Cairo time into the right instant, on both sides of daylight saving', () => {
    expect(zonedIso('2026-10-27', '09:30')).toBe('2026-10-27T06:30:00.000Z') // EEST, UTC+3
    expect(zonedIso('2026-11-02', '09:30')).toBe('2026-11-02T07:30:00.000Z') // EET, UTC+2
    expect(hhmm(zonedIso('2026-11-01', '23:05'))).toBe('23:05')
  })
  it('an end before the start runs past midnight, and still counts toward that day', () => {
    const s = typedSpan('2026-10-27', '23:30', '00:45')
    expect(s.ended_at).toBe('2026-10-27T21:45:00.000Z')
    expect(localDate(s.ended_at)).toBe('2026-10-27')
    expect((Date.parse(s.ended_at) - Date.parse(s.started_at)) / 60000).toBe(75)
    const d = typedSpan('2026-10-27', '10:00', '11:20')
    expect((Date.parse(d.ended_at) - Date.parse(d.started_at)) / 60000).toBe(80)
  })
})

describe('the day runs 6 am → 6 am (Cairo)', () => {
  it('after midnight still counts toward the day before', () => {
    expect(localDate('2026-10-27T21:00:00Z')).toBe('2026-10-27') // 00:00 on the 28th (EEST)
    expect(localDate('2026-10-28T02:59:00Z')).toBe('2026-10-27') // 05:59
    expect(localDate('2026-10-28T03:00:00Z')).toBe('2026-10-28') // 06:00
    expect(localDate('2026-10-27T20:59:00Z')).toBe('2026-10-27') // 23:59
  })
  it('holds on the night the clocks go back', () => {
    expect(localDate('2026-10-30T03:59:00Z')).toBe('2026-10-29') // 05:59 EET
    expect(localDate('2026-10-30T04:00:00Z')).toBe('2026-10-30') // 06:00 EET
  })
  it('typed times after midnight land on that night', () => {
    expect(dayTimeIso('2026-10-27', '00:30')).toBe('2026-10-27T21:30:00.000Z')
    expect(dayTimeIso('2026-10-27', '09:00')).toBe('2026-10-27T06:00:00.000Z')
    const late = typedSpan('2026-10-27', '00:10', '01:00')
    expect([late.started_at, late.ended_at]).toEqual(['2026-10-27T21:10:00.000Z', '2026-10-27T22:00:00.000Z'])
  })
})

describe('time zone and day start can be switched', () => {
  afterEach(() => setTimeConfig())
  it('Toronto with a 4 am start behaves like the original app day', () => {
    setTimeConfig('America/Toronto', 4)
    expect(localDate('2026-10-28T07:59:00Z')).toBe('2026-10-27') // 03:59 EDT
    expect(localDate('2026-10-28T08:00:00Z')).toBe('2026-10-28') // 04:00 EDT
    expect(zonedIso('2026-10-27', '09:30')).toBe('2026-10-27T13:30:00.000Z')
    expect(dayTimeIso('2026-10-27', '00:30')).toBe('2026-10-28T04:30:00.000Z')
  })
  it('Cairo with a 7 am start moves the rollover', () => {
    setTimeConfig('Africa/Cairo', 7)
    expect(localDate('2026-12-02T04:30:00Z')).toBe('2026-12-01') // 06:30
    expect(localDate('2026-12-02T05:00:00Z')).toBe('2026-12-02') // 07:00
  })
  it('unknown values fall back to Cairo at 6 am', () => {
    setTimeConfig('Mars/Olympus', 99)
    expect(localDate('2026-12-02T03:59:00Z')).toBe('2026-12-01')
    expect(localDate('2026-12-02T04:00:00Z')).toBe('2026-12-02')
  })
})

describe('Quran daily check-in', () => {
  const base = (): Data => ({ appState: null, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
  const q = (d: string, amount: string, id = `${d}-${amount}`) => ({ id, user_id: 'u', logged_at: `${d}T15:00:00Z`, local_date: d, type: 'quran' as const, data: { amount } })
  const oldJuz = { id: 'old', user_id: 'u', logged_at: '2026-10-27T15:00:00Z', local_date: '2026-10-27', type: 'quran' as const, data: { juz: 30, mode: 'revise' } }
  it('any entry makes the day done; old juz logs do not count', () => {
    const data = { ...base(), logs: [oldJuz] }
    expect(dayPlan(data, '2026-10-27').find((i) => i.key === 'quran')).toMatchObject({ done: false })
    expect(dayPlan(data, '2026-10-27').find((i) => i.key === 'quran')!.optional).toBeFalsy()
    const done = { ...base(), logs: [q('2026-10-27', 'half_video')] }
    expect(dayPlan(done, '2026-10-27').find((i) => i.key === 'quran')).toMatchObject({ done: true, sub: '✓ Half YouTube video' })
  })
  it('counts the streak and days done', () => {
    const logs = [q('2026-10-25', 'page'), q('2026-10-26', 'video'), q('2026-10-27', 'half_page'), q('2026-10-27', 'page'), q('2026-10-22', 'page'), oldJuz]
    expect(quranStreak(logs, '2026-10-27')).toBe(3)
    expect(quranStreak(logs, '2026-10-28')).toBe(3) // today not done yet: the streak still stands
    expect(quranStreak(logs, '2026-10-29')).toBe(0)
    expect(daysDone(logs, 7, '2026-10-27')).toBe(4)
    expect(amountSummary(logs)).toBe('One page ×3, Half page ×1, One YouTube video ×1')
  })
  it('goes into the Claude summaries', () => {
    const data = { ...base(), logs: [q('2026-10-26', 'page'), q('2026-10-27', 'video')] }
    const text = buildText(data, '2026-10-26')
    expect(text).toContain('## Quran daily check-in')
    expect(text).toContain('Done on 2/7 days: One page ×1, One YouTube video ×1.')
    expect(buildMonthText(data, '2026-10-28')).toContain('| 2/7 |')
  })
})

describe('Sunday plan read (reset day)', () => {
  const base = (reads?: string[]): Data => ({ appState: { settings: { plan_reads: reads } } as any, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
  it('shows on Sundays only', () => {
    expect(dayPlan(base(), '2026-11-01').find((i) => i.key === 'plan_read')).toMatchObject({ done: false, action: { kind: 'life' } })
    expect(dayPlan(base(), '2026-10-31').find((i) => i.key === 'plan_read')).toBeUndefined()
    expect(dayPlan(base(['2026-11-01']), '2026-11-01').find((i) => i.key === 'plan_read')).toMatchObject({ done: true })
  })
  it('reports done, missed or not yet per week', () => {
    expect(planReadStatus(['2026-10-25'], '2026-10-19', '2026-10-28')).toBe('done')
    expect(planReadStatus(['2026-10-24'], '2026-10-19', '2026-10-28')).toBe('missed')
    expect(planReadStatus([], '2026-10-26', '2026-10-28')).toBe('not yet')
    expect(buildText(base(['2026-10-25']), '2026-10-19')).toContain('Sunday "Read my full plan": done.')
  })
})

describe('next week from last week', () => {
  const base = (): Data => ({ appState: null, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
  const wo = (d: string, day: 'A' | 'B' | 'C' | 'D'): Workout => ({ id: d + day, user_id: 'u', local_date: d, day_code: day, started_at: `${d}T21:00:00Z`, ended_at: `${d}T22:30:00Z`, skill_key: null, skill_done: false, skill_minutes: null, ended_early: false })
  it('legs on Sunday: legs wait until Friday, rest between A and B', () => {
    const data = { ...base(), workouts: [wo('2026-10-26', 'A'), wo('2026-10-27', 'B'), wo('2026-11-01', 'C')] }
    const p = generateWeekPlan(data, '2026-11-02')
    expect(p.days.map((s) => (s.kind === 'gym' ? s.day : s.kind))).toEqual(['A', 'rest', 'B', 'rest', 'C', 'D', 'swim'])
    expect(p.why.join(' ')).toContain('Not trained last week: Day D.')
  })
  it('otherwise the usual week', () => {
    const p = generateWeekPlan({ ...base(), workouts: [wo('2026-10-26', 'A'), wo('2026-10-27', 'C')] }, '2026-11-02')
    expect(p.days.map((s) => (s.kind === 'gym' ? s.day : s.kind))).toEqual(['A', 'C', 'rest', 'B', 'rest', 'D', 'swim'])
  })
  it('the summary lists what each day will ask for', () => {
    const data = { ...base(), targets: { incline_curl: { user_id: 'u', exercise_key: 'incline_curl', weight_lb: 20, reps: 11, last_feel: 'good', times_done: 3, calibrated: true } as any } }
    const lines = targetLines(data).join('\n')
    expect(lines).toContain('Incline curl 3×9 kg × 11 (last: good)')
    expect(lines).toContain('Day C')
  })
})

describe('task priorities', () => {
  it('reads a [P1] tag off the front of a title', () => {
    expect(splitPriority('[P1] Apply: Roblox PM intern (closes Fri 30 Oct, 5 pm PT)')).toEqual({ title: 'Apply: Roblox PM intern (closes Fri 30 Oct, 5 pm PT)', priority: 1 })
    expect(splitPriority('[p3]Check alerts')).toEqual({ title: 'Check alerts', priority: 3 })
    expect(splitPriority('Buy milk', 2)).toEqual({ title: 'Buy milk', priority: 2 })
    expect(splitPriority('Read [P1] notes')).toEqual({ title: 'Read [P1] notes', priority: null })
  })
  it('sorts by priority, then deadline', () => {
    const t = (id: string, due: string | null, priority?: 1 | 2 | 3): Task => ({ id, title: id, due, priority, created_at: '2026-10-20T12:00:00Z' })
    const out = sortTasks([t('none-soon', '2026-10-28'), t('p2', '2026-10-29', 2), t('p1-late', '2026-11-08', 1), t('p1-soon', '2026-10-30', 1)])
    expect(out.map((x) => x.id)).toEqual(['p1-soon', 'p1-late', 'p2', 'none-soon'])
  })
})

describe('settings saves merge instead of overwriting', () => {
  const task = (id: string, title = id) => ({ id, title, due: null, created_at: '2026-10-29T12:00:00Z' })
  const save = (server: any, before: any, after: any) => mergeSettings(server, diffSettings(before, after)!)

  it('sends only the keys that changed', () => {
    expect(diffSettings({ a: 1, b: [1] }, { a: 1, b: [1] })).toBeNull()
    expect(diffSettings({ a: 1, gone: 2 }, { a: 3, added: 4 })).toEqual({ base: { a: 1, gone: 2 }, next: { a: 3, added: 4 } })
  })
  it('two quick task adds both survive, even if the second was made on an older copy', () => {
    const s0 = { tasks: [task('a')], protein_g: 125 }
    const s1 = save(s0, s0, { ...s0, tasks: [task('a'), task('b')] })
    // the screen reloaded the old copy (no "b") before the next add
    const s2 = save(s1, s0, { ...s0, tasks: [task('a'), task('c')] })
    expect(s2.tasks.map((t: any) => t.id)).toEqual(['a', 'b', 'c'])
  })
  it('a stale device does not undo edits or deletes made elsewhere', () => {
    const old = { tasks: [task('a'), task('b')], song_daily: { day: '2026-10-28' } }
    const server = { tasks: [task('a', 'A renamed')], song_daily: { day: '2026-10-28' }, plan_reads: ['2026-10-24'] }
    const out = save(server, old, { ...old, song_daily: { day: '2026-10-29' } })
    expect(out.tasks).toEqual([task('a', 'A renamed')]) // b stays deleted, rename kept
    expect(out.plan_reads).toEqual(['2026-10-24'])
    expect(out.song_daily).toEqual({ day: '2026-10-29' })
  })
  it('applies this edit’s own deletes and edits', () => {
    const before = { tasks: [task('a'), task('b')] }
    const server = { tasks: [task('a'), task('b'), task('x')] }
    const out = save(server, before, { tasks: [task('a', 'A done')] })
    expect(out.tasks).toEqual([task('a', 'A done'), task('x')])
  })
  it('labels by id merge too', () => {
    const before = { focus_tags: { b1: { cat: 'Study' } } }
    const server = { focus_tags: { b1: { cat: 'Study' }, b2: { cat: 'Farq' } } }
    const out = save(server, before, { focus_tags: { b1: { cat: 'Afflo' }, b3: { cat: 'Planning' } } })
    expect(out.focus_tags).toEqual({ b1: { cat: 'Afflo' }, b2: { cat: 'Farq' }, b3: { cat: 'Planning' } })
  })
})

describe('pomodoro', () => {
  const t0 = Date.parse('2026-11-05T15:00:00Z')
  const min = 60000
  it('a finished round starts the break from when it ended, even if noticed late', () => {
    const w = startWork(freshPomo('2026-11-05'), t0)
    expect(advancePomo(w, t0 + 24 * min).next).toBe(w)
    const r = advancePomo(w, t0 + 26 * min)
    expect(r.workEndedAt).toBe(t0 + 25 * min)
    expect(r.next).toMatchObject({ phase: 'break', done: 1, endsAt: t0 + 30 * min })
  })
  it('never rolls back into focus by itself', () => {
    const r = advancePomo(startWork(freshPomo('2026-11-05'), t0), t0 + 90 * min)
    expect(r).toMatchObject({ workEndedAt: t0 + 25 * min, breakOver: true })
    expect(r.next).toMatchObject({ phase: 'over', endsAt: null, done: 1 })
  })
  it('long break after every 4th finished round; skipped rounds do not count', () => {
    const three = { ...startWork(freshPomo('2026-11-05'), t0), done: POMO_ROUNDS - 1 }
    expect(startBreak(three, t0, true)).toMatchObject({ done: POMO_ROUNDS, total: 15 * min })
    expect(startBreak(three, t0, false)).toMatchObject({ done: POMO_ROUNDS - 1, total: 5 * min })
    expect(startBreak({ ...three, done: 0 }, t0, false).total).toBe(5 * min)
  })
  it('the count starts over on a new day', () => {
    const y = { ...freshPomo('2026-11-04'), done: 3 }
    expect(startWork(y, t0).done).toBe(0)
  })
})

describe('30-day goal', () => {
  const e = (d: string, count = 1): HabitEntry => ({ id: d, user_id: 'u', entry_date: d, count, porn: false, reason: null, created_at: '', updated_at: '' })
  const today = '2026-11-05'
  it('counts yesterday and today from the chosen start', () => {
    expect(goalRun([e('2026-10-20')], '2026-11-04', today)).toMatchObject({ start: '2026-11-04', days: 2, left: 28, weeks: 0, finish: '2026-12-03' })
  })
  it('never counts past a logged time, and logging one starts it over', () => {
    expect(goalRun([e('2026-11-04')], '2026-11-01', today)).toMatchObject({ start: '2026-11-05', days: 1 })
    expect(goalRun([e(today)], '2026-11-01', today)).toMatchObject({ days: 0, left: 30 })
    expect(goalRun([e('2026-11-04', 0)], '2026-11-01', today).days).toBe(5) // a logged 0 is a clean day
  })
  it('congratulates each week once, then at day 30', () => {
    expect([6, 7, 13, 14, 21, 28, 29, 30, 45].map(milestoneOf)).toEqual([0, 7, 7, 14, 21, 28, 28, 30, 30])
    const run = goalRun([], '2026-10-30', today) // day 7
    expect(pendingMilestone(run, undefined)).toBe(7)
    expect(pendingMilestone(run, { start: run.start, m: 7 })).toBeNull()
    expect(pendingMilestone(run, { start: '2026-09-01', m: 28 })).toBe(7) // an old streak's weeks don't count
    expect(pendingMilestone(goalRun([], '2026-11-01', today), undefined)).toBeNull()
  })
  it('says what is left', () => {
    expect([23, 7, 2, 0].map(weeksAndDays)).toEqual(['3 weeks 2 days', '1 week', '2 days', '0 days'])
  })
})

describe('staying on the latest deploy', () => {
  it('finds the code file in a page', () => {
    expect(bundleOf('<script type="module" crossorigin src="/ahmed-os/assets/index-Du_noehp.js"></script>')).toBe('assets/index-Du_noehp.js')
    expect(bundleOf('<html></html>')).toBeNull()
  })
  it('reloads once for a new build, never in a loop', () => {
    expect(shouldReload('assets/index-a.js', 'assets/index-b.js', null)).toBe(true)
    expect(shouldReload('assets/index-a.js', 'assets/index-a.js', null)).toBe(false)
    expect(shouldReload('assets/index-a.js', 'assets/index-b.js', 'assets/index-b.js')).toBe(false)
    expect(shouldReload(null, 'assets/index-b.js', null)).toBe(false)
    expect(shouldReload('assets/index-a.js', null, null)).toBe(false)
  })
})

describe('daily targets', () => {
  const base = (checkins?: string[]): Data => ({ appState: { settings: { month_checkins: checkins } } as any, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
  it('monthly check-in with Claude on the 1st only', () => {
    expect(dayPlan(base(), '2026-12-01').find((i) => i.key === 'month_checkin')).toMatchObject({ done: false, action: { kind: 'monthCheckin' } })
    expect(dayPlan(base(['2026-12-01']), '2026-12-01').find((i) => i.key === 'month_checkin')!.done).toBe(true)
    expect(dayPlan(base(), '2026-12-02').find((i) => i.key === 'month_checkin')).toBeUndefined()
  })
  it('no separate stretches item: they are inside the gym session', () => {
    expect(dayPlan(base(), '2026-11-09').find((i) => i.key === 'routine')).toBeUndefined()
  })
})

describe('companies tracker', () => {
  const co = (id: string, extra: Partial<Company> = {}): Company => ({ id, name: id, created_at: '2026-11-16T12:00:00Z', ...extra })
  it('shows steps due today or late, oldest first', () => {
    const cs = [co('a', { next: 'x', next_on: '2026-11-17' }), co('b', { next: 'y', next_on: '2026-11-16' }), co('c', { next: 'z', next_on: '2026-11-10' }), co('d', { next_on: '2026-11-01' })]
    expect(dueSteps(cs, '2026-11-16').map((c) => c.id)).toEqual(['c', 'b'])
  })
  it('apply-to-first order: closest deadline, then no deadline, then passed, then done', () => {
    const today = '2026-11-16'
    const cs = [co('done', { job: { status: 'applied', deadline: '2026-11-17' } }), co('nodl', { job: { status: 'to_apply' } }), co('passed', { job: { status: 'to_apply', deadline: '2026-11-01' } }),
      co('later', { job: { status: 'to_apply', deadline: '2026-12-01' } }), co('soon', { job: { status: 'to_apply', deadline: '2026-11-20' } }), co('mitacs', { mitacs: { status: 'to_contact' } })]
    expect(sortCompanies(cs, today).map((c) => c.id)).toEqual(['soon', 'later', 'nodl', 'passed', 'done', 'mitacs'])
  })
  it('groups industries by how they felt, strongest pull first', () => {
    const cs = [co('t', { industry: 'Automotive', pull: 'pulled' }), co('m', { industry: 'automotive', pull: 'pulled' }), co('b', { industry: 'Banking', pull: 'pushed' }), co('x')]
    const g = byIndustry(cs)
    expect(g.map((x) => [x.industry, x.companies.length, x.pulled, x.pushed])).toEqual([['Automotive', 2, 2, 0], ['Banking', 1, 0, 1], ['No industry yet', 1, 0, 0]])
  })
})

describe('APM List jobs added automatically', () => {
  const job = (id: string, company: string, title = 'PM Intern', posted = '2026-11-10'): ApmJob => ({ id, company, title, url: `u/${id}`, locations: ['Toronto, ON'], posted, closes: '2026-12-01', first_seen: posted })
  const co = (extra: Partial<Company>): Company => ({ id: 'x', name: 'X', created_at: '', ...extra })
  it('skips jobs already tracked, deleted, added by hand, or duplicated', () => {
    const jobs = [job('a', 'Adobe'), job('b', 'Microsoft'), job('c', 'Salesforce'), job('c2', 'Salesforce'), job('d', 'Tesla'), job('e', 'Stripe')]
    const companies = [co({ name: 'Microsoft' }), co({ name: 'Tesla', apm_id: 'd', job: { status: 'to_apply', role: 'PM Intern' } })]
    expect(jobsToAdd(jobs, companies, ['e']).map((j) => j.id)).toEqual(['a', 'c'])
  })
  it('a job posted today is P1 with Apply today; older ones get no step', () => {
    const today = '2026-11-16'
    expect(companyFromJob(job('t', 'Adobe', 'PM Intern', today), 'id', '', today)).toMatchObject({ priority: 1, next: 'Apply', next_on: today, posted: today, apm_id: 't', job: { status: 'to_apply', link: 'u/t' } })
    expect(companyFromJob(job('o', 'Adobe'), 'id', '', today)).toMatchObject({ priority: null, next: null, next_on: null })
  })
})

describe('companies: closed postings go last', () => {
  it('a to-apply company whose deadline passed sorts after open ones', () => {
    const co = (id: string, deadline: string): Company => ({ id, name: id, created_at: '', job: { status: 'to_apply', deadline } })
    expect(sortCompanies([co('gone', '2026-10-01'), co('open', '2026-12-01')], '2026-11-16').map((c) => c.id)).toEqual(['open', 'gone'])
  })
})

describe('companies: Canadian office and dead ends', () => {
  const today = '2026-11-16'
  const co = (name: string, extra: Partial<Company> = {}): Company => ({ id: name, name, created_at: '', ...extra })
  it('knows which companies have a Canadian office', () => {
    expect(['Microsoft', 'Procter & Gamble', 'Jane Street', 'Appian'].map(canadaOfficeOf)).toEqual(['yes', 'yes', 'no', 'unsure'])
  })
  it('removes only companies with no Canadian office and no open internship, never applied ones', () => {
    expect(isDeadEnd(co('Jane Street', { job: { status: 'to_apply', deadline: '2026-11-15' } }), today)).toBe(true)
    expect(isDeadEnd(co('Jane Street', { job: { status: 'to_apply', deadline: '2026-12-01' } }), today)).toBe(false)
    expect(isDeadEnd(co('Roblox', { job: { status: 'applied', deadline: '2026-10-30' } }), today)).toBe(false)
    expect(isDeadEnd(co('Roblox'), today)).toBe(true)
    expect(isDeadEnd(co('Appian', { job: { status: 'to_apply', deadline: '2026-10-01' } }), today)).toBe(false)
    expect(isDeadEnd(co('Microsoft', { job: { status: 'to_apply', deadline: '2026-10-01' } }), today)).toBe(false)
    expect(isDeadEnd(co('Appian', { canada_office: 'no', job: { status: 'no' } }), today)).toBe(true)
  })
})

describe('Monday car-company LinkedIn round', () => {
  const base = (days?: string[]): Data => ({ appState: { settings: { car_connect_days: days, companies: [{ id: 'p', name: 'Porsche', industry: 'Racing & exotic cars', created_at: '' }, { id: 'g', name: 'GM', industry: 'Automotive', created_at: '' }, { id: 'a', name: 'Adobe', created_at: '' }] } } as any, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
  it('due Monday, carries over day by day until done that week', () => {
    expect(dayPlan(base(), '2026-11-23').find((i) => i.key === 'car_connect')).toMatchObject({ done: false, sub: 'Every Monday · 1 companies', action: { kind: 'sheet', sheet: 'carConnect' } })
    expect(dayPlan(base(), '2026-11-24').find((i) => i.key === 'car_connect')).toMatchObject({ done: false, sub: 'Missed Monday · 1 companies' })
    expect(dayPlan(base(['2026-11-24']), '2026-11-24').find((i) => i.key === 'car_connect')!.done).toBe(true)
    expect(dayPlan(base(['2026-11-24']), '2026-11-25').find((i) => i.key === 'car_connect')).toBeUndefined()
    expect(dayPlan(base(['2026-11-23']), '2026-11-23').find((i) => i.key === 'car_connect')!.done).toBe(true)
    expect(dayPlan(base(['2026-11-23']), '2026-11-30').find((i) => i.key === 'car_connect')!.done).toBe(false)
  })
})

describe('French words of the day', () => {
  const W = (n: number) => Array.from({ length: n }, (_, k) => ({ id: `w${k}`, fr: `f${k}`, en: `e${k}`, added: '' }))
  it('picks 5 in order and continues after the last one, wrapping', () => {
    expect(pickWords(W(7))).toEqual(['w0', 'w1', 'w2', 'w3', 'w4'])
    expect(pickWords(W(7), ['w0', 'w1', 'w2', 'w3', 'w4'])).toEqual(['w5', 'w6', 'w0', 'w1', 'w2'])
    expect(pickWords(W(2))).toEqual(['w0', 'w1'])
  })
  it('keeps the same set all day, tops it up when words are added, new set next day', () => {
    const d1 = todayWords(undefined, W(2), '2026-11-22')!
    expect(d1.ids).toEqual(['w0', 'w1'])
    expect(todayWords(d1, W(4), '2026-11-22')!.ids).toEqual(['w0', 'w1', 'w2', 'w3'])
    expect(todayWords({ ...d1, done: true }, W(4), '2026-11-22')!.ids).toEqual(['w0', 'w1'])
    expect(todayWords({ ...d1, done: true }, W(4), '2026-11-23')).toEqual({ day: '2026-11-23', ids: ['w2', 'w3', 'w0', 'w1'], done: false })
    expect(todayWords(undefined, [], '2026-11-22')).toBeNull()
  })
  it('plan shows words and the Quran revision page, done once read', () => {
    const base = (s: any): Data => ({ appState: { settings: s } as any, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
    const s = { vocab: W(3), quran_revision: { page: 4, surah: 2, juz: 1, since: '2026-11-22' } }
    const p = dayPlan(base(s), '2026-11-22')
    expect(p.find((i) => i.key === 'quran_revision')).toMatchObject({ sub: 'Page 4 · Al-Baqarah · Juz 1', done: false })
    expect(p.find((i) => i.key === 'french_words')).toMatchObject({ done: false, sub: '3 words · 3 saved' })
    const p2 = dayPlan(base({ ...s, quran_revision_days: ['2026-11-22'], vocab_daily: { day: '2026-11-22', ids: ['w0', 'w1', 'w2'], done: true } }), '2026-11-22')
    expect(p2.find((i) => i.key === 'quran_revision')!.done).toBe(true)
    expect(p2.find((i) => i.key === 'french_words')!.done).toBe(true)
    expect(dayPlan(base({}), '2026-11-22').find((i) => i.key === 'french_words' || i.key === 'quran_revision')).toBeUndefined()
  })
})

describe('kg dumbbells', () => {
  it('moves old lb targets to real 2.5 kg dumbbells', () => {
    expect(dumbbellKg(40)).toBe(17.5)
    expect(dumbbellKg(45)).toBe(20)
    expect(dumbbellKg(60)).toBe(27.5)
    expect(dumbbellKg(25, true)).toBe(10)
    expect(dumbbellKg(5)).toBe(2.5)
    expect(fmtW(fromKg(17.5))).toBe('17.5 KG')
    expect(fmtW(stepW(fromKg(17.5), 5, 1))).toBe('20 KG')
    expect(fmtW(stepW(fromKg(5), 2.5, 1))).toBe('7.5 KG')
  })
})

describe('Egypt trip (away mode)', () => {
  const base = (): Data => ({ appState: null, targets: {}, quran: [], logs: [], focus: [], workouts: [], sets: [], habits: [], reviews: [] })
  const wo = (d: string, day: 'A' | 'B' | 'C' | 'D') => ({ id: d + day, user_id: 'u', local_date: d, day_code: day, started_at: `${d}T15:00:00Z`, ended_at: `${d}T16:00:00Z` }) as any
  it('is on from 13 Dec to 15 Jan only', () => {
    expect(isAway(base(), '2026-12-12')).toBe(false)
    expect(isAway(base(), '2026-12-13')).toBe(true)
    expect(isAway(base(), '2027-01-15')).toBe(true)
    expect(isAway(base(), '2027-01-16')).toBe(false)
  })
  it('the next session follows the order A → C → B → D from the last one, any day', () => {
    expect(trainingPlan(base(), '2026-12-14')).toMatchObject({ state: 'go', day: 'A' })
    expect(trainingPlan({ ...base(), workouts: [wo('2026-12-14', 'A')] }, '2026-12-18')).toMatchObject({ state: 'go', day: 'C' })
    expect(trainingPlan({ ...base(), workouts: [wo('2026-12-14', 'A'), wo('2026-12-18', 'C')] }, '2026-12-19')).toMatchObject({ state: 'go', day: 'B' })
    expect(trainingPlan({ ...base(), workouts: [wo('2026-12-14', 'B'), wo('2026-12-20', 'D')] }, '2026-12-24').day).toBe('A')
  })
  it('several days in a row is allowed, with a note to keep reps in reserve', () => {
    const data = { ...base(), workouts: [wo('2026-12-14', 'A'), wo('2026-12-15', 'C'), wo('2026-12-16', 'B')] }
    const p = trainingPlan(data, '2026-12-17')
    expect(p).toMatchObject({ state: 'go', day: 'D' })
    expect(p.why).toMatch(/4 in a row/)
  })
  it('no protein check-in and no swim while away; both come back after', () => {
    expect(dayPlan(base(), '2026-12-20').find((i) => i.key === 'protein')).toBeUndefined()
    expect(dayPlan(base(), '2027-01-17').find((i) => i.key === 'protein')).toBeDefined()
  })
})
