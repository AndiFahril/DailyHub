import type { Row } from './domain/schema'
export function checkLinks(rows: Row[]) {
  const byId = new Map(rows.map((x) => [x.id, x]))
  if (byId.size !== rows.length) throw Error('ID ganda dalam berkas.')
  const keys = new Set<string>()
  const habitDates = new Set<string>()
  let healthProfiles = 0
  for (const r of rows) {
    const category = (id: string, parent = '') => {
      const x = byId.get(id)
      return x?.kind === 'category' && x.parent === parent
    }
    if (
      (r.kind === 'category' && r.parent && !category(r.parent)) ||
      (r.kind === 'budget' && !category(r.category)) ||
      (r.kind === 'tx' &&
        (byId.get(r.wallet)?.kind !== 'wallet' ||
          (r.type === 'Transfer'
            ? byId.get(r.to)?.kind !== 'wallet'
            : !category(r.category) || (r.sub && !category(r.sub, r.category)))))
    )
      throw Error('Referensi dompet atau kategori tidak valid di ' + r.name)
    if (r.kind === 'budget') {
      const k = r.month + r.category
      if (keys.has(k)) throw Error('Anggaran ganda.')
      keys.add(k)
    }
    if (r.kind === 'foods' && r.components.length) {
      for (const c of r.components) {
        if (c.food_id === r.id || byId.get(c.food_id)?.kind !== 'foods')
          throw Error('Referensi komponen makanan tidak valid di ' + r.name)
      }
    }
    if (r.kind === 'food_logs' && r.food_id && byId.get(r.food_id)?.kind !== 'foods') {
      throw Error('Referensi makanan tidak valid di ' + r.name)
    }
    if (r.kind === 'daily_habits') {
      if (habitDates.has(r.date)) throw Error('Catatan kebiasaan ganda pada tanggal ' + r.date)
      habitDates.add(r.date)
    }
    if (r.kind === 'user_health_profile') {
      healthProfiles += 1
      if (healthProfiles > 1) throw Error('Profil kesehatan ganda.')
    }
  }
}
