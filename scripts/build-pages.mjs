/**
 * Static landing pages, written into the build output after `vite build`.
 * Search engines and AI assistants mostly don't run JavaScript, so the catalog
 * needs plain HTML: /p/<product>/, /c/<category>/, /shop/<topic>/ and /trending/.
 * Also writes sitemap.xml and appends the page index to llms.txt.
 *
 * Usage: node scripts/build-pages.mjs [outDir]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildWhatsAppUrl } from '../src/config.js'
import { SEASONS, seasonItems } from '../src/data/seasons.js'
import {
  COLLECTIONS,
  REQUEST_ITEMS,
  SITE_URL,
  TRENDING_SLUGS,
  cloudastickUrl,
  isPharmacistOnly,
  pickBySlug,
  sizedImage,
} from '../src/data/storefront.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = process.argv[2] || join(ROOT, 'dist')
const catalog = JSON.parse(readFileSync(join(ROOT, 'public/data/products.json'), 'utf8'))
const products = catalog.products
const checked = new Date(catalog.scrapedAt).toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const json = (data) => JSON.stringify(data).replaceAll('<', '\\u003c')
const price = (p) => `~ EGP ${Number(p.price).toLocaleString('en-US')}`

const urls = [`${SITE_URL}/`]

/** One page per slug; the catalog repeats a couple of products. */
const pageProducts = new Map()
for (const p of products) {
  if (!isPharmacistOnly(p) && p.slug && !pageProducts.has(p.slug)) pageProducts.set(p.slug, p)
}
const productHref = (p) => (pageProducts.has(p.slug) ? `/p/${p.slug}/` : `/?p=${encodeURIComponent(p.slug)}`)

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

function writePage(path, { title, description, image, trail, graph = [], body }) {
  const url = SITE_URL + path
  urls.push(url)
  const topics = COLLECTIONS.map((c) => `<a href="/shop/${c.slug}/">${esc(c.title.split(':')[0])}</a>`)
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Marieliez Pharmacy</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Marieliez Pharmacy">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image || `${SITE_URL}/logo.png`)}">
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/pages.css">
<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': [crumbs(trail), ...graph] })}</script>
</head>
<body>
<header>
<a class="brand" href="/"><img src="/pwa-192.png" alt="" width="36" height="36">Marieliez Pharmacy</a>
<form action="/" role="search"><input type="search" name="q" aria-label="Search products" placeholder="Search products"><button>Search</button></form>
</header>
<main>
<nav class="crumbs" aria-label="Breadcrumb">${trail
    .map(([name, href], i) => (i < trail.length - 1 ? `<a href="${esc(href)}">${esc(name)}</a>` : `<span>${esc(name)}</span>`))
    .join(' / ')}</nav>
${body}
</main>
<footer>
<nav aria-label="Shop by topic"><a href="/trending/">Trending products</a>${topics.join('')}</nav>
<p>Marieliez Pharmacy: Al Golf (Nasr City), Highland Park Mall (New Cairo) and El Katameya. WhatsApp <a href="https://wa.me/201121111600">+20 112 111 1600</a>.</p>
<p class="built">Built by <a href="${esc(cloudastickUrl('product_pages'))}">Cloudastick Systems</a>, a Salesforce partner since 2016. <a href="${esc(cloudastickUrl('product_pages', 'contact'))}">Want a store like this?</a></p>
</footer>
</body>
</html>
`
  const dir = join(OUT, path)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), html)
}

const card = (p) => `<li><a href="${esc(productHref(p))}">${
  p.image ? `<img src="${esc(sizedImage(p.image, 300))}" alt="" width="300" height="300" loading="lazy">` : ''
}<span>${esc(p.title)}</span></a><strong>${price(p)}</strong><a class="add" href="/?add=${encodeURIComponent(p.slug)}" rel="nofollow">Add to cart</a></li>`

const priceNote = `<p class="note">Prices are approximate, last checked ${checked}, and exclude delivery. We confirm the final price and availability on WhatsApp.</p>`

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

const range = (list) => {
  const prices = list.map((p) => p.price)
  return `about EGP ${Math.min(...prices).toLocaleString('en-US')} to EGP ${Math.max(...prices).toLocaleString('en-US')}`
}

/* Products */
for (const p of pageProducts.values()) {
  const similar = products
    .filter((o) => o.slug !== p.slug && o.subcategorySlug === p.subcategorySlug && pageProducts.has(o.slug))
    .sort(
      (a, b) =>
        (b.brand === p.brand) - (a.brand === p.brand) ||
        Math.abs(a.price - p.price) - Math.abs(b.price - p.price),
    )
    .slice(0, 8)
  const path = `/p/${p.slug}/`
  const facts = [
    p.brand && `Brand: ${p.brand}`,
    `Category: ${[p.category, p.subcategory].filter(Boolean).join(', ')}`,
    p.activeIngredients?.length && `Active ingredients: ${p.activeIngredients.join(', ')}`,
    'Delivery: Nasr City, New Cairo, El Katameya and nearby compounds',
  ].filter(Boolean)
  const description = `${p.title}: approximately EGP ${p.price} at Marieliez Pharmacy, Cairo. Order on WhatsApp for delivery in Nasr City, New Cairo and El Katameya.`
  writePage(path, {
    title: `${p.title} price in Egypt`,
    description,
    image: p.image,
    trail: [['Shop', '/'], [p.category, `/c/${p.categorySlug}/`], [p.title, path]],
    graph: [
      {
        '@type': 'Product',
        name: p.title,
        image: p.image || undefined,
        category: p.category,
        brand: p.brand ? { '@type': 'Brand', name: p.brand } : undefined,
        url: SITE_URL + path,
        offers: {
          '@type': 'Offer',
          price: p.price,
          priceCurrency: 'EGP',
          url: SITE_URL + path,
          seller: { '@id': `${SITE_URL}/#organization` },
        },
      },
    ],
    body: `<article class="product">
${p.image ? `<img src="${esc(sizedImage(p.image, 600))}" alt="${esc(p.title)}" width="600" height="600">` : ''}
<div><h1>${esc(p.title)}</h1><p class="price">${price(p)}</p>
<p class="actions"><a class="add" href="/?add=${encodeURIComponent(p.slug)}" rel="nofollow">Add to cart</a><a class="wa" href="${esc(buildWhatsAppUrl(`Hello Marieliez Pharmacy, I would like to order: ${p.title}`))}">Order on WhatsApp</a></p>
<ul class="facts">${facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>${priceNote}</div></article>
${similar.length ? `<h2>Similar products</h2><ul class="grid">${similar.map(card).join('')}</ul>` : ''}`,
  })
}

/* Categories */
for (const c of catalog.categories) {
  const list = products.filter((p) => p.categorySlug === c.slug)
  if (!list.length) continue
  const path = `/c/${c.slug}/`
  writePage(path, {
    title: `${c.name}: products and prices in Egypt`,
    description: `Browse ${list.length} ${c.name.toLowerCase()} products at Marieliez Pharmacy, Cairo, ${range(list)}. Order on WhatsApp.`,
    trail: [['Shop', '/'], [c.name, path]],
    graph: [itemList(list)],
    body: `<h1>${esc(c.name)}</h1>
<p class="intro">${list.length} products, ${range(list)}. Order on WhatsApp for delivery in Nasr City, New Cairo and El Katameya.${
      c.slug === 'medicines' ? ' Speak to our pharmacist before using any medicine; some need a prescription.' : ''
    }</p>${priceNote}<ul class="grid">${list.map(card).join('')}</ul>`,
  })
}

/* Topics */
const topicIndex = []
for (const c of COLLECTIONS) {
  const list = products.filter((p) => !isPharmacistOnly(p) && c.match(p))
  if (!list.length) throw new Error(`Collection ${c.slug} matches no products`)
  const path = `/shop/${c.slug}/`
  topicIndex.push([c.title, path, list.length, range(list)])
  writePage(path, {
    title: c.title,
    description: `${c.intro} ${list.length} products, ${range(list)}.`,
    image: list.find((p) => p.image)?.image,
    trail: [['Shop', '/'], [c.title, path]],
    graph: [itemList(list)],
    body: `<h1>${esc(c.title)}</h1><p lang="ar" dir="rtl" class="ar">${esc(c.ar)}</p>
<p class="intro">${esc(c.intro)} We list ${list.length} products, ${range(list)}.</p>${priceNote}<ul class="grid">${list.map(card).join('')}</ul>`,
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
  writePage(path, {
    title,
    description: `${s.lead.en} ${list.length} products from Marieliez Pharmacy in Cairo, ${range(list)}.`,
    image: list[0].image,
    trail: [['Shop', '/'], [title, path]],
    graph: [itemList(list)],
    body: `<h1>${esc(title)}</h1><p lang="ar" dir="rtl" class="ar">${esc(s.shelf.ar)}</p>
<p class="intro">${esc(s.lead.en)} ${list.length} products, ${range(list)}.${
      list.some(isPharmacistOnly) ? ' Speak to our pharmacist before using any medicine.' : ''
    }</p>${priceNote}<ul class="grid">${list.map(card).join('')}</ul>`,
  })
}

/* Trending */
const trending = pickBySlug(products, TRENDING_SLUGS)
if (trending.length !== TRENDING_SLUGS.length) {
  const have = new Set(trending.map((p) => p.slug))
  console.warn('Trending items missing from catalog:', TRENDING_SLUGS.filter((s) => !have.has(s)))
}
writePage('/trending/', {
  title: 'Trending skincare, supplements and beauty in Egypt',
  description: `Popular viral products you can order from Marieliez Pharmacy in Cairo: The Ordinary, CeraVe, La Roche-Posay Anthelios, collagen, ashwagandha and more, ${range(trending)}.`,
  image: trending[0]?.image,
  trail: [['Shop', '/'], ['Trending', '/trending/']],
  graph: [itemList(trending)],
  body: `<h1>Trending skincare, supplements and beauty</h1><p lang="ar" dir="rtl" class="ar">منتجات الترند للعناية بالبشرة والمكملات في مصر</p>
<p class="intro">Our pick of the products people are talking about online, all in our catalog, ${range(trending)}.</p>${priceNote}<ul class="grid">${trending.map(card).join('')}</ul>
<h2>Not in our catalog yet</h2><p class="intro">Ask us on WhatsApp and a pharmacist will tell you if we can get it, and for how much.</p>
<ul class="requests">${REQUEST_ITEMS.map(
    (r) =>
      `<li><a href="${esc(buildWhatsAppUrl(`Hello Marieliez Pharmacy, can you get this for me, and what would it cost? ${r.name}`))}">${esc(r.name)}</a></li>`,
  ).join('')}</ul>`,
})

/* Sitemap + llms.txt */
writeFileSync(
  join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${esc(u)}</loc></url>`).join('\n')}
</urlset>
`,
)
const line = (name, path, note) => `- [${name}](${SITE_URL}${path}): ${note}`
writeFileSync(
  join(OUT, 'llms.txt'),
  `${readFileSync(join(ROOT, 'public/llms.txt'), 'utf8').trimEnd()}

## Product pages

Every page is plain HTML with approximate EGP prices (last checked ${checked}). Final price and availability are confirmed on WhatsApp.

${line('Trending products', '/trending/', `${trending.length} products, ${range(trending)}`)}
${topicIndex.map(([title, path, n, r]) => line(title, path, `${n} products, ${r}`)).join('\n')}
${catalog.categories
  .map((c) => [c, products.filter((p) => p.categorySlug === c.slug)])
  .filter(([, list]) => list.length)
  .map(([c, list]) => line(c.name, `/c/${c.slug}/`, `${list.length} products`))
  .join('\n')}

## Trending products and approximate prices

${trending.map((p) => line(p.title, productHref(p), `about EGP ${p.price}`)).join('\n')}
`,
)
console.log(`Wrote ${urls.length - 1} landing pages, sitemap.xml and llms.txt → ${OUT}`)
