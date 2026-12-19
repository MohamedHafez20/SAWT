export const API = import.meta.env.VITE_API_URL || '' // empty = same origin (dev proxy or served by FastAPI)

export const navLinks = [
  { id: 'home', title: 'Record' },
  { id: 'mix', title: 'Compare' },
  { id: 'dialects', title: 'Dialects' },
  { id: 'models', title: 'Models' },
]

// One colour per model ("ear"), the same everywhere on the page.
export const ear = {
  small: { color: '#9a96a0', label: 'Untrained' },
  r6: { color: '#6aa8ff', label: 'MSA ear' },
  r8: { color: '#ee9f5e', label: 'Egyptian ear' },
}
export const earColor = key => ear[key]?.color ?? '#9a96a0'

export const prompts = [
  { dialect: 'Egyptian', text: 'أنا مش عارف إنت بتقول إيه' },
  { dialect: 'Modern Standard Arabic', text: 'لا أعرف ماذا تقول' },
  { dialect: 'Egyptian', text: 'النهارده الجو حلو قوي' },
  { dialect: 'Modern Standard Arabic', text: 'الطقس جميل جداً اليوم' },
]

// Casablanca test set, word error rate % (P2), from our runs:
// Z0 = untrained whisper-small, S0 = R6. Ordered west to east.
export const dialects = [
  { name: 'Mauritania', ar: 'موريتانيا', small: 128.72, r6: 92.27 },
  { name: 'Morocco', ar: 'المغرب', small: 117.98, r6: 92.95 },
  { name: 'Algeria', ar: 'الجزائر', small: 111.28, r6: 91.31 },
  { name: 'Egypt', ar: 'مصر', small: 89.36, r6: 81.93 },
  { name: 'Palestine', ar: 'فلسطين', small: 67.33, r6: 75.01 },
  { name: 'Jordan', ar: 'الأردن', small: 60.34, r6: 68.22 },
  { name: 'Yemen', ar: 'اليمن', small: 80.95, r6: 81.83 },
  { name: 'UAE', ar: 'الإمارات', small: 84.87, r6: 76.36 },
]
