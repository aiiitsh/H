import { useEffect, useState } from 'react'

// One page of the Madani mushaf (604 pages), Uthmani text from the Al-Quran Cloud API
// (https://alquran.cloud/api: GET /v1/page/{page}/quran-uthmani). Pages are cached on the device so they open offline.
export interface PageAyah { text: string; numberInSurah: number; juz: number; surah: { number: number; name: string } }
export interface QuranPageData { page: number; ayahs: PageAyah[] }

const KEY = (p: number) => `quran-page-v1-${p}`
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const arNum = (n: number) => String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)])

function cached(page: number): QuranPageData | null {
  try { const s = localStorage.getItem(KEY(page)); return s ? JSON.parse(s) : null } catch { return null }
}

export async function loadQuranPage(page: number): Promise<QuranPageData> {
  const c = cached(page)
  if (c) return c
  const res = await fetch(`https://api.alquran.cloud/v1/page/${page}/quran-uthmani`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = await res.json()
  const data: QuranPageData = {
    page,
    ayahs: json.data.ayahs.map((a: any) => ({ text: a.text, numberInSurah: a.numberInSurah, juz: a.juz, surah: { number: a.surah.number, name: a.surah.name } })),
  }
  try { localStorage.setItem(KEY(page), JSON.stringify(data)) } catch { /* storage full or blocked: still show it */ }
  return data
}

/** Ayah 1 of every surah except Al-Fatiha carries the basmala in front; in the mushaf it sits on its own line. */
function splitBasmala(a: PageAyah): [string | null, string] {
  if (a.numberInSurah !== 1 || a.surah.number === 1 || a.surah.number === 9) return [null, a.text]
  const words = a.text.split(' ')
  return words[0].startsWith('بِسْمِ') && words.length > 4 ? [words.slice(0, 4).join(' '), words.slice(4).join(' ')] : [null, a.text]
}

/** The page as it reads in a mushaf: surah banners, basmala, ayah markers, page number. */
export function QuranPage({ page, onLoaded }: { page: number; onLoaded?: (d: QuranPageData) => void }) {
  const [data, setData] = useState<QuranPageData | null>(() => cached(page))
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    setErr(null)
    setData(cached(page))
    loadQuranPage(page).then((d) => { if (live) { setData(d); onLoaded?.(d) } }).catch(() => live && setErr('Could not load this page. Check the connection and try again.'))
    return () => { live = false }
  }, [page]) // eslint-disable-line react-hooks/exhaustive-deps

  if (err && !data) return <div className="empty">{err}</div>
  if (!data) return <div className="empty">Loading page {page}…</div>
  const first = data.ayahs[0]
  return (
    <div className="mushaf" dir="rtl" lang="ar">
      <div className="mushaf-head">
        <span>{first?.surah.name}</span>
        <span>الجزء {arNum(first?.juz ?? 0)}</span>
      </div>
      <div className="mushaf-body">
        {data.ayahs.map((a, k) => {
          const [basmala, text] = splitBasmala(a)
          const start = a.numberInSurah === 1
          return (
            <span key={k}>
              {start && <span className="mushaf-surah">{a.surah.name}</span>}
              {basmala && <span className="mushaf-basmala">{basmala}</span>}
              {text} <span className="mushaf-num">﴿{arNum(a.numberInSurah)}﴾</span>{' '}
            </span>
          )
        })}
      </div>
      <div className="mushaf-foot">{arNum(page)}</div>
    </div>
  )
}
