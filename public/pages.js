/**
 * Cart on the static landing pages: "Add to cart" fills the store's cart in place,
 * so shoppers can keep browsing and send everything in one WhatsApp order.
 * Shares its storage with src/shop.js.
 */
;(() => {
  const KEY = 'marieliez-cart-v1'
  const lang = document.documentElement.lang
  const text = {
    en: { bar: (n, count) => `${n} ${count === 1 ? 'item' : 'items'} in your cart`, finish: 'Finish on WhatsApp', inCart: 'in cart' },
    ar: { bar: (n) => `السلة: ${n}`, finish: 'كمّل على واتساب', inCart: 'في السلة' },
    fr: { bar: (n, count) => `${n} ${count === 1 ? 'article' : 'articles'} au panier`, finish: 'Finir sur WhatsApp', inCart: 'au panier' },
  }[lang]
  const num = (n) => n.toLocaleString({ ar: 'ar-EG', fr: 'fr-FR' }[lang] || 'en')

  const read = () => {
    try {
      const cart = JSON.parse(localStorage.getItem(KEY))
      return cart && typeof cart === 'object' && !Array.isArray(cart) ? cart : {}
    } catch {
      return {}
    }
  }

  const bar = document.createElement('a')
  bar.className = 'cart-bar'
  bar.href = `/?${lang === 'en' ? '' : `lang=${lang}&`}cart=1`
  bar.hidden = true
  const status = document.createElement('p')
  status.className = 'sr-only'
  status.setAttribute('role', 'status')
  document.body.append(bar, status)

  function render() {
    const cart = read()
    const count = Object.values(cart).reduce((sum, qty) => sum + (Number(qty) || 0), 0)
    bar.hidden = count === 0
    document.body.classList.toggle('has-cart', count > 0)
    const items = text.bar(num(count), count)
    bar.innerHTML = `<span>${items}</span><strong>${text.finish}</strong>`
    document.querySelectorAll('a.add[data-id]').forEach((link) => {
      const qty = cart[link.dataset.id]
      link.dataset.label ||= link.textContent
      link.textContent = qty ? `✓ ${num(qty)} ${text.inCart}` : link.dataset.label
    })
    return items
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a.add[data-id]')
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return
    const cart = read()
    cart[link.dataset.id] = (Number(cart[link.dataset.id]) || 0) + 1
    try {
      localStorage.setItem(KEY, JSON.stringify(cart))
    } catch {
      return // Storage is blocked: follow the link, which adds the item in the store.
    }
    event.preventDefault()
    status.textContent = render()
  })

  render()
  window.addEventListener('pageshow', render)
  window.addEventListener('storage', render)
})()
