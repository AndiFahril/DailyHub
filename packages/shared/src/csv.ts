import Papa from 'papaparse'
import { csvList } from './i18n'
import { type Data, type Row, uid, schema } from './domain/schema'
const validate = (input: unknown) => schema.parse(input)
const fields = [
  'judul',
  'jenis',
  'nominal',
  'waktu',
  'dompet',
  'tujuan',
  'kategori',
  'subkategori',
  'catatan',
  'tag',
  'berulang',
  'interval',
  'hingga',
  'dibukukan',
]
export function toCSV(data: Data) {
  const names = new Map([...data.wallet, ...data.category].map((x) => [x.id, x.name]))
  return Papa.unparse(
    {
      fields,
      data: data.tx.map((x) => [
        x.name,
        x.type,
        x.amount,
        x.start,
        names.get(x.wallet),
        names.get(x.to),
        names.get(x.category),
        names.get(x.sub),
        x.memo,
        x.tags.join(', '),
        x.freq,
        x.interval,
        x.until,
        x.posted.join(', '),
      ]),
    },
    { escapeFormulae: true },
  )
}
export function fromCSV(text: string, data: Data) {
  const { data: lines, errors } = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (s) => s.trim().toLowerCase(),
  })
  if (errors.length || !lines.length) throw Error('CSV tidak valid. Gunakan format hasil ekspor.')
  const rows: Row[] = [],
    refs = [...data.category, ...data.wallet]
  function find(kind: 'wallet' | 'category', name: string, parent = '') {
    if (!name) return ''
    const found = refs.find(
      (r) => r.kind === kind && r.name === name && (r.kind === 'wallet' || r.parent === parent),
    )
    if (found) return found.id
    const id = uid()
    const ref: (typeof refs)[number] =
      kind === 'wallet'
        ? { id, kind, name, opening: 0, type: 'Tunai' }
        : { id, kind, name, icon: 'Wallet', color: '#0a8b77', parent, archived: false }
    refs.push(ref)
    rows.push(validate(ref))
    return id
  }
  for (const [i, l] of lines.entries()) {
    try {
      const category = find('category', l.kategori)
      rows.push(
        validate({
          kind: 'tx',
          id: uid(),
          type: l.jenis,
          name: l.judul,
          amount: Number(l.nominal),
          start: l.waktu,
          wallet: find('wallet', l.dompet),
          to: find('wallet', l.tujuan),
          category,
          sub: find('category', l.subkategori, category),
          memo: l.catatan ?? '',
          tags: csvList(l.tag ?? ''),
          freq: l.berulang || 'Tidak',
          interval: Number(l.interval || 1),
          until: l.hingga ?? '',
          photo: '',
          posted: csvList(l.dibukukan ?? ''),
        }),
      )
    } catch {
      throw Error('Periksa kolom CSV di baris ' + (i + 2) + '.')
    }
  }
  return rows
}
