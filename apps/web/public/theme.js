;(() => {
  const html = document.documentElement
  const mode = matchMedia('(prefers-color-scheme: dark)')
  let value = mode.matches ? 'gelap' : 'terang'
  try {
    const saved = localStorage.getItem('ll-display-theme')
    if (saved === 'gelap' || saved === 'terang') value = saved
  } catch {
    /* Mode privat */
  }
  function apply() {
    const dark = value === 'gelap'
    html.classList.toggle('dark', dark)
    html.dataset.theme = dark ? 'gelap' : 'terang'
    html.style.colorScheme = dark ? 'dark' : 'light'
    const bg =
      getComputedStyle(html).getPropertyValue('--bg-app').trim() ||
      getComputedStyle(html).getPropertyValue('--bg').trim() ||
      (dark ? '#080f1e' : '#f5f7fc')
    if (bg) document.querySelector('meta[name="theme-color"]').content = bg
    document.querySelector('link[rel="icon"]').href = dark ? '/mark-dark.svg' : '/mark.svg'
  }
  function transition() {
    if (!html.hasAttribute('data-ready') || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply()
      return
    }
    if (document.startViewTransition) {
      html.classList.add('vt-switching')
      const vt = document.startViewTransition(apply)
      vt.finished.finally(() => html.classList.remove('vt-switching'))
    } else {
      html.classList.add('theme-changing')
      apply()
      setTimeout(() => html.classList.remove('theme-changing'), 180)
    }
  }
  apply()
  document.addEventListener('DOMContentLoaded', apply)
  mode.addEventListener('change', () => {
    if (value === 'sistem') transition()
  })
  window.addEventListener('ledger-theme', (e) => {
    const next =
      e.detail === 'gelap' || e.detail === 'terang' ? e.detail : mode.matches ? 'gelap' : 'terang'
    const changed = value !== next
    value = next
    try {
      localStorage.setItem('ll-display-theme', value)
    } catch {
      /* Penyimpanan lokal opsional. */
    }
    if (changed) transition()
    else apply()
    requestAnimationFrame(() => html.setAttribute('data-ready', ''))
  })
})()
