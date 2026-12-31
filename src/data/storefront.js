/**
 * Storefront merchandising: which catalog items get featured, and where.
 * Shared by the browser app and scripts/build-pages.mjs, so keep it DOM-free.
 */

export const SITE_URL = 'https://marieliezpharmacy.com'

export const CLOUDASTICK_URL = 'https://www.cloudastick.com/'

/** Campaign-tagged link so Cloudastick can see visits that come from this site. */
export function cloudastickUrl(placement, path = '') {
  return `${CLOUDASTICK_URL}${path}?utm_source=marieliezpharmacy&utm_medium=referral&utm_campaign=${placement}`
}

/** Viral / most-asked-about items that are really in the catalog. Order = display order. */
export const TRENDING_SLUGS = [
  'la-roche-posay-anthelios-uvmune-400-invisible-water-resistant-sunscreen-spf50-50ml',
  'the-ordinary-salicylic-acid-2-exfoliating-blemish-solution-30ml',
  'cerave-hypoallergenic-hydrating-face-body-cleanser-with-ceramides-hyaluronic-acid-for-normal-to-dry-skin-236ml',
  'dozova-300mg-ksm-66-ashwagandha-antioxidant-supplement-60-capsules',
  'la-roche-posay-cicaplast-b5-repairing-soothing-balm-40ml',
  'the-ordinary-multi-peptide-eye-serum-15ml',
  'ch-alpha-bioactive-collagen-peptide-joint-powder-supplement-with-vitamin-c-10x1045g',
  'raw-african-follicle-booster-eyelash-edition-15-ml',
  'garnier-fast-bright-vitamin-c-niacinamide-30x-brightening-booster-serum-30ml',
  'cerave-hypoallergenic-moisturizing-face-body-cream-with-ceramides-hyaluronic-acid-for-dry-skin-177ml',
  'bioderma-sebium-h2o-hypoallergenic-purifying-cleansing-micellar-water-250ml',
  'the-ordinary-caffeine-solution-5-egcg-30mlto-19067',
  'now-1000mg-omega-3-fish-oil-cardiovascular-support-supplement-30-softgels',
  'la-roche-posay-effaclar-duo-plus-m-anti-imperfections-triple-corrective-face-gel-cream-40ml',
  'eucerin-hydro-protect-ultra-light-sunscreen-face-fluid-spf50-50ml',
  'the-ordinary-mandelic-acid-10-ha-30ml-uk-to-19443',
  'cerave-sa-smoothing-cleanser-for-normal-dry-rough-skin-236ml',
  'infinity-biovita-multivitamin-gummy-supplements-mixed-berry-flavor-with-biotin-antioxidants-for-hair-skin-nails-1-bundle',
  'the-ordinary-100-plant-derived-squalane-30ml',
  'vaseline-rosy-lips-lip-therapy-48g',
]

/** Items whose own catalog title carries a bundle / free-extra offer. */
export const OFFER_SLUGS = [
  'beesline-whitng-roll-on-offer-cool-breeze-50-ml-promo-pack-11',
  'dove-women-antiperspirant-deodorant-spray-original-150ml-promo',
  'signal-anti-cavity-toothpaste-120ml-free-brush',
  'dove-women-antiperspirant-deodorant-spray-pomegranate-150ml-promo',
  'private-monthly-pad-super-with-wings-20pcs-10-pcs-free',
  'signal-toothpaste-cavity-fighter-with-fresh-mint-120ml-promo',
  'molped-antibacterial-protection-maxi-compressed-extra-long-pads-with-wings-142-free-16-per-pack',
  'sofy-soft-lump-free-musk-scent-long-maxi-thick-pads-with-wings-special-offer-2x16-pads',
]

/**
 * Viral products people ask for that are NOT in the catalog.
 * Shown as "request it", never with a price or a stock claim.
 */
export const REQUEST_ITEMS = [
  { name: 'COSRX Advanced Snail 96 Mucin Essence', en: 'Korean skincare', ar: 'عناية كورية', fr: 'Soin coréen' },
  { name: 'Beauty of Joseon Relief Sun SPF50+', en: 'Korean sunscreen', ar: 'واقي شمس كوري', fr: 'Solaire coréen' },
  { name: 'Anua Heartleaf 77% Soothing Toner', en: 'Korean skincare', ar: 'عناية كورية', fr: 'Soin coréen' },
  { name: 'Medicube Zero Pore Pads', en: 'Korean skincare', ar: 'عناية كورية', fr: 'Soin coréen' },
  { name: 'Biodance Bio-Collagen Mask', en: 'Overnight mask', ar: 'ماسك ليلي', fr: 'Masque de nuit' },
  { name: 'Laneige Lip Sleeping Mask', en: 'Lip care', ar: 'عناية بالشفاه', fr: 'Soin des lèvres' },
  { name: 'The Ordinary Niacinamide 10% + Zinc 1%', en: 'Serum', ar: 'سيروم', fr: 'Sérum' },
  { name: 'Mighty Patch Original', en: 'Pimple patches', ar: 'لصقات حبوب', fr: 'Patchs anti-boutons' },
  { name: 'Mielle Rosemary Mint Scalp Oil', en: 'Hair oil', ar: 'زيت شعر', fr: 'Huile capillaire' },
  { name: 'Aquaphor Healing Ointment', en: 'Skin repair', ar: 'مرهم للبشرة', fr: 'Soin réparateur' },
  { name: 'Creatine Monohydrate', en: 'Fitness', ar: 'مكمل رياضي', fr: 'Sport' },
  { name: 'Magnesium Glycinate', en: 'Supplement', ar: 'مكمل غذائي', fr: 'Complément' },
]

export const FEATURED_BRANDS = [
  'CeraVe',
  'The Ordinary',
  'La Roche-Posay',
  'Vichy',
  'Eucerin',
  'Bioderma',
  'Garnier',
  'StarVille',
  'Beesline',
  'Bobana',
]

/** Department order on the home page and in the "Featured" sort. */
export const DEPARTMENTS = [
  'skincare',
  'vitamins-supplements',
  'personal-care',
  'mother-baby',
  'medicines',
  'women-care',
  'fitness-diet',
  'first-aid',
  'equipment-homecare',
  'beauty-cosmetics',
]

const PHARMACIST_ONLY =
  /hydroquinone|tretinoin|isotretinoin|clobetasol|betamethasone|mometasone|fluocinolone|minoxidil|antibiotic|silden|tadala?f|copadtada|virecta|vardenafil|dapoxetine|adapalene|azelaic|orlistat|alfacalcidol|thiotacid|methyltechno|tolero|moventor|amikacin|phenytoin|sulfadia|iruxol|conazole|clindamycin|policresulen|flugenil|intramuscular|intravenous|injection ampoule/i

const MEDICINE_SUBCATEGORIES = ['baby-infant-medicines', 'contraceptives']

/**
 * Medicines can be ordered but are never promoted and stay out of the automatic shelves.
 * Only hand-picked over-the-counter items (seasons.js) appear on the home page.
 */
export function isPharmacistOnly(product) {
  return (
    product.categorySlug === 'medicines' ||
    MEDICINE_SUBCATEGORIES.includes(product.subcategorySlug) ||
    PHARMACIST_ONLY.test(product.title)
  )
}

/** Everyday products from the medicine aisles that people buy without a prescription. */
const OVER_THE_COUNTER =
  /panadol|\badol\b|paracetamol|\bcetal\b|gaviscon|maalox|epicogel|disflatyl|flatidyl|simethicone|simedill|spasulance|fawar|glycodal|eucarbon|movicol|agiolax|glycerin|digest eze|digestin|rotadigest|neo carbon|strepsils|physiomer|sinomarin|sea ?water|ectonex|otrivin|sodium chloride|gelinose|mentholated inhaler|ivy|guava|bronchicum|sinupret|hot water bag|massage|cooling gel|fever gel|freeze|moov|movelex|rheumatizen|thermo ?gel|hot capsicum|blister plasters|voltaren emulgel|systane|\bblink\b|polyfresh|hyfresh|lubri|tears guard|lacritears|solofresh|carbamide 10|zincoderm|sekem|baby d drops|vitamin c|aqua plus|easycol|my-sweet|baby water|cystone|supplement/i
const NEEDS_A_PHARMACIST =
  /ampoule|injection|pseudoephedrine|chlorzoxazone|chlorpheniramine|diphenhydramine|lidocaine|mebeverine|alverine|spasmodigestin/i

/**
 * Whether the product gets its own public page. Medicines only do when they are
 * over the counter, and then as plain price information with a pharmacist note.
 */
export function hasPage(product) {
  if (!isPharmacistOnly(product)) return true
  return (
    OVER_THE_COUNTER.test(product.title) &&
    !PHARMACIST_ONLY.test(product.title) &&
    !NEEDS_A_PHARMACIST.test(product.title)
  )
}

/** Same photo, sized for where it is shown (the CDN resizes on request). */
export function sizedImage(url, width) {
  if (!url) return ''
  return url.includes('dhmedia.io') && !url.includes('?') ? `${url}?width=${width}` : url
}

export function pickBySlug(products, slugs) {
  const bySlug = new Map(products.map((p) => [p.slug, p]))
  return slugs.map((slug) => bySlug.get(slug)).filter(Boolean)
}

/** First `limit` items, at most `perBrand` from one brand so a shelf stays varied. */
export function varied(products, limit = 14, perBrand = 2) {
  const seen = new Map()
  const out = []
  for (const p of products) {
    if (!p.image || isPharmacistOnly(p)) continue
    const key = (p.brand || p.title.split(' ')[0]).toLowerCase()
    const n = seen.get(key) || 0
    if (n >= perBrand) continue
    seen.set(key, n + 1)
    out.push(p)
    if (out.length >= limit) break
  }
  return out
}

const inSub = (sub) => (p) => p.subcategorySlug === sub

/** Home page shelves. `listing` is what "See all" opens in the full shop. */
export const SHELVES = [
  { id: 'trending', pick: (all) => pickBySlug(all, TRENDING_SLUGS), listing: { shelf: 'trending' } },
  { id: 'offers', pick: (all) => pickBySlug(all, OFFER_SLUGS), listing: { shelf: 'offers' } },
  {
    id: 'sun',
    pick: (all) => varied(all.filter(inSub('sun-care'))),
    listing: { category: 'skincare', subcategory: 'sun-care' },
  },
  {
    id: 'under100',
    pick: (all) =>
      varied(all.filter((p) => p.categorySlug === 'skincare' && p.price >= 25 && p.price <= 100 && !/cotton/i.test(p.title))),
    listing: { maxPrice: 100 },
  },
  {
    id: 'vitamins',
    pick: (all) => varied(all.filter((p) => p.categorySlug === 'vitamins-supplements'), 14, 1),
    listing: { category: 'vitamins-supplements' },
  },
  {
    id: 'hair',
    pick: (all) => varied(all.filter(inSub('haircare')), 14, 1),
    listing: { category: 'personal-care', subcategory: 'haircare' },
  },
  {
    id: 'baby',
    pick: (all) => varied(all.filter((p) => inSub('baby-care')(p) && !/\baxe\b/i.test(p.title)), 14, 1),
    listing: { category: 'mother-baby', subcategory: 'baby-care' },
  },
]

const titled = (re) => (p) => re.test(p.title)

/** Search-friendly landing pages, built to static HTML at /shop/<slug>/. */
export const COLLECTIONS = [
  {
    slug: 'cerave-egypt',
    title: 'CeraVe in Egypt: products and prices',
    ar: 'أسعار منتجات سيرافي في مصر',
    fr: 'CeraVe en Égypte : produits et prix',
    intro: 'CeraVe cleansers, moisturisers and blemish-control products, with approximate prices in Egyptian pounds and WhatsApp ordering in Cairo.',
    match: titled(/cerave/i),
  },
  {
    slug: 'the-ordinary-egypt',
    title: 'The Ordinary in Egypt: products and prices',
    ar: 'أسعار منتجات ذا أورديناري في مصر',
    fr: 'The Ordinary en Égypte : produits et prix',
    intro: 'The Ordinary serums and solutions, including salicylic acid, mandelic acid, squalane and the caffeine and peptide eye serums.',
    match: titled(/the ordinary/i),
  },
  {
    slug: 'la-roche-posay-egypt',
    title: 'La Roche-Posay in Egypt: products and prices',
    ar: 'أسعار منتجات لاروش بوزيه في مصر',
    fr: 'La Roche-Posay en Égypte : produits et prix',
    intro: 'La Roche-Posay Anthelios sunscreens, Effaclar for oily and blemish-prone skin, Cicaplast and Lipikar.',
    match: titled(/la roche/i),
  },
  {
    slug: 'vichy-egypt',
    title: 'Vichy in Egypt: products and prices',
    ar: 'أسعار منتجات فيشي في مصر',
    fr: 'Vichy en Égypte : produits et prix',
    intro: 'Vichy Normaderm, Capital Soleil sunscreens, Dercos haircare and deodorants.',
    match: titled(/vichy/i),
  },
  {
    slug: 'sunscreen-egypt',
    title: 'Sunscreen in Egypt: SPF 50 options and prices',
    ar: 'أسعار واقي الشمس في مصر',
    fr: 'Crème solaire en Égypte : SPF 50 et prix',
    intro: 'Face, body, tinted and children’s sunscreens from dermocosmetic and Egyptian brands, for oily, dry and sensitive skin.',
    match: (p) => p.subcategorySlug === 'sun-care' || (p.categorySlug === 'skincare' && /spf ?\+?50|sunscreen/i.test(p.title)),
  },
  {
    slug: 'collagen-egypt',
    title: 'Collagen in Egypt: supplements, creams and prices',
    ar: 'أسعار الكولاجين في مصر',
    fr: 'Collagène en Égypte : compléments, crèmes et prix',
    intro: 'Collagen peptide sachets and powders alongside collagen face creams and serums.',
    match: titled(/collagen/i),
  },
  {
    slug: 'vitamin-c-serum-egypt',
    title: 'Vitamin C and brightening skincare in Egypt',
    ar: 'سيروم وعناية فيتامين سي في مصر',
    fr: 'Vitamine C et soins éclat en Égypte',
    intro: 'Vitamin C and niacinamide serums, masks and gels for the face.',
    match: (p) => p.categorySlug === 'skincare' && /vitamin c|niacinamide/i.test(p.title),
  },
  {
    slug: 'magnesium-omega-sleep-supplements-egypt',
    title: 'Magnesium, omega-3, ashwagandha and melatonin in Egypt',
    ar: 'أسعار الماغنسيوم وأوميجا ٣ والأشواجندا والميلاتونين في مصر',
    fr: 'Magnésium, oméga-3, ashwagandha et mélatonine en Égypte',
    intro: 'The supplements people ask us about most. Ask a pharmacist before combining them with other medicines, or if you are pregnant.',
    match: (p) => p.categorySlug === 'vitamins-supplements' && /magnesium|omega|ashwagandha|melatonin/i.test(p.title),
  },
  {
    slug: 'hair-fall-shampoo-egypt',
    title: 'Hair-fall shampoo and serum in Egypt',
    ar: 'أسعار شامبو وسيروم تساقط الشعر في مصر',
    fr: 'Shampooing et sérum anti-chute en Égypte',
    intro: 'Shampoos, conditioners and serums made for thinning or weak hair, from Vichy Dercos to Egyptian brands.',
    match: (p) => p.subcategorySlug === 'haircare' && /hair[- ]?(loss|fall)|anti[- ]?loss|densi|thicken|follicle/i.test(p.title),
  },
  {
    slug: 'lip-balm-egypt',
    title: 'Lip balm and lip care in Egypt',
    ar: 'أسعار مرطب الشفاه في مصر',
    fr: 'Baumes et soins des lèvres en Égypte',
    intro: 'Vaseline Rosy Lips, Labello, Eva, Raw African, Luna and other lip balms and scrubs.',
    match: (p) => p.categorySlug === 'skincare' && /\blips?\b/i.test(p.title) && !/remover/i.test(p.title),
  },
  {
    slug: 'baby-care-egypt',
    title: 'Baby care in Egypt: creams, shampoo and essentials',
    ar: 'أسعار منتجات العناية بالطفل في مصر',
    fr: 'Soins de bébé en Égypte : crèmes, shampooings et essentiels',
    intro: 'Everyday baby creams, lotions, shampoos and wipes, delivered in Nasr City, New Cairo and El Katameya.',
    match: (p) => p.subcategorySlug === 'baby-care',
  },
]
