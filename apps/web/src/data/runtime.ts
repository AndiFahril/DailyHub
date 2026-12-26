import { useEffect } from 'react'
import { addDays } from '@dailyhub/shared/domain/civil'
import { wall } from '@dailyhub/shared/domain/calendar'
import { dueRows } from '@dailyhub/shared/domain/finance'
import { current } from './client'
import { commit, useLedger, toast, useUI } from './store'
import { day, stamp } from '@dailyhub/shared/i18n'
import { schedule } from '@dailyhub/shared/domain/calendar'
export async function boot() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator)
    navigator.serviceWorker
      .register('/sw.js')
      .catch(() => toast('Mode luring tidak tersedia di browser ini.'))
}
export async function allowNotifications() {
  if (!('Notification' in window)) return false
  return (await Notification.requestPermission()) === 'granted'
}
export function useNotifications() {
  const { data, prefs } = useLedger()
  useEffect(() => {
    const run = () => {
      const viewer = current()
      if (!viewer || !navigator.onLine) return
      const changes = dueRows(data.tx, wall(new Date(), viewer.zone))
      if (changes.length) void commit(changes, [], 'Transaksi berulang dicatat', false)
    }
    const clock = setInterval(run, 60000)
    return () => clearInterval(clock)
  }, [data.tx])
  useEffect(() => {
    if (!prefs.notify || !('Notification' in window) || Notification.permission !== 'granted') return
    const scheduleNow = () => schedule(data, day(addDays(new Date(), -1)), day(addDays(new Date(), 2)))
    let slots = scheduleNow(),
      base = day()
    async function tick() {
      if (day() !== base) {
        base = day()
        slots = scheduleNow()
      }
      const now = Date.now(),
        last = Math.max(now - 86400000, Number(localStorage.getItem('ll-last') ?? 0))
      localStorage.setItem('ll-last', String(now))
      for (const slot of slots) {
        const fires = slot.alerts.map((o) => +slot.start - o * 60000).filter((t) => t > last && t <= now)
        if (!fires.length) continue
        const text = useUI.getState().locked
          ? 'Buka aplikasi untuk meninjau agenda.'
          : slot.row.name + ' · ' + stamp(slot.start).replace('T', ' ')
        const opts = { body: text, tag: slot.row.id + slot.occ, icon: '/icon-192.png' }
        try {
          const sw = await navigator.serviceWorker?.getRegistration()
          if (sw?.active) await sw.showNotification('DailyHub', opts)
          else new Notification('DailyHub', opts)
        } catch {
          toast(text)
        }
      }
    }
    void tick()
    const timer = setInterval(() => void tick(), 20000)
    return () => clearInterval(timer)
  }, [data, prefs.notify])
}
