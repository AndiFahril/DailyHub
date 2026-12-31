import { Moon, Sun } from 'lucide-react'
import { useLedger, configure } from '../../data/store'
import type { Prefs } from '@dailyhub/shared/domain/schema'
import { IconButton, Tabs } from './kit'

const themes = ['terang', 'gelap'] as const
export type ActiveTheme = (typeof themes)[number]
const titles: Record<ActiveTheme, string> = { terang: 'Terang', gelap: 'Gelap' }
const icons = { terang: Sun, gelap: Moon }

export function normalizeTheme(theme: Prefs['theme'] | string | undefined): ActiveTheme {
  if (theme === 'gelap' || theme === 'terang') return theme
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'gelap'
    : 'terang'
}

export function applyTheme(theme: Prefs['theme']) {
  window.dispatchEvent(new CustomEvent('ledger-theme', { detail: normalizeTheme(theme) }))
}

export function Theme({ quick = false }: { quick?: boolean }) {
  const { prefs } = useLedger()
  const theme = normalizeTheme(prefs.theme)
  function pick(next: ActiveTheme) {
    if (next === theme && prefs.theme === next) return
    applyTheme(next)
    void configure({ theme: next }).catch((error) => {
      applyTheme(theme)
      throw error
    })
  }
  const Icon = icons[theme]
  const next: ActiveTheme = theme === 'terang' ? 'gelap' : 'terang'
  if (quick)
    return (
      <IconButton
        label={'Tema ' + titles[theme] + '. Ganti ke ' + titles[next]}
        onClick={() => pick(next)}
      >
        <Icon />
      </IconButton>
    )
  return (
    <div className="field theme-options" role="group" aria-label="Tema">
      <span>Tema</span>
      <Tabs
        items={themes}
        value={theme}
        onChange={pick}
        render={(key) => {
          const Symbol = icons[key]
          return (
            <>
              <Symbol size={16} />
              {titles[key]}
            </>
          )
        }}
      />
    </div>
  )
}
