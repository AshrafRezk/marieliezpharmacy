/**
 * Static landing pages, written into the build output after `vite build`.
 * Search engines and AI assistants mostly don't run JavaScript, so the catalog
 * needs plain HTML: /p/<product>/, /c/<category>/, /shop/<topic>/, /brand/<brand>/,
 * /pharmacy/<area>/ and /trending/, with Arabic and French versions of the hub pages
 * under /ar/ and /fr/.
 * Also writes 404.html, sitemap.xml, llms.txt and llms-full.txt.
 *
 * Usage: node scripts/build-pages.mjs [outDir]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildWhatsAppUrl, getBranchPhones, haversineKm, mapsLocationUrl } from '../src/config.js'
import { compounds } from '../src/data/compounds.js'
import { SEASONS, seasonItems } from '../src/data/seasons.js'
import { FR_STRINGS } from '../src/data/strings-fr.js'
import {
  COLLECTIONS,
  REQUEST_ITEMS,
  SITE_URL,
  TRENDING_SLUGS,
  cloudastickUrl,
  hasPage,
  isPharmacistOnly,
  pickBySlug,
  sizedImage,
} from '../src/data/storefront.js'
import { BRANCHES, BRANDS, CATEGORY_AR } from './landing-data.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = process.argv[2] || join(ROOT, 'dist')
const catalog = JSON.parse(readFileSync(join(ROOT, 'public/data/products.json'), 'utf8'))
const products = catalog.products
const checkedOn = (locale) =>
  new Date(catalog.scrapedAt).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
const checked = checkedOn('en-GB')

const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const json = (data) => JSON.stringify(data).replaceAll('<', '\\u003c')
const slugify = (name) => name.toLowerCase().replace(/&/g, 'and').replace(/['.]/g, '').replace(/[^a-z0-9]+/g, '-')

/* -- Copy shared by every page, per language -- */

const LANGS = ['en', 'ar', 'fr']
const LANG_NAMES = { en: 'English', ar: 'العربية', fr: 'Français' }
const PREFIX = { en: '', ar: '/ar', fr: '/fr' }

const T = {
  en: {
    home: '/',
    crumbs: 'Breadcrumb',
    languages: 'Languages',
    call: 'Call',
    directions: 'Directions',
    shop: 'Shop',
    brandName: 'Marieliez Pharmacy',
    search: 'Search products',
    searchBtn: 'Search',
    add: 'Add to cart',
    order: 'Order on WhatsApp',
    promise: '24/7 delivery in New Cairo, Nasr City and El Katameya. Pay cash, card or InstaPay.',
    steps: [
      'Add what you need to the cart.',
      'Type your name and address, and choose how to pay.',
      'Send it on WhatsApp. We confirm price and delivery before anything is charged.',
    ],
    stepsTitle: 'How ordering works',
    note: `Prices are approximate, last checked ${checked}, and exclude delivery. We confirm the final price and availability on WhatsApp.`,
    medicine: 'Speak to our pharmacist before using any medicine; some need a prescription.',
    topics: 'Shop by topic',
    areas: 'Our pharmacies',
    trending: 'Trending products',
    brands: 'All brands',
    built: ['Built by', 'a Salesforce partner since 2016.', 'Want a store like this?'],
    money: (n) => `EGP ${Number(n).toLocaleString('en-US')}`,
    range: (a, b) => `about EGP ${a.toLocaleString('en-US')} to EGP ${b.toLocaleString('en-US')}`,
    hello: 'Hello Marieliez Pharmacy, I would like to order.',
  },
  ar: {
    home: '/ar/',
    crumbs: 'مسار الصفحة',
    languages: 'اللغات',
    call: 'اتصل',
    directions: 'الاتجاهات',
    shop: 'المتجر',
    brandName: 'صيدلية ماريليز',
    search: 'دوّر على منتج',
    searchBtn: 'بحث',
    add: 'ضيف للسلة',
    order: 'اطلب على واتساب',
    promise: 'توصيل ٢٤ ساعة في التجمع ومدينة نصر والقطامية. ادفع كاش أو فيزا أو إنستاباي.',
    steps: [
      'ضيف اللي محتاجه للسلة.',
      'اكتب اسمك وعنوانك واختار طريقة الدفع.',
      'ابعت الطلب على واتساب، وهنأكد السعر والتوصيل قبل أي دفع.',
    ],
    stepsTitle: 'الطلب إزاي؟',
    note: `الأسعار تقريبية، آخر مراجعة ${checkedOn('ar-EG')}، ومن غير التوصيل. بنأكد السعر النهائي والتوفر على واتساب.`,
    medicine: 'اسأل الصيدلي قبل استخدام أي دواء، وبعض الأدوية محتاجة روشتة.',
    topics: 'تسوّق حسب الموضوع',
    areas: 'فروعنا',
    trending: 'منتجات الترند',
    brands: 'كل الماركات',
    built: ['تنفيذ', 'شريك Salesforce من ٢٠١٦.', 'عايز متجر زي ده؟'],
    money: (n) => `${Number(n).toLocaleString('ar-EG')} جنيه`,
    range: (a, b) => `من حوالي ${a.toLocaleString('ar-EG')} لـ ${b.toLocaleString('ar-EG')} جنيه`,
    hello: 'أهلاً صيدلية ماريليز، عايز أطلب.',
  },
  fr: {
    home: '/fr/',
    crumbs: 'Fil d’Ariane',
    languages: 'Langues',
    call: 'Appeler',
    directions: 'Itinéraire',
    shop: 'Boutique',
    brandName: 'Marieliez Pharmacy',
    search: 'Rechercher un produit',
    searchBtn: 'Rechercher',
    add: 'Ajouter au panier',
    order: 'Commander sur WhatsApp',
    promise: 'Livraison 24h/24 à New Cairo, Nasr City et El Katameya. Payez en espèces, par carte ou avec InstaPay.',
    steps: [
      'Ajoutez ce qu’il vous faut au panier.',
      'Indiquez votre nom, votre adresse et votre mode de paiement.',
      'Envoyez le tout sur WhatsApp. Nous confirmons le prix et la livraison avant tout paiement.',
    ],
    stepsTitle: 'Comment commander',
    note: `Prix approximatifs, vérifiés le ${checkedOn('fr-FR')}, hors livraison. Nous confirmons le prix final et la disponibilité sur WhatsApp.`,
    medicine: 'Parlez à notre pharmacien avant de prendre un médicament ; certains nécessitent une ordonnance.',
    topics: 'Acheter par thème',
    areas: 'Nos pharmacies',
    trending: 'Produits tendance',
    brands: 'Toutes les marques',
    built: ['Créé par', 'partenaire Salesforce depuis 2016.', 'Vous voulez une boutique comme celle-ci ?'],
    money: (n) => `${Number(n).toLocaleString('fr-FR')} EGP`,
    range: (a, b) => `d’environ ${a.toLocaleString('fr-FR')} à ${b.toLocaleString('fr-FR')} EGP`,
    hello: 'Bonjour Marieliez Pharmacy, je voudrais passer une commande.',
  },
}

const range = (list, lang = 'en') => {
  const prices = list.map((p) => p.price)
  return T[lang].range(Math.min(...prices), Math.max(...prices))
}
const storeUrl = (lang, query) => `/?${lang === 'en' ? '' : `lang=${lang}&`}${query}`

/** One page per slug; the catalog repeats a couple of products. */
const pageProducts = new Map()
for (const p of products) {
  if (p.slug && hasPage(p) && !pageProducts.has(p.slug)) pageProducts.set(p.slug, p)
}
const productHref = (p) =>
  pageProducts.has(p.slug) ? `/p/${p.slug}/` : `/?p=${encodeURIComponent(p.slug)}`

/* -- Brands -- */

const brands = BRANDS.map(([name, ar, match, topic]) => {
  const list = [...pageProducts.values()].filter((p) =>
    match?.title ? match.title.test(p.title) : (match || [name]).includes(p.brand),
  )
  return { name, ar, topic, list, slug: slugify(name) }
})
for (const b of brands) if (b.list.length < 3) throw new Error(`Brand ${b.name}: only ${b.list.length} products`)
const brandHref = (b, lang = 'en') =>
  `${PREFIX[lang]}${b.topic ? `/shop/${b.topic}/` : `/brand/${b.slug}/`}`
const brandOf = new Map(brands.flatMap((b) => b.list.map((p) => [p.slug, b])))

/* -- Page shell -- */

const urls = [`${SITE_URL}/`]
const alternates = (en) => Object.fromEntries(LANGS.map((lang) => [lang, PREFIX[lang] + en]))

function crumbs(trail) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: SITE_URL + path,
    })),
  }
}

/** `alt` ({en, ar, fr} paths) is set only when the page exists in every language. */
function writePage(path, { lang = 'en', alt, title, description, image, trail, graph = [], body, file }) {
  const t = T[lang]
  const url = SITE_URL + path
  if (!file) urls.push(url)
  const topics = COLLECTIONS.map(
    (c) =>
      `<a href="${PREFIX[lang]}/shop/${c.slug}/">${esc((lang === 'en' ? c.title : c[lang]).split(':')[0].trim())}</a>`,
  )
  const areas = BRANCHES.map(
    (b) => `<a href="${PREFIX[lang]}/pharmacy/${b.path}/">${esc(b[lang].area)}</a>`,
  )
  const otherLangs = LANGS.filter((l) => l !== lang).map(
    (l) => `<a href="${alt ? alt[l] : T[l].home}" lang="${l}" hreflang="${l}">${LANG_NAMES[l]}</a>`,
  )
  const html = `<!doctype html>
<html lang="${lang}"${lang === 'ar' ? ' dir="rtl"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | ${t.brandName}</title>
<meta name="description" content="${esc(description)}">
${
  file
    ? '<meta name="robots" content="noindex">'
    : `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<link rel="canonical" href="${esc(url)}">`
}
${
  alt
    ? [...LANGS.map((l) => [l, alt[l]]), ['x-default', alt.en]]
        .map(([l, href]) => `<link rel="alternate" hreflang="${l}" href="${SITE_URL}${href}">`)
        .join('\n')
    : ''
}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Marieliez Pharmacy">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image || `${SITE_URL}/logo.png`)}">
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/pages.css">
<script src="/pages.js" defer></script>
${trail ? `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': [crumbs(trail), ...graph] })}</script>` : ''}
</head>
<body>
<p class="promise">${t.promise}</p>
<header>
<a class="brand" href="${t.home}"><img src="/pwa-192.png" alt="" width="36" height="36">${t.brandName}</a>
<form action="/" role="search">${lang === 'en' ? '' : `<input type="hidden" name="lang" value="${lang}">`}<input type="search" name="q" aria-label="${t.search}" placeholder="${t.search}"><button>${t.searchBtn}</button></form>
<nav class="lang" aria-label="${t.languages}">${otherLangs.join('')}</nav>
</header>
<main>
${
  trail
    ? `<nav class="crumbs" aria-label="${t.crumbs}">${trail
        .map(([name, href], i) => (i < trail.length - 1 ? `<a href="${esc(href)}">${esc(name)}</a>` : `<span>${esc(name)}</span>`))
        .join(' / ')}</nav>`
    : ''
}
${body}
</main>
<footer>
<nav aria-label="${t.areas}"><strong>${t.areas}</strong>${areas.join('')}</nav>
<nav aria-label="${t.topics}"><strong>${t.topics}</strong>${lang === 'en' ? `<a href="/trending/">${t.trending}</a>` : ''}${topics.join('')}<a href="${PREFIX[lang]}/brand/">${t.brands}</a></nav>
<p>${t.brandName}: <a href="https://wa.me/201121111600" dir="ltr">+20 112 111 1600</a></p>
<p class="built">${t.built[0]} <a href="${esc(cloudastickUrl('product_pages'))}">Cloudastick Systems</a>${lang === 'ar' ? '،' : ','} ${t.built[1]} <a href="${esc(cloudastickUrl('product_pages', 'contact'))}">${t.built[2]}</a></p>
</footer>
</body>
</html>
`
  if (file) return writeFileSync(join(OUT, file), html)
  const dir = join(OUT, path)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), html)
}

/* -- Building blocks -- */

/** pages.js turns this into an in-page add; without JavaScript it opens the store's cart. */
const addButton = (p, lang) =>
  `<a class="add" data-id="${esc(p.id)}" href="${esc(storeUrl(lang, `add=${encodeURIComponent(p.slug)}`))}" rel="nofollow">${T[lang].add}</a>`

const card = (p, lang) => `<li><a href="${esc(productHref(p))}">${
  p.image ? `<img src="${esc(sizedImage(p.image, 300))}" alt="" width="300" height="300" loading="lazy">` : ''
}<span dir="ltr">${esc(p.title)}</span></a><strong>~ ${T[lang].money(p.price)}</strong>${addButton(p, lang)}</li>`

const grid = (list, lang = 'en') => `<ul class="grid">${list.map((p) => card(p, lang)).join('')}</ul>`
const priceNote = (lang = 'en') => `<p class="note">${T[lang].note}</p>`
const steps = (lang = 'en') =>
  `<h2>${T[lang].stepsTitle}</h2><ol class="steps">${T[lang].steps.map((s) => `<li>${s}</li>`).join('')}</ol>`
const linkList = (items) => `<ul class="links">${items.map(([name, href]) => `<li><a href="${esc(href)}">${esc(name)}</a></li>`).join('')}</ul>`

const itemList = (list) => ({
  '@type': 'ItemList',
  numberOfItems: list.length,
  itemListElement: list.slice(0, 50).map((p, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: p.title,
    url: SITE_URL + productHref(p),
  })),
})

/** Same questions on the page and in the structured data. */
const faq = (items) => ({
  html: items.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join(''),
  schema: {
    '@type': 'FAQPage',
    mainEntity: items.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  },
})

/** A product list page in every language. `trail`: language → extra breadcrumb. */
function writeList(path, list, { trail, image, medicine, ...copies }) {
  const alt = alternates(path)
  for (const lang of LANGS) {
    const t = T[lang]
    const copy = copies[lang]
    const warn = medicine || list.some(isPharmacistOnly) ? ` ${t.medicine}` : ''
    writePage(alt[lang], {
      lang,
      alt,
      title: copy.title,
      description: copy.description || copy.intro,
      image: image || list.find((p) => p.image)?.image,
      trail: [[t.shop, t.home], ...(trail ? [trail[lang]] : []), [copy.title, alt[lang]]],
      graph: [itemList(list)],
      body: `<h1>${esc(copy.title)}</h1>
<p class="intro">${esc(copy.intro + warn)}</p>${priceNote(lang)}${grid(list, lang)}${steps(lang)}`,
    })
  }
}
const arCount = (n) => n.toLocaleString('ar-EG')
const arOrder = 'ضيف للسلة وابعت الطلب على واتساب، والتوصيل ٢٤ ساعة في التجمع ومدينة نصر والقطامية.'
const frOrder = 'Ajoutez au panier et envoyez la commande sur WhatsApp : livraison 24h/24 à New Cairo, Nasr City et El Katameya.'

/* -- Products -- */

for (const p of pageProducts.values()) {
  const medicine = isPharmacistOnly(p)
  const brand = brandOf.get(p.slug)
  const similar = medicine
    ? []
    : products
        .filter(
          (o) =>
            o.slug !== p.slug &&
            o.subcategorySlug === p.subcategorySlug &&
            pageProducts.has(o.slug) &&
            !isPharmacistOnly(o),
        )
        .sort(
          (a, b) =>
            (b.brand === p.brand) - (a.brand === p.brand) ||
            Math.abs(a.price - p.price) - Math.abs(b.price - p.price),
        )
        .slice(0, 8)
  const path = `/p/${p.slug}/`
  const facts = [
    brand
      ? `Brand: <a href="${esc(brandHref(brand))}">${esc(brand.name)}</a>`
      : p.brand && `Brand: ${esc(p.brand)}`,
    `Category: ${esc([p.category, p.subcategory].filter(Boolean).join(', '))}`,
    p.activeIngredients?.length && `Active ingredients: ${esc(p.activeIngredients.join(', '))}`,
    'Delivery: 24/7 in Nasr City, New Cairo, El Katameya and nearby compounds',
    'Payment: cash on delivery, the courier’s card machine or InstaPay',
  ].filter(Boolean)
  const answer = `${p.title} costs about ${T.en.money(p.price)} at Marieliez Pharmacy in Cairo, Egypt (price checked ${checked}).`
  writePage(path, {
    title: `${p.title} price in Egypt`,
    description: `${T.en.money(p.price)} (approx.) for ${p.title}. Order on WhatsApp from Marieliez Pharmacy, Cairo: 24/7 delivery in New Cairo, Nasr City and El Katameya.`,
    image: p.image,
    trail: [['Shop', '/'], [p.category, `/c/${p.categorySlug}/`], [p.title, path]],
    graph: [
      {
        '@type': 'Product',
        name: p.title,
        description: answer,
        sku: p.id,
        image: p.image || undefined,
        category: [p.category, p.subcategory].filter(Boolean).join(' > '),
        brand: p.brand ? { '@type': 'Brand', name: brand?.name || p.brand } : undefined,
        url: SITE_URL + path,
        offers: {
          '@type': 'Offer',
          price: p.price,
          priceCurrency: 'EGP',
          itemCondition: 'https://schema.org/NewCondition',
          url: SITE_URL + path,
          areaServed: ['Nasr City', 'New Cairo', 'El Katameya'],
          seller: { '@type': 'Pharmacy', '@id': `${SITE_URL}/#organization`, name: 'Marieliez Pharmacy' },
        },
      },
    ],
    body: `<article class="product">
${p.image ? `<img src="${esc(sizedImage(p.image, 600))}" alt="${esc(p.title)}" width="600" height="600">` : ''}
<div><h1>${esc(p.title)}</h1><p class="price">~ ${T.en.money(p.price)}</p>
${medicine ? `<p class="medicine">Speak to our pharmacist before using this medicine, and read the leaflet.</p>` : ''}<p class="actions">${addButton(p, 'en')}<a class="wa" href="${esc(buildWhatsAppUrl(`Hello Marieliez Pharmacy, I would like to order: ${p.title}`))}">${T.en.order}</a></p>
<p>${esc(answer)} Add it to your cart with anything else you need, then send one WhatsApp message.</p>
<ul class="facts">${facts.map((f) => `<li>${f}</li>`).join('')}</ul>
<p lang="ar" dir="rtl" class="ar">سعر ${brand ? `${esc(brand.ar)} ` : ''}<bdi>${esc(p.title)}</bdi> في مصر حوالي ${T.ar.money(p.price)} في صيدلية ماريليز. اطلبه على واتساب، والتوصيل ٢٤ ساعة في التجمع ومدينة نصر والقطامية.</p>
<p lang="fr">En Égypte, <bdi>${esc(p.title)}</bdi> coûte environ ${T.fr.money(p.price)} chez Marieliez Pharmacy au Caire. Commandez sur WhatsApp, livraison 24h/24.</p>
${priceNote()}</div></article>
${similar.length ? `<h2>Similar products</h2>${grid(similar)}` : ''}`,
  })
}

/* -- Categories -- */

const categories = catalog.categories
  .map((c) => ({ ...c, en: c.name, ar: CATEGORY_AR[c.slug], fr: FR_STRINGS[`cat.${c.slug}`], list: products.filter((p) => p.categorySlug === c.slug) }))
  .filter((c) => c.list.length)
for (const c of categories) {
  if (!c.ar || !c.fr) throw new Error(`Category ${c.slug} needs an Arabic and a French name`)
  const n = c.list.length
  writeList(`/c/${c.slug}/`, c.list, {
    medicine: c.slug === 'medicines',
    en: {
      title: `${c.name}: products and prices in Egypt`,
      intro: `${n} products, ${range(c.list)}. Order on WhatsApp for 24/7 delivery in Nasr City, New Cairo and El Katameya.`,
    },
    ar: {
      title: `أسعار ${c.ar} في مصر`,
      intro: `${arCount(n)} منتج، ${range(c.list, 'ar')}. ${arOrder}`,
    },
    fr: {
      title: `${c.fr} : produits et prix en Égypte`,
      intro: `${n} produits, ${range(c.list, 'fr')}. ${frOrder}`,
    },
  })
}

/* -- Topics -- */

const topicIndex = []
for (const c of COLLECTIONS) {
  const list = products.filter((p) => !isPharmacistOnly(p) && c.match(p))
  if (!list.length) throw new Error(`Collection ${c.slug} matches no products`)
  const path = `/shop/${c.slug}/`
  topicIndex.push([c.title, path, list.length, range(list)])
  writeList(path, list, {
    en: { title: c.title, intro: `${c.intro} We list ${list.length} products, ${range(list)}.` },
    ar: { title: c.ar, intro: `${arCount(list.length)} منتج، ${range(list, 'ar')}. ${arOrder}` },
    fr: { title: c.fr, intro: `${list.length} produits, ${range(list, 'fr')}. ${frOrder}` },
  })
}

/* Seasonal topics: evergreen pages, so they are already indexed when the season arrives */
for (const s of SEASONS) {
  const list = seasonItems(s, products)
  if (list.length !== s.items.length) {
    const missing = s.items.filter((prefix) => !products.some((p) => p.slug.startsWith(prefix) && p.image))
    console.warn(`Season ${s.id}: not in catalog:`, missing)
  }
  if (!s.page) continue
  const path = `/shop/${s.page}/`
  const title = `${s.shelf.en} in Egypt`
  topicIndex.push([title, path, list.length, range(list)])
  writeList(path, list, {
    en: { title, intro: `${s.lead.en} ${list.length} products, ${range(list)}.` },
    ar: { title: s.shelf.ar, intro: `${s.lead.ar} ${arCount(list.length)} منتج، ${range(list, 'ar')}. ${arOrder}` },
    fr: { title: `${s.shelf.fr} en Égypte`, intro: `${s.lead.fr} ${list.length} produits, ${range(list, 'fr')}. ${frOrder}` },
  })
}

/* -- Brands -- */

for (const b of brands) {
  if (b.topic) continue
  const n = b.list.length
  writeList(brandHref(b), b.list, {
    trail: { en: ['Brands', '/brand/'], ar: ['الماركات', '/ar/brand/'], fr: ['Marques', '/fr/brand/'] },
    en: {
      title: `${b.name} prices in Egypt`,
      intro: `${n} ${b.name} products at Marieliez Pharmacy, Cairo, ${range(b.list)}. Add what you need to the cart and send it on WhatsApp for 24/7 delivery.`,
    },
    ar: {
      title: `أسعار منتجات ${b.ar} في مصر`,
      intro: `${arCount(n)} منتج من ${b.ar} (${b.name}) في صيدلية ماريليز، ${range(b.list, 'ar')}. ${arOrder}`,
    },
    fr: {
      title: `${b.name} en Égypte : produits et prix`,
      intro: `${n} produits ${b.name} chez Marieliez Pharmacy au Caire, ${range(b.list, 'fr')}. ${frOrder}`,
    },
  })
}
const brandIndex = {
  en: ['Brands we deliver in Cairo', 'Pick a brand to see its products and approximate prices in Egyptian pounds.'],
  ar: ['أسعار الماركات في صيدلية ماريليز', `اختار الماركة وشوف الأسعار. ${arOrder}`],
  fr: ['Les marques livrées au Caire', `Choisissez une marque pour voir ses produits et leurs prix. ${frOrder}`],
}
for (const lang of LANGS) {
  const alt = alternates('/brand/')
  const [title, intro] = brandIndex[lang]
  const ar = lang === 'ar'
  writePage(alt[lang], {
    lang,
    alt,
    title,
    description: `${intro} ${brands.slice(0, 8).map((b) => (ar ? b.ar : b.name)).join(ar ? '، ' : ', ')}.`,
    trail: [[T[lang].shop, T[lang].home], [title, alt[lang]]],
    body: `<h1>${title}</h1><p class="intro">${intro}</p>${linkList(
      [...brands]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((b) => [ar ? `${b.ar} (${b.name})` : b.name, brandHref(b, lang)]),
    )}`,
  })
}

/* -- Pharmacies by area -- */

const trending = pickBySlug(products, TRENDING_SLUGS)
if (trending.length !== TRENDING_SLUGS.length) {
  const have = new Set(trending.map((p) => p.slug))
  console.warn('Trending items missing from catalog:', TRENDING_SLUGS.filter((s) => !have.has(s)))
}

const centre = (ring) => ring.reduce(([a, b], [lat, lng]) => [a + lat / ring.length, b + lng / ring.length], [0, 0])
const nearbyCompounds = (b) =>
  compounds
    .map((c) => ({ name: c.name, km: haversineKm(b.lat, b.lng, ...centre(c.ring)) }))
    .filter((c) => c.km <= 8)
    .sort((x, y) => x.km - y.km)

const pharmacySchema = (b) => ({
  '@type': 'Pharmacy',
  '@id': `${SITE_URL}/#${b.schemaId}`,
  name: b.en.name,
  alternateName: b.ar.name,
  url: `${SITE_URL}/pharmacy/${b.path}/`,
  image: `${SITE_URL}/logo.png`,
  telephone: getBranchPhones(b.id).map((p) => `+${p.e164}`),
  address: { '@type': 'PostalAddress', ...b.postal, addressRegion: 'Cairo', addressCountry: 'EG' },
  geo: { '@type': 'GeoCoordinates', latitude: b.lat, longitude: b.lng },
  hasMap: mapsLocationUrl(b.lat, b.lng),
  parentOrganization: { '@id': `${SITE_URL}/#organization` },
})

const contact = (b, lang) => {
  const phones = getBranchPhones(b.id)
  return `<p class="actions"><a class="add" href="${esc(buildWhatsAppUrl(T[lang].hello, b.id))}">${T[lang].order}</a><a class="wa" href="${phones[0].tel}">${T[lang].call} <bdi dir="ltr">${phones[0].display}</bdi></a><a class="wa" href="${esc(mapsLocationUrl(b.lat, b.lng))}">${T[lang].directions}</a></p>`
}

for (const b of BRANCHES) {
  const alt = alternates(`/pharmacy/${b.path}/`)
  const near = nearbyCompounds(b)
  const phones = getBranchPhones(b.id).map((p) => p.display)
  const copy = {
    en: {
      title: `Pharmacy in ${b.en.area}: 24/7 delivery`,
      description: `Marieliez Pharmacy in ${b.en.area}: ${b.en.address}. 24/7 delivery, prescriptions and over 2,300 products. WhatsApp or call ${phones[0]}.`,
      intro: `Marieliez Pharmacy delivers around the clock in ${b.en.around}. Order medicines, skincare, vitamins and baby products on WhatsApp, or send a photo of your prescription.`,
      nearTitle: 'Compounds nearby',
      near: (c) => `${c.name}: about ${c.km.toFixed(1)} km from the branch`,
      popular: 'Popular right now',
      more: 'Our other pharmacies',
      faqTitle: 'Common questions',
      faq: [
        [`Is there a pharmacy that delivers 24 hours in ${b.en.area}?`, `Yes. Marieliez Pharmacy delivers 24/7 in ${b.en.area}. WhatsApp or call ${phones[0]}.`],
        ['Where is the branch?', `${b.en.address}. Message us before you visit if you need a particular product.`],
        ['Can I order a prescription?', 'Yes. Send a photo of the prescription on WhatsApp and a pharmacist will reply with the price and delivery.'],
        ['How do I pay?', 'Cash on delivery, by card on the courier’s machine, or with InstaPay. Choose at checkout; we confirm the price on WhatsApp first.'],
      ],
    },
    ar: {
      title: `صيدلية في ${b.ar.area}: توصيل ٢٤ ساعة`,
      description: `صيدلية ماريليز في ${b.ar.area}: ${b.ar.address}. توصيل ٢٤ ساعة وروشتات وأكتر من ٢٣٠٠ منتج. واتساب أو اتصال ${phones[0]}.`,
      intro: `صيدلية ماريليز بتوصّل على مدار الساعة في ${b.ar.around}. اطلب الأدوية ومنتجات العناية بالبشرة والفيتامينات ومستلزمات الأطفال على واتساب، أو ابعت صورة الروشتة.`,
      nearTitle: 'كمباوندات قريبة',
      near: (c) => `${c.name}: حوالي ${c.km.toLocaleString('ar-EG', { maximumFractionDigits: 1 })} كم من الفرع`,
      popular: 'الأكثر طلبًا دلوقتي',
      more: 'باقي فروعنا',
      faqTitle: 'أسئلة شائعة',
      faq: [
        [`في صيدلية بتوصّل ٢٤ ساعة في ${b.ar.area}؟`, `أيوه، صيدلية ماريليز بتوصّل ٢٤ ساعة في ${b.ar.area}. واتساب أو اتصال ${phones[0]}.`],
        ['الفرع فين؟', `${b.ar.address}. ابعتلنا قبل ما تيجي لو محتاج منتج معين.`],
        ['ينفع أطلب روشتة؟', 'أيوه، ابعت صورة الروشتة على واتساب والصيدلي هيرد عليك بالسعر والتوصيل.'],
        ['أدفع إزاي؟', 'كاش عند الاستلام، أو بالفيزا على ماكينة المندوب، أو إنستاباي. اختار وإنت بتطلب، وإحنا بنأكد السعر على واتساب الأول.'],
      ],
    },
    fr: {
      title: `Pharmacie à ${b.fr.area} : livraison 24h/24`,
      description: `Marieliez Pharmacy à ${b.fr.area} : ${b.fr.address}. Livraison 24h/24, ordonnances et plus de 2 300 produits. WhatsApp ou téléphone : ${phones[0]}.`,
      intro: `Marieliez Pharmacy livre jour et nuit ${b.fr.around}. Commandez médicaments, soins de la peau, vitamines et produits pour bébé sur WhatsApp, ou envoyez la photo de votre ordonnance.`,
      nearTitle: 'Résidences à proximité',
      near: (c) => `${c.name} : à environ ${c.km.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km de la pharmacie`,
      popular: 'Les plus demandés en ce moment',
      more: 'Nos autres pharmacies',
      faqTitle: 'Questions fréquentes',
      faq: [
        [`Y a-t-il une pharmacie qui livre 24h/24 à ${b.fr.area} ?`, `Oui. Marieliez Pharmacy livre 24h/24 et 7j/7 à ${b.fr.area}. WhatsApp ou téléphone : ${phones[0]}.`],
        ['Où se trouve la pharmacie ?', `${b.fr.address}. Écrivez-nous avant de venir si vous cherchez un produit précis.`],
        ['Puis-je commander avec une ordonnance ?', 'Oui. Envoyez la photo de l’ordonnance sur WhatsApp : un pharmacien vous répondra avec le prix et la livraison.'],
        ['Comment payer ?', 'En espèces à la livraison, par carte au terminal du livreur ou avec InstaPay. Vous choisissez en commandant, et nous confirmons d’abord le prix sur WhatsApp.'],
      ],
    },
  }
  for (const lang of LANGS) {
    const c = copy[lang]
    const questions = faq(c.faq)
    writePage(alt[lang], {
      lang,
      alt,
      title: c.title,
      description: c.description,
      trail: [[T[lang].shop, T[lang].home], [T[lang].areas, alternates('/pharmacy/')[lang]], [b[lang].area, alt[lang]]],
      graph: [pharmacySchema(b), questions.schema],
      body: `<h1>${esc(c.title)}</h1><p class="intro">${esc(c.intro)}</p>
${contact(b, lang)}
<ul class="facts"><li>${esc(b[lang].address)}</li><li><bdi dir="ltr">${phones.join(' · ')}</bdi></li></ul>
${steps(lang)}
${near.length ? `<h2>${c.nearTitle}</h2><ul class="facts">${near.map((n) => `<li>${esc(c.near(n))}</li>`).join('')}</ul>` : ''}
<h2>${c.popular}</h2>${grid(trending.slice(0, 12), lang)}${priceNote(lang)}
<h2>${c.faqTitle}</h2><div class="faq">${questions.html}</div>
<h2>${c.more}</h2>${linkList(BRANCHES.filter((o) => o !== b).map((o) => [o[lang].area, alternates(`/pharmacy/${o.path}/`)[lang]]))}`,
    })
  }
}

{
  const alt = alternates('/pharmacy/')
  const copy = {
    en: {
      title: '24-hour pharmacy delivery in New Cairo, Nasr City and El Katameya',
      intro: 'Marieliez Pharmacy has three branches in East Cairo and delivers day and night. Fill your cart, send it on WhatsApp, and a pharmacist confirms the price and delivery.',
      faqTitle: 'Common questions',
      faq: [
        ['Which pharmacy delivers at night in New Cairo and Nasr City?', 'Marieliez Pharmacy delivers 24/7 in New Cairo (Tagamoa), Nasr City and El Katameya. WhatsApp or call +20 112 111 1600.'],
        ['How do I order medicine online in Cairo?', 'Add products to the cart on marieliezpharmacy.com and send the order on WhatsApp, or send a photo of your prescription to +20 112 111 1600.'],
        ['What if it is urgent?', 'Urgent orders get priority. Call or WhatsApp +20 112 111 1600. For a medical emergency in Egypt, call an ambulance on 123.'],
      ],
    },
    ar: {
      title: 'صيدلية توصيل ٢٤ ساعة في التجمع ومدينة نصر والقطامية',
      intro: 'صيدلية ماريليز ليها ٣ فروع في شرق القاهرة وبتوصّل ليل ونهار. املا السلة وابعتها على واتساب، والصيدلي هيأكد السعر والتوصيل.',
      faqTitle: 'أسئلة شائعة',
      faq: [
        ['أنهي صيدلية بتوصّل بالليل في التجمع ومدينة نصر؟', 'صيدلية ماريليز بتوصّل ٢٤ ساعة في التجمع ومدينة نصر والقطامية. واتساب أو اتصال +20 112 111 1600.'],
        ['أطلب دوا أونلاين إزاي في القاهرة؟', 'ضيف المنتجات للسلة على marieliezpharmacy.com وابعت الطلب على واتساب، أو ابعت صورة الروشتة على +20 112 111 1600.'],
        ['لو الحالة مستعجلة؟', 'الطلبات العاجلة ليها أولوية. اتصل أو ابعت واتساب على +20 112 111 1600. وفي الطوارئ الطبية اتصل بالإسعاف 123.'],
      ],
    },
    fr: {
      title: 'Pharmacie avec livraison 24h/24 à New Cairo, Nasr City et El Katameya',
      intro: 'Marieliez Pharmacy a trois pharmacies dans l’est du Caire et livre jour et nuit. Remplissez votre panier, envoyez-le sur WhatsApp, et un pharmacien confirme le prix et la livraison.',
      faqTitle: 'Questions fréquentes',
      faq: [
        ['Quelle pharmacie livre la nuit à New Cairo et à Nasr City ?', 'Marieliez Pharmacy livre 24h/24 et 7j/7 à New Cairo (Tagamoa), Nasr City et El Katameya. WhatsApp ou téléphone : +20 112 111 1600.'],
        ['Comment commander des médicaments en ligne au Caire ?', 'Ajoutez les produits au panier sur marieliezpharmacy.com et envoyez la commande sur WhatsApp, ou envoyez la photo de votre ordonnance au +20 112 111 1600.'],
        ['Et si c’est urgent ?', 'Les commandes urgentes sont prioritaires. Appelez ou écrivez sur WhatsApp au +20 112 111 1600. En cas d’urgence médicale en Égypte, appelez l’ambulance au 123.'],
      ],
    },
  }
  for (const lang of LANGS) {
    const c = copy[lang]
    const questions = faq(c.faq)
    writePage(alt[lang], {
      lang,
      alt,
      title: c.title,
      description: c.intro,
      trail: [[T[lang].shop, T[lang].home], [T[lang].areas, alt[lang]]],
      graph: [...BRANCHES.map(pharmacySchema), questions.schema],
      body: `<h1>${c.title}</h1><p class="intro">${c.intro}</p>
${BRANCHES.map((b) => `<section class="branch"><h2><a href="${alternates(`/pharmacy/${b.path}/`)[lang]}">${esc(b[lang].area)}</a></h2><p>${esc(b[lang].address)}</p>${contact(b, lang)}</section>`).join('')}
${steps(lang)}<h2>${c.faqTitle}</h2><div class="faq">${questions.html}</div>
<h2>${T[lang].trending}</h2>${grid(trending.slice(0, 12), lang)}${priceNote(lang)}`,
    })
  }
}

/* -- Arabic and French home -- */

const homes = {
  ar: {
    title: 'صيدلية أونلاين بتوصيل ٢٤ ساعة في التجمع ومدينة نصر والقطامية',
    description: 'أكتر من ٢٣٠٠ منتج: عناية بالبشرة وفيتامينات ومستلزمات أطفال وأدوية. املا السلة وابعت الطلب على واتساب، والتوصيل ٢٤ ساعة في التجمع ومدينة نصر والقطامية.',
    heading: 'صيدليتك لحد باب البيت',
    intro: 'أكتر من ٢٣٠٠ منتج. ضيف للسلة، ابعت على واتساب، والتوصيل ٢٤ ساعة في التجمع ومدينة نصر والقطامية.',
    open: 'افتح المتجر',
    departments: 'الأقسام',
    brands: 'ماركات مطلوبة',
  },
  fr: {
    title: 'Pharmacie en ligne au Caire : livraison 24h/24 à New Cairo et Nasr City',
    description: 'Plus de 2 300 produits : soins de la peau, vitamines, bébé et médicaments. Remplissez le panier et commandez sur WhatsApp, livraison 24h/24 à New Cairo, Nasr City et El Katameya.',
    heading: 'Votre pharmacie, livrée chez vous',
    intro: 'Plus de 2 300 produits. Ajoutez au panier, envoyez sur WhatsApp et recevez votre commande 24h/24 à New Cairo, Nasr City et El Katameya.',
    open: 'Ouvrir la boutique',
    departments: 'Rayons',
    brands: 'Marques populaires',
  },
}
for (const [lang, c] of Object.entries(homes)) {
  const t = T[lang]
  writePage(t.home, {
    lang,
    alt: alternates('/'),
    title: c.title,
    description: c.description,
    trail: [[t.brandName, t.home]],
    graph: [itemList(trending)],
    body: `<h1>${c.heading}</h1><p class="intro">${c.intro}</p>
<p class="actions"><a class="add" href="/?lang=${lang}">${c.open}</a><a class="wa" href="${esc(buildWhatsAppUrl(t.hello))}">${t.order}</a></p>
<h2>${c.departments}</h2>${linkList(categories.map((cat) => [cat[lang], `${PREFIX[lang]}/c/${cat.slug}/`]))}
<h2>${t.trending}</h2>${grid(trending, lang)}${priceNote(lang)}
${steps(lang)}
<h2>${c.brands}</h2>${linkList(brands.map((b) => [lang === 'ar' ? b.ar : b.name, brandHref(b, lang)]))}
<h2>${t.areas}</h2>${linkList(BRANCHES.map((b) => [`${b[lang].area}: ${b[lang].address}`, `${PREFIX[lang]}/pharmacy/${b.path}/`]))}`,
  })
}

/* -- Trending -- */

writePage('/trending/', {
  title: 'Trending skincare, supplements and beauty in Egypt',
  description: `Popular viral products you can order from Marieliez Pharmacy in Cairo: The Ordinary, CeraVe, La Roche-Posay Anthelios, collagen, ashwagandha and more, ${range(trending)}.`,
  image: trending[0]?.image,
  trail: [['Shop', '/'], ['Trending', '/trending/']],
  graph: [itemList(trending)],
  body: `<h1>Trending skincare, supplements and beauty</h1><p lang="ar" dir="rtl" class="ar">منتجات الترند للعناية بالبشرة والمكملات في مصر</p>
<p class="intro">Our pick of the products people are talking about online, all in our catalog, ${range(trending)}.</p>${priceNote()}${grid(trending)}
<h2>Not in our catalog yet</h2><p class="intro">Ask us on WhatsApp and a pharmacist will tell you if we can get it, and for how much.</p>
${linkList(REQUEST_ITEMS.map((r) => [r.name, buildWhatsAppUrl(`Hello Marieliez Pharmacy, can you get this for me, and what would it cost? ${r.name}`)]))}`,
})

/* -- Not found -- */

writePage('/404', {
  file: '404.html',
  title: 'Page not found',
  description: 'This page does not exist.',
  body: `<h1>We can’t find that page</h1><p lang="ar" dir="rtl" class="ar">الصفحة دي مش موجودة. دوّر على المنتج فوق أو اختار قسم.</p>
<p lang="fr">Cette page n’existe pas. Cherchez le produit ci-dessus ou choisissez un rayon.</p>
<p class="intro">Search for the product above, or pick a department.</p>
${linkList(categories.map((c) => [c.name, `/c/${c.slug}/`]))}
<h2>Trending products</h2>${grid(trending.slice(0, 8))}`,
})

/* -- Sitemap + llms.txt -- */

writeFileSync(
  join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${esc(u)}</loc></url>`).join('\n')}
</urlset>
`,
)
const line = (name, path, note) => `- [${name}](${SITE_URL}${path}): ${note}`
const intro = readFileSync(join(ROOT, 'public/llms.txt'), 'utf8').trimEnd()
writeFileSync(
  join(OUT, 'llms.txt'),
  `${intro}

## Pharmacies by area

${BRANCHES.map((b) => line(`Pharmacy in ${b.en.area}`, `/pharmacy/${b.path}/`, `${b.en.address}, 24/7 delivery, ${getBranchPhones(b.id)[0].display}`)).join('\n')}

## Product pages

Every page is plain HTML with approximate EGP prices (last checked ${checked}). Final price and availability are confirmed on WhatsApp. The full price list is at ${SITE_URL}/llms-full.txt. Arabic versions of the list pages are under ${SITE_URL}/ar/ and French ones under ${SITE_URL}/fr/.

${line('Trending products', '/trending/', `${trending.length} products, ${range(trending)}`)}
${topicIndex.map(([title, path, n, r]) => line(title, path, `${n} products, ${r}`)).join('\n')}
${categories.map((c) => line(c.name, `/c/${c.slug}/`, `${c.list.length} products`)).join('\n')}

## Brands

${brands.map((b) => line(`${b.name} (${b.ar})`, brandHref(b), `${b.list.length} products, ${range(b.list)}`)).join('\n')}

## Trending products and approximate prices

${trending.map((p) => line(p.title, productHref(p), `about EGP ${p.price}`)).join('\n')}
`,
)
writeFileSync(
  join(OUT, 'llms-full.txt'),
  `# Marieliez Pharmacy price list

> ${pageProducts.size} products with approximate prices in Egyptian pounds, last checked ${checked}. Final price and availability are confirmed on WhatsApp (+20 112 111 1600). 24/7 delivery in New Cairo, Nasr City and El Katameya, Cairo.

To prepare a cart for someone, link to ${SITE_URL}/?add=SLUG1,SLUG2 using the last part of the product addresses below. They review it and send it on WhatsApp themselves.

${categories
  .map((c) => {
    const list = c.list.filter((p) => pageProducts.get(p.slug) === p)
    return `## ${c.name}\n\n${list.map((p) => line(p.title, productHref(p), `about EGP ${p.price}`)).join('\n')}`
  })
  .join('\n\n')}
`,
)
console.log(`Wrote ${urls.length - 1} landing pages, 404.html, sitemap.xml and llms.txt → ${OUT}`)
