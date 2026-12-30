/**
 * Automatic seasons: the home page picks its look and lead shelf from today's date in Cairo.
 * Islamic seasons use the Umm al-Qura calendar built into the browser, so there are no dates
 * to update by hand. Egypt's moon sighting can differ from it by a day.
 *
 * Preview any season with ?season=<id> (or ?season=none).
 * `items` are slug prefixes from the catalog, in display order.
 */

const FRAGRANCE = [
  'bath-body-works-dark-kiss',
  'fogg-victor',
  'fogg-essence-women',
  'sofico-topical-palm',
]

const isWinter = (month) => month >= 11 || month <= 2

export const SEASONS = [
  {
    id: 'ramadan',
    // From ten days before, because people stock up early.
    active: ({ hMonth, hDay }) => (hMonth === 8 && hDay >= 20) || hMonth === 9,
    title: { en: 'Ready for Ramadan', ar: 'رمضان كريم', fr: 'Prêts pour le Ramadan' },
    lead: {
      en: 'Gaviscon for after iftar, plus hydration, vitamins and fresh breath.',
      ar: 'جافيسكون بعد الفطار، ومعاه ترطيب وفيتامينات ونَفَس منعش.',
      fr: 'Gaviscon après l’iftar, hydratation, vitamines et haleine fraîche.',
    },
    shelf: { en: 'Ramadan essentials', ar: 'أساسيات رمضان', fr: 'Essentiels du Ramadan' },
    items: [
      'gaviscon-double-action-liquid-sachets',
      'pedialyte-electrolyte',
      'dabur-original-miswak',
      'gaviscon-oral-suspension',
      'centrum-multivitamin',
      'digest-eze',
      'fresh-talk-mouth-spray',
      'epicogel',
      'hero-oral-rehydration',
      'rotadigest',
      'fawar-fruit',
      'labello-24h-moisturizing-original',
      'listerine-antiseptic',
      'disflatyl',
    ],
    page: 'ramadan-essentials-egypt',
  },
  {
    id: 'eid-fitr',
    active: ({ hMonth, hDay }) => hMonth === 10 && hDay <= 5,
    title: { en: 'Eid Mubarak', ar: 'عيد مبارك', fr: 'Aïd Moubarak' },
    lead: {
      en: 'Fragrance and glowing skin for the visits, and relief after the kahk.',
      ar: 'عطور وبشرة منوّرة للزيارات، وراحة للمعدة بعد الكحك.',
      fr: 'Parfums et peau éclatante pour les visites, et de quoi digérer le kahk.',
    },
    shelf: { en: 'Eid picks', ar: 'اختيارات العيد', fr: 'Sélection de l’Aïd' },
    items: [
      ...FRAGRANCE,
      'gaviscon-double-action-liquid-sachets',
      'eva-skin-clinic-glowing-anti-aging-facial-sheet-masks',
      'garnier-fast-bright',
      'digest-eze',
      'sofico-hypoallergenic-kids-pink',
      'labello-24h-moisturizing-cherry',
      'epicogel',
      'listerine-antiseptic',
    ],
  },
  {
    id: 'eid-adha',
    active: ({ hMonth, hDay }) => hMonth === 12 && hDay <= 13,
    title: { en: 'Eid al-\u2060Adha Mubarak', ar: 'عيد أضحى مبارك', fr: 'Aïd al-Adha Moubarak' },
    lead: {
      en: 'Relief for heavy meals, first aid for the kitchen, and fresh hands all day.',
      ar: 'راحة بعد الفتة، وإسعافات للمطبخ، وإيدين نضيفة طول اليوم.',
      fr: 'De quoi soulager après les grands repas, premiers secours en cuisine et mains propres toute la journée.',
    },
    shelf: { en: 'Eid al-Adha essentials', ar: 'أساسيات عيد الأضحى', fr: 'Essentiels de l’Aïd al-Adha' },
    items: [
      'gaviscon-double-action-liquid-sachets',
      'pic-solution-assorted-all-purpose-plasters',
      'lifebuoy-total-10',
      'digest-eze',
      'betadine-10-povidone',
      'burnasores-ointment-with-b-025-sitosterol-for-burns-wounds-15g',
      'rotadigest',
      'fawar-fruit',
      'dove-care-protect-liquid-hand-wash',
      'epicogel',
      'fogg-victor',
      'bath-body-works-dark-kiss',
    ],
    page: 'eid-al-adha-essentials-egypt',
  },
  {
    id: 'new-year',
    // Through Coptic Christmas on 7 January.
    active: ({ month, day }) => month === 12 || (month === 1 && day <= 7),
    title: { en: 'Happy New Year', ar: 'سنة جديدة سعيدة', fr: 'Bonne année' },
    showYear: true,
    lead: {
      en: 'Small gifts, party-ready skin and vitamins for the winter.',
      ar: 'هدايا صغيرة، وبشرة جاهزة للحفلات، وفيتامينات للشتا.',
      fr: 'Petits cadeaux, peau prête pour la fête et vitamines pour l’hiver.',
    },
    shelf: { en: 'New Year gifts', ar: 'هدايا السنة الجديدة', fr: 'Cadeaux du Nouvel An' },
    items: [
      'bath-body-works-dark-kiss',
      'the-ordinary-multi-peptide',
      'labello-24h-moisturizing-cherry',
      'garnier-skin-active-hydra-bomb-facial-sheet-mask',
      'fogg-victor',
      'eva-skin-clinic-gold-collagen-night-eye',
      'lm-pink-silver-manicure',
      'vaseline-rosy-lips',
      'sofico-topical-palm',
      'planet-health-eco-friendly-red-2l-hot-water-bag',
      'infinity-biovita',
      'eva-optimum-care-recipe-age-defying',
      'fogg-essence-women',
    ],
    page: 'christmas-new-year-gifts-egypt',
  },
  {
    id: 'valentine',
    active: ({ month, day }) => month === 2 && day >= 5 && day <= 14,
    title: { en: 'For someone you love', ar: 'لحد بتحبه', fr: 'Pour quelqu’un que vous aimez' },
    lead: { en: 'Fragrance, soft lips and glowing skin.', ar: 'عطور وشفايف ناعمة وبشرة منوّرة.', fr: 'Parfums, lèvres douces et peau éclatante.' },
    shelf: { en: 'Valentine’s picks', ar: 'اختيارات الفالنتاين', fr: 'Sélection Saint-Valentin' },
    items: [
      ...FRAGRANCE,
      'vaseline-rosy-lips',
      'labello-24h-moisturizing-strawberry',
      'garnier-skin-active-hydra-bomb-facial-sheet-mask',
      'the-ordinary-multi-peptide',
      'axe-emerald',
    ],
  },
  {
    id: 'mothers-day',
    // 21 March in Egypt.
    active: ({ month, day }) => month === 3 && day >= 10 && day <= 21,
    title: { en: 'Happy Mother’s Day', ar: 'كل سنة وانتي طيبة يا ماما', fr: 'Bonne fête maman' },
    lead: {
      en: 'Spoil her with good skincare, fragrance and a little rest.',
      ar: 'دلّعها بعناية حلوة وعطر وشوية راحة.',
      fr: 'Gâtez-la avec de beaux soins, un parfum et un peu de repos.',
    },
    shelf: { en: 'Gifts for mum', ar: 'هدايا لماما', fr: 'Cadeaux pour maman' },
    items: [
      'bath-body-works-dark-kiss',
      'eva-skin-clinic-anti-ageing-gold-collagen',
      'la-roche-posay-cicaplast',
      'wellwoman-original',
      'the-ordinary-multi-peptide',
      'eva-optimum-care-recipe-age-defying',
      'lm-pink-silver-manicure',
      'ch-alpha-bioactive',
      'fogg-essence-women',
    ],
  },
  {
    id: 'summer',
    active: ({ month }) => month >= 6 && month <= 8,
    title: { en: 'Summer, sorted', ar: 'جاهز للصيف', fr: 'Prêts pour l’été' },
    lead: {
      en: 'Sunscreen for every skin type, after-sun care and hydration.',
      ar: 'واقي شمس لكل أنواع البشرة، وعناية بعد الشمس وترطيب.',
      fr: 'Une crème solaire pour chaque peau, des soins après-soleil et de l’hydratation.',
    },
    shelf: { en: 'Summer essentials', ar: 'أساسيات الصيف', fr: 'Essentiels de l’été' },
    items: [
      'la-roche-posay-anthelios-uvmune-400-invisible-water',
      'eva-sun-sea-kids-sunscreen',
      'pedialyte-electrolyte',
      'bobai-hydrocare',
      'vaseline-intensive-care-aloe',
      'super-kids-water-resistant',
      'eva-sun-sea-moisturizing-lip-balm',
      'eucerin-oil-control-sunscreen',
      'bioderma-sebium-h2o',
      'sofico-topical-palm',
    ],
    page: 'summer-essentials-egypt',
  },
  {
    id: 'school',
    active: ({ month, day }) => month === 9 || (month === 10 && day <= 10),
    title: { en: 'Back to school', ar: 'راجعين المدارس', fr: 'C’est la rentrée' },
    lead: {
      en: 'Kids’ vitamins, clean hands and plasters for the schoolbag.',
      ar: 'فيتامينات للأطفال، وإيدين نضيفة، ولزق جروح للشنطة.',
      fr: 'Vitamines pour enfants, mains propres et pansements pour le cartable.',
    },
    shelf: { en: 'Back-to-school essentials', ar: 'أساسيات المدارس', fr: 'Essentiels de la rentrée' },
    items: [
      'limitless-naturals-kids-multivitamin-mineral-healthy',
      'pic-solution-hypoallergenic-medium-antibacterial-pirate',
      'lifebuoy-total-10',
      'oral-b-juniors',
      'white-yellow-kids-wet-wipes',
      'sansovit-plus-kids-multivitamin',
      'pic-solution-delicate-girl',
      'sofico-green-apple-kids',
      'fluoro-gel-toothpaste',
      'sofico-kids-bronzed',
      'super-kids-lollipop',
    ],
  },
  {
    id: 'winter',
    active: ({ month }) => isWinter(month),
    title: { en: 'Stay well this winter', ar: 'خليك بخير في الشتا', fr: 'En forme cet hiver' },
    lead: {
      en: 'Vitamin C, zinc, omega-3 and multivitamins, plus care for dry skin.',
      ar: 'فيتامين سي وزنك وأوميجا ٣ وملتي فيتامين، وعناية بالبشرة الناشفة.',
      fr: 'Vitamine C, zinc, oméga-3 et multivitamines, et des soins pour les peaux sèches.',
    },
    shelf: { en: 'Winter essentials', ar: 'أساسيات الشتا', fr: 'Essentiels de l’hiver' },
    items: [
      'c-zinc-vitamin-c',
      'centrum-multivitamin',
      'now-1000mg-omega-3',
      'planet-health-eco-friendly-red-2l-hot-water-bag',
      'vaseline-intensive-care-essential-healing',
      'sekem-winter-herbs',
      'strepsils-orange',
      'sanso-900mg-vitamin-c',
      'physiomer-normal-jet',
      'labello-24h-moisturizing-original',
      'la-roche-posay-cicaplast',
      'medel-flexo-waterproof',
    ],
    page: 'winter-essentials-egypt',
  },
]

const TIME_ZONE = 'Africa/Cairo'

function calendarParts(date, locale) {
  const format = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'numeric',
    timeZone: TIME_ZONE,
  })
  const parts = Object.fromEntries(format.formatToParts(date).map((p) => [p.type, p.value]))
  return { month: Number(parts.month), day: Number(parts.day), calendar: format.resolvedOptions().calendar }
}

/**
 * Everyday vitamins shown under the banner all winter, whatever the season above them.
 * Leaves out iron and high-dose vitamin D, which need a pharmacist's advice first.
 */
export const WINTER_VITAMINS = [
  'limitless-naturals-c-zinc',
  'centrum-multivitamin',
  'c-zinc-vitamin-c',
  'limitless-naturals-2000mg-fish-oil',
  'limitless-naturals-kids-multivitamin-mineral-healthy',
  'immulant-175mg',
  'magnesium-plus-400mg',
  'c-retard-500mg-vitamin-c',
  'now-1000mg-omega-3',
  'infinity-biovita',
  'sanso-900mg-vitamin-c',
  'octatron-multivitamin',
  'sanso-omega-3-multivitamin',
  'wellwoman-original',
]

/** November to February in Cairo. */
export const winterNow = (date = new Date()) => isWinter(calendarParts(date, 'en-u-nu-latn').month)

/** The year being celebrated: next year in December, this year from 1 January. */
export function nearestNewYear(date = new Date()) {
  const cairo = new Intl.DateTimeFormat('en-u-nu-latn', { year: 'numeric', month: 'numeric', timeZone: TIME_ZONE })
  const parts = Object.fromEntries(cairo.formatToParts(date).map((p) => [p.type, Number(p.value)]))
  return parts.month === 12 ? parts.year + 1 : parts.year
}

/** The season for a date, or null. SEASONS order decides when two overlap (Ramadan wins). */
export function seasonFor(date = new Date()) {
  const { month, day } = calendarParts(date, 'en-u-nu-latn')
  const hijri = calendarParts(date, 'en-u-ca-islamic-umalqura-nu-latn')
  // Browsers without the Islamic calendar silently fall back to Gregorian: skip those seasons.
  const known = hijri.calendar.startsWith('islamic')
  const today = {
    month,
    day,
    hMonth: known ? hijri.month : 0,
    hDay: known ? hijri.day : 0,
  }
  return SEASONS.find((s) => s.active(today)) || null
}

export function seasonItems(season, products) {
  return season.items
    .map((prefix) => products.find((p) => p.slug.startsWith(prefix) && p.image))
    .filter(Boolean)
}
