import { describe, expect, it, vi } from 'vitest'

// A fake Supabase that answers each table after a different delay, and records when calls start and end.
const events: string[] = []
const sent: any[] = []
const delay: Record<string, number> = { workouts: 60, workout_sets: 0 }
vi.mock('./supabase', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: {} } }) },
    from: (table: string) => ({
      upsert: async (values: any) => {
        if (table === 'habit_entries') {
          if ('porn' in values) return { error: { code: 'PGRST204', message: "Could not find the 'porn' column of 'habit_entries' in the schema cache" } }
          sent.push(values)
          return { error: null }
        }
        events.push(`start ${table}`)
        await new Promise((r) => setTimeout(r, delay[table] ?? 0))
        events.push(`end ${table}`)
        return { error: null }
      },
    }),
  },
}))
vi.mock('./demo', () => ({ demoMode: false }))

describe('write queue', () => {
  it('sends writes one at a time, in order: sets never reach the database before their workout', async () => {
    const { write } = await import('./queue')
    const a = write({ kind: 'upsert', table: 'workouts', values: { id: 'w' } })
    const b = write({ kind: 'upsert', table: 'workout_sets', values: [{ id: 's', workout_id: 'w' }] })
    await Promise.all([a, b])
    expect(events).toEqual(['start workouts', 'end workouts', 'start workout_sets', 'end workout_sets'])
  })

  it('a column missing in the database does not lose the streak entry', async () => {
    const { write } = await import('./queue')
    await write({ kind: 'upsert', table: 'habit_entries', values: { id: 'h', count: 1, porn: false } })
    expect(sent).toEqual([{ id: 'h', count: 1 }])
  })

  it('keeps a save for later when the login expired', async () => {
    const { isNetworkError } = await import('./queue')
    expect(isNetworkError({ code: 'PGRST301', message: 'JWT expired' })).toBe(true)
    expect(isNetworkError({ code: '23514', message: 'violates check constraint' })).toBe(false)
  })
})
