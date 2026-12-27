import { useState, useEffect } from 'react'
import { Combo } from '../../components/ui/Combo'
import { Button, Input, Modal, Progress } from '../../components/ui/kit'
import { serial, logTime } from '../../data/client'
import { db, toast, useLedger } from '../../data/store'
import { create } from 'zustand'
import { z } from 'zod'
type Session = { id: string; start: number; duration: number; elapsed: number }
const key = 'll-running'
function readTimer() {
  try {
    return z
      .object({
        id: z.string(),
        start: z.number(),
        duration: z.number().positive(),
        elapsed: z.number().nonnegative(),
      })
      .parse(JSON.parse(localStorage.getItem(key) ?? 'null'))
  } catch {
    return undefined
  }
}
const useTimer = create<{ session?: Session }>(() => ({ session: readTimer() }))
window.addEventListener('storage', (e) => {
  if (e.key === key) useTimer.setState({ session: readTimer() })
})
export function resetTimer() {
  store()
  localStorage.removeItem('ll-task')
}
function store(session?: Session) {
  if (session) localStorage.setItem(key, JSON.stringify(session))
  else localStorage.removeItem(key)
  useTimer.setState({ session })
}
function spent(s: Session) {
  return Math.min(
    s.duration,
    s.elapsed + (s.start ? Math.max(0, Math.floor((Date.now() - s.start) / 1000)) : 0),
  )
}
let saving = false
async function finish(s: Session) {
  if (saving) return
  if (
    JSON.stringify(readTimer()) !==
    JSON.stringify({ id: s.id, start: s.start, duration: s.duration, elapsed: s.elapsed })
  )
    return
  const seconds = spent(s)
  if (!seconds) {
    store()
    return
  }
  saving = true
  try {
    await serial(async () => {
      const task = await logTime(s.id, seconds)
      await db.rows.put(task)
    })
    store()
  } catch (e) {
    store({ ...s, start: 0, elapsed: seconds })
    toast(e instanceof Error ? e.message : 'Sesi dijeda. Coba simpan lagi.')
    return
  } finally {
    saving = false
  }
  toast('Fokus tercatat · ' + Math.floor(seconds / 60) + ' mnt ' + (seconds % 60) + ' dtk')
}
export function useClock(display = false) {
  const s = useTimer((x) => x.session),
    [, tick] = useState(0)
  useEffect(() => {
    if (!s?.start) return
    const timer = setInterval(() => {
      if (!display && spent(s) >= s.duration) void finish(s)
      if (display) tick((t) => t + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [s, display])
  return s
}
export default function Focus() {
  const { data } = useLedger(),
    s = useClock(true)
  const tasks = data.task.filter((r) => !r.archived && !r.deleted && r.status !== 'Done')
  const [task, set] = useState(
    s?.id ?? tasks.find((r) => r.id === localStorage.getItem('ll-task'))?.id ?? tasks[0]?.id ?? '',
  )
  const [minutes, choose] = useState(25)
  const left = s ? s.duration - spent(s) : minutes * 60
  const percent = s ? (spent(s) / s.duration) * 100 : 0
  return (
    <Modal title="Timer fokus">
      <div className="stack focus-body">
        {s ? (
          <div className="focus-task-head">
            <span className={'pill ' + (s.start ? 'task-status-done' : '')}>
              {s.start ? 'Sedang fokus' : 'Dijeda'}
            </span>
            <b>{tasks.find((t) => t.id === task)?.name ?? 'Tugas aktif'}</b>
            <small>Target sesi: {Math.round(s.duration / 60)} menit</small>
          </div>
        ) : (
          <Combo items={tasks} label="Tugas" value={task} clear={false} onPick={set} />
        )}
        {!tasks.length && <p>Buat tugas aktif untuk mencatat waktu.</p>}
        <div className="focus-display">
          <div className="timer">
            {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}
          </div>
          {s && <Progress value={percent} label="Progres fokus" />}
        </div>
        {!s ? (
          <>
            <div className="focus-presets" role="group" aria-label="Durasi cepat">
              {[15, 25, 45, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  className="btn"
                  aria-pressed={minutes === m}
                  onClick={() => choose(m)}
                >
                  {m} mnt
                </button>
              ))}
            </div>
            <Input
              label="Durasi (menit)"
              type="number"
              min={1}
              max={180}
              value={minutes}
              onChange={(e) => choose(Number(e.target.value))}
            />
            <Button
              className="primary"
              disabled={!task || !Number.isInteger(minutes) || minutes < 1 || minutes > 180}
              onClick={() => store({ id: task, start: Date.now(), elapsed: 0, duration: minutes * 60 })}
            >
              Mulai fokus
            </Button>
          </>
        ) : (
          <div className="row focus-actions">
            <Button
              className="danger"
              onClick={() => {
                if (confirm('Buang sesi fokus ini?')) store()
              }}
            >
              Buang
            </Button>
            <Button onClick={() => store({ ...s, start: s.start ? 0 : Date.now(), elapsed: spent(s) })}>
              {s.start ? 'Jeda' : 'Lanjutkan'}
            </Button>
            <Button className="primary" onClick={() => finish(s)}>
              Akhiri & catat
            </Button>
          </div>
        )}
        <small>Timer tetap berjalan saat panel ditutup. Sesi dicatat ke tugas saat selesai.</small>
      </div>
    </Modal>
  )
}
