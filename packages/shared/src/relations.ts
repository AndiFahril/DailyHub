import type { Row } from './domain/schema'
export function checkLinks(rows: Row[]) {
  const byId = new Map(rows.map((x) => [x.id, x]))
  if (byId.size !== rows.length) throw Error('ID ganda dalam berkas.')
  const keys = new Set<string>()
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
  }
}
