/**
 * The row of cards at the top of the home page. It scrolls natively (swipe, trackpad, keyboard);
 * this adds the arrows, the dots and a gentle slideshow that stops as soon as someone takes over.
 */
import { onLangChange, t } from './i18n.js'

const EVERY_MS = 6000

export function initDeck() {
  const deck = document.querySelector('[data-deck]')
  if (!deck) return
  const track = deck.querySelector('[data-deck-track]')
  const dots = deck.querySelector('[data-deck-dots]')
  const toggle = deck.querySelector('[data-deck-toggle]')
  const [prev, next] = deck.querySelectorAll('[data-deck-step]')
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  let playing = !calm.matches
  let resting = false

  const cards = () => [...track.children].filter((card) => !card.hidden)
  const rtl = () => document.documentElement.dir === 'rtl'
  /** Pixels from the start edge of the row to the start edge of a card. */
  const offset = (card) => {
    const box = track.getBoundingClientRect()
    const own = card.getBoundingClientRect()
    const pad = parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0
    return (rtl() ? box.right - own.right : own.left - box.left) - pad
  }
  const position = () => Math.abs(track.scrollLeft)
  const atEnd = () => position() + track.clientWidth >= track.scrollWidth - 4
  const current = () => {
    const all = cards()
    if (atEnd()) return all.length - 1
    return all.reduce((best, card, i) => (Math.abs(offset(card)) < Math.abs(offset(all[best])) ? i : best), 0)
  }

  function goTo(index) {
    const card = cards()[index]
    if (!card) return
    track.scrollBy({ left: offset(card) * (rtl() ? -1 : 1), behavior: calm.matches ? 'auto' : 'smooth' })
  }

  function refresh() {
    const active = current()
    ;[...dots.children].forEach((dot, i) => {
      if (i === active) dot.setAttribute('aria-current', 'true')
      else dot.removeAttribute('aria-current')
    })
    prev.disabled = position() < 4
    next.disabled = atEnd()
  }

  function setPlaying(on) {
    playing = on
    deck.classList.toggle('is-playing', on)
    toggle.setAttribute('aria-label', t(on ? 'deck.pause' : 'deck.play'))
  }

  function build() {
    dots.innerHTML = ''
    cards().forEach((card, i) => {
      const dot = document.createElement('button')
      dot.type = 'button'
      dot.setAttribute('aria-label', card.querySelector('h1, h2').textContent.trim())
      dot.addEventListener('click', () => {
        setPlaying(false)
        goTo(i)
      })
      dots.append(dot)
    })
    setPlaying(playing)
    refresh()
  }

  const step = (dir) => {
    setPlaying(false)
    goTo(Math.min(cards().length - 1, Math.max(0, current() + dir)))
  }
  prev.addEventListener('click', () => step(-1))
  next.addEventListener('click', () => step(1))
  toggle.addEventListener('click', () => setPlaying(!playing))

  let frame = 0
  track.addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(refresh)
    },
    { passive: true },
  )
  window.addEventListener('resize', refresh)

  // Someone is reading or using it: wait. They moved it themselves: leave it to them.
  deck.addEventListener('pointerenter', () => (resting = true))
  deck.addEventListener('pointerleave', () => (resting = false))
  deck.addEventListener('focusin', () => (resting = true))
  deck.addEventListener('focusout', () => (resting = false))
  track.addEventListener('pointerdown', () => setPlaying(false))
  track.addEventListener('wheel', (event) => Math.abs(event.deltaX) > Math.abs(event.deltaY) && setPlaying(false), {
    passive: true,
  })

  window.setInterval(() => {
    const box = track.getBoundingClientRect()
    const onScreen = box.top > -box.height / 2 && box.top < window.innerHeight / 2
    if (!playing || resting || document.hidden || !onScreen || document.querySelector('dialog[open], [data-search-suggest]:not([hidden])')) return
    goTo(atEnd() ? 0 : current() + 1)
  }, EVERY_MS)

  onLangChange(() => {
    track.scrollTo({ left: 0 })
    requestAnimationFrame(build)
  })
  build()
}
