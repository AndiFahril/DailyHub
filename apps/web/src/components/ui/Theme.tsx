import { Moon, Sun, MonitorCog } from 'lucide-react'
import { useLedger, configure } from '../../data/store'
import type { Prefs } from '@dailyhub/shared/domain/schema'
import { IconButton, Tabs } from './kit'
const themes = ['terang', 'gelap', 'sistem'] as const
const titles = { terang: 'Terang', gelap: 'Gelap', sistem: 'Ikuti sistem' }
const icons = { terang: Sun, gelap: Moon, sistem: MonitorCog }
export function applyTheme(theme: Prefs['theme']) {
  window.dispatchEvent(new CustomEvent('ledger-theme', { detail: theme }))
}
export function Theme({ quick = false }: { quick?: boolean }) {
  const { prefs } = useLedger()
  const theme = prefs.theme
  function pick(next: Prefs['theme']) {
    if (next === theme) return
    applyTheme(next)
    void configure({ theme: next }).catch((error) => {
      applyTheme(theme)
      throw error
    })
  }
  const Icon = icons[theme]
  const next = themes[(themes.indexOf(theme) + 1) % themes.length]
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
