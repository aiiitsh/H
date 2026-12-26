import { patchSettings } from '../lib/actions'
import { itqanPending, quoteFor } from '../lib/itqan'
import { localDate } from '../lib/time'
import { useStore } from '../lib/store'
import { Label, Sheet } from './ui'

/** True until today's Itqan card has been closed. Every other pop-up waits for this. */
export const useItqanPending = () => useStore((s) => itqanPending(s.appState?.settings))

/** First thing on the first open of the day, before the streak card, the French line and the rest. */
export function ItqanQuote() {
  const pending = useItqanPending()
  if (!pending) return null
  const day = localDate()
  const q = quoteFor(day)
  const seen = () => patchSettings({ itqan_day: day })
  return (
    <Sheet open onClose={seen} title="Itqan · إتقان">
      <div className="stack" style={{ gap: 18, alignItems: 'center', textAlign: 'center' }}>
        <p dir="rtl" lang="ar" style={{ fontSize: 26, lineHeight: 1.9, margin: 0, fontFamily: '"Noto Naskh Arabic","Geeza Pro","Traditional Arabic",serif' }}>{q.ar}</p>
        <p style={{ margin: 0, lineHeight: 1.5 }}>{q.en}</p>
        {q.src && <Label>{q.src}</Label>}
        <p className="small muted" style={{ margin: 0 }}>Focus. One step at a time. Your Quran, your prayer, your three hours: finish each with itqan.</p>
        <button className="btn btn-filled btn-big btn-caps btn-block" onClick={seen}>Bismillah</button>
      </div>
    </Sheet>
  )
}
