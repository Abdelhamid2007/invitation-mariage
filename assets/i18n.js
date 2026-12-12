// Textes fixes de la page d'invitation (le contenu propre au mariage est dans les réglages).
export const UI = {
  ar: {
    dir: 'rtl', open: 'اضغط لفتح الدعوة', dear: 'إلى', program: 'برنامج الحفل', venue: 'مكان الحفل',
    map: 'فتح في الخريطة', rsvp: 'المرجو تأكيد الحضور', rsvpBy: 'يرجى الرد قبل', rsvpBtn: 'الرد',
    fullName: 'الاسم الكامل', attending: 'هل ستحضرون؟', yes: 'سأحضر بكل سرور', no: 'أعتذر عن الحضور',
    persons: 'عدد الأشخاص', seatsMax: 'مقاعد محجوزة لكم', whichEvents: 'ما المناسبات التي ستحضرونها؟',
    dietary: 'هل لديكم حساسية غذائية؟', song: 'أي أغنية تجعلكم ترقصون؟', message: 'كلمة للعروسين',
    send: 'إرسال الرد', sending: 'جارٍ الإرسال…', thanks: 'شكراً، تم استلام ردكم.', thanksNo: 'شكراً على ردكم، ستوحشوننا.',
    edit: 'تعديل الرد', required: 'المرجو ملء الحقول المطلوبة', error: 'حدث خطأ، المرجو إعادة المحاولة',
    days: 'يوم', hours: 'ساعة', minutes: 'دقيقة', countdown: 'العد التنازلي', save: 'أضف إلى التقويم',
  },
  fr: {
    dir: 'ltr', open: 'Touchez pour ouvrir l’invitation', dear: 'Pour', program: 'Programme', venue: 'Le lieu',
    map: 'Ouvrir dans Maps', rsvp: 'Merci de confirmer votre présence', rsvpBy: 'Réponse souhaitée avant le', rsvpBtn: 'Répondre',
    fullName: 'Nom complet', attending: 'Serez-vous présent(e) ?', yes: 'Avec plaisir', no: 'Je ne pourrai pas venir',
    persons: 'Nombre de personnes', seatsMax: 'places réservées pour vous', whichEvents: 'À quelles soirées viendrez-vous ?',
    dietary: 'Allergies ou régime particulier ?', song: 'Quelle chanson vous fera danser ?', message: 'Un mot pour les mariés',
    send: 'Envoyer ma réponse', sending: 'Envoi…', thanks: 'Merci, votre réponse est bien reçue.', thanksNo: 'Merci pour votre réponse, vous nous manquerez.',
    edit: 'Modifier ma réponse', required: 'Merci de remplir les champs obligatoires', error: 'Une erreur est survenue, réessayez',
    days: 'jours', hours: 'heures', minutes: 'minutes', countdown: 'Compte à rebours', save: 'Ajouter au calendrier',
  },
  en: {
    dir: 'ltr', open: 'Tap to open the invitation', dear: 'For', program: 'Programme', venue: 'Venue',
    map: 'Open in Maps', rsvp: 'Kindly confirm your attendance', rsvpBy: 'Please reply by', rsvpBtn: 'RSVP',
    fullName: 'Full name', attending: 'Will you attend?', yes: 'Joyfully accept', no: 'Regretfully decline',
    persons: 'Number of guests', seatsMax: 'seats reserved for you', whichEvents: 'Which events will you attend?',
    dietary: 'Any allergies or dietary needs?', song: 'Which song gets you dancing?', message: 'A note for the couple',
    send: 'Send my reply', sending: 'Sending…', thanks: 'Thank you, your reply has been received.', thanksNo: 'Thank you for letting us know, you will be missed.',
    edit: 'Edit my reply', required: 'Please fill in the required fields', error: 'Something went wrong, please try again',
    days: 'days', hours: 'hours', minutes: 'minutes', countdown: 'Countdown', save: 'Add to calendar',
  },
};

const LOCALES = { ar: 'ar-MA', fr: 'fr-FR', en: 'en-GB' };

export function fmtDate(iso, lang) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00');
  if (isNaN(d)) return iso;
  return d.toLocaleDateString(LOCALES[lang] || 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function fmtTime(t, lang) {
  if (!t) return '';
  return lang === 'en' ? t : t.replace(':', lang === 'fr' ? 'h' : ':');
}

// Choisit le texte dans la langue demandée, sinon une autre langue remplie.
export function pick(obj, lang) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.fr || obj.ar || obj.en || '';
}
