/**
 * Compares Talabat's official assortment export (SKU, Barcode, Price, Active) with the
 * store catalog, writes a plain summary, and updates the catalog only with --apply.
 *
 *   node scripts/catalog-update.mjs link <list.csv>      once: match Talabat codes to our products
 *   node scripts/catalog-update.mjs compare <export.csv> [--apply] [--summary <file.md>] [--force]
 *
 * `link` wants a list with SKU and a name column; without names it can only match by barcode.
 * Products switched off on Talabat move to data/hidden-products.json and return when switched on.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
/** Files that name products by hand (full slugs or slug prefixes). */
const PICK_FILES = ['src/data/storefront.js', 'src/data/seasons.js', 'index.html']
const MAX_HIDDEN_SHARE = 0.25
const BIG_MOVE = 0.5

export function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch !== '"') cell += ch
      else if (src[i + 1] === '"') cell += src[++i]
      else quoted = false
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n') {
      rows.push([...row, cell])
      row = []
      cell = ''
    } else if (ch !== '\r') cell += ch
  }
  if (quoted) throw new Error('The file is cut off: a quoted value never ends')
  if (cell || row.length) rows.push([...row, cell])
  const [head = [], ...body] = rows
  const keys = head.map((h) => h.trim().toLowerCase())
  return body
    .filter((r) => r.some((v) => v.trim()))
    .map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])))
}

function requireColumns(rows, names) {
  if (!rows.length) throw new Error('The file has no products in it')
  const missing = names.filter((n) => !(n in rows[0]))
  if (missing.length) throw new Error(`The file has no column called ${missing.join(', ')}`)
}

const plain = (s) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const bareCode = (s) => s.replace(/^0+/, '')

/** Adds `sku` to products whose name, or barcode in the photo address, matches exactly one row. */
export function link(products, rows) {
  requireColumns(rows, ['sku'])
  const nameKey = ['name', 'title', 'product name', 'product_name', 'product title'].find((k) => k in rows[0])
  const index = (list, keyOf) => {
    const map = new Map()
    for (const item of list) {
      const key = keyOf(item)
      if (key) map.set(key, map.has(key) ? null : item)
    }
    return map
  }
  const rowsByName = index(rows, (r) => (nameKey ? plain(r[nameKey]) : ''))
  const rowsByBarcode = index(rows, (r) => bareCode(r.barcode || ''))
  const productsByName = index(products, (p) => plain(p.title))
  const used = new Set(products.map((p) => p.sku).filter(Boolean))
  let linked = 0
  const out = products.map((p) => {
    if (p.sku) return p
    const name = plain(p.title)
    const code = p.image?.match(/\/(\d{8,14})\.\w+$/)?.[1]
    const row = (productsByName.get(name) && rowsByName.get(name)) || (code && rowsByBarcode.get(bareCode(code)))
    if (!row?.sku || used.has(row.sku)) return p
    used.add(row.sku)
    linked++
    return { ...p, sku: row.sku }
  })
  return { products: out, linked, unlinked: out.filter((p) => !p.sku) }
}

export function compare(products, hidden, rows) {
  requireColumns(rows, ['sku', 'price', 'active'])
  const bySku = new Map()
  for (const r of rows) {
    if (!r.sku) throw new Error('A row has no product code')
    if (!['0', '1'].includes(r.active)) throw new Error(`Product ${r.sku}: "active" is "${r.active}", expected 0 or 1`)
    if (bySku.has(r.sku)) throw new Error(`Product code ${r.sku} appears twice`)
    bySku.set(r.sku, r)
  }
  const known = products.filter((p) => p.sku)
  if (!known.length) throw new Error('No product has a Talabat code yet: run the link step first')

  const result = { products: [], hidden: [], prices: [], removed: [], returned: [], badPrices: [], fresh: [] }
  const update = (p, row) => {
    const price = Number(row.price)
    if (!(price > 0)) {
      result.badPrices.push(p)
      return p
    }
    if (price === p.price) return p
    result.prices.push({ product: p, from: p.price, to: price, big: Math.abs(price - p.price) / p.price > BIG_MOVE })
    return { ...p, price, originalPrice: price }
  }
  for (const p of products) {
    const row = p.sku && bySku.get(p.sku)
    if (!p.sku) result.products.push(p)
    else if (row?.active === '1') result.products.push(update(p, row))
    else {
      result.removed.push(p)
      result.hidden.push(p)
    }
  }
  for (const p of hidden) {
    const row = bySku.get(p.sku)
    if (row?.active === '1') {
      const back = update(p, row)
      result.returned.push(back)
      result.products.push(back)
    } else result.hidden.push(p)
  }
  const seen = new Set([...products, ...hidden].map((p) => p.sku))
  result.fresh = rows.filter((r) => r.active === '1' && !seen.has(r.sku))
  result.products.sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title))
  result.unlinked = products.filter((p) => !p.sku)
  result.tooMany = result.removed.length / known.length > MAX_HIDDEN_SHARE
  return result
}

/** Hand-picked slugs or prefixes that matched a product before and match none now. */
export function lostPicks(source, before, after) {
  const picks = new Set([...source.matchAll(/["'=]([a-z0-9]+(?:-[a-z0-9]+)+)["']/g)].map((m) => m[1]))
  const hit = (list, pick) => list.some((p) => p.slug.startsWith(pick))
  return [...picks].filter((pick) => hit(before, pick) && !hit(after, pick))
}

const cell = (s) => String(s).replace(/[\r\n]+/g, ' ').replace(/[|`<>@[\]]/g, ' ')
const egp = (n) => `EGP ${n.toLocaleString('en-US')}`

export function summarise(r, lost) {
  const lines = [
    `**${r.prices.length} prices changed, ${r.removed.length} products removed, ${r.returned.length} came back, ${r.fresh.length} new.**`,
    '',
    'Nothing changes on the website until you approve this.',
  ]
  const section = (title, note, items, row, max = 100) => {
    if (!items.length) return
    lines.push('', `### ${title} (${items.length})`, '', ...(note ? [note, ''] : []))
    lines.push(...items.slice(0, max).map((i) => `- ${row(i)}`))
    if (items.length > max) lines.push(`- and ${items.length - max} more`)
  }
  const move = (c) => `${cell(c.product.title)}: ${egp(c.from)} to ${egp(c.to)}`
  section('Check these prices', 'They moved by more than half.', r.prices.filter((c) => c.big), move, 200)
  section('Hand-picked products that disappear', 'The website features these by name. Choose replacements.', lost, cell)
  section('Prices left as they were', 'Talabat sent no usable price.', r.badPrices, (p) => cell(p.title))
  section('Removed', 'Switched off on Talabat or no longer listed. They return if Talabat lists them again.', r.removed, (p) => cell(p.title))
  section('Back on sale', '', r.returned, (p) => `${cell(p.title)}, ${egp(p.price)}`)
  section('New on Talabat, not added', 'The export has no name, photo or category for these.', r.fresh, (f) => `Code ${cell(f.sku)}, barcode ${cell(f.barcode || 'none')}, EGP ${cell(f.price)}`)
  section('Other price changes', '', r.prices.filter((c) => !c.big), move)
  if (r.unlinked.length) {
    lines.push('', `### Not checked (${r.unlinked.length})`, '', 'These products have no Talabat code yet, so they stay as they are and the "last checked" date on the website does not move.')
  }
  return `${lines.join('\n')}\n`
}

function main([mode, file, ...flags]) {
  if (!['link', 'compare'].includes(mode) || !file) throw new Error('Usage: catalog-update.mjs link|compare <file.csv> [--apply] [--summary <file>] [--force]')
  const catalogFile = join(ROOT, 'public/data/products.json')
  const hiddenFile = join(ROOT, 'data/hidden-products.json')
  const catalog = JSON.parse(readFileSync(catalogFile, 'utf8'))
  const rows = parseCsv(readFileSync(file, 'utf8'))

  if (mode === 'link') {
    const r = link(catalog.products, rows)
    writeFileSync(catalogFile, JSON.stringify({ ...catalog, products: r.products }))
    console.log(`Matched ${r.linked} products. ${r.unlinked.length} still have no Talabat code.`)
    for (const p of r.unlinked.slice(0, 50)) console.log(`  ${p.title}`)
    return
  }

  const hidden = existsSync(hiddenFile) ? JSON.parse(readFileSync(hiddenFile, 'utf8')) : []
  const r = compare(catalog.products, hidden, rows)
  const source = PICK_FILES.map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n')
  const summary = summarise(r, lostPicks(source, catalog.products, r.products))
  const at = flags.indexOf('--summary')
  if (at >= 0) writeFileSync(flags[at + 1], summary)
  console.log(summary)
  if (r.tooMany && !flags.includes('--force')) {
    throw new Error(`Stopped: this would remove ${r.removed.length} products, more than a quarter of those checked. The export may be incomplete.`)
  }
  if (!flags.includes('--apply')) return
  // The site shows this date as "last checked", so it only moves when every price was checked.
  const allChecked = !r.unlinked.length && !r.badPrices.length
  writeFileSync(
    catalogFile,
    JSON.stringify({ ...catalog, scrapedAt: allChecked ? new Date().toISOString() : catalog.scrapedAt, products: r.products }),
  )
  mkdirSync(dirname(hiddenFile), { recursive: true })
  writeFileSync(hiddenFile, `${JSON.stringify(r.hidden, null, 1)}\n`)
  console.log('Catalog updated.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2))
  } catch (err) {
    console.error(err.message)
    process.exit(1)
  }
}
