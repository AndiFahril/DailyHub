import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, LogOut, MonitorCog, Moon, Settings, Sun, ChevronsUpDown } from 'lucide-react'
import type { Prefs } from '@dailyhub/shared/domain/schema'
import { configure, useLedger } from '../../data/store'
import { signOut } from '../../Gate'
import { applyTheme } from './Theme'

const themes = [
  ['terang', 'Terang', Sun],
  ['gelap', 'Gelap', Moon],
  ['sistem', 'Ikuti sistem', MonitorCog],
] as const

export function AccountMenu({
  placement = 'up',
  mobile = false,
}: {
  placement?: 'up' | 'down'
  mobile?: boolean
}) {
  const { prefs } = useLedger()
  const navigate = useNavigate()
  const [openMenu, setOpenMenu] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  const initials =
    prefs.name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || 'U'

  useEffect(() => {
    if (!openMenu) return
    const first = menuRef.current?.querySelector<HTMLElement>('[role^="menuitem"]')
    first?.focus()

    function onPointerDown(e: PointerEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpenMenu(false)
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpenMenu(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [openMenu])

  function pickTheme(next: Prefs['theme']) {
    if (next === prefs.theme) return
    const prev = prefs.theme
    applyTheme(next)
    void configure({ theme: next }).catch((error) => {
      applyTheme(prev)
      throw error
    })
  }

  function handleMenuKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]'))
    if (!items.length) return
    const idx = items.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(idx + 1) % items.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(idx - 1 + items.length) % items.length]?.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      items[0]?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      items[items.length - 1]?.focus()
    } else if (e.key === 'Tab') {
      setOpenMenu(false)
    }
  }

  return (
    <div ref={wrapRef} className={'account-wrap ' + (mobile ? 'mobile-account' : '')}>
      <button
        ref={triggerRef}
        type="button"
        className={mobile ? 'avatar-btn' : 'profile'}
        aria-haspopup="menu"
        aria-expanded={openMenu}
        aria-controls={menuId}
        aria-label={mobile ? 'Menu akun' : undefined}
        onClick={() => setOpenMenu((v) => !v)}
      >
        <div className="avatar">{initials}</div>
        {!mobile && (
          <>
            <span className="grow left">
              <b>{prefs.name}</b>
              <small>Akun pribadi</small>
            </span>
            <ChevronsUpDown size={16} className="profile-caret" />
          </>
        )}
      </button>
      {openMenu && (
        <div
          id={menuId}
          ref={menuRef}
          role="menu"
          aria-label="Menu akun"
          className={'account-menu ' + placement}
          onKeyDown={handleMenuKeyDown}
        >
          <button
            type="button"
            role="menuitem"
            className="menu-item"
            onClick={() => {
              setOpenMenu(false)
              navigate('/pengaturan')
            }}
          >
            <Settings size={16} />
            <span>Pengaturan</span>
          </button>
          <div className="menu-sep" role="separator" />
          <div role="group" aria-label="Tema" className="menu-group">
            <small className="menu-label">Tema</small>
            {themes.map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                role="menuitemradio"
                aria-checked={prefs.theme === key}
                className="menu-item"
                onClick={() => pickTheme(key)}
              >
                <Icon size={16} />
                <span className="grow left">{label}</span>
                {prefs.theme === key && <Check size={15} />}
              </button>
            ))}
          </div>
          <div className="menu-sep" role="separator" />
          <button
            type="button"
            role="menuitem"
            className="menu-item danger"
            onClick={() => {
              setOpenMenu(false)
              void signOut()
            }}
          >
            <LogOut size={16} />
            <span>Keluar</span>
          </button>
        </div>
      )}
    </div>
  )
}
