/**
 * On a computer, wa.me stops at a "Continue to WhatsApp Web" page and shoppers give up there.
 * Send them straight to WhatsApp Web instead. Phones keep wa.me, which opens the app.
 * Loaded by the store and by every landing page.
 */
;(() => {
  const phone =
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    // iPads introduce themselves as Macs
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  if (phone) return

  const direct = (event) => {
    const link = event.target.closest?.('a[href^="https://wa.me/"]')
    if (!link) return
    const from = new URL(link.href)
    const to = new URL('https://web.whatsapp.com/send')
    to.searchParams.set('phone', from.pathname.slice(1))
    if (from.searchParams.has('text')) to.searchParams.set('text', from.searchParams.get('text'))
    link.href = to.href.replaceAll('+', '%20')
  }
  document.addEventListener('click', direct, true)
  document.addEventListener('auxclick', direct, true)
})()
