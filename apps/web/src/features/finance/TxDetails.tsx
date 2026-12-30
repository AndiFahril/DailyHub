import { Input, Select, TimePicker, DatePicker, IconButton, Button } from '../../components/ui/kit'
import { Combo, Related, Suggest } from '../../components/ui/Combo'
import { Extras, AutoArea } from '../../components/ui/Extras'
import { X, Clock, Tag, Repeat, ReceiptText, NotebookPen, Link2, Layers, ImagePlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { photo } from './receipt'
function Receipt({ old, setOld }: { old: string; setOld: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [problem, set] = useState(''),
    [busy, wait] = useState(false)
  return (
    <div className="span receipt-field">
      <input
        ref={ref}
        hidden
        type="file"
        aria-label="Foto struk"
        accept="image/png,image/jpeg,image/webp"
        onChange={async (e) => {
          const file = e.target.files?.item(0)
          if (!file) return
          wait(true)
          set('')
          e.target.value = ''
          try {
            if (!file.size) throw Error('Berkas foto kosong.')
            const raw = await photo(file, '')
            const image = new Image()
            image.src = raw
            await image.decode()
            setOld(raw)
          } catch {
            set('Pilih foto JPEG, PNG atau WebP yang valid, maksimal 5 MB.')
          } finally {
            wait(false)
          }
        }}
      />
      <Button disabled={busy} aria-invalid={busy} onClick={() => ref.current?.click()}>
        <ImagePlus />
        {busy ? 'Memuat foto…' : 'Pilih foto struk'}
      </Button>
      <small>JPEG, PNG atau WebP · maks. 5 MB</small>
      {old && (
        <div className="row">
          <img className="receipt" src={old} alt="Struk tersimpan" width={160} height={160} />
          <IconButton label="Hapus foto" onClick={() => setOld('')}>
            <X />
          </IconButton>
        </div>
      )}
      {problem && (
        <small role="alert" className="negative">
          {problem}
        </small>
      )}
    </div>
  )
}
import { frequencies, type Tx } from '@dailyhub/shared/domain/schema'
import { useLedger } from '../../data/store'
export function TxDetails({
  time,
  tx,
  type,
  category,
  old,
  setOld,
  freq,
  setFreq,
}: {
  time: string
  tx?: Tx
  type: Tx['type']
  category: string
  old: string
  setOld: (v: string) => void
  freq: Tx['freq']
  setFreq: (f: Tx['freq']) => void
}) {
  const { data } = useLedger()
  return (
    <Extras
      fields={[
        [
          'Jam transaksi',
          Clock,
          <TimePicker
            label="Jam"
            required
            name="time"
            defaultValue={tx?.start.slice(11) ?? time.slice(11)}
          />,
          !!tx,
        ],
        type !== 'Transfer' && [
          'Subkategori',
          Layers,
          <Combo
            key={category}
            name="sub"
            label="Subkategori"
            empty="Tanpa subkategori"
            items={data.category.filter(
              (x) => x.parent === category && !!category && (!x.archived || tx?.sub === x.id),
            )}
            initial={category === tx?.category ? tx.sub : ''}
          />,
          !!tx?.sub,
        ],
        [
          'Tag transaksi',
          Tag,
          <Suggest label="Tag (pisahkan dengan koma)" name="tags" tags initial={tx?.tags.join(', ')} />,
          !!tx?.tags.length,
        ],
        [
          'Pengulangan',
          Repeat,
          <>
            <Select
              label="Berulang"
              options={frequencies}
              value={freq}
              onChange={(e) => setFreq(e.target.value as typeof freq)}
            />
            {freq !== 'Tidak' && (
              <>
                <Input
                  name="interval"
                  label="Setiap (interval)"
                  type="number"
                  min="1"
                  defaultValue={tx?.interval ?? 1}
                />
                <DatePicker name="until" label="Hingga" defaultValue={tx?.until} />
              </>
            )}
          </>,
          freq !== 'Tidak',
        ],
        ['Lampiran struk', ReceiptText, <Receipt old={old} setOld={setOld} />, !!old],
        [
          'Catatan transaksi',
          NotebookPen,
          <AutoArea label="Catatan" name="memo" initial={tx?.memo} />,
          !!tx?.memo,
        ],
        [
          'Tautan terkait',
          Link2,
          <div className="span">
            <Related initial={tx?.related} exclude={tx?.id} />
          </div>,
          !!tx?.related,
        ],
      ]}
    />
  )
}
