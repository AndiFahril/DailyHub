import { Theme, applyTheme } from './components/ui/Theme'
import { lazy, Suspense, useState, useEffect, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, NavLink, Routes, Route, useLocation, Navigate } from 'react-router-dom'
import {
  Bell,
  Plus,
  CalendarDays,
  HeartPulse,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  NotebookPen,
  PanelLeft,
  Search,
  Settings as SettingsIcon,
  Wallet,
  Wrench,
  X,
} from 'lucide-react'
import { LedgerContext, db, useUI, open, historyStep, useLedger } from './data/store'
import { useNotifications } from './data/runtime'
import { group, defaults } from '@dailyhub/shared/domain/schema'
import { addDays } from '@dailyhub/shared/domain/civil'
import { schedule } from '@dailyhub/shared/domain/calendar'
import { budget } from '@dailyhub/shared/domain/finance'
import { day, fmt, t } from '@dailyhub/shared/i18n'
import { Button, IconButton, Loading, Toast } from './components/ui/kit'
import { AccountMenu } from './components/ui/AccountMenu'
import { Dialogs } from './components/ui/Dialogs'
const Lock = lazy(() => import('./features/settings').then((m) => ({ default: m.Lock })))
import { useClock } from './features/notes/Focus'
const Dashboard = lazy(() => import('./features/dashboard')),
  Calendar = lazy(() => import('./features/calendar')),
  Finance = lazy(() => import('./features/finance')),
  Notes = lazy(() => import('./features/notes')),
  Health = lazy(() => import('./features/health')),
  Utilities = lazy(() => import('./features/utilities')),
  Settings = lazy(() => import('./features/settings'))
const main = [
  ['/', LayoutDashboard, t.home],
  ['/keuangan', Wallet, t.finance],
  ['/kalender', CalendarDays, t.calendar],
  ['/catatan', NotebookPen, t.notes],
  ['/kesehatan', HeartPulse, t.health],
] as const
const tools = [['/utilities', Wrench, 'Quick Utilities']] as const
function Sidebar({ mobileOpen, onCloseMobile }: { mobileOpen: boolean; onCloseMobile: () => void }) {
  const link = ([url, I, label]: readonly [string, typeof Wallet, string]) => (
    <NavLink
      key={url}
      to={url}
      end={url === '/'}
      title={label}
      data-tooltip={label}
      aria-label={label}
      onClick={onCloseMobile}
      className={({ isActive }) => 'nav-item ' + (isActive ? 'active' : '')}
    >
      <I aria-hidden="true" />
      <span>{label}</span>
    </NavLink>
  )
  return (
    <>
      {mobileOpen && <div className="side-backdrop" aria-hidden="true" onClick={onCloseMobile} />}
      <aside className={'side' + (mobileOpen ? ' mobile-open' : '')} aria-label="Navigasi samping">
        <div className="side-head">
          <Link className="brand" to="/" aria-label="DailyHub" onClick={onCloseMobile}>
            <img src="/mark.svg" alt="" width={48} height={48} />
            <span>DailyHub</span>
          </Link>
          <IconButton className="icon side-close" label="Tutup menu navigasi" onClick={onCloseMobile}>
            <X />
          </IconButton>
        </div>
        <nav aria-label="Menu utama">
          <span className="nav-group" aria-hidden="true">
            Utama
          </span>
          {main.map(link)}
          <span className="nav-group" aria-hidden="true">
            Alat
          </span>
          {tools.map(link)}
        </nav>
        <div className="grow" />
        <nav className="side-foot" aria-label="Menu lainnya">
          {link(['/pengaturan', SettingsIcon, t.settings])}
        </nav>
        <AccountMenu placement="up" />
      </aside>
    </>
  )
}
function Top({
  toggle,
  collapsed,
  mobileOpen,
  openMobile,
}: {
  toggle: () => void
  collapsed: boolean
  mobileOpen: boolean
  openMobile: () => void
}) {
  const { data } = useLedger()
  const pinEnabled = useUI((s) => s.pinEnabled)
  const hasAlerts = useMemo(() => {
    const today = day()
    const slots = schedule(data, today, day(addDays(new Date(), 7))).some(
      (x) => x.alerts.length && +x.end > Date.now(),
    )
    const warnings = data.budget.some((b) => today.startsWith(b.month) && budget(b, data.tx).warning)
    return slots || warnings
  }, [data])
  return (
    <header className="top between">
      <div className="row">
        <IconButton
          className="icon side-toggle"
          label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          aria-expanded={!collapsed}
          onClick={toggle}
        >
          <PanelLeft />
        </IconButton>
        <IconButton
          className="icon mobile-menu-btn"
          label="Buka menu navigasi"
          aria-expanded={mobileOpen}
          onClick={openMobile}
        >
          <Menu />
        </IconButton>
        <span className="top-date">
          <CalendarDays aria-hidden="true" />
          {fmt(new Date(), 'EEEE, d MMMM yyyy')}
        </span>
        <Link className="brand mobile-brand" to="/">
          <img src="/mark.svg" alt="" width={28} height={28} />
          <span className="brand-text">DailyHub</span>
        </Link>
      </div>
      <div className="row actions">
        <button
          type="button"
          className="search"
          aria-label={t.search}
          aria-keyshortcuts="Control+K Meta+K"
          onClick={() => open('search')}
        >
          <Search aria-hidden="true" />
          <span className="grow">Cari apa saja...</span>
          <kbd>Ctrl K</kbd>
        </button>
        <Theme quick />
        <IconButton className="icon alerts" label="Pengingat" onClick={() => open('alerts')}>
          <Bell />
          {hasAlerts && <i aria-hidden="true" />}
        </IconButton>
        {pinEnabled && (
          <IconButton label="Kunci" onClick={() => useUI.setState({ locked: true })}>
            <LockKeyhole />
          </IconButton>
        )}
        <Button className="primary create" aria-label="Tambah" onClick={() => open('quick')}>
          <Plus aria-hidden="true" />
          <span>Tambah</span>
        </Button>
        <AccountMenu placement="down" mobile />
      </div>
    </header>
  )
}
function Shell() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const status = () => setOnline(navigator.onLine)
    window.addEventListener('offline', status)
    window.addEventListener('online', status)
    return () => {
      window.removeEventListener('offline', status)
      window.removeEventListener('online', status)
    }
  }, [])
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [collapse, setCollapse] = useState(() => {
    try {
      return localStorage.getItem('dailyhub-side-collapsed') === '1'
    } catch {
      return false
    }
  })
  const toggle = () =>
    setCollapse((prev) => {
      const next = !prev
      try {
        localStorage.setItem('dailyhub-side-collapsed', next ? '1' : '0')
      } catch {
        /* Penyimpanan lokal opsional */
      }
      return next
    })
  const { pathname } = useLocation()
  const { prefs } = useLedger()
  useEffect(() => {
    if (prefs.welcome && navigator.onLine) open('tour')
  }, [prefs.welcome])
  useEffect(() => {
    setMobileNavOpen(false)
    if (!prefs.welcome) open()
    window.scrollTo(0, 0)
    const titles: Record<string, string> = {
      '/': t.home,
      '/keuangan': t.finance,
      '/kalender': t.calendar,
      '/catatan': t.notes,
      '/kesehatan': t.health,
      '/utilities': 'Quick Utilities',
      '/pengaturan': t.settings,
    }
    const base = '/' + pathname.split('/')[1]
    document.title = (titles[base] ?? t.home) + ' · DailyHub'
  }, [pathname, prefs.welcome])
  useEffect(() => {
    if (!mobileNavOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileNavOpen])
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || useUI.getState().view) return
      if (e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open('search')
      }
      if ((e.target as HTMLElement).closest('input,select,textarea,[contenteditable]')) return
      if (e.key.toLowerCase() === 'z') {
        e.preventDefault()
        void historyStep(!e.shiftKey)
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])
  return (
    <div className={'shell ' + (collapse ? 'compact' : '')}>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Ke konten
      </a>
      <Sidebar mobileOpen={mobileNavOpen} onCloseMobile={() => setMobileNavOpen(false)} />
      <div className="workspace">
        <Top
          toggle={toggle}
          collapsed={collapse}
          mobileOpen={mobileNavOpen}
          openMobile={() => setMobileNavOpen(true)}
        />
        <main id="main" tabIndex={-1}>
          {!online && (
            <p className="warning" role="status">
              Mode luring · Anda dapat membaca data. Sambungkan kembali sebelum menyunting.
            </p>
          )}
          <Suspense fallback={<Loading />}>
            <Routes key={pathname}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/dashboard" element={<Navigate to="/" replace />} />
              <Route path="/keuangan/:part?" element={<Finance />} />
              <Route path="/kalender" element={<Calendar />} />
              <Route path="/catatan" element={<Notes />} />
              <Route path="/kesehatan" element={<Health />} />
              <Route path="/utilities/:tool?" element={<Utilities />} />
              <Route path="/pengaturan" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </Suspense>
        </main>
      </div>
      <Suspense fallback={<Loading />}>
        <Dialogs />
      </Suspense>
      <Toast />
    </div>
  )
}
function Ready() {
  const locked = useUI((s) => s.locked),
    { prefs } = useLedger()
  useNotifications()
  useClock()
  useEffect(() => {
    applyTheme(prefs.theme)
    document.documentElement.dataset.density = prefs.density
  }, [prefs.theme, prefs.density])
  return locked ? (
    <Suspense fallback={<Loading />}>
      <Lock />
    </Suspense>
  ) : (
    <Shell />
  )
}
export default function App() {
  const rows = useLiveQuery(() => db.rows.toArray()),
    prefs = useLiveQuery(() => db.prefs.get('app'))
  const preview = useUI((s) => s.preview),
    previewPrefs = useUI((s) => s.previewPrefs)
  const data = useMemo(() => {
    if (!preview) return group(rows ?? [])
    const draft = new Map(preview.map((x) => [x.id, x]))
    return group((rows ?? []).map((x) => draft.get(x.id) ?? x))
  }, [rows, preview])
  useEffect(() => {
    if (!preview || !rows) return
    const byId = new Map(rows.map((x) => [x.id, x]))
    if (
      preview.every((r) => JSON.stringify(byId.get(r.id)) === JSON.stringify(r)) &&
      useUI.getState().preview === preview
    )
      useUI.setState({ preview: undefined })
  }, [rows, preview])
  useEffect(() => {
    if (!previewPrefs || !prefs) return
    const key = previewPrefs.order ? 'order' : 'folderOrder'
    if (
      JSON.stringify(prefs[key]) === JSON.stringify(previewPrefs[key]) &&
      useUI.getState().previewPrefs === previewPrefs
    )
      useUI.setState({ previewPrefs: undefined })
  }, [prefs, previewPrefs])
  const [, refresh] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => refresh((n) => n + 1), 60000)
    return () => clearInterval(timer)
  }, [])
  if (!rows || !prefs) return <Loading />
  return (
    <LedgerContext.Provider value={{ data, prefs: { ...(prefs ?? defaults), ...previewPrefs } }}>
      <Ready />
    </LedgerContext.Provider>
  )
}
