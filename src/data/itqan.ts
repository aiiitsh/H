// Itqan (إتقان): doing a thing slowly, completely and well. One card is shown the first time the app opens each day.
// Cards with a source are from the Quran or the Sahihayn; the rest are written for this app.
export interface Quote {
  ar: string
  en: string
  /** where a verse or hadith is from (omitted for the app's own words) */
  src?: string
}

export const QUOTES: Quote[] = [
  {
    ar: 'على مهلٍ وبإتقان: صلاتُك، وقرآنُك، وعملُك. لا عجلةَ ولا نصفَ عمل؛ أتمَّ ما بدأتَ واسأل الله البركة.',
    en: 'Slowly, with itqan: your prayer, your Quran, your work. No rush, nothing half-done. Finish what you start and ask Allah for barakah.',
  },
  {
    ar: 'أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ',
    en: 'The most beloved deeds to Allah are the most consistent, even if small.',
    src: 'Bukhari & Muslim',
  },
  {
    ar: 'ساعةٌ واحدةٌ صادقة خيرٌ من يومٍ مشتَّت.',
    en: 'One honest hour is better than a scattered day.',
  },
  {
    ar: 'صُنْعَ اللَّهِ الَّذِي أَتْقَنَ كُلَّ شَيْءٍ',
    en: 'The work of Allah, who perfected all things. Let that be your standard of care in your own small work.',
    src: 'Quran 27:88',
  },
  {
    ar: 'الإتقانُ قبل السرعة. افعل الصواب ببطء، والسرعةُ تأتي وحدها.',
    en: 'Mastery comes before speed. Do it right and slowly; speed will come by itself.',
  },
  {
    ar: 'إِنَّا لَا نُضِيعُ أَجْرَ مَنْ أَحْسَنَ عَمَلًا',
    en: 'We do not let the reward of those who do good work be lost.',
    src: 'Quran 18:30',
  },
  {
    ar: 'لا تنشغل بكثرة الأشياء؛ أتقن ثلاثةً، وسيتبعها الباقي.',
    en: 'Do not chase many things. Do three well and the rest will follow.',
  },
  {
    ar: 'إذا ازدحم رأسُك فابدأ بخطوةٍ صغيرة وأتقنها.',
    en: 'When your mind feels crowded, start with one small step and do it well.',
  },
  {
    ar: 'نيّةٌ صادقة، ثم خطوةٌ صغيرة، ثم مداومة.',
    en: 'A sincere intention, then a small step, then consistency.',
  },
  {
    ar: 'لا تؤخّر ما تريد أن تتقنه؛ ابدأه الآن بهدوء.',
    en: 'Do not postpone what you want to master. Start it now, calmly.',
  },
]
