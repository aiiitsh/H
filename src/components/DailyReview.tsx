import { useState } from 'react'
import { useStore } from '../lib/store'
import { localDate } from '../lib/time'
import { todayWords, revisionLabel } from '../lib/vocab'
import { addWord, deleteWord, markRevisionRead, markWordsDone, setQuranRevision } from '../lib/actions'
import { QuranPage, type QuranPageData } from './QuranPage'
import { Label } from './ui'

/** Today's 5 French words, all on one card. */
export function WordsCard({ onDone }: { onDone?: () => void }) {
  const words = useStore((s) => s.appState?.settings?.vocab) ?? []
  const saved = useStore((s) => s.appState?.settings?.vocab_daily)
  const t = todayWords(saved, words, localDate())
  if (!t) return <div className="empty">No words yet. Add them in Learn → My French words.</div>
  const list = t.ids.map((id) => words.find((w) => w.id === id)).filter((w) => !!w)
  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="flash-lesson">
        <Label>Words of the day</Label>
        <div className="flash-words">
          {list.map((w) => (
            <div key={w.id} className="li"><span className="flash-word">{w.fr}</span><span className="small grow">{w.en}</span></div>
          ))}
        </div>
      </div>
      {t.done ? <div className="small muted" style={{ textAlign: 'center' }}>✓ Revised today</div>
        : <button className="btn btn-big btn-filled" onClick={() => { markWordsDone(t); onDone?.() }}>Revised</button>}
    </div>
  )
}

/** This week's Quran revision page, shown as a real mushaf page. Next / Previous move the revision page straight away. */
export function RevisionCard({ onDone }: { onDone?: () => void }) {
  const r = useStore((s) => s.appState?.settings?.quran_revision)
  const read = useStore((s) => s.appState?.settings?.quran_revision_days)?.includes(localDate())
  const page = r?.page ?? 1
  // keep the surah and juz in the label in step with the page actually shown
  const sync = (d: QuranPageData) => {
    const a = d.ayahs[0]
    if (a && d.page === page && (r?.surah !== a.surah.number || r?.juz !== a.juz)) setQuranRevision({ page, surah: a.surah.number, juz: a.juz }, r?.since)
  }
  const go = (p: number) => setQuranRevision({ page: Math.max(1, Math.min(604, p)), surah: null, juz: null })
  return (
    <div className="stack" style={{ gap: 12 }}>
      <Label>Revise this week · {r ? revisionLabel(r) : `Page ${page}`}</Label>
      <QuranPage page={page} onLoaded={sync} />
      {read ? <div className="small muted" style={{ textAlign: 'center' }}>✓ Read today</div>
        : <button className="btn btn-big btn-filled" onClick={() => { if (!r) go(page); markRevisionRead(); onDone?.() }}>Read</button>}
      <div className="grid2">
        <button className="btn" onClick={() => go(page - 1)} disabled={page <= 1}>← Previous page</button>
        <button className="btn" onClick={() => go(page + 1)} disabled={page >= 604}>Next page →</button>
      </div>
    </div>
  )
}

/** Learn screen: add French words with their English meaning; the list, newest first. */
export function MyWords() {
  const words = useStore((s) => s.appState?.settings?.vocab) ?? []
  const [fr, setFr] = useState('')
  const [en, setEn] = useState('')
  const add = () => {
    if (!fr.trim() || !en.trim()) return
    addWord(fr, en)
    setFr(''); setEn('')
  }
  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="row between"><Label>My French words</Label><span className="label">{words.length}</span></div>
      <form className="row" style={{ gap: 8 }} onSubmit={(e) => { e.preventDefault(); add() }}>
        <input className="field grow" value={fr} placeholder="Français" lang="fr" onChange={(e) => setFr(e.target.value)} style={{ minWidth: 0 }} />
        <input className="field grow" value={en} placeholder="English" onChange={(e) => setEn(e.target.value)} style={{ minWidth: 0 }} />
        <button className="btn btn-filled" type="submit" disabled={!fr.trim() || !en.trim()}>Add</button>
      </form>
      {words.length > 0 && (
        <div className="list">
          {[...words].reverse().map((w) => (
            <div key={w.id} className="li" style={{ gap: 8 }}>
              <span className="flash-word">{w.fr}</span><span className="small grow">{w.en}</span>
              <button className="chip sm" onClick={() => deleteWord(w.id)} aria-label={`Delete ${w.fr}`}>✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
