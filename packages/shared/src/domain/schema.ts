import { z } from 'zod'
import { isMatch } from 'date-fns'
export const kinds = [
  'wallet',
  'category',
  'tx',
  'budget',
  'goal',
  'debt',
  'event',
  'task',
  'note',
  'user_health_profile',
  'foods',
  'food_logs',
  'daily_habits',
  'weight_logs',
] as const
export const mealTypes = ['Pagi', 'Siang', 'Malam', 'Camilan/Begadang'] as const
export const activityLevels = ['sedentary', 'light', 'moderate'] as const
export const genders = ['male', 'female'] as const
export const frequencies = ['Tidak', 'Harian', 'Mingguan', 'Bulanan', 'Tahunan'] as const
export const walletTypes = ['Tunai', 'Bank', 'E-wallet', 'Kartu kredit', 'Tabungan'] as const
export const statuses = ['Todo', 'Doing', 'Done'] as const
export const levels = ['Tinggi', 'Sedang', 'Rendah'] as const
export const txTypes = ['Pengeluaran', 'Pemasukan', 'Transfer'] as const
export const uid = () => crypto.randomUUID()
export const title = z.string().trim().min(1, 'Kolom wajib diisi.').max(200)
const money = z
  .number()
  .min(0)
  .max(90_000_000_000_000)
  .refine((x) => Math.round(x * 100) / 100 === x, 'Gunakan maksimal 2 angka desimal')
const positive = money.refine((x) => x > 0)
const date = z.string().refine((x) => /^\d{4}-\d{2}-\d{2}$/.test(x) && isMatch(x, 'yyyy-MM-dd'))
const stamp = z
  .string()
  .refine(
    (x) =>
      x.length === 16 &&
      date.safeParse(x.slice(0, 10)).success &&
      /^T([01]\d|2[0-3]):[0-5]\d$/.test(x.slice(10)),
  )
export const zone = z.string().refine((x) => {
  try {
    new Intl.DateTimeFormat('id', { timeZone: x })
    return true
  } catch {
    return false
  }
})
const color = z.string().regex(/^#[\da-f]{6}$/i)
const position = z.int().nonnegative().optional()
const base = { position, id: title.max(160), demo: z.boolean().optional(), name: title }
const repeat = {
  freq: z.enum(frequencies),
  interval: z.int().min(1).max(999).default(1),
  until: z.union([date, z.literal('')]).default(''),
  except: z.array(date).default([]),
}
const list = z.array(z.object({ position, text: title, done: z.boolean() }))
const payments = z.array(z.object({ date, amount: positive, note: z.string() }))
const tags = z.array(title).max(250)
const organized = {
  folder: z.string().max(200),
  tags,
  pin: z.boolean(),
  archived: z.boolean(),
  deleted: z
    .int()
    .min(1)
    .max(8640000000000000)
    .refine((v) => v <= Date.now() + 300000, 'Waktu hapus tidak valid.')
    .optional(),
  updated: z.int().min(0).max(8640000000000000),
}
export const link = z
  .string()
  .url({ protocol: /^https?$/ })
  .or(z.literal(''))
export const schema = z
  .discriminatedUnion('kind', [
    z.object({
      ...base,
      kind: z.literal('wallet'),
      type: z.enum(walletTypes),
      opening: z.number().refine((x) => money.safeParse(Math.abs(x)).success),
    }),
    z.object({
      ...base,
      kind: z.literal('category'),
      icon: title,
      color,
      archived: z.boolean(),
      parent: z.string(),
      flow: z.enum(['Pengeluaran', 'Pemasukan']).optional(),
    }),
    z.object({
      ...base,
      kind: z.literal('tx'),
      related: z.string().optional(),
      type: z.enum(txTypes),
      amount: positive,
      start: stamp,
      category: z.string(),
      sub: z.string(),
      wallet: title,
      to: z.string(),
      memo: z.string(),
      tags,
      photo: z
        .string()
        .max(7000000)
        .regex(/^(?:data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+)?$/),
      ...repeat,
      source: z.string().optional(),
      posted: z.array(date).default([]),
    }),
    z.object({
      ...base,
      kind: z.literal('budget'),
      category: title,
      month: z.string().refine((x) => x.length === 7 && isMatch(x, 'yyyy-MM')),
      amount: positive,
    }),
    z.object({ ...base, kind: z.literal('goal'), amount: positive, payments }),
    z.object({
      ...base,
      kind: z.literal('debt'),
      type: z.enum(['Hutang', 'Piutang']),
      amount: positive,
      due: date,
      payments,
    }),
    z.object({
      ...base,
      kind: z.literal('event'),
      ...repeat,
      start: stamp,
      end: stamp,
      zone,
      allDay: z.boolean(),
      color,
      category: z.string(),
      location: z.string(),
      people: z.string(),
      details: z.string(),
      link,
      list,
      days: z.array(z.int().min(0).max(6)),
      alerts: z.array(
        z.union([
          z.literal(0),
          z.literal(5),
          z.literal(10),
          z.literal(30),
          z.literal(60),
          z.literal(1440),
        ]),
      ),
      task: z.string().optional(),
    }),
    z.object({
      ...base,
      ...organized,
      kind: z.literal('task'),
      quadrant: z.int().min(0).max(3).optional(),
      status: z.enum(statuses),
      priority: z.enum(levels),
      due: z.union([date, z.literal('')]),
      list,
      estimate: z.int().min(0),
      seconds: z.int().min(0),
      related: z.string(),
      details: z.string(),
    }),
    z.object({ ...base, ...organized, kind: z.literal('note'), html: z.string().max(1000000) }),
    z.object({
      ...base,
      kind: z.literal('user_health_profile'),
      age: z.int().min(10).max(120),
      gender: z.enum(genders),
      height_cm: z.number().min(80).max(250),
      current_weight_kg: z.number().min(20).max(350),
      target_weight_kg: z.number().min(20).max(350),
      activity_level: z.enum(activityLevels),
      daily_calorie_target: z.number().min(500).max(10000),
      daily_protein_target_g: z.number().min(10).max(500),
      water_target_ml: z.int().min(500).max(10000).default(2500),
      glass_size_ml: z.int().min(100).max(1000).default(250),
      updated_at: z.string(),
    }),
    z.object({
      ...base,
      kind: z.literal('foods'),
      serving_unit: title.max(40),
      serving_size: z.number().positive().max(10000),
      calories: z.number().min(0).max(10000),
      protein_g: z.number().min(0).max(500),
      carbs_g: z.number().min(0).max(1000),
      fat_g: z.number().min(0).max(500),
      fiber_g: z.number().min(0).max(500).optional(),
      estimated_price_idr: z.number().min(0).max(10_000_000).default(0),
      category: z.string().max(80).default('Umum'),
      source: z.string().max(120).default('Input pengguna'),
      tags,
      is_custom: z.boolean().default(false),
      is_combo: z.boolean().default(false),
      components: z
        .array(z.object({ food_id: title.max(160), portion_multiplier: z.number().positive().max(50) }))
        .default([]),
    }),
    z.object({
      ...base,
      kind: z.literal('food_logs'),
      date,
      meal_type: z.enum(mealTypes),
      food_id: z.string().max(160).default(''),
      portion_multiplier: z.number().positive().max(50),
      calculated_calories: z.number().min(0).max(20000),
      calculated_protein_g: z.number().min(0).max(1000),
      calculated_carbs_g: z.number().min(0).max(2000).nullable().default(null),
      calculated_fat_g: z.number().min(0).max(1000).nullable().default(null),
      notes: z.string().max(500).default(''),
      created_at: z.string(),
    }),
    z.object({
      ...base,
      kind: z.literal('daily_habits'),
      date,
      water_ml: z.int().min(0).max(20000).default(0),
      sleep_time: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
        .or(z.literal(''))
        .default(''),
      wake_time: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
        .or(z.literal(''))
        .default(''),
      sleep_duration_hours: z.number().min(0).max(24).nullable().default(null),
      caffeine_before_15: z.boolean().default(true),
      workout_done: z.boolean().default(false),
      workout_note: z.string().max(200).default(''),
      steps_count: z.int().min(0).max(200000).default(0),
    }),
    z.object({
      ...base,
      kind: z.literal('weight_logs'),
      date,
      weight_kg: z.number().min(20).max(350),
      waist_cm: z.number().min(30).max(250).nullable().default(null),
      notes: z.string().max(500).default(''),
    }),
  ])
  .superRefine((r, ctx) => {
    function fail(message: string) {
      ctx.addIssue({ code: 'custom', message })
    }
    if (r.kind === 'tx' && r.freq !== 'Tidak' && (r.id.length > 149 || r.start < '1900-01-01'))
      fail('Tanggal awal pengulangan atau ID tidak didukung.')
    if (
      r.kind === 'event' &&
      Date.parse(r.end.slice(0, 10)) - Date.parse(r.start.slice(0, 10)) > 3660 * 86400000
    )
      fail('Durasi maksimal satu kegiatan adalah 10 tahun.')
    if (r.kind === 'event' && r.allDay && (!r.start.endsWith('T00:00') || !r.end.endsWith('T00:00')))
      fail('Kegiatan sehari penuh dimulai saat tengah malam.')
    if (r.kind === 'event' && r.end <= r.start) fail('Waktu selesai harus setelah waktu mulai.')
    if ((r.kind === 'tx' || r.kind === 'event') && r.until && r.until < r.start.slice(0, 10))
      fail('Tanggal akhir pengulangan terlalu awal.')
    if (r.kind === 'tx' && (r.type === 'Transfer' ? !r.to || r.to === r.wallet : !r.category))
      fail('Periksa kategori atau dompet tujuan.')
    if (
      r.kind === 'debt' &&
      Math.round(r.payments.reduce((s, p) => s + Math.round(p.amount * 100), 0)) >
        Math.round(r.amount * 100)
    )
      fail('Total cicilan melebihi nominal.')
  })
export type Row = z.infer<typeof schema>
export type Kind = Row['kind']
export type Item<K extends Kind> = Extract<Row, { kind: K }>
export type Tx = Item<'tx'>
export type Appointment = Item<'event'>
export type Task = Item<'task'>
export type HealthProfile = Item<'user_health_profile'>
export type Food = Item<'foods'>
export type FoodLog = Item<'food_logs'>
export type DailyHabit = Item<'daily_habits'>
export type WeightLog = Item<'weight_logs'>
export type Data = { [K in Kind]: Item<K>[] }
export function group(rows: Row[]): Data {
  return Object.fromEntries(
    kinds.map((k) => {
      const entries = rows.filter((x) => x.kind === k)
      if (k !== 'tx') entries.sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity))
      return [k, entries]
    }),
  ) as Data
}
export const prefsSchema = z.object({
  name: title,
  dark: z.boolean(),
  theme: z.enum(['sistem', 'terang', 'gelap']).default('sistem'),
  density: z.enum(['nyaman', 'ringkas']).default('nyaman'),
  hidden: z.array(z.string()),
  order: z.array(z.string()),
  folderOrder: z.array(title).optional(),
  snap: z.union([z.literal(5), z.literal(15)]),
  private: z.boolean(),
  welcome: z.boolean(),
  notify: z.boolean(),
})
export type Prefs = z.infer<typeof prefsSchema>
export const defaultHidden = ['trend', 'heat', 'largest', 'next', 'bills', 'insight']
export const defaults: Prefs = {
  name: 'Pengguna',
  dark: false,
  theme: 'sistem',
  density: 'nyaman',
  hidden: defaultHidden,
  order: [],
  snap: 5,
  private: false,
  welcome: true,
  notify: false,
}
export const categoryFlow = (c: { name: string; flow?: 'Pengeluaran' | 'Pemasukan' }) =>
  c.flow ??
  (/^(penghasilan|gaji|honor|kiriman|bonus|pemasukan)/i.test(c.name.trim())
    ? 'Pemasukan'
    : 'Pengeluaran')
export const defaultIncomePresets = [
  { id: '__inc_parent', name: 'Kiriman Orang Tua', icon: 'Gift', color: '#2563eb' },
  { id: '__inc_salary', name: 'Gaji / Honor', icon: 'Briefcase', color: '#138d75' },
  { id: '__inc_other', name: 'Lainnya', icon: 'Wallet', color: '#64748b' },
] as const
export const todayZone = Intl.DateTimeFormat().resolvedOptions().timeZone
export const repeatDefaults = { freq: frequencies[0], interval: 1, until: '', except: [] }
export const organization = () => ({
  folder: 'Pribadi',
  tags: [],
  pin: false,
  archived: false,
  updated: Date.now(),
})
