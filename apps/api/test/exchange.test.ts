import { expect, it } from 'vitest'
import { fixture } from './fixture'
import { clearDemo, demoRows } from '@dailyhub/shared/demo'
it('demo, ekspor dan validasi sebelum impor tanpa mencampur data', async () => {
  const { register, request, close } = await fixture()
  try {
    const { cookie } = await register(),
      b = (await register()).cookie
    const rows = demoRows([], new Date(), 'Asia/Makassar')
    expect(clearDemo(rows).remove.length).toBe(rows.length)
    expect(() => demoRows(rows, new Date(), 'Asia/Makassar')).toThrow()
    expect((await request('/api/changes', cookie, { rows, revision: 0 })).code).toBe(200)
    for (const format of ['csv', 'json', 'ics']) {
      const file = await request('/api/export?format=' + format, cookie)
      expect(file.code).toBe(200)
      const preview = await request('/api/import/preview', b, file.body)
      expect(preview.code).toBe(200)
      expect(preview.body.rows.length).toBeGreaterThan(0)
      if (format === 'json')
        expect(
          (await request('/api/changes', b, { ...preview.body, replace: true, revision: 0 })).code,
        ).toBe(200)
    }
    expect((await request('/api/changes', cookie, { ...clearDemo(rows), revision: 1 })).code).toBe(200)
    expect((await request('/api/snapshot', cookie)).body.rows).toHaveLength(0)
    expect((await request('/api/import/preview', cookie, { format: 'json', content: '{}' })).code).toBe(
      400,
    )
  } finally {
    await close()
  }
})
