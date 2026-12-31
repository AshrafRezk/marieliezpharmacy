/**
 * Product search that understands how people here actually type: English, Arabic, French and
 * Franco ("soda3", "7omoda", "wa2i shams"), with typos, by product, medicine or symptom.
 *
 * It answers in groups: what was asked for, the same active ingredient under other names, then
 * other options for the same need. When it does not know, it says so instead of guessing.
 */
import {
  ARABIC_NAMES,
  ASK_PHARMACIST,
  COMPOSITION,
  FILLER,
  LATIN_NAMES,
  MODIFIERS,
  MOLECULES,
  NEEDS,
  PREGNANT_WORDS,
} from './data/drug-knowledge.js'
import { matchRedFlag } from './data/red-flags.js'
import { normalizeText } from './search.js'

const ARABIC = /[\u0600-\u06FF]/
const FRANCO_DIGIT = /[a-z][2356789]|[2356789][a-z]/
const DOSE = /^\d+([.,]\d+)?(mg|ml|mcg|g|gm|kg|iu|l|cm|mm|s|pcs)?$/

/** Titles spell these as two words; people search for the pair. */
const MOLECULE_LABELS = {
  fusidicacid: 'fusidic acid',
  povidoneiodine: 'povidone iodine',
  silversulfadiazine: 'silver sulfadiazine',
  alphaamylase: 'alpha amylase',
  ginkgobiloba: 'ginkgo biloba',
  bacillusclausii: 'bacillus clausii',
  thiocticacid: 'thioctic acid',
  sodiumbicarbonate: 'sodium bicarbonate',
  calciumcarbonate: 'calcium carbonate',
  ivyleaf: 'ivy leaf',
}
/** Also cosmetic ingredients: searched as plain words, not as medicines. */
const COSMETIC_INGREDIENTS = new Set(['salicylicacid', 'hyaluronicacid', 'zincoxide', 'urea', 'calciumcarbonate', 'caffeine', 'glycerin'])
/** Asking for these also brings up the supplies that go with them. */
const ASK_WITH_NEED = { insulin: 'diabetes', lantus: 'diabetes', novorapid: 'diabetes', mixtard: 'diabetes' }

/** Mild, everyday needs where a different product is a fair suggestion, for medicines that mix ingredients. */
const COUNTER_NEEDS = ['heartburn', 'throat', 'drycough', 'phlegm', 'cough', 'blockednose', 'gas', 'dehydration', 'dryeye', 'burn', 'coldflu']

const GROUP_LIMIT = 24

/* -- Words -- */

function clean(value) {
  return normalizeText(
    String(value || '')
      // Franco letters written with an apostrophe
      .replace(/3['’`]/g, 'gh')
      .replace(/7['’`]/g, 'kh')
      .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/&/g, ' '),
  )
    .replace(/[-.]+/g, ' ')
    .replace(/([^\d\s])\1{2,}/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Drop the Arabic article: "للصداع" and "الصداع" are both "صداع". */
function bare(word) {
  if (!ARABIC.test(word)) return word
  const stripped = word.replace(/^(وال|بال|لل|ال)/, '')
  return stripped.length >= 2 ? stripped : word
}

const FILLER_WORDS = new Set(FILLER.flatMap((w) => clean(w).split(' ')))

function words(value) {
  const all = clean(value)
    // Here "substitute" is part of the name, not a request for an alternative
    .replace(/بديل (ال)?سكر|\b(badee?l|badil) (el |al )?so?kk?ar|sugar substitutes?/g, 'sweetener')
    .split(' ')
    .filter(Boolean)
  const useful = all.filter((w) => ![w, bare(w), w.replace(/^و/, '')].some((form) => FILLER_WORDS.has(form)))
  return (useful.length ? useful : all).map(bare)
}

const VOWEL = /[aio]/

/**
 * How a word sounds, so "bandol", "banadol", "بانادول" and "Panadol" meet. Letters that Egyptians
 * swap (p/b, v/f, z/s, c/k/q) share one symbol; ع and ء are silent; vowels count for little.
 */
function soundOfLatin(word) {
  return word
    .replace(/([aeiou])h$/, '$1')
    .replace(/[23]/g, '')
    .replace(/5/g, 'X')
    .replace(/6/g, 't')
    .replace(/7/g, 'h')
    .replace(/8/g, 'g')
    .replace(/9/g, 's')
    .replace(/x/g, 'ks')
    .replace(/sch|sh|ch/g, 'C')
    .replace(/kh/g, 'X')
    .replace(/gh/g, 'g')
    .replace(/ph/g, 'f')
    .replace(/th/g, 't')
    .replace(/dh/g, 'd')
    .replace(/ck|qu/g, 'k')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/[cq]/g, 'k')
    .replace(/p/g, 'b')
    .replace(/v/g, 'f')
    .replace(/j/g, 'g')
    .replace(/z/g, 's')
    .replace(/(?!^)w/g, 'o')
    .replace(/[ey]/g, 'i')
    .replace(/u/g, 'o')
    .replace(/(.)\1+/g, '$1')
}

const ARABIC_SOUND = {
  ا: 'a', و: 'o', ي: 'i', ء: '', ع: '', ح: 'h', ه: 'h', خ: 'X', غ: 'g', ج: 'g', ش: 'C',
  س: 's', ص: 's', ز: 's', ظ: 's', ث: 's', ذ: 'd', د: 'd', ض: 'd', ت: 't', ط: 't',
  ك: 'k', ف: 'f', ب: 'b', ل: 'l', ر: 'r', م: 'm', ن: 'n',
}

/** Arabic words get two readings when they contain ق, which is said both "k" and "2". */
function soundsOfArabic(word) {
  const read = (qaf) =>
    [...word.replace(/ه$/, 'ا')]
      .map((c, i) => (c === 'ق' ? qaf : c === 'و' && i === 0 ? 'w' : (ARABIC_SOUND[c] ?? c)))
      .join('')
      .replace(/(.)\1+/g, '$1')
  return word.includes('ق') ? [read('k'), read('')] : [read('')]
}

const sounds = (phrase) =>
  ARABIC.test(phrase)
    ? phrase.split(' ').reduce((acc, w) => acc.flatMap((a) => soundsOfArabic(w).map((b) => a + b)), [''])
    : [phrase.split(' ').map(soundOfLatin).join('')]

const consonants = (sound) => sound.replace(/[aio]/g, '').length

/** Edit distance where a wrong vowel costs little and a wrong consonant costs a lot. */
function soundDistance(a, b, limit) {
  const cost = (c) => (VOWEL.test(c) ? 0.2 : 1)
  let prev = [0]
  for (let j = 0; j < b.length; j++) prev[j + 1] = prev[j] + cost(b[j])
  for (let i = 0; i < a.length; i++) {
    const row = [prev[0] + cost(a[i])]
    let best = row[0]
    for (let j = 0; j < b.length; j++) {
      const swap = a[i] === b[j] ? 0 : Math.max(cost(a[i]), cost(b[j]))
      row[j + 1] = Math.min(prev[j] + swap, prev[j + 1] + cost(a[i]), row[j] + cost(b[j]))
      if (row[j + 1] < best) best = row[j + 1]
    }
    if (best > limit) return 99
    prev = row
  }
  return prev[b.length]
}

/* -- What each product is made of -- */

function ingredientsOf(title) {
  const known = COMPOSITION.find(([start]) => start.test(title))
  if (known) return known[1]
  return Object.keys(MOLECULES).filter((id) => MOLECULES[id][0].test(title))
}

function routeOf(title) {
  if (/ampoule|injection|intravenous|intramuscular/i.test(title)) return 'injection'
  if (/ophthalmic|\beye/i.test(title)) return 'eye'
  if (/\bear\b|otic/i.test(title)) return 'ear'
  if (/vaginal|pessar/i.test(title)) return 'vaginal'
  if (/mouth ?wash|gargle/i.test(title)) return 'mouthwash'
  if (/shampoo/i.test(title)) return 'hair'
  if (/nasal|nose/i.test(title)) return 'nose'
  if (/suppositor/i.test(title)) return 'suppository'
  if (/inhaler|nebuli/i.test(title)) return 'inhaler'
  if (/cream|ointment|gel\b|emulgel|lotion|plaster|topical|massage|spray|aerosol|antiseptic/i.test(title)) return 'skin'
  return 'mouth'
}

const strengthOf = (title) => Number(title.match(/(\d+(?:\.\d+)?)\s?mg\b/i)?.[1]) || 0

/* -- Index (built once per catalog) -- */

const indexes = new WeakMap()

function indexOf(products) {
  if (indexes.has(products)) return indexes.get(products)

  const items = new Map()
  const vocabulary = new Set()
  for (const p of products) {
    const title = clean(p.title).split(' ')
    const around = clean(`${p.brand || ''} ${p.category || ''} ${p.subcategory || ''}`).split(' ')
    // "oralb" and "closeup" should find "Oral-B" and "Close Up"
    const pairs = title.slice(0, 4).map((w, i) => (title[i + 1] ? w + title[i + 1] : w))
    title.concat(around).forEach((w) => vocabulary.add(w))
    pairs.forEach((w) => vocabulary.add(w))
    const ingredients = ingredientsOf(p.title)
    items.set(p, {
      title,
      around,
      pairs,
      ingredients,
      formula: [...ingredients].sort().join('+'),
      route: routeOf(p.title),
      strength: strengthOf(p.title),
    })
  }

  /** phrase → meaning. The first meaning to claim a phrase keeps it. */
  const phrases = new Map()
  const spoken = []
  /** `foreign`: an English or French word, which an Arabic word must not match by sound alone. */
  const learn = (phrase, meaning, foreign = false) => {
    const key = words(phrase).join(' ')
    if (!key) return
    if (!phrases.has(key)) {
      phrases.set(key, meaning)
      for (const sound of sounds(key)) spoken.push({ sound, meaning, size: consonants(sound), foreign })
    }
  }

  for (const [name, find] of [...Object.entries(ARABIC_NAMES), ...Object.entries(LATIN_NAMES)]) {
    const asked = ASK_PHARMACIST.includes(find)
    learn(name, asked ? { kind: 'ask', name: find } : { kind: 'text', text: find })
  }
  for (const [id, need] of Object.entries(NEEDS)) {
    for (const list of [need.en, need.fr, need.ar, need.fra]) {
      const foreign = list === need.en || list === need.fr
      list?.split('|').forEach((phrase) => learn(phrase, { kind: 'need', id }, foreign))
    }
  }
  for (const [id, need] of Object.entries(NEEDS)) {
    need.label.forEach((name, i) => learn(name, { kind: 'need', id }, i !== 1))
  }
  PREGNANT_WORDS.split('|').forEach((phrase) => learn(phrase, { kind: 'pregnant' }))
  for (const [id, mod] of Object.entries(MODIFIERS)) {
    mod.words.split('|').forEach((phrase) => learn(phrase, { kind: 'modifier', id }))
  }
  ASK_PHARMACIST.forEach((name) => learn(name, { kind: 'ask', name }))

  // Brands from the catalog, skipping ordinary words that merely start a title ("Dry", "Power").
  const starts = new Map()
  const brandOf = new Map(products.map((p) => [p, clean(p.brand)]))
  const inside = new Map()
  for (const p of products) {
    for (const w of new Set(items.get(p).title.slice(1))) {
      if (w !== brandOf.get(p)) inside.set(w, (inside.get(w) || 0) + 1)
    }
    const brand = brandOf.get(p)
    if (!brand) continue
    if (!starts.has(brand)) starts.set(brand, [])
    starts.get(brand).push(p)
  }
  for (const [brand, own] of starts) {
    if (brand.length < 3) continue
    if ((inside.get(brand) || 0) >= 3) continue
    learn(brand, { kind: 'brand', brand, products: own })
  }
  for (const [id, [, aliases]] of Object.entries(MOLECULES)) {
    if (COSMETIC_INGREDIENTS.has(id)) continue
    learn(MOLECULE_LABELS[id] || id, { kind: 'molecule', id })
    aliases.split(' ').filter(Boolean).forEach((name) => learn(name, { kind: 'molecule', id, name }))
  }

  const longest = Math.max(...[...phrases.keys()].map((k) => k.split(' ').length))
  const index = { items, vocabulary, vocabularyList: [...vocabulary], phrases, spoken, longest, needs: new Map() }
  indexes.set(products, index)
  return index
}

/* -- Reading the question -- */

function heard(index, tokens) {
  const phrase = tokens.join(' ')
  const franco = FRANCO_DIGIT.test(phrase)
  const local = franco || ARABIC.test(phrase)
  let best = null
  for (const sound of sounds(phrase)) {
    const size = consonants(sound)
    const short = size < (franco ? 2 : 3)
    if (size < 2 || (short && sound.length < 4)) continue
    // One wrong consonant is a typo in a long word, but a different word in a short one.
    const limit = short ? 0.2 : size >= 5 ? 1.4 : Math.min(0.8, 0.2 * Math.ceil(sound.length / 2))
    for (const entry of index.spoken) {
      if (Math.abs(entry.size - size) > 1 || (local && entry.foreign)) continue
      const distance = soundDistance(sound, entry.sound, limit)
      if (distance <= limit && (!best || distance < best.distance)) best = { distance, meaning: entry.meaning }
    }
  }
  return best?.meaning || null
}

const isCatalogWord = (index, word) =>
  index.vocabulary.has(word) ||
  (word.length >= 3 && !ARABIC.test(word) && index.vocabularyList.some((w) => w.startsWith(word)))

function understandWord(index, word, isLast) {
  if (DOSE.test(word)) return { kind: 'text', text: word }
  if (index.vocabulary.has(word)) return { kind: 'text', text: word }

  const attached = ARABIC.test(word)
    ? [word.replace(/^[لبوف]/, ''), word.replace(/ي$/, ''), word.replace(/ي$/, 'ه')]
    : [word.replace(/e?s$/, ''), word.replace(/s$/, ''), word.replace(/^(lel|lil|ll|bel|el|al|il|l)(?=.{3})/, '')]
  for (const form of attached) {
    if (form !== word && form.length >= 3 && index.phrases.has(form)) return index.phrases.get(form)
  }

  if (!ARABIC.test(word)) {
    const single = [word.replace(/s$/, ''), word.replace(/es$/, '')].find((w) => w !== word && w.length > 3 && index.vocabulary.has(w))
    if (single) return { kind: 'text', text: single }
  }

  // Still typing: "panad" is on its way to Panadol
  if (isCatalogWord(index, word)) return { kind: 'text', text: word }
  if (isLast && word.length >= 3) {
    for (const [phrase, meaning] of index.phrases) {
      if (phrase.startsWith(word) && (meaning.kind === 'need' || meaning.kind === 'ask' || meaning.kind === 'molecule')) return meaning
    }
  }
  return heard(index, [word]) || { kind: 'unknown', text: word }
}

function understand(index, query) {
  const tokens = words(query)
  const out = []
  for (let i = 0; i < tokens.length; ) {
    let found = null
    let used = 1
    for (let size = Math.min(index.longest, tokens.length - i); size >= 1 && !found; size--) {
      const window = tokens.slice(i, i + size)
      found = index.phrases.get(window.join(' '))
      if (!found && size > 1 && size <= 3 && !window.every((w) => isCatalogWord(index, w) || index.phrases.has(w))) {
        found = heard(index, window)
        // Two words that only sound right together must not swallow one that is clear on its own
        if (found && found.kind !== 'need') found = null
      }
      if (found) used = size
    }
    out.push(found || understandWord(index, tokens[i], i === tokens.length - 1))
    i += used
  }
  return out
}

/* -- Finding products -- */

function textScore(item, term) {
  const at = item.title.indexOf(term)
  if (at === 0) return 12
  if (at > 0) return 8
  if (item.pairs.includes(term)) return 10
  if (item.around.includes(term)) return 4
  if (term.length < 3 && !/^\d+$/.test(term)) return 0
  const start = item.title.findIndex((w) => w.startsWith(term))
  if (start === 0) return 7
  return start > 0 ? 4 : 0
}

/** Products that contain every word; if none does, those that contain most of them. */
function byText(index, pool, terms) {
  const scored = pool
    .map((p) => {
      const hits = terms.map((term) => textScore(index.items.get(p), term))
      const together = terms.length > 1 && index.items.get(p).title.join(' ').includes(terms.join(' ')) ? 20 : 0
      return { p, matched: hits.filter(Boolean).length, score: hits.reduce((a, b) => a + b, together) }
    })
    .filter((r) => r.matched)
  const most = Math.max(0, ...scored.map((r) => r.matched))
  if (most < Math.ceil(terms.length / 2)) return { products: [], complete: false }
  return {
    products: scored
      .filter((r) => r.matched === most)
      .sort((a, b) => b.score - a.score)
      .map((r) => r.p),
    complete: most === terms.length,
  }
}

const forKids = (p) => p.categorySlug === 'mother-baby' || MODIFIERS.kids.match.test(p.title)
const adultsFirst = (list) => [...list.filter((p) => !forKids(p)), ...list.filter(forKids)]

function forNeed(index, products, id) {
  if (index.needs.has(id)) return index.needs.get(id)
  const { find, not, only } = NEEDS[id]
  const pool = products.filter(
    (p) =>
      !not?.test(p.title) &&
      index.items.get(p).route !== 'injection' &&
      (!only || only.includes(p.categorySlug)),
  )
  const picked = new Set()
  // Grown-up versions first: "for kids" brings the children's ones forward when asked
  const ordered = adultsFirst(pool)
  for (const pattern of find) {
    for (const p of ordered) if (pattern.test(p.title)) picked.add(p)
  }
  const list = [...picked]
  index.needs.set(id, list)
  return list
}

/** Same set of active ingredients as `from`, closest form and strength first, then cheapest. */
function sameFormula(index, products, from) {
  const formulas = new Set(from.map((p) => index.items.get(p).formula).filter(Boolean))
  if (!formulas.size) return []
  const routes = new Set(from.map((p) => index.items.get(p).route))
  const strengths = from.map((p) => index.items.get(p).strength).filter(Boolean)
  const gap = (p) => {
    const { strength } = index.items.get(p)
    return strength && strengths.length ? Math.min(...strengths.map((s) => Math.abs(Math.log(s / strength)))) : 1
  }
  const injected = (p) => Number(index.items.get(p).route === 'injection')
  return products
    .filter((p) => {
      const item = index.items.get(p)
      return !from.includes(p) && isActive(p) && formulas.has(item.formula) && routes.has(item.route)
    })
    .sort((a, b) => injected(a) - injected(b) || gap(a) - gap(b) || a.price - b.price)
}

const moleculeName = (id) => {
  const name = MOLECULE_LABELS[id] || id
  return name.charAt(0).toUpperCase() + name.slice(1)
}
const formulaName = (index, p) => index.items.get(p).ingredients.map(moleculeName).join(' + ')
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1)

const isMedicine = (p) =>
  p.categorySlug === 'medicines' || ['baby-infant-medicines', 'contraceptives'].includes(p.subcategorySlug)

/** Medicines and supplements work by their ingredients; a face cream with hyaluronic acid is not a "swap". */
const isActive = (p) => isMedicine(p) || p.categorySlug === 'vitamins-supplements'

/** Other products with exactly the same active ingredients, for the product window. */
export function alternativesFor(products, product) {
  const index = indexOf(products)
  if (!isActive(product) || !index.items.get(product)?.formula) return { label: '', products: [] }
  return { label: formulaName(index, product), products: sameFormula(index, products, [product]) }
}

/** Apply "for kids", "syrup", "cream"… to a list. `strict` when nothing else may be shown. */
function shape(index, list, modifiers) {
  let out = list
  for (const id of modifiers) {
    const { match, also } = MODIFIERS[id]
    const first = out.filter((p) => match.test(p.title) || (id === 'kids' && p.categorySlug === 'mother-baby'))
    const second = also ? out.filter((p) => !first.includes(p) && also.test(p.title)) : []
    if (first.length + second.length) out = [...first, ...second]
    else if (id === 'kids') out = out.filter((p) => !isMedicine(p))
  }
  return out
}

/**
 * @returns {{
 *   groups: { id: 'direct'|'same'|'combo'|'similar'|'need'|'more', label: string, need?: string, products: object[] }[],
 *   products: object[],
 *   needs: string[],        what we understood, as NEEDS ids
 *   ask: string,            a medicine we know but do not list
 *   notes: string[],        'pregnant' | 'kids' | 'pharmacist'
 *   emergency: boolean,
 * }}
 */
export function smartSearch(products, query, { category = 'all' } = {}) {
  const empty = { groups: [], products: [], needs: [], ask: '', notes: [], emergency: false }
  if (!String(query || '').trim()) {
    return { ...empty, products: category === 'all' ? products : products.filter((p) => p.categorySlug === category) }
  }
  if (matchRedFlag(query) || matchRedFlag(clean(query))) return { ...empty, emergency: true }

  const index = indexOf(products)
  const meanings = understand(index, query)
  const of = (kind) => meanings.filter((m) => m.kind === kind)

  const modifiers = [...new Set(of('modifier').map((m) => m.id))]
  const pregnant = of('pregnant').length > 0
  const asks = of('ask')
  let needs = [...new Set(of('need').map((m) => m.id))]
  asks.forEach((m) => ASK_WITH_NEED[m.name] && needs.push(ASK_WITH_NEED[m.name]))
  // "headache pain" is about the headache
  if (needs.length > 1) needs = needs.filter((id) => id !== 'pain')
  if (pregnant && !needs.length) needs.push('pregnancy')

  const terms = of('text').flatMap((m) => clean(m.text).split(' ').filter((w) => !FILLER_WORDS.has(w)))
  const unknown = of('unknown').map((m) => m.text)
  const brands = of('brand')
  const molecules = of('molecule')
  const narrow = (list) => {
    if (!terms.length) return list
    const hit = byText(index, list, terms)
    return hit.complete ? hit.products : []
  }

  const groups = []
  const shown = new Set()
  const add = (id, label, list, extra = {}) => {
    const fresh = shape(index, list, modifiers).filter((p) => {
      if (shown.has(p) || (category !== 'all' && p.categorySlug !== category)) return false
      return !(pregnant && isMedicine(p))
    })
    fresh.forEach((p) => shown.add(p))
    if (fresh.length) groups.push({ id, label, products: fresh, ...extra })
    return fresh
  }
  const addAlternatives = (from, molecule) => {
    // One group per formula: Adol and Adol Extra are not swaps for each other
    const formulas = new Map()
    for (const p of from) {
      const { formula } = index.items.get(p)
      if (formula) formulas.set(formula, [...(formulas.get(formula) || []), p])
    }
    for (const own of [...formulas.values()].sort((a, b) => index.items.get(a[0]).ingredients.length - index.items.get(b[0]).ingredients.length)) {
      add('same', formulaName(index, own[0]), sameFormula(index, products, own).slice(0, GROUP_LIMIT))
    }
    const use =
      (molecule && MOLECULES[molecule][2]) ||
      COUNTER_NEEDS.find((id) => from.some((p) => forNeed(index, products, id).includes(p)))
    if (use && !needs.length) add('similar', '', forNeed(index, products, use).slice(0, 12), { need: use })
  }

  // The start of a product's own name always finds it, whatever else the words could mean
  const typed = clean(query)
  if (typed.includes(' ') && !index.phrases.has(words(query).join(' '))) {
    const named = products.filter((p) => index.items.get(p).title.join(' ').startsWith(typed))
    add('direct', '', named)
    const medicines = named.filter(isMedicine)
    if (medicines.length && medicines.length === named.length && new Set(named.map((p) => p.brand)).size === 1) {
      const { ingredients } = index.items.get(medicines[0])
      addAlternatives(medicines, ingredients.length === 1 ? ingredients[0] : '')
    }
  }

  let missing = ''
  const answerNeeds = () => {
    const lists = needs.map((id) => forNeed(index, products, id))
    const both = lists.length > 1 ? lists[0].filter((p) => lists.every((list) => list.includes(p))) : []
    if (both.length) {
      const hit = narrow(both)
      add('need', '', hit.length ? hit : both, { need: needs[0] })
      return
    }
    needs.forEach((id, i) => {
      const hit = narrow(lists[i])
      if (hit.length) {
        add('need', '', hit, { need: id })
        // Only a few match the exact words: keep the shelf going underneath
        if (hit.length < 8 && hit.length < lists[i].length) add('more', '', lists[i], { need: id })
        return
      }
      // "l'oreal sunscreen" with nothing in both: show what matches the words, then the need
      const near = byText(index, products, terms)
      if (near.complete) add('direct', capital(terms.join(' ')), near.products)
      add('need', '', lists[i], { need: id })
    })
  }

  // "garnier sunscreen" when Garnier has none: the sunscreens come first, then Garnier
  const brandMeetsNeed =
    !needs.length || needs.some((id) => brands.some((b) => b.products.some((p) => forNeed(index, products, id).includes(p))))
  if (!brandMeetsNeed) answerNeeds()

  for (const { brand, products: own } of brands) {
    const wanted = needs.map((id) => forNeed(index, products, id)).find((list) => own.some((p) => list.includes(p)))
    let direct = narrow(wanted ? own.filter((p) => wanted.includes(p)) : own)
    if (!direct.length) direct = own
    add('direct', capital(brand), direct)
    const medicines = direct.filter(isMedicine)
    if (medicines.length) {
      const single = medicines.map((p) => index.items.get(p).ingredients).find((list) => list.length === 1)
      addAlternatives(medicines, single?.[0])
    }
  }

  for (const { id, name } of molecules) {
    const pure = adultsFirst(products.filter((p) => index.items.get(p).formula === id))
    if (name && pure.length) missing = name
    const listed = narrow(pure)
    add(name ? 'same' : 'direct', moleculeName(id), listed.length ? listed : pure)
    const mixed = products.filter((p) => {
      const { ingredients, route } = index.items.get(p)
      return ingredients.length > 1 && ingredients.includes(id) && route !== 'injection'
    })
    add('combo', moleculeName(id), mixed.slice(0, GROUP_LIMIT))
    if (name && !pure.length && !mixed.length) missing = name
    addAlternatives([], id)
  }

  if (needs.length && !groups.length) answerNeeds()

  if (terms.length && !groups.some((g) => g.id !== 'similar')) {
    const { products: hits, complete } = byText(index, products, terms)
    if (complete || !unknown.length) add('direct', '', hits)
    // A product named in full ("cataflam 50mg") still deserves its alternatives
    const first = hits.filter((p) => isMedicine(p) && index.items.get(p).formula)
    if (complete && first.length && first.length === hits.length && new Set(hits.map((p) => p.brand)).size === 1) {
      const { ingredients } = index.items.get(first[0])
      addAlternatives(first, ingredients.length === 1 ? ingredients[0] : '')
    }
  }
  if (!meanings.some((m) => !['modifier', 'pregnant'].includes(m.kind)) && modifiers.length) {
    add('direct', '', products.filter((p) => MODIFIERS[modifiers[0]].match.test(p.title)))
  }

  const list = groups.flatMap((g) => g.products)
  const notes = []
  const medical = list.filter(isMedicine).length > list.length / 3 || needs.some((id) => NEEDS[id].ask)
  if (pregnant) notes.push('pregnant')
  else if (modifiers.includes('kids') && (medical || needs.some((id) => forNeed(index, products, id).some(isMedicine)))) notes.push('kids')
  else if (medical) notes.push('pharmacist')

  return {
    groups,
    products: list,
    needs,
    ask: capital(asks[0]?.name || missing || (list.length ? '' : unknown.join(' '))),
    notes,
    emergency: false,
  }
}

/** Flat list, for callers that only need products in order. */
export const searchProducts = (products, query, options) => smartSearch(products, query, options).products
