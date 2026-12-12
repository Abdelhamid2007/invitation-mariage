// Contenu par défaut de l'invitation. Tout est modifiable depuis admin.html.
export const DEFAULT_SETTINGS = {
  defaultLang: 'ar',
  theme: 'emeraude',
  names: {
    ar: { a: 'العروس', b: 'العريس' },
    fr: { a: 'Prénom', b: 'Prénom' },
    en: { a: 'Name', b: 'Name' },
  },
  hosts: {
    ar: 'بحضور عائلتيهما',
    fr: 'Avec leurs familles',
    en: 'Together with their families',
  },
  message: {
    ar: 'يتشرفان بدعوتكم إلى حفل زفافهما',
    fr: 'ont l’honneur de vous convier à leur mariage',
    en: 'request the pleasure of your company at their wedding',
  },
  date: '2027-09-04',
  time: '19:00',
  venue: {
    name: { ar: 'اسم القاعة', fr: 'Nom de la salle', en: 'Venue name' },
    address: { ar: 'العنوان، المدينة', fr: 'Adresse, ville', en: 'Address, city' },
    mapsUrl: '',
  },
  music: { url: 'music/zaffa.mp3', start: 0 },
  rsvpDeadline: '2027-08-01',
  allowCompanions: true,
  askDietary: true,
  askSong: true,
  events: [
    {
      id: 'henna', date: '2027-09-03', time: '19:00',
      name: { ar: 'الحناء', fr: 'Henné', en: 'Henna night' },
      place: { ar: '', fr: '', en: '' },
    },
    {
      id: 'wedding', date: '2027-09-04', time: '20:00',
      name: { ar: 'حفل الزفاف', fr: 'Soirée de mariage', en: 'Wedding reception' },
      place: { ar: '', fr: '', en: '' },
    },
  ],
  whatsapp: {
    ar: 'السلام عليكم {nom}،\nيسعدنا دعوتكم لحفل زفاف {couple}.\nكل التفاصيل والتأكيد هنا: {lien}',
    fr: 'Bonjour {nom},\nNous avons la joie de vous inviter au mariage de {couple}.\nToutes les infos et la réponse ici : {lien}',
    en: 'Hello {nom},\nWe are delighted to invite you to the wedding of {couple}.\nAll details and RSVP here: {lien}',
  },
};

export const THEMES = {
  emeraude: { label: 'Émeraude', bg: '#f4ede0', ink: '#1f3a33', accent: '#1f4d40', gold: '#b08d4a', door: '#1d5244' },
  bordeaux: { label: 'Bordeaux', bg: '#f6eee8', ink: '#3b1d22', accent: '#6e1f2e', gold: '#b8924f', door: '#5e1a27' },
  nuit:     { label: 'Bleu nuit', bg: '#eef0f4', ink: '#1b2238', accent: '#1f2d55', gold: '#c3a15d', door: '#1c2a4f' },
  terre:    { label: 'Terre cuite', bg: '#f7efe6', ink: '#43261a', accent: '#9a4a2a', gold: '#b88a43', door: '#8a4024' },
};

// Fusion profonde : les réglages enregistrés complètent les valeurs par défaut.
export function withDefaults(saved) {
  const merge = (d, s) => {
    if (Array.isArray(d)) return Array.isArray(s) ? s : d;
    if (d && typeof d === 'object') {
      const out = { ...d };
      if (s && typeof s === 'object') for (const k of Object.keys(s)) out[k] = k in d ? merge(d[k], s[k]) : s[k];
      return out;
    }
    return s === undefined || s === null ? d : s;
  };
  return merge(DEFAULT_SETTINGS, saved || {});
}
