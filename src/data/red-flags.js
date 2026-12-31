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

/** The same emergencies typed in Franco (Arabic in Latin letters). Spellings vary, so these are patterns. */
const FRANCO_FLAGS = [
  ['chest-pain', /\b(waga3|wag3|wga3|alam|alm|waja3)( f| fe| fi| fel| el| al)* ?(el|al)?(sadr|9adr|sedr|sidr|sader)|\b(azma|2azma) (2albeya|albeya|qalbeya)|\bzab7a/],
  ['breathing', /\b(mesh|msh|mish|mosh) ?(2ader|ader|adra|2adra|qader|3aref|3arfa) ?(atnaf|atnfs|2atnaf|a5od nafas)|\b(dee2|di2|de2|dee'?) ?(fel |el )?(tanaf|nafas)|\be?5tena2|\be?khtena2/],
  ['stroke', /\b(galta|galtah|jalta|shalal)\b|\bsakta (dema|qalb|2alb)/],
  ['overdose', /\b(tasamom|tasammom)\b|\bgor3a (zayda|zyada)|\b(bala3|bala3t|bl3t) (samm|som|7oboob kteer)/],
  ['suicidality', /\b(3ayez|3ayz|3ayza|3awez|3awz|3awza|nefsy|nefsi) (amoot|amot|amout)\b|\be?nte7ar|\ba?mawet nafsy/],
  ['severe-bleeding', /\b(nazeef|nazif) (shedeed|shdeed|gamed)|\bdam keteer/],
  ['unconscious', /\b(o8ma|oghma|ughma) 3aleh|\bfa2ed el ?wa3y|\bmesh beyrod/],
  ['seizure', /\b(tashanog|tashanogat|nobet sar3|nobet 9ar3)\b/],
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
  const franco = FRANCO_FLAGS.find(([, pattern]) => pattern.test(q))
  if (franco) return RED_FLAGS.find((flag) => flag.id === franco[0])
  return null
}
