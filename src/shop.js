import {
  PRICE_DISCLAIMER,
  PRIMARY_BRANCH_ID,
  buildWhatsAppUrl,
  findClosestBranch,
  formatPrice,
  mapsLocationUrl,
} from './config.js'
import {
  DEPARTMENTS,
  FEATURED_BRANDS,
  REQUEST_ITEMS,
  SHELVES,
  SITE_URL,
  TRENDING_SLUGS,
  hasPage,
  isPharmacistOnly,
  pickBySlug,
  sizedImage,
} from './data/storefront.js'
import { nearestNewYear, SEASONS, seasonFor, seasonItems, WINTER_VITAMINS, winterNow } from './data/seasons.js'
import { categoryLabel, getLang, onLangChange, t } from './i18n.js'
import {
  getGeolocationPermissionState,
  isLocationHelpOpen,
  isPermissionDeniedError,
  openLocationHelpModal,
  offerLocationRetry,
} from './location-permission.js'
import { NEEDS } from './data/drug-knowledge.js'
import { initDeck } from './deck.js'
import { alternativesFor, smartSearch } from './smart-search.js'
import { initSymptomBot } from './symptom-bot.js'
import { SIGNAL, forgetTaste, noteInterest, pickForShopper } from './taste.js'

const CART_KEY = 'marieliez-cart-v1'
const DELIVERY_KEY = 'marieliez-delivery-v1'
const LAST_ORDER_KEY = 'marieliez-last-order-v1'
const BOT_NUDGE_KEY = 'marieliez-bot-nudge-session'
const PAGE_SIZE = 24

/** Shortcuts under the banner: NEEDS ids, each with a line icon (24 × 24). */
const NEED_SHORTCUTS = {
  coldflu: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
  headache: '<path d="M8 21v-3H6.5a1.5 1.5 0 0 1-1.5-1.5V14l-1.5-1L5 10a7 7 0 1 1 11 6v5"/><path d="m13 6-2.5 3.5h3L11 13"/>',
  cough: '<path d="M7 9h10v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM9 9V6h6v3M8.5 3h7v3h-7zM10 15h4M12 13v4"/>',
  heartburn: '<path d="M12 21c-4 0-6.5-2.6-6.5-6 0-4.5 4.5-6 4-11 3.5 1.5 5 4.5 4.8 7 1-.5 1.5-1.3 1.7-2.3 1.6 1.6 2.5 3.8 2.5 6.3 0 3.4-2.5 6-6.5 6Z"/>',
  dryskin: '<path d="M12 3s6.5 6.8 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 9.8 12 3 12 3Z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
  sunscreen: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  acne: '<circle cx="12" cy="12" r="8.5"/><path d="M9 10h.01M15 10h.01M9 15.5c2 1.4 4 1.4 6 0M17 14h.01M7 13.5h.01"/>',
  hairloss: '<path d="M4 6h16v4H4zM6 10v9M9 10v9M12 10v9M15 10v9M18 10v9"/>',
  diapers: '<path d="M3 6h18v4c-4 0-6.5 3-6.5 8h-5c0-5-2.5-8-6.5-8z"/><path d="M6.5 8h.01M17.5 8h.01"/>',
}

/** Searches worth trying, one way of typing per line. */
const TRY_SEARCHES = ['soda3', '7omoda', 'واقي شمس', 'nurofen', 'mal de gorge', 'ka7a nashfa']

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

function readStore(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key))
    return parsed && typeof parsed === 'object' ? parsed : fallback
  } catch {
    return fallback
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* private mode / full storage: the page still works for this visit */
  }
}

const EMPTY_LISTING = { category: 'all', subcategory: '', query: '', maxPrice: 0, shelf: '' }

/** Labels are `cart.pay.<id>`; the radio buttons are in index.html. */
const PAYMENT_METHODS = ['cash', 'card', 'instapay']

const savedDelivery = readStore(DELIVERY_KEY, {})

const state = {
  products: [],
  categories: [],
  /** What the full product grid is showing. */
  listing: { ...EMPTY_LISTING },
  sort: 'featured',
  visible: PAGE_SIZE,
  cart: readStore(CART_KEY, {}),
  catalogReady: false,
  /** When true, WhatsApp is allowed even with an empty cart (symptom-bot flow). */
  checkoutFromBot: false,
  delivery: {
    name: String(savedDelivery.name || ''),
    address: String(savedDelivery.address || ''),
    payment: PAYMENT_METHODS.includes(savedDelivery.payment) ? savedDelivery.payment : 'cash',
    notes: '',
    lat: null,
    lng: null,
  },
}

/** Today's season, or the one asked for with ?season=<id> (?season=none turns it off). */
const season = (() => {
  const asked = new URLSearchParams(window.location.search).get('season')
  if (asked === 'none') return null
  return SEASONS.find((s) => s.id === asked) || seasonFor()
})()

/** Rows right under the banner: the season's, then vitamins for as long as it is winter. */
const leadShelves = [
  season && { id: 'season', pick: (all) => seasonItems(season, all), listing: { shelf: 'season' } },
  (season?.id === 'winter' || winterNow()) && {
    id: 'winterVitamins',
    pick: (all) => seasonItems({ items: WINTER_VITAMINS }, all),
    listing: { category: 'vitamins-supplements' },
  },
].filter(Boolean)
const winter = leadShelves.some((s) => s.id === 'winterVitamins')
const shelves = [...leadShelves, ...SHELVES]

const shelfTitle = (id) => (id === 'season' ? season.shelf[getLang()] : t(`shelf.${id}`))

/** @type {ReturnType<typeof initSymptomBot> | null} */
let symptomBot = null

const $ = (selector) => document.querySelector(selector)
const productById = (id) => state.products.find((p) => p.id === id)
const needLabel = (id) => NEEDS[id].label[{ en: 0, ar: 1, fr: 2 }[getLang()] ?? 0]

function cartLines() {
  return Object.entries(state.cart)
    .map(([id, qty]) => {
      const product = productById(id)
      if (!product || qty < 1) return null
      return { product, qty }
    })
    .filter(Boolean)
}

/** Counts stored items until the catalog loads, then only items that still exist. */
function cartCount() {
  if (!state.catalogReady) return Object.values(state.cart).reduce((sum, qty) => sum + qty, 0)
  return cartLines().reduce((sum, { qty }) => sum + qty, 0)
}

/** Unit × qty when the catalog price is a finite number; otherwise null. */
function lineAmount(product, qty) {
  if (product?.price == null || product.price === '') return null
  const unit = Number(product.price)
  if (!Number.isFinite(unit) || qty < 1) return null
  return unit * qty
}

/** Sum of priced line items only — excludes tax and delivery. */
function cartTotal() {
  return cartLines().reduce((sum, { product, qty }) => {
    const amount = lineAmount(product, qty)
    return amount == null ? sum : sum + amount
  }, 0)
}

function cartHasUnpricedItems() {
  return cartLines().some(({ product, qty }) => lineAmount(product, qty) == null)
}

/* -- Listing (the full product grid) -- */

/** Trending first, then one item from each department in turn, so "All" never opens on one aisle. */
function featuredOrder(products) {
  const trending = pickBySlug(products, TRENDING_SLUGS)
  const used = new Set(trending)
  const aisles = DEPARTMENTS.map((slug) =>
    products.filter((p) => p.categorySlug === slug && !used.has(p)),
  )
  const out = [...trending]
  for (let i = 0; aisles.some((aisle) => i < aisle.length); i++) {
    for (const aisle of aisles) if (aisle[i]) out.push(aisle[i])
  }
  const placed = new Set(out)
  return out.concat(products.filter((p) => !placed.has(p)))
}

/** What the search box is showing, in groups. Only for searches in their natural order. */
function searchResult() {
  const { category, query } = state.listing
  return query ? smartSearch(state.products, query, { category }) : null
}

function listedProducts() {
  const { category, subcategory, query, maxPrice, shelf } = state.listing
  let list = shelf
    ? shelves.find((s) => s.id === shelf).pick(state.products)
    : smartSearch(state.products, query, { category }).products
  if (subcategory) list = list.filter((p) => p.subcategorySlug === subcategory)
  if (maxPrice) list = list.filter((p) => p.price <= maxPrice && !isPharmacistOnly(p))
  if (state.sort === 'featured' && !query && !shelf) {
    const likely = pickForShopper(list, new Set(), 12)
    if (likely.length) list = [...new Set([...likely, ...list])]
  }
  if (state.sort === 'low') return [...list].sort((a, b) => a.price - b.price)
  if (state.sort === 'high') return [...list].sort((a, b) => b.price - a.price)
  if (state.sort === 'name') return [...list].sort((a, b) => a.title.localeCompare(b.title))
  return list
}

function listingTitle() {
  const { category, subcategory, query, maxPrice, shelf } = state.listing
  if (shelf) return shelfTitle(shelf)
  if (query) return t('store.resultsFor', { q: query })
  if (maxPrice) return t('store.under', { n: maxPrice })
  const cat = state.categories.find((c) => c.slug === category)
  if (!cat) return t('store.allTitle')
  const sub = cat.subcategories?.find((s) => s.slug === subcategory)
  return sub ? sub.name : categoryLabel(cat.slug, cat.name)
}

/** Point the full grid at a category, search, shelf or price, and bring it into view. */
function openListing(patch = {}, { scroll = true } = {}) {
  state.listing = { ...EMPTY_LISTING, ...patch }
  state.visible = PAGE_SIZE
  const input = $('[data-shop-search]')
  if (input) input.value = state.listing.query
  hideSuggestions()
  if (state.listing.query) {
    smartSearch(state.products, state.listing.query)
      .products.slice(0, 3)
      .forEach((p) => noteInterest(p, SIGNAL.search))
  }
  renderListing()
  if (scroll) {
    renderShelves()
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    $('[data-shop-heading]')?.focus({ preventScroll: true })
  }
}

function productCountLabel(n) {
  const formatted = n.toLocaleString({ ar: 'ar-EG', fr: 'fr-FR' }[getLang()] || 'en-EG')
  return t(n === 1 ? 'shop.products_one' : 'shop.products_other', { n: formatted })
}

/* -- Product cards -- */

function qtyControl(product) {
  const qty = state.cart[product.id] || 0
  if (!qty) {
    return `<button type="button" class="btn btn-filled btn-sm shop-add" data-action="inc" aria-label="${escapeHtml(`${t('shop.add')}: ${product.title}`)}">${escapeHtml(t('shop.add'))}</button>`
  }
  return `<div class="shop-qty" role="group" aria-label="${escapeHtml(t('shop.qtyAria', { title: product.title }))}">
      <button type="button" class="shop-qty-btn" data-action="dec" aria-label="${escapeHtml(t('shop.dec'))}">−</button>
      <span class="shop-qty-value" aria-live="polite">${qty}</span>
      <button type="button" class="shop-qty-btn" data-action="inc" aria-label="${escapeHtml(t('shop.inc'))}">+</button>
    </div>`
}

function productImage(product, width) {
  return product.image
    ? `<img src="${escapeHtml(sizedImage(product.image, width))}" alt="" width="${width}" height="${width}" loading="lazy" decoding="async" />`
    : `<span class="shop-card-placeholder" aria-hidden="true"></span>`
}

function productCard(product) {
  return `
    <article class="shop-card" data-product-id="${escapeHtml(product.id)}">
      <button type="button" class="shop-card-open" data-action="open" aria-label="${escapeHtml(t('product.view', { title: product.title }))}">
        <span class="shop-card-media">${productImage(product, 300)}</span>
        <span class="shop-card-brand">${escapeHtml(product.brand || product.subcategory || '')}</span>
        <span class="shop-card-title">${escapeHtml(product.title)}</span>
      </button>
      <p class="shop-card-price">${escapeHtml(formatPrice(product.price))}</p>
      <div class="shop-card-actions" data-qty>${qtyControl(product)}</div>
    </article>`
}

/** Compact card for the banner: picture, name, price and the same add button. */
function deckItem(product) {
  return `
    <div class="deck-item" data-product-id="${escapeHtml(product.id)}">
      <button type="button" class="deck-item-open" data-action="open" aria-label="${escapeHtml(t('product.view', { title: product.title }))}">
        <img src="${escapeHtml(sizedImage(product.image, 300))}" alt="" width="300" height="300" />
        <span>${escapeHtml(product.title)}</span>
      </button>
      <strong>${escapeHtml(formatPrice(product.price))}</strong>
      <div data-qty>${qtyControl(product)}</div>
    </div>`
}

/** Refresh the add / quantity control wherever this product is on screen. */
function syncProduct(id) {
  const product = productById(id)
  if (!product) return
  document.querySelectorAll(`[data-product-id="${CSS.escape(id)}"] [data-qty]`).forEach((slot) => {
    const focused = slot.contains(document.activeElement)
      ? document.activeElement.dataset.action
      : ''
    slot.innerHTML = qtyControl(product)
    if (focused) {
      ;(slot.querySelector(`[data-action="${focused}"]`) || slot.querySelector('button')).focus({
        preventScroll: true,
      })
    }
  })
}

function setCartQty(productId, qty) {
  if (qty <= 0) delete state.cart[productId]
  else state.cart[productId] = qty
  writeStore(CART_KEY, state.cart)
  syncProduct(productId)
  renderCart()
}

/* -- Search results: what we understood, then groups -- */

function askLink(query) {
  const href = buildWhatsAppUrl(t('search.askMessage', { q: query }))
  return `<a class="btn btn-tonal btn-sm" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('search.ask'))}</a>`
}

const urgentHtml = () => `
  <div class="search-urgent" role="alert">
    <strong>${escapeHtml(t('search.urgent'))}</strong>
    <p>${escapeHtml(t('search.urgentText'))}</p>
    <a class="btn btn-filled" href="tel:123">${escapeHtml(t('search.urgentCall'))}</a>
  </div>`

function insightHtml(result, query) {
  if (result.emergency) return urgentHtml()
  const lines = []
  const same = result.groups.some((g) => g.id === 'same')
  if (result.needs.length) {
    const need = result.needs.slice(0, 3).map(needLabel).join(t('search.and'))
    lines.push(`<p>${escapeHtml(t('search.read', { q: query, need }))}</p>`)
  }
  if (result.ask) {
    lines.push(
      `<p><strong>${escapeHtml(t('search.missing', { name: result.ask }))}</strong> ${escapeHtml(t(same ? 'search.missingSame' : 'search.missingAsk'))}</p>`,
    )
  }
  result.notes.forEach((note) => lines.push(`<p>${escapeHtml(t(`search.note.${note}`))}</p>`))
  const medical = result.ask || result.notes.length || !result.products.length
  return lines.length || medical ? `<div>${lines.join('')}</div>${medical ? askLink(query) : ''}` : ''
}

function groupTitle({ id, label, need }) {
  if (id === 'direct') return label ? t('search.direct', { name: label }) : t('search.best')
  return t(`search.${id}`, { name: label, need: need ? needLabel(need) : '' })
}

const groupNote = ({ id }) => (id === 'combo' || id === 'similar' ? t(`search.${id}Note`) : '')

/** Cards under their group headings, up to `limit` products in all. */
function groupedCards(groups, limit) {
  let left = limit
  return groups
    .map((group) => {
      const items = group.products.slice(0, Math.max(0, left))
      left -= items.length
      if (!items.length) return ''
      const note = groupNote(group)
      const heading =
        groups.length > 1
          ? `<h3 class="shop-group">${escapeHtml(groupTitle(group))}${note ? ` <small>${escapeHtml(note)}</small>` : ''}</h3>`
          : ''
      return heading + items.map(productCard).join('')
    })
    .join('')
}

/* -- Rendering -- */

function renderListing() {
  const { category, subcategory, query, maxPrice, shelf } = state.listing
  const unfiltered = category === 'all' && !query && !maxPrice && !shelf

  const heading = $('[data-shop-heading]')
  if (heading) heading.textContent = listingTitle()
  $('[data-shop-clear]').hidden = unfiltered
  document.querySelectorAll('.dept-nav a').forEach((link) => {
    const on =
      (link.dataset.listingShelf && link.dataset.listingShelf === shelf) ||
      (link.dataset.listingCategory && !query && link.dataset.listingCategory === category)
    link.classList.toggle('is-active', Boolean(on))
  })

  const chip = (slug, name, active, attr) =>
    `<button type="button" class="shop-chip${active ? ' is-active' : ''}" aria-pressed="${active}" ${attr}="${escapeHtml(slug)}">${escapeHtml(name)}</button>`
  $('[data-shop-categories]').innerHTML = [
    chip('all', t('shop.all'), category === 'all', 'data-category'),
    ...state.categories.map((c) =>
      chip(c.slug, categoryLabel(c.slug, c.name), category === c.slug, 'data-category'),
    ),
  ].join('')

  const subs = state.categories.find((c) => c.slug === category)?.subcategories || []
  const subRow = $('[data-shop-subcategories]')
  subRow.hidden = subs.length < 2
  subRow.innerHTML = subs
    .map((s) => chip(s.slug, s.name, subcategory === s.slug, 'data-subcategory'))
    .join('')

  const grid = $('[data-shop-grid]')
  const meta = $('[data-shop-meta]')
  const more = $('[data-shop-more]')
  if (!state.catalogReady) {
    grid.innerHTML = `<p class="shop-status">${escapeHtml(t('shop.loading'))}</p>`
    return
  }
  const all = listedProducts()
  const slice = all.slice(0, state.visible)
  const found = searchResult()
  const insight = $('[data-search-insight]')
  insight.innerHTML = found ? insightHtml(found, query) : ''
  insight.hidden = !insight.innerHTML
  insight.classList.toggle('is-urgent', Boolean(found?.emergency))
  if (found?.groups.length && state.sort === 'featured') grid.innerHTML = groupedCards(found.groups, state.visible)
  else if (slice.length) grid.innerHTML = slice.map(productCard).join('')
  else grid.innerHTML = found && !insight.hidden ? '' : `<p class="shop-status">${escapeHtml(t('shop.empty'))}</p>`
  meta.textContent = productCountLabel(all.length)
  more.hidden = slice.length >= all.length
}

function renderSeason() {
  if (!season) return
  const lang = getLang()
  document.documentElement.dataset.season = season.id
  const title = $('[data-hero-title]')
  title.textContent = season.title[lang]
  if (season.showYear) {
    const year = document.createElement('span')
    year.className = 'hero-year'
    year.textContent = nearestNewYear().toLocaleString(lang === 'ar' ? 'ar-EG' : 'en', { useGrouping: false })
    title.append(' ', year)
  }
  $('[data-hero-lead]').textContent = season.lead[lang]
  const cta = $('[data-hero-cta]')
  cta.href = '#shelf-season'
  cta.querySelector('span').textContent = season.shelf[lang]
  const nav = $('[data-season-nav]')
  nav.hidden = false
  nav.textContent = season.shelf[lang]
}

function renderShortcuts() {
  const ids = Object.keys(NEED_SHORTCUTS).filter((id) => id !== (winter ? 'sunscreen' : 'dryskin'))
  $('[data-needs]').innerHTML = ids
    .map(
      (id) => `
      <button type="button" class="need-card" data-need="${id}">
        <span aria-hidden="true"><svg viewBox="0 0 24 24">${NEED_SHORTCUTS[id]}</svg></span>
        ${escapeHtml(needLabel(id))}
      </button>`,
    )
    .join('')
  $('[data-deck-tries]').innerHTML = TRY_SEARCHES.map(
    (q) => `<button type="button" data-try="${escapeHtml(q)}" dir="auto">${escapeHtml(q)}</button>`,
  ).join('')
}

function renderStorefront() {
  renderSeason()
  renderShortcuts()
  $('[data-tile-sun]').hidden = winter
  $('[data-tile-vitamins]').hidden = !winter
  if (!state.catalogReady) return

  $('[data-hero-products]').innerHTML = shelves[0].pick(state.products).slice(0, 3).map(deckItem).join('')

  // The season's own shelf is already on the first card, so its products are not repeated.
  const used = new Set(shelves[0].pick(state.products).slice(0, 3))
  document.querySelectorAll('[data-deck-products]').forEach((slot) => {
    const shelf = shelves.find((s) => s.id === slot.dataset.deckProducts)
    if (!shelf || slot.closest('[hidden]')) return
    const all = shelf.pick(state.products)
    const items = all.filter((p) => !used.has(p)).slice(0, 2)
    items.forEach((p) => used.add(p))
    slot.innerHTML = items.map(deckItem).join('')
    const from = slot.closest('.deck-card').querySelector('[data-deck-from]')
    const prices = all.map((p) => Number(p.price)).filter((n) => n > 0)
    from.textContent = prices.length ? t('deck.from', { price: formatPrice(Math.min(...prices)) }) : ''
  })

  $('[data-departments]').innerHTML = DEPARTMENTS.map((slug) => {
    const category = state.categories.find((c) => c.slug === slug)
    if (!category) return ''
    return `<a class="dept-card" href="/c/${slug}/" data-listing-category="${slug}">
        <span class="dept-media">${productImage({ image: category.imageUrl }, 240)}</span>
        <span>${escapeHtml(categoryLabel(slug, category.name))}</span>
      </a>`
  }).join('')

  $('[data-brand-chips]').innerHTML = FEATURED_BRANDS.map(
    (brand) =>
      `<button type="button" class="shop-chip" data-brand="${escapeHtml(brand)}">${escapeHtml(brand)}</button>`,
  ).join('')

  renderShelves()
}

function shelfHtml({ id, items, more }) {
  if (!items.length) return ''
  return `
  <section class="store-section shelf" id="shelf-${id}" aria-labelledby="shelf-title-${id}">
    <div class="shelf-head">
      <h2 id="shelf-title-${id}">${escapeHtml(shelfTitle(id))}</h2>
      ${more ? `<button type="button" class="text-btn" data-shelf-all="${id}">${escapeHtml(t('store.seeAll'))}</button>` : ''}
      ${
        id === 'picked' || id === 'again'
          ? `<p class="shelf-note">${escapeHtml(t(`shelf.${id}Note`))} <button type="button" data-shelf-forget="${id}">${escapeHtml(t('shelf.forget'))}</button></p>`
          : ''
      }
      <div class="shelf-arrows">
        <button type="button" data-shelf-scroll="-1" aria-label="${escapeHtml(t('shelf.prev'))}">‹</button>
        <button type="button" data-shelf-scroll="1" aria-label="${escapeHtml(t('shelf.next'))}">›</button>
      </div>
    </div>
    <div class="shelf-track">${items.map(productCard).join('')}</div>
  </section>`
}

function renderShelves() {
  if (!state.catalogReady) return
  const again = readStore(LAST_ORDER_KEY, []).map?.(productById).filter(Boolean) || []
  const toRow = (s) => ({ id: s.id, items: s.pick(state.products), more: true })
  // The winter row replaces the general vitamins one.
  const rows = SHELVES.filter((s) => !(winter && s.id === 'vitamins')).map(toRow)
  const picked = pickForShopper(
    state.products,
    new Set([...Object.keys(state.cart), ...again.map((p) => p.id)]),
  )
  if (picked.length >= 4) rows.unshift({ id: 'picked', items: picked, more: false })
  if (again.length) rows.unshift({ id: 'again', items: again, more: false })

  // These sit right under the banner; everything else follows the departments.
  $('[data-shelf-lead]').innerHTML = leadShelves.map(toRow).map(shelfHtml).join('')
  $('[data-shelves]').innerHTML = rows.map(shelfHtml).join('')
}

function renderRequests() {
  const ask = (name) =>
    escapeHtml(buildWhatsAppUrl(t('store.requestMessage', { name })))
  $('[data-request-grid]').innerHTML =
    REQUEST_ITEMS.map(
      (item) => `
      <a class="request-card" href="${ask(item.name)}" target="_blank" rel="noopener noreferrer">
        <span class="request-kind">${escapeHtml(item[getLang()])}</span>
        <strong dir="auto">${escapeHtml(item.name)}</strong>
        <span class="request-cta">${escapeHtml(t('store.requestCta'))}</span>
      </a>`,
    ).join('') +
    `<a class="request-card request-card-other" href="${ask('')}" target="_blank" rel="noopener noreferrer">
        <strong>${escapeHtml(t('store.requestOther'))}</strong>
        <span class="request-cta">${escapeHtml(t('store.requestCta'))}</span>
      </a>`
  const rx = $('[data-rx-link]')
  if (rx) rx.href = buildWhatsAppUrl(t('store.rxMessage'))
}

function renderCart() {
  const count = cartCount()
  const lines = cartLines()
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = String(count)
    if (el.classList.contains('cart-badge')) el.hidden = count === 0
  })
  const pill = document.getElementById('cart-pill')
  if (pill) pill.hidden = count === 0
  const pillTotal = $('[data-cart-pill-total]')
  if (pillTotal) pillTotal.textContent = lines.length ? formatPrice(cartTotal()) : ''
  document.getElementById('bot-fab')?.setAttribute('aria-label', t('bot.openAria'))

  const body = $('[data-cart-body]')
  if (!body) return
  const canOrder = lines.length > 0 || canSendWhatsApp()
  $('[data-cart-form]').hidden = !canOrder
  $('[data-cart-footer]').hidden = !canOrder

  if (lines.length) {
    body.innerHTML = lines
      .map(
        ({ product, qty }) => `
        <div class="cart-line" data-product-id="${escapeHtml(product.id)}">
          <span class="cart-line-media">${productImage(product, 120)}</span>
          <div class="cart-line-info">
            <strong>${escapeHtml(product.title)}</strong>
            <span class="cart-line-price">${escapeHtml(formatPrice(lineAmount(product, qty)))}</span>
            <div class="cart-line-side">
              <div data-qty>${qtyControl(product)}</div>
              <button type="button" class="text-btn" data-action="remove">${escapeHtml(t('cart.remove'))}</button>
            </div>
          </div>
        </div>`,
      )
      .join('')
  } else if (canOrder) {
    const feelings = symptomBot?.getCustomerIntent?.().feelings || []
    body.innerHTML = `
      <div class="cart-delivery-summary cart-delivery-summary--intent">
        <p class="cart-delivery-summary-label">${escapeHtml(t('cart.botIntentTitle'))}</p>
        <ul class="cart-intent-list">${feelings.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>
        <p class="shop-status">${escapeHtml(t('cart.emptyFromBot'))}</p>
      </div>`
  } else {
    body.innerHTML = `<div class="cart-empty">
        <p class="shop-status">${escapeHtml(t('cart.empty'))}</p>
        <button type="button" class="btn btn-filled" data-cart-browse>${escapeHtml(t('cart.browse'))}</button>
      </div>`
  }

  $('[data-cart-total]').textContent = formatPrice(cartTotal())
  const partial = $('[data-cart-total-partial]')
  partial.hidden = !cartHasUnpricedItems()
  if (!partial.hidden) partial.textContent = t('cart.totalPartial')
}

/* -- Product window -- */

function productLink(product) {
  return hasPage(product)
    ? `${SITE_URL}/p/${product.slug}/`
    : `${SITE_URL}/?p=${encodeURIComponent(product.slug)}`
}

function openProduct(id) {
  const dialog = document.getElementById('product-dialog')
  const product = productById(id)
  if (!dialog || !product) return
  noteInterest(product, SIGNAL.open)
  const same = alternativesFor(state.products, product)
  const similar = state.products
    .filter(
      (p) =>
        p.id !== id &&
        p.image &&
        p.subcategorySlug === product.subcategorySlug &&
        !isPharmacistOnly(p) &&
        !same.products.includes(p),
    )
    .sort(
      (a, b) =>
        (b.brand === product.brand) - (a.brand === product.brand) ||
        Math.abs(a.price - product.price) - Math.abs(b.price - product.price),
    )
    .slice(0, 8)
  const ingredients = product.activeIngredients || []

  dialog.innerHTML = `
    <button type="button" class="product-close" data-product-close aria-label="${escapeHtml(t('product.close'))}">×</button>
    <div class="product-sheet">
      <div class="product-main" data-product-id="${escapeHtml(product.id)}">
        <div class="product-media">${productImage(product, 600)}</div>
        <div class="product-info">
          <p class="shop-card-brand">${escapeHtml(product.brand || product.subcategory || product.category)}</p>
          <h2 id="product-dialog-title">${escapeHtml(product.title)}</h2>
          <p class="product-price">${escapeHtml(formatPrice(product.price))}</p>
          <p class="cart-hint">${escapeHtml(t('shop.priceDisclaimer') || PRICE_DISCLAIMER)}</p>
          ${
            ingredients.length
              ? `<p class="product-ingredients"><strong>${escapeHtml(t('product.ingredients'))}:</strong> ${escapeHtml(ingredients.join(', '))}</p>`
              : ''
          }
          ${isPharmacistOnly(product) ? `<p class="product-warning">${escapeHtml(t('product.pharmacist'))}</p>` : ''}
          <div class="product-actions">
            <div data-qty>${qtyControl(product)}</div>
            <button type="button" class="btn btn-tonal" data-action="buy">${escapeHtml(t('product.buyNow'))}</button>
            <button type="button" class="text-btn" data-action="share">${escapeHtml(t('product.share'))}</button>
          </div>
        </div>
      </div>
      ${
        same.products.length
          ? `<h3>${escapeHtml(t('product.same'))}</h3>
            <p class="product-same-note">${escapeHtml(t('product.sameNote', { name: same.label }))}</p>
            <div class="shelf-track">${same.products.slice(0, 10).map(productCard).join('')}</div>`
          : ''
      }
      ${
        similar.length
          ? `<h3>${escapeHtml(t('product.similar'))}</h3><div class="shelf-track">${similar.map(productCard).join('')}</div>`
          : ''
      }
    </div>`
  if (!dialog.open) dialog.showModal()
}

function closeProduct() {
  const dialog = document.getElementById('product-dialog')
  if (dialog?.open) dialog.close()
}

/* -- Search suggestions -- */

function hideSuggestions() {
  const box = $('[data-search-suggest]')
  if (box) box.hidden = true
}

const suggestItem = (p) => `
  <button type="button" class="suggest-item" data-suggest="${escapeHtml(p.id)}">
    ${productImage(p, 100)}
    <span>${escapeHtml(p.title)}</span>
    <strong>${escapeHtml(formatPrice(p.price))}</strong>
  </button>`

function renderSuggestions() {
  const box = $('[data-search-suggest]')
  const query = $('[data-shop-search]').value.trim()
  if (!box || !state.catalogReady) return hideSuggestions()
  box.hidden = false

  if (query.length < 2) {
    box.innerHTML = `
      <p class="suggest-group">${escapeHtml(t('search.try'))}</p>
      <div class="suggest-tries">${Object.keys(NEED_SHORTCUTS)
        .map((id) => `<button type="button" data-need="${id}">${escapeHtml(needLabel(id))}</button>`)
        .join('')}</div>`
    return
  }

  const result = smartSearch(state.products, query)
  if (result.emergency) {
    box.innerHTML = urgentHtml()
    return
  }
  const { groups, products, ask, needs } = result
  // The best answers first, then a taste of each alternative.
  const rows = groups
    .slice(0, 3)
    .map((group, i) => {
      const items = group.products.slice(0, groups.length === 1 ? 6 : i ? 2 : 3).map(suggestItem).join('')
      const title = groups.length > 1 || needs.length ? `<p class="suggest-group">${escapeHtml(groupTitle(group))}</p>` : ''
      return title + items
    })
    .join('')
  const missing = ask
    ? `<p class="suggest-group">${escapeHtml(t('search.missing', { name: ask }))}</p>`
    : ''
  box.innerHTML = products.length
    ? `${missing}${rows}<button type="submit" class="suggest-all">${escapeHtml(t('store.seeResults', { n: products.length }))}</button>`
    : `<div class="suggest-empty">${missing || `<p>${escapeHtml(t('shop.empty'))}</p>`}${askLink(query)}</div>`
}

/* -- Cart + WhatsApp order -- */

function readDeliveryFields() {
  state.delivery.name = $('[data-cart-name]')?.value.trim() || ''
  state.delivery.address = $('[data-cart-address]')?.value.trim() || ''
  state.delivery.notes = $('[data-cart-notes]')?.value.trim() || ''
  state.delivery.payment = $('[name="payment"]:checked')?.value || 'cash'
}

function branchLabel(branch) {
  if (!branch) return ''
  return branch.nameKey ? t(branch.nameKey) : branch.name
}

/** Closest branch when pin exists; otherwise Tagamo3 primary for WhatsApp. */
function orderBranchId() {
  return findClosestBranch(state.delivery.lat, state.delivery.lng)?.id || PRIMARY_BRANCH_ID
}

function buildOrderMessage() {
  const lines = cartLines()
  const rows = lines.map(({ product, qty }) => {
    const amount = lineAmount(product, qty)
    return `• ${qty}× ${product.title}: ${formatPrice(amount)}`
  })
  const intent = symptomBot?.getCustomerIntent?.() || { feelings: [], turns: [] }
  const feelings = intent.feelings || []
  const parts = [t('cart.orderHello'), '']

  if (feelings.length) {
    parts.push(t('cart.orderFeel', { feel: feelings.join(getLang() === 'ar' ? '، ' : ', ') }))
    parts.push('')
  }

  // Include short first-person conversation history when the user chatted with the bot
  const userTurns = (intent.turns || []).filter((turn) => turn.role === 'user')
  if (userTurns.length > 1) {
    parts.push(t('cart.orderHistoryIntro'))
    userTurns.forEach((turn) => {
      parts.push(`• ${turn.text}`)
    })
    parts.push('')
  }

  if (rows.length) {
    parts.push(t('cart.orderWant'))
    parts.push(...rows)
    parts.push('')
    parts.push(`${t('cart.orderTotal')} ${formatPrice(cartTotal())}`)
    if (cartHasUnpricedItems()) parts.push(t('cart.totalPartial'))
    parts.push('')
  } else if (feelings.length || userTurns.length) {
    parts.push(t('cart.orderAdvice'))
    parts.push('')
  }

  const { name, address, notes, lat, lng } = state.delivery
  const closest = findClosestBranch(lat, lng)
  if (name || address || notes || lat != null) {
    parts.push(t('cart.orderAddressIntro'))
    if (name) parts.push(`${t('cart.orderName')} ${name}`)
    if (address) parts.push(`${t('cart.orderAddress')} ${address}`)
    if (notes) parts.push(`${t('cart.orderNotes')} ${notes}`)
    const link = mapsLocationUrl(lat, lng)
    if (link) parts.push(`${t('cart.orderMap')} ${link}`)
    if (closest) {
      parts.push(`${t('cart.orderBranch')} ${branchLabel(closest)}`)
    }
    parts.push('')
  }

  if (rows.length) {
    parts.push(`${t('cart.orderPay')} ${t(`cart.pay.${state.delivery.payment}`)}`)
    parts.push('')
  }

  parts.push(t('shop.priceDisclaimer') || PRICE_DISCLAIMER)
  return parts.join('\n')
}

function canSendWhatsApp() {
  if (cartCount() > 0) return true
  if (!state.checkoutFromBot) return false
  const intent = symptomBot?.getCustomerIntent?.() || { feelings: [], turns: [] }
  return (intent.feelings?.length || 0) > 0 || (intent.turns || []).some((turn) => turn.role === 'user')
}

let cartOpener = null

function openCart() {
  const drawer = document.getElementById('cart-drawer')
  if (!drawer) return
  closeProduct()
  cartOpener = document.activeElement
  $('[data-cart-sent]').hidden = true
  drawer.hidden = false
  requestAnimationFrame(() => drawer.classList.add('is-open'))
  document.body.classList.add('cart-open')
  renderCart()
  drawer.querySelector('.cart-header [data-cart-close]')?.focus()
}

function closeCart() {
  const drawer = document.getElementById('cart-drawer')
  if (!drawer?.classList.contains('is-open')) return
  drawer.classList.remove('is-open')
  document.body.classList.remove('cart-open')
  state.checkoutFromBot = false
  window.setTimeout(() => {
    if (!drawer.classList.contains('is-open')) drawer.hidden = true
  }, 280)
  if (cartOpener?.isConnected) cartOpener.focus({ preventScroll: true })
}

/** Close symptom bot and open the shared cart → WhatsApp checkout. */
function openDeliveryFromBot() {
  state.checkoutFromBot = true
  symptomBot?.close()
  openCart()
}

function setLocateStatus(message, isError = false) {
  const el = document.querySelector('[data-cart-locate-status]')
  if (!el) return
  if (!message) {
    el.hidden = true
    el.textContent = ''
    el.classList.remove('is-error')
    return
  }
  el.hidden = false
  el.textContent = message
  el.classList.toggle('is-error', isError)
}

function refreshLocateStatus() {
  const closest = findClosestBranch(state.delivery.lat, state.delivery.lng)
  if (closest) {
    setLocateStatus(t('cart.locateOkBranch', { branch: branchLabel(closest) }))
  } else if (state.delivery.lat != null) {
    setLocateStatus(t('cart.locateOk'))
  }
}

async function requestLocation({ silentUnsupported = false, offerHelp = true } = {}) {
  if (!navigator.geolocation) {
    if (!silentUnsupported) setLocateStatus(t('cart.locateUnsupported'), true)
    return
  }

  if (offerHelp) {
    const perm = await getGeolocationPermissionState()
    if (perm === 'denied') {
      setLocateStatus(t('cart.locateDenied'), true)
      await openLocationHelpModal({
        context: 'cart',
        onRetry: () => requestLocation(),
      })
      return
    }
  }

  setLocateStatus(t('cart.locatePending'))
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      state.delivery.lat = pos.coords.latitude
      state.delivery.lng = pos.coords.longitude
      refreshLocateStatus()
    },
    (err) => {
      setLocateStatus(t('cart.locateDenied'), true)
      if (offerHelp && isPermissionDeniedError(err)) {
        offerLocationRetry(err, {
          context: 'cart',
          onRetry: () => requestLocation(),
        })
      }
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
  )
}

/** iPads introduce themselves as Macs, but only they have a touch screen. */
const onComputer =
  !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) &&
  !(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

/**
 * wa.me opens the app on phones. On computers it stops at a page that asks "app or web?",
 * and we can't tell which one the shopper has set up, so the cart asks with two buttons.
 * @param {'app' | 'web' | undefined} via
 */
function openWhatsApp(message, branchId, via) {
  const link = document.createElement('a')
  link.href = buildWhatsAppUrl(message, branchId)
  if (via) {
    const query = `send?phone=${new URL(link.href).pathname.slice(1)}&text=${encodeURIComponent(message)}`
    link.href = via === 'app' ? `whatsapp://${query}` : `https://web.whatsapp.com/${query}`
  }
  if (via !== 'app') link.target = '_blank'
  link.rel = 'noopener noreferrer'
  document.body.append(link)
  link.click()
  link.remove()
}

function sendOrderOnWhatsApp(via) {
  if (!canSendWhatsApp()) return
  readDeliveryFields()
  const missingName = !state.delivery.name
  document.getElementById('cart-name-error').hidden = !missingName
  if (missingName) {
    $('[data-cart-name]')?.focus()
    return
  }
  const { name, address, payment } = state.delivery
  writeStore(DELIVERY_KEY, { name, address, payment })
  const ids = cartLines().map(({ product }) => product.id)
  if (ids.length) writeStore(LAST_ORDER_KEY, ids)
  openWhatsApp(buildOrderMessage(), orderBranchId(), via)
  $('[data-cart-sent-text]').textContent = t(onComputer ? 'cart.sentComputer' : 'cart.sent')
  $('[data-cart-sent]').hidden = false
}

function dismissBotNudge() {
  const nudge = document.getElementById('bot-nudge')
  if (nudge) {
    nudge.classList.remove('is-visible')
    window.setTimeout(() => {
      nudge.hidden = true
    }, 280)
  }
  document.getElementById('bot-fab')?.classList.remove('is-nudge')
  try {
    sessionStorage.setItem(BOT_NUDGE_KEY, '1')
  } catch {
    /* ignore */
  }
}

function maybeShowBotNudge() {
  try {
    if (sessionStorage.getItem(BOT_NUDGE_KEY) === '1') return
  } catch {
    /* ignore */
  }
  const nudge = document.getElementById('bot-nudge')
  const fab = document.getElementById('bot-fab')
  if (!nudge || !fab) return

  window.setTimeout(() => {
    if (symptomBot?.isOpen?.()) return
    try {
      if (sessionStorage.getItem(BOT_NUDGE_KEY) === '1') return
    } catch {
      /* ignore */
    }
    nudge.hidden = false
    requestAnimationFrame(() => nudge.classList.add('is-visible'))
    fab.classList.add('is-nudge')
  }, 25000)
}

/* -- Wiring -- */

/** Every product card, cart line and product window shares these actions. */
function onProductAction(event) {
  const action = event.target.closest('[data-action]')?.dataset.action
  const id = event.target.closest('[data-product-id]')?.dataset.productId
  if (!action || !id) return
  const qty = state.cart[id] || 0
  if (action === 'inc') {
    if (!qty) noteInterest(productById(id), SIGNAL.add)
    setCartQty(id, qty + 1)
  }
  if (action === 'dec') setCartQty(id, qty - 1)
  if (action === 'remove') setCartQty(id, 0)
  if (action === 'open') openProduct(id)
  if (action === 'buy') {
    if (!qty) setCartQty(id, 1)
    openCart()
  }
  if (action === 'share') {
    const btn = event.target.closest('[data-action]')
    navigator.clipboard
      ?.writeText(productLink(productById(id)))
      .then(() => {
        btn.textContent = t('product.copied')
      })
      .catch(() => {})
  }
}

function wireShop() {
  document.addEventListener('click', onProductAction)

  // Department / shelf links are real URLs for crawlers; in the app they filter in place.
  document.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    const link = event.target.closest('[data-listing-category], [data-listing-shelf]')
    if (!link || !state.catalogReady) return
    event.preventDefault()
    openListing({
      category: link.dataset.listingCategory || 'all',
      subcategory: link.dataset.listingSub || '',
      shelf: link.dataset.listingShelf || '',
    })
  })

  // Product links in the page text open the product window; without JavaScript they still work.
  document.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    const slug = event.target.closest('[data-product-link]')?.dataset.productLink
    const product = slug && state.products.find((p) => p.slug === slug)
    if (!product) return
    event.preventDefault()
    openProduct(product.id)
  })

  const search = $('[data-shop-search]')
  const form = $('[data-search-form]')
  let searchTimer = 0
  search?.addEventListener('input', () => {
    window.clearTimeout(searchTimer)
    searchTimer = window.setTimeout(renderSuggestions, 140)
  })
  search?.addEventListener('focus', renderSuggestions)
  form?.addEventListener('submit', (event) => {
    event.preventDefault()
    window.clearTimeout(searchTimer)
    openListing({ query: search.value.trim() })
  })
  form?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hideSuggestions()
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const box = $('[data-search-suggest]')
    if (box.hidden) return
    const stops = [search, ...box.querySelectorAll('button, a')]
    const next = stops.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1)
    event.preventDefault()
    stops[(next + stops.length) % stops.length].focus()
  })
  document.addEventListener('click', (event) => {
    const need = event.target.closest('[data-need]')?.dataset.need
    const attempt = need ? needLabel(need) : event.target.closest('[data-try]')?.dataset.try
    if (attempt && state.catalogReady) return openListing({ query: attempt })

    const hit = event.target.closest('[data-suggest]')
    if (hit) {
      hideSuggestions()
      openProduct(hit.dataset.suggest)
    } else if (!event.target.closest('[data-search-form]')) {
      hideSuggestions()
    }
  })

  $('[data-shop-categories]')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-category]')
    if (btn) openListing({ category: btn.dataset.category }, { scroll: false })
  })
  $('[data-shop-subcategories]')?.addEventListener('click', (event) => {
    const slug = event.target.closest('[data-subcategory]')?.dataset.subcategory
    if (!slug) return
    const { category, subcategory } = state.listing
    openListing({ category, subcategory: slug === subcategory ? '' : slug }, { scroll: false })
  })
  $('[data-shop-clear]')?.addEventListener('click', () => openListing({}, { scroll: false }))
  $('[data-shop-sort]')?.addEventListener('change', (event) => {
    state.sort = event.target.value
    state.visible = PAGE_SIZE
    renderListing()
  })
  $('[data-shop-more]')?.addEventListener('click', () => {
    state.visible += PAGE_SIZE
    renderListing()
  })
  $('[data-brand-chips]')?.addEventListener('click', (event) => {
    const brand = event.target.closest('[data-brand]')?.dataset.brand
    if (brand) openListing({ query: brand })
  })
  const onShelfClick = (event) => {
    const all = event.target.closest('[data-shelf-all]')?.dataset.shelfAll
    if (all) return openListing(shelves.find((s) => s.id === all).listing)
    const forget = event.target.closest('[data-shelf-forget]')?.dataset.shelfForget
    if (forget) {
      if (forget === 'picked') forgetTaste()
      else writeStore(LAST_ORDER_KEY, [])
      renderShelves()
      renderListing()
      return
    }
    const dir = Number(event.target.closest('[data-shelf-scroll]')?.dataset.shelfScroll)
    if (!dir) return
    const track = event.target.closest('.shelf').querySelector('.shelf-track')
    const rtl = document.documentElement.dir === 'rtl' ? -1 : 1
    track.scrollBy({ left: dir * rtl * track.clientWidth * 0.85, behavior: 'smooth' })
  }
  $('[data-shelf-lead]')?.addEventListener('click', onShelfClick)
  $('[data-shelves]')?.addEventListener('click', onShelfClick)

  const dialog = document.getElementById('product-dialog')
  dialog?.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-product-close]')) dialog.close()
  })
}

function openBot() {
  dismissBotNudge()
  symptomBot?.open()
}

function wireCart() {
  document.getElementById('bot-fab')?.addEventListener('click', openBot)
  document.getElementById('bot-nudge')?.addEventListener('click', (event) => {
    if (event.target.closest('[data-bot-nudge-dismiss]')) dismissBotNudge()
    else openBot()
  })
  document.querySelectorAll('[data-cart-open]').forEach((el) => el.addEventListener('click', openCart))
  document.querySelectorAll('[data-cart-close]').forEach((el) =>
    el.addEventListener('click', closeCart),
  )
  $('[data-cart-body]')?.addEventListener('click', (event) => {
    if (!event.target.closest('[data-cart-browse]')) return
    closeCart()
    document.getElementById('shelf-trending')?.scrollIntoView({ behavior: 'smooth' })
  })
  $('[data-cart-clear]')?.addEventListener('click', () => {
    const ids = Object.keys(state.cart)
    state.cart = {}
    writeStore(CART_KEY, state.cart)
    ids.forEach(syncProduct)
    renderStorefront()
    renderCart()
    closeCart()
  })
  $('[data-cart-locate]')?.addEventListener('click', () => requestLocation())

  $('[data-cart-whatsapp]').hidden = onComputer
  $('[data-cart-send-with]').hidden = !onComputer
  if (onComputer) $('[data-cart-sent-text]').dataset.i18n = 'cart.sentComputer'

  const form = $('[data-cart-form]')
  $('[data-cart-name]').value = state.delivery.name
  $('[data-cart-address]').value = state.delivery.address
  $(`[name="payment"][value="${state.delivery.payment}"]`).checked = true
  form?.addEventListener('submit', (event) => {
    event.preventDefault()
    sendOrderOnWhatsApp(event.submitter?.dataset.via)
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !symptomBot?.isOpen?.() && !isLocationHelpOpen()) closeCart()
  })
}

function refreshShopUi() {
  renderStorefront()
  renderListing()
  renderRequests()
  renderCart()
  symptomBot?.refresh()
  if (state.delivery.lat != null) refreshLocateStatus()
}

/** Links from landing pages, search engines and AI assistants: ?add= ?p= ?q= ?cat= */
function applyDeepLink() {
  const params = new URLSearchParams(window.location.search)
  const find = (slug) => slug && state.products.find((p) => p.slug === slug)
  // One product, or several: ?add=slug-one,slug-two
  const add = (params.get('add') || '').split(',').slice(0, 30).map(find).filter(Boolean)
  const view = find(params.get('p'))
  if (add.length) {
    add.forEach((p) => setCartQty(p.id, (state.cart[p.id] || 0) + 1))
    openCart()
  } else if (params.has('cart')) {
    openCart()
  } else if (view) {
    openProduct(view.id)
  } else if (params.get('q')) {
    openListing({ query: params.get('q').trim() })
  } else if (state.categories.some((c) => c.slug === params.get('cat'))) {
    openListing({ category: params.get('cat') })
  } else if (!params.has('lang')) {
    return
  }
  // Drop the parameters so a refresh does not add the item twice.
  window.history.replaceState(null, '', window.location.pathname + window.location.hash)
}

export async function initShop() {
  if (!document.getElementById('shop')) return

  symptomBot = initSymptomBot({
    getProducts: () => state.products,
    formatPrice,
    onAddToCart: (id) => setCartQty(id, (state.cart[id] || 0) + 1),
    onShowInShop: (query, category) => openListing({ query: query || '', category: category || 'all' }),
    getCartQty: (id) => state.cart[id] || 0,
    onContinueWhatsApp: openDeliveryFromBot,
  })

  wireShop()
  wireCart()
  refreshShopUi()
  initDeck()
  maybeShowBotNudge()
  onLangChange(refreshShopUi)

  try {
    const res = await fetch('/data/products.json')
    if (!res.ok) throw new Error(`Failed to load catalog (${res.status})`)
    const data = await res.json()
    state.products = featuredOrder(Array.isArray(data.products) ? data.products : [])
    state.categories = Array.isArray(data.categories) ? data.categories : []
    state.catalogReady = true
    refreshShopUi()
    applyDeepLink()
    // Read the catalog once while the page is idle, so the first search is instant.
    const idle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 1200))
    idle(() => smartSearch(state.products, 'panadol'))
  } catch (err) {
    console.error(err)
    $('[data-shop-grid]').innerHTML = `<p class="shop-status">${escapeHtml(t('shop.error'))}</p>`
  }
}
