/**
 * Offline emergency / red-flag triage for Dr. Magdy.
 * Runs before symptom rules and catalog search — free AI alone is not enough.
 */

/**
 * @typedef {{
 *   id: string
 *   triggers: string[]
 *   severity: 'emergency'
 * }} RedFlag
 */

/** @type {RedFlag[]} */
export const RED_FLAGS = [
  {
    id: 'seizure',
    severity: 'emergency',
    triggers: [
      'seizure',
      'seizures',
      'convulsion',
      'convulsions',
      'epileptic',
      'epilepsy fit',
      'fitting',
      'نوبة صرع',
      'نوبه صرع',
      'صرع',
      'تشنج',
      'تشنجات',
      'اختلاج',
      "crise d'épilepsie",
      'épilepsie',
      'épileptique',
    ],
  },
  {
    id: 'chest-pain',
    severity: 'emergency',
    triggers: [
      'chest pain',
      'chest pains',
      'heart attack',
      'crushing chest',
      'ألم في الصدر',
      'الم في الصدر',
      'ألم صدر',
      'الم صدر',
      'ذبحة',
      'جلطة قلب',
      'ازمة قلبية',
      'أزمة قلبية',
      'mal à la poitrine',
      'douleur à la poitrine',
      'douleurs à la poitrine',
      'douleur dans la poitrine',
      'douleurs dans la poitrine',
      'douleur thoracique',
      'poitrine serrée',
      'crise cardiaque',
      'infarctus',
    ],
  },
  {
    id: 'stroke',
    severity: 'emergency',
    triggers: [
      'stroke',
      'face drooping',
      'slurred speech',
      'cannot move arm',
      'جلطة',
      'سكتة',
      'سكته',
      'فالج',
      'شلل نصفي',
      'avc',
      'accident vasculaire',
      'attaque cérébrale',
      'visage paralysé',
      'bouche de travers',
      'paralysie',
      'mal à parler',
    ],
  },
  {
    id: 'breathing',
    severity: 'emergency',
    triggers: [
      'cannot breathe',
      "can't breathe",
      'cant breathe',
      'difficulty breathing',
      'shortness of breath',
      'not breathing',
      'choking',
      'صعوبة تنفس',
      'صعوبه تنفس',
      'مقدرش اتنفس',
      'مش قادر اتنفس',
      'اختناق',
      'ضيق تنفس شديد',
      'mal à respirer',
      'peine à respirer',
      'difficulté à respirer',
      'difficultés à respirer',
      'difficulté respiratoire',
      'difficultés respiratoires',
      'pas à respirer',
      'plus à respirer',
      'pas respirer',
      'plus respirer',
      'respire pas',
      'respire plus',
      'essoufflement',
      'étouffe',
    ],
  },
  {
    id: 'severe-bleeding',
    severity: 'emergency',
    triggers: [
      'severe bleeding',
      'wont stop bleeding',
      "won't stop bleeding",
      'bleeding heavily',
      'نزيف شديد',
      'نزف شديد',
      'دم كتير',
      'saigne beaucoup',
      'saignement abondant',
      'saignements abondants',
      'hémorragie',
      'pas de saigner',
      'saigne sans arrêt',
    ],
  },
  {
    id: 'anaphylaxis',
    severity: 'emergency',
    triggers: [
      'anaphylaxis',
      'anaphylactic',
      'throat closing',
      'throat swelling',
      'severe allergic reaction',
      'حساسية شديدة',
      'تورم الحلق',
      'حلق بيتقفل',
      'anaphylactique',
      'anaphylaxie',
      'allergie grave',
      'réaction allergique grave',
      'réaction allergique sévère',
      'gorge qui gonfle',
      'gorge gonflée',
      'gonflement de la gorge',
      'gorge qui se ferme',
    ],
  },
  {
    id: 'suicidality',
    severity: 'emergency',
    triggers: [
      'kill myself',
      'suicide',
      'suicidal',
      'want to die',
      'end my life',
      'انتحار',
      'عايز اموت',
      'عاوز اموت',
      'اقتل نفسي',
      'suicidaire',
      'envie de mourir',
      'veux mourir',
      'me tuer',
      'en finir avec la vie',
      'fin à mes jours',
    ],
  },
  {
    id: 'unconscious',
    severity: 'emergency',
    triggers: [
      'unconscious',
      'passed out',
      'not waking',
      'unresponsive',
      'فاقد الوعي',
      'غايب عن الوعي',
      'مش بيرد',
      'inconscient',
      'perdu connaissance',
      'perte de connaissance',
      'évanoui',
      'se réveille pas',
      'se réveille plus',
      'ne répond plus',
    ],
  },
  {
    id: 'overdose',
    severity: 'emergency',
    triggers: [
      'overdose',
      'took too many pills',
      'poisoned',
      'swallowed poison',
      'جرعة زايدة',
      'جرعه زايده',
      'تسمم',
      'بلعت سم',
      'surdose',
      'surdosage',
      'trop de médicaments',
      'trop de comprimés',
      'empoisonné',
      'empoisonnement',
      'intoxication',
      'avalé du poison',
    ],
  },
]

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u064B-\u065F]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/['’]/g, "'")
    .trim()
}

/**
 * @param {string} text
 * @returns {RedFlag | null}
 */
export function matchRedFlag(text) {
  const q = normalize(text)
  if (!q) return null

  for (const flag of RED_FLAGS) {
    for (const trig of flag.triggers) {
      const tNorm = normalize(trig)
      if (!tNorm) continue
      if (q === tNorm || q.includes(tNorm)) return flag
    }
  }
  return null
}
