import { it, expect } from 'vitest'
import { fixture } from './fixture'
import { organization, group } from '@dailyhub/shared/domain/schema'
import { seed } from '@dailyhub/shared/seed'
it('catatan aman, pencarian isi, folder dan fokus terlindungi per akun', async () => {
  const { register, request, close } = await fixture()
  try {
    const a = (await register()).cookie,
      b = (await register()).cookie
    const task = group(seed(new Date())).task[0]
    const note = {
      kind: 'note',
      id: 'notebook',
      ...organization(),
      folder: 'Kantor',
      tags: ['desain'],
      name: 'Rapat',
      html: '<p onclick="bad()">Prototipe</p><script>alert(1)</script><a href="javascript:bad()">klik</a>',
    }
    expect((await request('/api/changes', a, { rows: [task, note], revision: 0 })).code).toBe(200)
    expect((await request('/api/entries?q=Prototipe', a)).body.rows[0].html).toBe(
      '<p>Prototipe</p><a>klik</a>',
    )
    expect((await request('/api/organize', a)).body.folders).toContain('Kantor')
    expect((await request('/api/organize', b)).body.tags).toEqual([])
    const log = { revision: 1, id: task.id, seconds: 124 }
    expect((await request('/api/focus', b, log)).code).toBe(404)
    const res = await request('/api/focus', a, log)
    expect(res.body.task.seconds).toBe(task.seconds + 124)
    expect((await request('/api/focus', a, log)).code).toBe(409)
    expect(
      (await request('/api/changes', a, { rows: [{ ...note, deleted: Date.now() }], revision: 2 })).code,
    ).toBe(200)
    expect((await request('/api/entries?trash=1', a)).body.rows[0].id).toBe(note.id)
    expect((await request('/api/entries/notebook/restore', a, { revision: 3 })).code).toBe(200)
    expect((await request('/api/entries?trash=1', a)).body.rows).toEqual([])
  } finally {
    await close()
  }
})
