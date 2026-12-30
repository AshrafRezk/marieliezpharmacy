/**
 * Symptom / feeling → catalog recommendation rules (offline, bilingual).
 * Each entry maps triggers to search keywords + optional category filters.
 */

/**
 * @typedef {{
 *   id: string
 *   label: { en: string, ar: string, fr: string }
 *   triggers: string[]
 *   keywords: string[]
 *   categorySlugs?: string[]
 *   followUps?: { id: string, label: { en: string, ar: string, fr: string }, keywords: string[], categorySlugs?: string[] }[]
 *   note?: { en: string, ar: string, fr: string }
 * }} SymptomRule
 */

/** @type {SymptomRule[]} */
export const SYMPTOM_RULES = [
  {
    id: 'headache',
    label: { en: 'Headache', ar: 'صداع', fr: 'Mal de tête' },
    triggers: ['headache', 'migraine', 'صداع', 'صداعى', 'راس', 'رأس', 'الم راس', 'ألم رأس', 'tête', 'céphalée'],
    keywords: ['paracetamol', 'panadol', 'adol', 'headache', 'ibuprofen', 'brufen', 'pain relief'],
    categorySlugs: ['medicines'],
    followUps: [
      {
        id: 'headache-mild',
        label: { en: 'Mild pain / feverish', ar: 'ألم خفيف أو سخونية', fr: 'Douleur légère / fièvre' },
        keywords: ['paracetamol', 'panadol', 'adol', 'fever'],
      },
      {
        id: 'headache-inflammation',
        label: { en: 'With inflammation / body aches', ar: 'مع التهاب أو آلام جسم', fr: 'Avec inflammation / courbatures' },
        keywords: ['ibuprofen', 'brufen', 'cataflam', 'diclofenac'],
      },
    ],
    note: {
      en: 'Persistent or severe headache needs pharmacist/doctor review.',
      ar: 'الصداع الشديد أو المستمر يحتاج مراجعة الصيدلي/الطبيب.',
      fr: 'Un mal de tête intense ou qui persiste nécessite l’avis d’un pharmacien ou d’un médecin.',
    },
  },
  {
    id: 'fever',
    label: { en: 'Fever', ar: 'سخونية / حمى', fr: 'Fièvre' },
    triggers: ['fever', 'temperature', 'حمى', 'سخونية', 'سخونه', 'حرارة', 'fièvre'],
    keywords: ['fever', 'paracetamol', 'panadol', 'adol', 'antipyretic', 'ibuprofen'],
    categorySlugs: ['medicines'],
  },
  {
    id: 'cold-flu',
    label: { en: 'Cold & flu', ar: 'برد وإنفلونزا', fr: 'Rhume et grippe' },
    triggers: ['cold', 'flu', 'influenza', 'برد', 'انفلونزا', 'إنفلونزا', 'زكام', 'رشح', 'rhume', 'grippe', 'enrhumé'],
    keywords: ['cold', 'flu', 'congestal', 'flurest', 'cold & flu', 'pseudoephedrine'],
    categorySlugs: ['medicines'],
    followUps: [
      {
        id: 'cold-congestion',
        label: { en: 'Blocked nose', ar: 'انسداد الأنف', fr: 'Nez bouché' },
        keywords: ['otrivin', 'nasal', 'congestion', 'decongestant'],
      },
      {
        id: 'cold-cough',
        label: { en: 'Cough', ar: 'كحة', fr: 'Toux' },
        keywords: ['cough', 'syrup', 'mucolytic', 'acetylcistein'],
      },
      {
        id: 'cold-aches',
        label: { en: 'Aches & fever', ar: 'آلام وسخونية', fr: 'Courbatures et fièvre' },
        keywords: ['paracetamol', 'panadol', 'cold & flu', 'congestal'],
      },
    ],
  },
  {
    id: 'cough',
    label: { en: 'Cough', ar: 'كحة / سعال', fr: 'Toux' },
    triggers: ['cough', 'كحة', 'كحه', 'سعال', 'toux', 'tousse'],
    keywords: ['cough', 'syrup', 'mucolytic', 'acetylcistein', 'expectorant'],
    categorySlugs: ['medicines'],
  },
  {
    id: 'sore-throat',
    label: { en: 'Sore throat', ar: 'التهاب حلق', fr: 'Mal de gorge' },
    triggers: ['sore throat', 'throat', 'حلق', 'التهاب حلق', 'زور', 'gorge', 'angine'],
    keywords: ['throat', 'strepsils', 'sore', 'lozenge', 'gargle'],
    categorySlugs: ['medicines'],
  },
  {
    id: 'allergy',
    label: { en: 'Allergy / hay fever', ar: 'حساسية', fr: 'Allergie / rhume des foins' },
    triggers: ['allergy', 'allergic', 'hay fever', 'sneeze', 'حساسية', 'عطس', 'حكة', 'حكه', 'رمد', 'allergie', 'éternue', 'démangeaison'],
    keywords: ['allergy', 'antihistamine', 'zyrtec', 'telfast', 'claritin', 'levocetirizine', 'cetirizine'],
    categorySlugs: ['medicines'],
    followUps: [
      {
        id: 'allergy-skin',
        label: { en: 'Skin itch / rash', ar: 'حكة أو طفح جلدي', fr: 'Démangeaisons / éruption' },
        keywords: ['antihistamine', 'cream', 'allergex', 'itch'],
      },
      {
        id: 'allergy-nose',
        label: { en: 'Runny / itchy nose', ar: 'رشح أو حكة أنف', fr: 'Nez qui coule ou qui gratte' },
        keywords: ['zyrtec', 'telfast', 'claritin', 'nasal', 'allergy'],
      },
    ],
  },
  {
    id: 'diarrhea',
    label: { en: 'Diarrhea', ar: 'إسهال', fr: 'Diarrhée' },
    triggers: ['diarrhea', 'diarrhoea', 'loose stool', 'اسهال', 'إسهال', 'diarrhée'],
    keywords: ['diarrhea', 'antinal', 'nifuroxazide', 'ors', 'rehydration'],
    categorySlugs: ['medicines'],
    note: {
      en: 'Seek care if diarrhea is severe, bloody, or lasts more than 2 days.',
      ar: 'راجع الرعاية إذا كان الإسهال شديدًا أو دمويًا أو استمر أكثر من يومين.',
      fr: 'Consultez si la diarrhée est forte, contient du sang ou dure plus de 2 jours.',
    },
  },
  {
    id: 'constipation',
    label: { en: 'Constipation', ar: 'إمساك', fr: 'Constipation' },
    triggers: ['constipation', 'constipated', 'امساك', 'إمساك', 'constipé'],
    keywords: ['constipation', 'laxative', 'lactulose', 'agiola', 'senna'],
    categorySlugs: ['medicines'],
  },
  {
    id: 'heartburn',
    label: { en: 'Heartburn / acidity', ar: 'حموضة', fr: 'Brûlures d’estomac' },
    triggers: ['heartburn', 'acidity', 'acid reflux', 'gerd', 'حموضة', 'حرقان', 'ارتجاع', 'brûlures d’estomac', 'reflux', 'acidité', 'aigreurs'],
    keywords: ['heartburn', 'gaviscon', 'omeprazole', 'nexium', 'famotidine', 'antodine', 'acid'],
    categorySlugs: ['medicines'],
  },
  {
    id: 'stomach-cramp',
    label: { en: 'Stomach cramps', ar: 'مغص', fr: 'Crampes d’estomac' },
    triggers: ['cramp', 'cramps', 'stomach pain', 'colic', 'مغص', 'مغص بطن', 'بطن', 'crampe', 'ventre', 'colique'],
    keywords: ['buscopan', 'spasmomen', 'antispasmodic', 'simethicone', 'cramp'],
    categorySlugs: ['medicines'],
  },
  {
    id: 'nausea',
    label: { en: 'Nausea / vomiting', ar: 'غثيان / قيء', fr: 'Nausées / vomissements' },
    triggers: ['nausea', 'vomiting', 'queasy', 'غثيان', 'قيء', 'ترجيع', 'nausée', 'vomi'],
    keywords: ['nausea', 'motilium', 'primperan', 'domperidone', 'vomiting'],
    categorySlugs: ['medicines'],
  },
  {
    id: 'muscle-pain',
    label: { en: 'Muscle / joint pain', ar: 'آلام عضلات أو مفاصل', fr: 'Douleurs musculaires ou articulaires' },
    triggers: ['muscle', 'joint', 'back pain', 'sprain', 'عضلات', 'مفاصل', 'ظهر', 'روماتيزم', 'au dos', 'lombalgie', 'courbature', 'articulation', 'entorse'],
    keywords: ['voltaren', 'cataflam', 'diclofenac', 'ibuprofen', 'massage', 'analgesic cream'],
    categorySlugs: ['medicines'],
  },
  {
    id: 'wound',
    label: { en: 'Cut / wound / antiseptic', ar: 'جرح / مطهر', fr: 'Coupure / plaie / antiseptique' },
    triggers: ['wound', 'cut', 'antiseptic', 'injury', 'جرح', 'مطهر', 'نزيف', 'plaie', 'coupure', 'blessure', 'désinfectant'],
    keywords: ['betadine', 'antiseptic', 'wound', 'iodine', 'gauze', 'plaster'],
    categorySlugs: ['first-aid'],
  },
  {
    id: 'burn',
    label: { en: 'Minor burn', ar: 'حرق بسيط', fr: 'Brûlure légère' },
    triggers: ['burn', 'scald', 'حرق', 'حروق', 'brûlure'],
    keywords: ['burn', 'bepanthen', 'betadine', 'dexpanthenol'],
    categorySlugs: ['first-aid', 'medicines'],
  },
  {
    id: 'fatigue',
    label: { en: 'Tired / low energy', ar: 'تعب / إرهاق', fr: 'Fatigue' },
    triggers: ['tired', 'fatigue', 'exhausted', 'weak', 'تعب', 'ارهاق', 'إرهاق', 'ضعف', 'fatigué', 'épuisé'],
    keywords: ['vitamin', 'iron', 'b12', 'feroglobin', 'centrum', 'energy'],
    categorySlugs: ['vitamins-supplements'],
    followUps: [
      {
        id: 'fatigue-iron',
        label: { en: 'Possible low iron', ar: 'ربما نقص حديد', fr: 'Possible manque de fer' },
        keywords: ['iron', 'feroglobin', 'folic', 'anemia'],
      },
      {
        id: 'fatigue-multi',
        label: { en: 'General multivitamin', ar: 'فيتامينات متعددة عامة', fr: 'Multivitamines' },
        keywords: ['centrum', 'multivitamin', 'vitamin'],
      },
    ],
  },
  {
    id: 'vitamins',
    label: { en: 'Vitamins & immunity', ar: 'فيتامينات ومناعة', fr: 'Vitamines et immunité' },
    triggers: ['vitamin', 'vitamins', 'immunity', 'immune', 'فيتامين', 'فيتامينات', 'مناعة', 'vitamine', 'immunité'],
    keywords: ['vitamin', 'vitamin c', 'vitamin d', 'zinc', 'omega', 'supplement'],
    categorySlugs: ['vitamins-supplements'],
  },
  {
    id: 'acne',
    label: { en: 'Acne / blemishes', ar: 'حبوب البشرة', fr: 'Acné / boutons' },
    triggers: ['acne', 'pimple', 'blemishes', 'حبوب', 'بثور', 'حب الشباب', 'acné', 'bouton'],
    keywords: ['acne', 'salicylic', 'benzoyl', 'normaderm', 'cleanser'],
    categorySlugs: ['skincare'],
  },
  {
    id: 'nasal',
    label: { en: 'Blocked nose', ar: 'انسداد الأنف', fr: 'Nez bouché' },
    triggers: ['blocked nose', 'stuffy', 'nasal congestion', 'انسداد', 'انف مسدود', 'أنف', 'nez bouché', 'nez pris'],
    keywords: ['otrivin', 'nasal', 'spray', 'congestion', 'saline'],
    categorySlugs: ['medicines'],
  },
]

/** Quick-start chips shown in the bot UI */
export const SYMPTOM_CHIPS = [
  'headache',
  'cold-flu',
  'cough',
  'allergy',
  'diarrhea',
  'heartburn',
  'sore-throat',
  'wound',
  'fatigue',
]
