// Offline start: keep a copy of the loaded data on the phone (IndexedDB) so the app opens and works
// with no internet. Writes made offline already wait in queue.ts and are sent when the phone is back online.
import { get, useStore, type Data } from './store'
import { supabase } from './supabase'

const DB = 'ahmed-os-cache'
const STORE = 'snap'
const KEYS: (keyof Data)[] = ['appState', 'targets', 'quran', 'logs', 'focus', 'workouts', 'sets', 'habits', 'reviews']

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function readSnapshot(userId: string): Promise<Data | null> {
  try {
    const db = await openDb()
    return await new Promise((resolve) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(userId)
      req.onsuccess = () => resolve((req.result as Data) ?? null)
      req.onerror = () => resolve(null)
    })
  } catch { return null }
}

async function writeSnapshot(userId: string, data: Data) {
  try {
    const db = await openDb()
    db.transaction(STORE, 'readwrite').objectStore(STORE).put(data, userId)
  } catch { /* storage full or blocked: the app still works online */ }
}

let started = false
/** Save the data (debounced) every time it changes, once it has loaded. */
export function startSnapshots() {
  if (started) return
  started = true
  let t: number | undefined
  useStore.subscribe((s) => {
    if (!s.loaded || !s.appState || !s.userId) return
    window.clearTimeout(t)
    t = window.setTimeout(() => {
      const cur = get()
      if (!cur.loaded || !cur.appState || !cur.userId) return
      void writeSnapshot(cur.userId, Object.fromEntries(KEYS.map((k) => [k, cur[k]])) as unknown as Data)
    }, 1500)
  })
}

/**
 * The signed-in user saved on the phone, even when the login can't be refreshed (offline for more than
 * an hour: Supabase then reports no session, but signing out is the only thing that deletes this).
 */
export function storedUser(): { id: string; email: string | null } | null {
  try {
    const key = (supabase.auth as any).storageKey as string | undefined
    const raw = key ? localStorage.getItem(key) : null
    const s = raw ? JSON.parse(raw) : null
    const u = s?.user ?? s?.currentSession?.user
    return s?.refresh_token && u?.id ? { id: u.id, email: u.email ?? null } : null
  } catch { return null }
}
