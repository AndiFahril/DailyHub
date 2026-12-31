import { defaultColor } from '../../styles/palette'
import { defaultAccounts } from './defaultAccounts'
import { Money, MoneyInput } from '../../components/ui/Money'
import { Combo } from '../../components/ui/Combo'
import { Extras } from '../../components/ui/Extras'
import { Banknote, Palette, History } from 'lucide-react'
import { TxDetails } from './TxDetails'
import { useState } from 'react'
import { X } from 'lucide-react'
import { day, month, t, rp, csvList, fmt } from '@dailyhub/shared/i18n'
import {
  type Item,
  categoryFlow,
  defaultIncomePresets,
  frequencies,
  todayZone,
  walletTypes,
  txTypes,
  uid,
  schema,
} from '@dailyhub/shared/domain/schema'
import { current } from '../../data/client'
import { wall } from '@dailyhub/shared/domain/calendar'
import { commit, useLedger } from '../../data/store'
import {
  Modal,
  Input,
  Select,
  DatePicker,
  FormEnd,
  Check,
  Tabs,
  IconButton,
} from '../../components/ui/kit'
import { read, useSubmit } from '../../components/ui/submit'
import { dueRows } from '@dailyhub/shared/domain/finance'
import { icons } from './shared'
type Financial = Item<'tx' | 'category' | 'wallet' | 'debt' | 'goal' | 'budget'>
export default function FinanceForm({
  kind,
  row,
  prefill,
}: {
  kind: Financial['kind']
  row?: Financial
  prefill?: { name?: string; amount?: number; memo?: string }
}) {
  const [time] = useState(() => wall(new Date(), current()?.zone ?? todayZone))
  const { data } = useLedger(),
    tx = row?.kind === 'tx' ? row : undefined,
    cat = row?.kind === 'category' ? row : undefined
  const budget = row?.kind === 'budget' ? row : undefined,
    debt = row?.kind === 'debt' ? row : undefined
  const recentKey = 'll-recent-' + (current()?.id ?? 'local')
  const recent = (k: string) => localStorage.getItem(recentKey + '-' + k)
  const [source, setSource] = useState(
    tx?.wallet ?? data.wallet.find((x) => x.id === recent('wallet'))?.id ?? data.wallet[0]?.id ?? '',
  )
  const [dest, setDest] = useState(tx?.to || data.wallet.find((x) => x.id !== source)?.id || '')
  const [type, setType] = useState(tx?.type ?? txTypes[0])
  const [catFlow, setCatFlow] = useState<'Pengeluaran' | 'Pemasukan'>(
    cat ? categoryFlow(cat) : 'Pengeluaran',
  )
  const targetFlow: 'Pengeluaran' | 'Pemasukan' =
    kind === 'tx' && type === 'Pemasukan' ? 'Pemasukan' : kind === 'category' ? catFlow : 'Pengeluaran'
  const flowCategories = data.category.filter(
    (x) =>
      !x.parent &&
      categoryFlow(x) === targetFlow &&
      (!x.archived || x.id === tx?.category || x.id === budget?.category),
  )
  const firstForFlow = (fl: 'Pengeluaran' | 'Pemasukan') => {
    const list = data.category.filter((x) => !x.parent && !x.archived && categoryFlow(x) === fl)
    if (list.length) return list[0].id
    return fl === 'Pemasukan' ? defaultIncomePresets[0].id : ''
  }
  const [category, setCategory] = useState(
    (tx?.category || budget?.category) ??
      data.category.find(
        (x) => !x.archived && !x.parent && categoryFlow(x) === targetFlow && x.id === recent('category'),
      )?.id ??
      firstForFlow(targetFlow),
  )
  function switchType(nextType: (typeof txTypes)[number]) {
    setType(nextType)
    if (nextType === 'Transfer') return
    const nextList = data.category.filter(
      (x) => !x.parent && !x.archived && categoryFlow(x) === nextType,
    )
    if (nextList.some((x) => x.id === category)) return
    setCategory(nextList[0]?.id ?? (nextType === 'Pemasukan' ? defaultIncomePresets[0].id : ''))
  }
  const [freq, setFreq] = useState(tx?.freq ?? frequencies[0]),
    [icon, setIcon] = useState(cat?.icon ?? 'Coffee')
  const [payments, setPayments] = useState(
    row?.kind === 'goal' || row?.kind === 'debt' ? row.payments : [],
  )
  const [old, setOld] = useState(tx?.photo ?? '')
  const { submit, feedback } = useSubmit(async (fd) => {
    const get = (k: string) => read(fd, k),
      name = get('name'),
      amount = Number(get('amount')),
      id = row?.id ?? uid()
    const base = { id, kind, name, demo: row?.demo, position: row?.position }
    let raw: unknown
    const wallet = get('wallet'),
      to = get('to')
    const { defaultWallet, defaultCategory } = defaultAccounts()
    const extras: Financial[] = []
    let resolvedCategory = category
    if (kind === 'tx' && type === 'Pemasukan') {
      const preset = defaultIncomePresets.find((p) => p.id === category)
      if (preset) {
        const created: Item<'category'> = {
          id: uid(),
          kind: 'category',
          name: preset.name,
          icon: preset.icon,
          color: preset.color,
          archived: false,
          parent: '',
          flow: 'Pemasukan',
        }
        extras.push(created)
        resolvedCategory = created.id
      } else if (!resolvedCategory) {
        const fallbackInc: Item<'category'> = {
          id: uid(),
          kind: 'category',
          name: defaultIncomePresets[0].name,
          icon: defaultIncomePresets[0].icon,
          color: defaultIncomePresets[0].color,
          archived: false,
          parent: '',
          flow: 'Pemasukan',
        }
        extras.push(fallbackInc)
        resolvedCategory = fallbackInc.id
      }
    } else if (
      (kind === 'tx' || kind === 'budget') &&
      !resolvedCategory &&
      !(kind === 'tx' && type === 'Transfer')
    ) {
      extras.push({ ...defaultCategory, flow: 'Pengeluaran' })
      resolvedCategory = defaultCategory.id
    }
    if (kind === 'tx' && !wallet) extras.push(defaultWallet)
    switch (kind) {
      case 'tx':
        raw = {
          ...base,
          name:
            name ||
            data.category.find((x) => x.id === resolvedCategory && type !== 'Transfer')?.name ||
            defaultIncomePresets.find((p) => p.id === category)?.name ||
            type,
          type,
          amount,
          start: get('date') + 'T' + get('time'),
          wallet: wallet || defaultWallet.id,
          to: type === 'Transfer' ? to : '',
          category: type === 'Transfer' ? '' : resolvedCategory,
          sub: get('sub'),
          memo: get('memo'),
          tags: csvList(get('tags')),
          photo: old,
          related: get('related'),
          freq,
          interval: Number(get('interval') || 1),
          until: get('until'),
          source: tx?.source,
          posted: tx?.posted,
          except: tx?.except,
        }
        break
      case 'category':
        if (
          get('parent') &&
          !cat?.parent &&
          cat &&
          (data.tx.some((r) => r.category === cat.id) || data.budget.some((r) => r.category === cat.id))
        )
          throw Error('Kategori ini sudah digunakan sebagai kategori utama.')
        if (cat?.parent && get('parent') !== cat.parent && data.tx.some((r) => r.sub === cat.id))
          throw Error('Subkategori masih digunakan dalam transaksi.')
        raw = {
          ...base,
          icon,
          color: get('color'),
          archived: fd.has('archive'),
          parent: get('parent'),
          flow: catFlow,
        }
        break
      case 'wallet':
        raw = { ...base, type: get('walletType'), opening: Number(get('opening')) }
        break
      case 'budget':
        if (data.budget.some((x) => x.id !== id && x.category === category && x.month === get('month')))
          throw Error('Anggaran kategori ini sudah ada untuk bulan tersebut.')
        raw = {
          ...base,
          name: data.category.find((x) => x.id === category)?.name ?? 'Umum',
          category: category || defaultCategory.id,
          amount,
          month: get('month'),
        }
        break
      default:
        raw = {
          ...base,
          type: get('debtType'),
          due: get('due'),
          amount,
          payments: get('payment')
            ? [...payments, { date: get('paidOn'), amount: Number(get('payment')), note: get('note') }]
            : payments,
        }
    }
    const parsed = schema.parse(raw)
    const updates =
      parsed.kind === 'tx' ? dueRows([parsed], wall(new Date(), current()?.zone ?? todayZone)) : []
    await commit([...extras, ...(updates.length ? updates : [parsed])])
    if (parsed.kind === 'tx') {
      localStorage.setItem(recentKey + '-wallet', parsed.wallet)
      if (parsed.category) localStorage.setItem(recentKey + '-category', parsed.category)
    }
  })
  const categories = flowCategories.filter((x) => !x.archived || category === x.id)
  const categoryOptions =
    categories.length > 0
      ? categories
      : targetFlow === 'Pemasukan'
        ? defaultIncomePresets.map((p) => ({ id: p.id, name: p.name }))
        : [{ id: '', name: 'Umum (baru)' }]
  const wallets = data.wallet.length ? data.wallet : [{ id: '', name: 'Tunai (baru)' }]
  const choose = (
    <Combo
      label="Kategori"
      items={categoryOptions}
      value={category}
      onPick={setCategory}
      clear={false}
    />
  )
  const invalid =
    kind === 'tx' && type === 'Transfer' && (!dest || source === dest)
      ? 'Pilih dompet tujuan yang berbeda.'
      : undefined
  return (
    <Modal title={(row ? 'Ubah ' : 'Tambah ') + t[kind]} wide={kind === 'tx'}>
      <form className="form-grid" onSubmit={submit}>
        {kind === 'tx' && (
          <div className="span tx-form-tabs">
            <Tabs items={txTypes} value={type} onChange={switchType} />
          </div>
        )}
        {kind !== 'budget' && kind !== 'tx' && (
          <Input label="Nama" name="name" required maxLength={200} defaultValue={row?.name} />
        )}
        {kind !== 'category' && kind !== 'wallet' && (
          <Money initial={row && 'amount' in row ? row.amount : prefill?.amount} />
        )}
        {kind === 'tx' && (
          <>
            <Input
              label="Judul transaksi"
              name="name"
              maxLength={200}
              defaultValue={tx?.name ?? prefill?.name}
              placeholder="Opsional, mengikuti kategori"
            />
            {type === 'Transfer' ? (
              <Combo
                label="Dompet tujuan"
                name="to"
                items={wallets}
                value={dest}
                onPick={setDest}
                clear={false}
              />
            ) : (
              choose
            )}
            <Combo
              label="Dompet"
              name="wallet"
              value={source}
              items={wallets}
              onPick={setSource}
              clear={false}
            />
            <DatePicker
              label="Tanggal"
              required
              name="date"
              defaultValue={tx?.start.slice(0, 10) ?? time.slice(0, 10)}
            />
            {type === 'Transfer' && wallets.length < 2 && (
              <p className="span">Tambahkan dompet kedua lewat menu Dompet sebelum transfer.</p>
            )}
            <TxDetails {...{ time, tx, type, category, old, setOld, freq, setFreq }} />
          </>
        )}
        {kind === 'wallet' && (
          <>
            <Select
              name="walletType"
              options={walletTypes}
              label="Jenis dompet"
              defaultValue={row?.kind === 'wallet' ? row.type : undefined}
            />
            <Extras
              fields={[
                [
                  'Saldo awal',
                  Banknote,
                  <MoneyInput
                    name="opening"
                    label="Saldo awal (Rp)"
                    allowNegative
                    initial={row?.kind === 'wallet' ? row.opening : 0}
                  />,
                  row?.kind === 'wallet' && !!row.opening,
                ],
              ]}
            />
          </>
        )}
        {kind === 'category' && (
          <>
            <Select
              label="Jenis kategori"
              options={['Pengeluaran', 'Pemasukan']}
              value={catFlow}
              onChange={(e) => setCatFlow(e.target.value as 'Pengeluaran' | 'Pemasukan')}
            />
            <Combo
              label="Kategori induk"
              name="parent"
              initial={cat?.parent}
              clear={false}
              items={[
                { id: '', name: 'Kategori utama' },
                ...categories.filter(
                  (c) => c.id !== cat?.id && !data.category.some((x) => x.parent === cat?.id),
                ),
              ]}
            />
            <Extras
              fields={[
                [
                  'Warna dan ikon',
                  Palette,
                  <>
                    <Input
                      label="Warna"
                      type="color"
                      name="color"
                      defaultValue={cat?.color ?? defaultColor()}
                    />
                    <Check label="Arsipkan" name="archive" defaultChecked={cat?.archived} />
                    <div className="row wrap span">
                      {Object.entries(icons).map(([key, I]) => (
                        <IconButton
                          key={key}
                          label={key}
                          aria-pressed={key === icon}
                          onClick={() => setIcon(key)}
                        >
                          <I />
                        </IconButton>
                      ))}
                    </div>
                  </>,
                ],
              ]}
            />
          </>
        )}
        {kind === 'budget' && (
          <>
            {choose}
            <Input
              required
              type="month"
              label="Bulan"
              name="month"
              defaultValue={budget?.month ?? month()}
            />
          </>
        )}
        {kind === 'debt' && (
          <>
            <Select
              label="Jenis"
              options={['Hutang', 'Piutang']}
              name="debtType"
              defaultValue={debt?.type}
            />
            <DatePicker required label="Jatuh tempo" name="due" defaultValue={debt?.due ?? day()} />
          </>
        )}
        {(kind === 'debt' || kind === 'goal') && (
          <>
            <Extras
              fields={[
                [
                  kind === 'debt' ? 'Cicilan' : 'Setoran',
                  History,
                  <>
                    <h3 className="span">Riwayat {kind === 'debt' ? 'cicilan' : 'setoran'}</h3>
                    {payments.map((p, i) => (
                      <div key={i} className="between span">
                        {fmt(p.date)} · {p.note} · <span className="numeric">{rp(p.amount)}</span>
                        <IconButton
                          label="Hapus pembayaran"
                          onClick={() => setPayments(payments.filter((_, j) => j !== i))}
                        >
                          <X />
                        </IconButton>
                      </div>
                    ))}
                    <MoneyInput label="Pembayaran baru (Rp)" name="payment" min={1} />
                    <DatePicker label="Tanggal pembayaran" name="paidOn" defaultValue={day()} />
                    <Input label="Keterangan" name="note" />
                  </>,
                  !!payments.length,
                ],
              ]}
            />
          </>
        )}
        <FormEnd invalid={invalid} row={row} {...feedback} />
      </form>
    </Modal>
  )
}
