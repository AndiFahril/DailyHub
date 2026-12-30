import { useMemo, useState } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts'
import {
  HeartPulse,
  Plus,
  Minus,
  Trash2,
  Droplets,
  Moon,
  Footprints,
  Coffee,
  Scale,
  Pencil,
  ChevronDown,
  UtensilsCrossed,
} from 'lucide-react'
import {
  activityLevels,
  mealTypes,
  repeatDefaults,
  schema,
  todayZone,
  uid,
  type DailyHabit,
  type Food,
  type FoodLog,
  type HealthProfile,
  type Row,
  type WeightLog,
} from '@dailyhub/shared/domain/schema'
import { wall } from '@dailyhub/shared/domain/calendar'
import { current } from '../../data/client'
import { defaultAccounts } from '../finance/defaultAccounts'
import {
  activityLabels,
  calcEnergy,
  isHealthySleep,
  round1,
  scaleNutrition,
  sleepDurationHours,
  summarizeDay,
} from '@dailyhub/shared/domain/health'
import { csvList, day, fmt, rp } from '@dailyhub/shared/i18n'
import { commit, toast, useLedger } from '../../data/store'
import { Combo } from '../../components/ui/Combo'
import { MoneyInput } from '../../components/ui/Money'
import {
  Button,
  Check,
  DatePicker,
  Empty,
  IconButton,
  Input,
  Modal,
  PageTitle,
  Panel,
  Tabs,
} from '../../components/ui/kit'
import seedFoods from './foods.json'
import './health.css'

const healthTabs = ['Catatan Makan', 'Katalog Makanan', 'Kebiasaan & Tidur', 'Berat Badan'] as const
type HealthTab = (typeof healthTabs)[number]
const filterCategories = [
  'Semua',
  'Karbohidrat',
  'Protein Hewani',
  'Protein Nabati',
  'Sayuran',
  'Menu Lengkap',
  'Buah',
  'Minuman & Camilan',
  'Bumbu & Tambahan',
  'Racikan',
] as const
const filterTags = [
  'Semua',
  'Tanpa Kulkas',
  'Cepat <5 Menit',
  'Warung',
  'Tinggi Protein',
  'Tinggi Serat',
] as const
const PAGE_SIZE = 24

type CatalogFood = Food & { isBuiltin?: boolean }

const builtinCatalog: CatalogFood[] = seedFoods.map((s) => ({
  id: s.id,
  kind: 'foods',
  name: s.name,
  serving_unit: s.serving_unit,
  serving_size: s.serving_size,
  calories: s.calories,
  protein_g: s.protein_g,
  carbs_g: s.carbs_g,
  fat_g: s.fat_g,
  fiber_g: s.fiber_g,
  estimated_price_idr: s.estimated_price_idr,
  category: s.category,
  source: s.source,
  tags: s.tags,
  is_custom: false,
  is_combo: false,
  components: [],
  isBuiltin: true,
}))

const chartTooltipStyle = {
  background: 'var(--bg-surface-raised)',
  color: 'var(--text-primary)',
  borderRadius: 8,
  border: '1px solid var(--border-hover)',
  boxShadow: 'var(--overlay)',
  fontFamily: 'var(--font-ui)',
  fontSize: 12,
  padding: '8px 10px',
}

export default function Health() {
  const { data } = useLedger()
  const [selectedDate, setSelectedDate] = useState(() => day())
  const [tab, setTab] = useState<HealthTab>('Catatan Makan')

  const profile = data.user_health_profile[0]
  const energy = useMemo(
    () => (profile ? calcEnergy(profile, data.weight_logs) : undefined),
    [profile, data.weight_logs],
  )
  const dayLogs = useMemo(
    () =>
      data.food_logs
        .filter((l) => l.date === selectedDate)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [data.food_logs, selectedDate],
  )
  const summary = useMemo(() => summarizeDay(dayLogs, energy), [dayLogs, energy])

  // Food log state
  const [mealType, setMealType] = useState<(typeof mealTypes)[number]>('Pagi')
  const [logMode, setLogMode] = useState<'katalog' | 'kustom'>('katalog')
  const [foodQuery, setFoodQuery] = useState('')
  const [pickedFoodId, setPickedFoodId] = useState('')
  const [portionInput, setPortionInput] = useState('1')
  const [mealQueue, setMealQueue] = useState<{ food: CatalogFood; portion: number }[]>([])
  const [customName, setCustomName] = useState('')
  const [customCal, setCustomCal] = useState('')
  const [customPro, setCustomPro] = useState('')
  const [customCarbs, setCustomCarbs] = useState('')
  const [customFat, setCustomFat] = useState('')
  const [logNotes, setLogNotes] = useState('')

  // Unified catalog action modal state
  const [modalFood, setModalFood] = useState<CatalogFood | null>(null)
  const [modalMeal, setModalMeal] = useState<(typeof mealTypes)[number]>('Pagi')
  const [modalPortion, setModalPortion] = useState('1')
  const [modalNotes, setModalNotes] = useState('')
  const [alsoExpense, setAlsoExpense] = useState(false)
  const [expenseAmount, setExpenseAmount] = useState('')
  const [expenseWallet, setExpenseWallet] = useState('')
  const [expenseCategory, setExpenseCategory] = useState('')
  const [expenseDate, setExpenseDate] = useState(() => day())
  const [modalBusy, setModalBusy] = useState(false)

  // Catalog state
  const [catQuery, setCatQuery] = useState('')
  const [catCategory, setCatCategory] = useState<(typeof filterCategories)[number]>('Semua')
  const [catTag, setCatTag] = useState<(typeof filterTags)[number]>('Semua')
  const [catPage, setCatPage] = useState(1)
  const [showFoodForm, setShowFoodForm] = useState(false)
  const [editingFood, setEditingFood] = useState<Food | undefined>()
  const [showComboForm, setShowComboForm] = useState(false)
  const [comboName, setComboName] = useState('')
  const [comboQuery, setComboQuery] = useState('')
  const [comboItems, setComboItems] = useState<{ food_id: string; portion_multiplier: number }[]>([])

  // Habit state for selectedDate
  const existingHabit = useMemo(
    () => data.daily_habits.find((h) => h.date === selectedDate),
    [data.daily_habits, selectedDate],
  )
  const [habitDraft, setHabitDraft] = useState<{
    date: string
    sleep_time: string
    wake_time: string
    steps_count: string
    workout_note: string
  } | null>(null)
  const activeHabitDraft =
    habitDraft?.date === selectedDate
      ? habitDraft
      : {
          date: selectedDate,
          sleep_time: existingHabit?.sleep_time ?? '',
          wake_time: existingHabit?.wake_time ?? '',
          steps_count: String(existingHabit?.steps_count ?? 0),
          workout_note: existingHabit?.workout_note ?? '',
        }

  // Weight form state
  const [weightKg, setWeightKg] = useState('')
  const [waistCm, setWaistCm] = useState('')
  const [weightNotes, setWeightNotes] = useState('')

  const allFoods = useMemo<CatalogFood[]>(() => {
    const customNames = new Set(data.foods.map((f) => f.name.toLowerCase()))
    return [
      ...data.foods.map((f) => ({ ...f, isBuiltin: false })),
      ...builtinCatalog.filter((b) => !customNames.has(b.name.toLowerCase())),
    ]
  }, [data.foods])
  const foodsById = useMemo(() => new Map(allFoods.map((f) => [f.id, f])), [allFoods])
  const filteredLogFoods = useMemo(() => {
    const q = foodQuery.trim().toLowerCase()
    return allFoods
      .filter(
        (f) =>
          !q ||
          f.name.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q) ||
          f.tags.some((t) => t.toLowerCase().includes(q)),
      )
      .slice(0, 14)
  }, [allFoods, foodQuery])

  const portion = Math.max(0.25, Math.min(50, Number(portionInput) || 1))
  const pickedFood = foodsById.get(pickedFoodId) ?? filteredLogFoods[0]
  const preview = pickedFood ? scaleNutrition(pickedFood, portion) : undefined

  const queueTotals = useMemo(() => {
    let cal = 0,
      pro = 0,
      carbs = 0,
      fat = 0,
      price = 0
    for (const item of mealQueue) {
      const s = scaleNutrition(item.food, item.portion)
      cal += s.calculated_calories
      pro += s.calculated_protein_g
      carbs += s.calculated_carbs_g
      fat += s.calculated_fat_g
      price += item.food.estimated_price_idr * item.portion
    }
    return {
      cal: Math.round(cal),
      pro: round1(pro),
      carbs: round1(carbs),
      fat: round1(fat),
      price: Math.round(price),
    }
  }, [mealQueue])

  function addToMealQueue(food: CatalogFood, mult: number) {
    const qty = Math.max(0.25, Math.min(50, round1(mult)))
    setMealQueue((prev) => {
      const idx = prev.findIndex((x) => x.food.id === food.id)
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = { ...next[idx], portion: Math.min(50, round1(next[idx].portion + qty)) }
        return next
      }
      return [...prev, { food, portion: qty }]
    })
    setFoodQuery('')
    setPortionInput('1')
  }

  function openFoodModal(food: CatalogFood) {
    const defaultWalletId = data.wallet[0]?.id ?? ''
    const foodCat =
      data.category.find((c) => !c.parent && !c.archived && /makan|konsumsi|kuliner/i.test(c.name)) ??
      data.category.find((c) => !c.parent && !c.archived)
    setModalFood(food)
    setModalMeal(mealType)
    setModalPortion('1')
    setModalNotes('')
    setAlsoExpense(false)
    setExpenseAmount(food.estimated_price_idr > 0 ? String(food.estimated_price_idr) : '')
    setExpenseWallet(defaultWalletId)
    setExpenseCategory(foodCat?.id ?? '')
    setExpenseDate(selectedDate)
  }

  function buildFoodLogs(
    items: { food: CatalogFood; portion: number }[],
    meal: (typeof mealTypes)[number],
    date: string,
    notes: string,
  ): FoodLog[] {
    const nowIso = new Date().toISOString()
    const entries: FoodLog[] = []
    for (const { food, portion: mult } of items) {
      if (food.is_combo && food.components.length) {
        for (const c of food.components) {
          const comp = foodsById.get(c.food_id)
          if (!comp) continue
          const scaled = scaleNutrition(comp, c.portion_multiplier * mult)
          entries.push({
            id: uid(),
            kind: 'food_logs',
            name: `${comp.name} (${food.name})`,
            date,
            meal_type: meal,
            food_id: comp.isBuiltin ? '' : comp.id,
            portion_multiplier: round1(c.portion_multiplier * mult),
            ...scaled,
            notes,
            created_at: nowIso,
          })
        }
      } else {
        const scaled = scaleNutrition(food, mult)
        entries.push({
          id: uid(),
          kind: 'food_logs',
          name: food.name,
          date,
          meal_type: meal,
          food_id: food.isBuiltin ? '' : food.id,
          portion_multiplier: mult,
          ...scaled,
          notes,
          created_at: nowIso,
        })
      }
    }
    return entries
  }

  async function commitMealSelection() {
    const items = mealQueue.length ? mealQueue : pickedFood ? [{ food: pickedFood, portion }] : []
    if (!items.length) return toast('Pilih minimal satu makanan.')
    const entries = buildFoodLogs(items, mealType, selectedDate, logNotes.trim())
    if (!entries.length) return toast('Komponen racikan tidak ditemukan.')
    await commit(
      entries,
      [],
      items.length > 1 ? `${items.length} menu dicatat ke ${mealType}` : 'Catatan makan tersimpan',
    )
    setMealQueue([])
    setLogNotes('')
    setPortionInput('1')
  }

  async function submitFoodModal(e: React.FormEvent) {
    e.preventDefault()
    if (!modalFood || modalBusy) return
    const qty = Math.max(0.25, Math.min(50, Number(modalPortion) || 0))
    if (!qty || Number.isNaN(qty)) return toast('Masukkan jumlah porsi yang valid.')
    const rowsToSave: Row[] = buildFoodLogs(
      [{ food: modalFood, portion: qty }],
      modalMeal,
      selectedDate,
      modalNotes.trim(),
    )
    if (!rowsToSave.length) return toast('Komponen racikan tidak ditemukan.')

    if (alsoExpense) {
      const amt = Number(expenseAmount)
      if (Number.isNaN(amt) || amt <= 0) {
        return toast('Masukkan nominal pengeluaran yang valid (> 0).')
      }
      const { defaultWallet, defaultCategory } = defaultAccounts()
      const walletId = expenseWallet || data.wallet[0]?.id || defaultWallet.id
      const categoryId =
        expenseCategory || data.category.find((c) => !c.parent && !c.archived)?.id || defaultCategory.id
      if (!data.wallet.some((w) => w.id === walletId)) rowsToSave.unshift(defaultWallet)
      if (!data.category.some((c) => c.id === categoryId)) rowsToSave.unshift(defaultCategory)
      const nowTime = wall(new Date(), current()?.zone ?? todayZone).slice(11, 16)
      rowsToSave.push(
        schema.parse({
          id: uid(),
          kind: 'tx',
          name: qty === 1 ? modalFood.name : `${modalFood.name} (${qty}×)`,
          type: 'Pengeluaran',
          amount: Math.round(amt * 100) / 100,
          start: `${expenseDate || selectedDate}T${nowTime}`,
          wallet: walletId,
          to: '',
          category: categoryId,
          sub: '',
          memo: modalNotes.trim(),
          tags: ['Kesehatan'],
          photo: '',
          ...repeatDefaults,
          posted: [],
        }),
      )
    }

    setModalBusy(true)
    try {
      await commit(
        rowsToSave,
        [],
        alsoExpense ? 'Makanan & pengeluaran keuangan tersimpan' : 'Catatan makan tersimpan',
      )
      setModalFood(null)
    } finally {
      setModalBusy(false)
    }
  }

  const filteredCatalog = useMemo(() => {
    const q = catQuery.trim().toLowerCase()
    return allFoods.filter((f) => {
      const catOk =
        catCategory === 'Semua'
          ? true
          : catCategory === 'Racikan'
            ? f.is_combo
            : f.category.toLowerCase() === catCategory.toLowerCase()
      const tagOk =
        catTag === 'Semua' ? true : f.tags.some((t) => t.toLowerCase() === catTag.toLowerCase())
      const qOk =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        (f.source ?? '').toLowerCase().includes(q) ||
        f.tags.some((t) => t.toLowerCase().includes(q))
      return catOk && tagOk && qOk
    })
  }, [allFoods, catQuery, catCategory, catTag])
  const totalPages = Math.max(1, Math.ceil(filteredCatalog.length / PAGE_SIZE))
  const safePage = Math.min(catPage, totalPages)
  const pagedCatalog = filteredCatalog.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  async function submitCustomLog(e: React.FormEvent) {
    e.preventDefault()
    const name = customName.trim()
    const cal = Number(customCal)
    const pro = Number(customPro)
    if (!name || Number.isNaN(cal) || cal < 0 || Number.isNaN(pro) || pro < 0)
      return toast('Isi nama menu, kalori, dan protein dengan benar.')
    const entry: FoodLog = {
      id: uid(),
      kind: 'food_logs',
      name,
      date: selectedDate,
      meal_type: mealType,
      food_id: '',
      portion_multiplier: 1,
      calculated_calories: cal,
      calculated_protein_g: pro,
      calculated_carbs_g: customCarbs.trim() === '' ? null : Number(customCarbs),
      calculated_fat_g: customFat.trim() === '' ? null : Number(customFat),
      notes: logNotes.trim(),
      created_at: new Date().toISOString(),
    }
    await commit([entry], [], 'Menu kustom tersimpan')
    setCustomName('')
    setCustomCal('')
    setCustomPro('')
    setCustomCarbs('')
    setCustomFat('')
    setLogNotes('')
  }

  async function saveFoodForm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const get = (k: string) => String(fd.get(k) ?? '').trim()
    const name = get('name')
    if (!name) return toast('Nama makanan wajib diisi.')
    const row: Food = {
      id: editingFood?.id ?? uid(),
      kind: 'foods',
      name,
      serving_unit: get('serving_unit') || 'porsi',
      serving_size: Math.max(0.1, Number(get('serving_size')) || 1),
      calories: Math.max(0, Number(get('calories')) || 0),
      protein_g: Math.max(0, Number(get('protein_g')) || 0),
      carbs_g: Math.max(0, Number(get('carbs_g')) || 0),
      fat_g: Math.max(0, Number(get('fat_g')) || 0),
      fiber_g: get('fiber_g') === '' ? undefined : Math.max(0, Number(get('fiber_g')) || 0),
      estimated_price_idr: Math.max(0, Math.round(Number(get('estimated_price_idr')) || 0)),
      category: get('category') || 'Umum',
      source: get('source') || 'Input pengguna',
      tags: csvList(get('tags')),
      is_custom: true,
      is_combo: false,
      components: [],
    }
    await commit([row], [], editingFood ? 'Makanan diperbarui' : 'Makanan ditambahkan')
    setShowFoodForm(false)
    setEditingFood(undefined)
  }

  async function saveComboForm(e: React.FormEvent) {
    e.preventDefault()
    if (!comboName.trim() || !comboItems.length) return toast('Isi nama racikan dan minimal 1 komponen.')
    let calories = 0,
      protein_g = 0,
      carbs_g = 0,
      fat_g = 0,
      estimated_price_idr = 0
    const dbFoodIds = new Set(data.foods.map((f) => f.id))
    const neededBuiltins: Food[] = []
    for (const c of comboItems) {
      const f = foodsById.get(c.food_id)
      if (!f) continue
      if (f.isBuiltin && !dbFoodIds.has(f.id)) {
        const clean: Food = {
          id: f.id,
          kind: 'foods',
          name: f.name,
          serving_unit: f.serving_unit,
          serving_size: f.serving_size,
          calories: f.calories,
          protein_g: f.protein_g,
          carbs_g: f.carbs_g,
          fat_g: f.fat_g,
          fiber_g: f.fiber_g,
          estimated_price_idr: f.estimated_price_idr,
          category: f.category,
          source: f.source,
          tags: f.tags,
          is_custom: false,
          is_combo: false,
          components: [],
        }
        neededBuiltins.push(clean)
        dbFoodIds.add(f.id)
      }
      calories += f.calories * c.portion_multiplier
      protein_g += f.protein_g * c.portion_multiplier
      carbs_g += f.carbs_g * c.portion_multiplier
      fat_g += f.fat_g * c.portion_multiplier
      estimated_price_idr += f.estimated_price_idr * c.portion_multiplier
    }
    const combo: Food = {
      id: uid(),
      kind: 'foods',
      name: comboName.trim(),
      serving_unit: 'paket',
      serving_size: 1,
      calories: Math.round(calories),
      protein_g: round1(protein_g),
      carbs_g: round1(carbs_g),
      fat_g: round1(fat_g),
      estimated_price_idr: Math.round(estimated_price_idr),
      category: 'Racikan',
      source: 'Racikan pengguna',
      tags: ['Racikan', 'Cepat <5 Menit'],
      is_custom: true,
      is_combo: true,
      components: comboItems,
    }
    await commit([...neededBuiltins, combo], [], 'Menu racikan tersimpan')
    setComboName('')
    setComboItems([])
    setShowComboForm(false)
  }

  async function deleteFood(food: Food) {
    if (data.foods.some((f) => f.components.some((c) => c.food_id === food.id))) {
      return toast('Makanan ini dipakai di menu racikan. Hapus racikan terkait terlebih dahulu.')
    }
    if (!confirm(`Hapus ${food.name} dari katalog?`)) return
    const detachedLogs = data.food_logs
      .filter((l) => l.food_id === food.id)
      .map((l) => ({ ...l, food_id: '' }))
    await commit(detachedLogs, [food.id], 'Makanan dihapus')
  }

  async function saveHabitPatch(patch: Partial<DailyHabit>) {
    const base: DailyHabit = existingHabit ?? {
      id: uid(),
      kind: 'daily_habits',
      name: `Kebiasaan ${selectedDate}`,
      date: selectedDate,
      water_ml: 0,
      sleep_time: '',
      wake_time: '',
      sleep_duration_hours: null,
      caffeine_before_15: true,
      workout_done: false,
      workout_note: '',
      steps_count: 0,
    }
    const merged: DailyHabit = {
      ...base,
      ...patch,
      water_ml: Math.max(0, Math.round(patch.water_ml ?? base.water_ml)),
      steps_count: Math.max(0, Math.round(patch.steps_count ?? base.steps_count)),
    }
    merged.sleep_duration_hours = sleepDurationHours(merged.sleep_time, merged.wake_time)
    await commit([merged], [], 'Kebiasaan diperbarui')
  }

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const get = (k: string) => String(fd.get(k) ?? '').trim()
    const age = Math.round(Number(get('age')))
    const heightCm = Number(get('height_cm'))
    const curWeight = Number(get('current_weight_kg'))
    const targetWeight = Number(get('target_weight_kg'))
    if (
      Number.isNaN(age) ||
      age < 10 ||
      age > 120 ||
      Number.isNaN(heightCm) ||
      heightCm < 80 ||
      heightCm > 250 ||
      Number.isNaN(curWeight) ||
      curWeight < 20 ||
      curWeight > 350 ||
      Number.isNaN(targetWeight) ||
      targetWeight < 20 ||
      targetWeight > 350
    ) {
      return toast('Periksa usia (10-120), tinggi (80-250 cm), dan berat (20-350 kg).')
    }
    const draft: HealthProfile = {
      id: profile?.id ?? uid(),
      kind: 'user_health_profile',
      name: 'Profil Kesehatan',
      age,
      gender: (get('gender') as 'male' | 'female') || 'male',
      height_cm: heightCm,
      current_weight_kg: curWeight,
      target_weight_kg: targetWeight,
      activity_level: (get('activity_level') as HealthProfile['activity_level']) || 'light',
      daily_calorie_target: 0,
      daily_protein_target_g: Math.min(500, Math.max(10, Number(get('daily_protein_target_g')) || 100)),
      water_target_ml: Math.min(
        10000,
        Math.max(500, Math.round(Number(get('water_target_ml')) || 2500)),
      ),
      glass_size_ml: Math.min(1000, Math.max(100, Math.round(Number(get('glass_size_ml')) || 250))),
      updated_at: new Date().toISOString(),
    }
    const calc = calcEnergy(draft, data.weight_logs)
    const customTarget = Number(get('daily_calorie_target'))
    draft.daily_calorie_target =
      customTarget >= 500 && customTarget <= 10000 ? Math.round(customTarget) : calc.autoTarget
    await commit([draft], [], 'Profil kesehatan tersimpan')
  }

  async function saveWeight(e: React.FormEvent) {
    e.preventDefault()
    const kg = Number(weightKg)
    if (Number.isNaN(kg) || kg < 20 || kg > 350) return toast('Masukkan berat badan valid (20-350 kg).')
    const rawWaist = waistCm.trim() ? Number(waistCm) : null
    if (rawWaist !== null && (Number.isNaN(rawWaist) || rawWaist < 30 || rawWaist > 250)) {
      return toast('Lingkar pinggang harus antara 30-250 cm atau kosongkan.')
    }
    const entry: WeightLog = {
      id: uid(),
      kind: 'weight_logs',
      name: `Timbang ${selectedDate}`,
      date: selectedDate,
      weight_kg: kg,
      waist_cm: rawWaist,
      notes: weightNotes.trim(),
    }
    const updates: (WeightLog | HealthProfile)[] = [entry]
    if (profile) {
      const nextLogs = [...data.weight_logs, entry]
      const nextEnergy = calcEnergy(profile, nextLogs)
      updates.push({
        ...profile,
        current_weight_kg: nextEnergy.weightKg,
        daily_calorie_target: nextEnergy.autoTarget,
        updated_at: new Date().toISOString(),
      })
    }
    await commit(updates, [], 'Berat badan dicatat')
    setWeightKg('')
    setWaistCm('')
    setWeightNotes('')
  }

  const glassSize = profile?.glass_size_ml ?? 250
  const waterTarget = profile?.water_target_ml ?? 2500
  const waterMl = existingHabit?.water_ml ?? 0
  const glasses = Math.round(waterMl / glassSize)
  const sleepDur = existingHabit?.sleep_duration_hours ?? null
  const sleepGood = isHealthySleep(existingHabit?.sleep_time ?? '', sleepDur)

  const weightSeries = useMemo(
    () =>
      [...data.weight_logs]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-14)
        .map((w) => ({ label: fmt(w.date, 'd MMM'), weight: w.weight_kg })),
    [data.weight_logs],
  )

  const calPct = energy?.calorieTarget
    ? Math.min(100, (summary.calories / energy.calorieTarget) * 100)
    : 0
  const proPct = energy?.proteinTarget
    ? Math.min(100, (summary.protein / energy.proteinTarget) * 100)
    : 0

  return (
    <div className="health-page">
      <PageTitle
        title="Kesehatan"
        detail="Asupan kalori, nutrisi, kebiasaan harian, tidur, dan perkembangan berat badan"
      >
        <span className="health-title-icon" aria-hidden="true">
          <HeartPulse size={18} />
        </span>
        <DatePicker
          label="Tanggal"
          value={selectedDate}
          onChange={(e) => {
            if (e.target.value) setSelectedDate(e.target.value)
          }}
        />
        <Button
          className="primary mobile-icon-btn"
          aria-label="Catat makanan"
          title="Catat makanan"
          onClick={() => {
            setTab('Catatan Makan')
            document
              .getElementById('health-log-panel')
              ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
          }}
        >
          <Plus size={18} aria-hidden="true" />
          <span>Catat makanan</span>
        </Button>
      </PageTitle>

      {/* Ringkasan Harian Persisten */}
      <section className="health-summary" aria-label="Ringkasan kesehatan harian">
        <Panel title="Kalori harian" className="health-stat">
          <div className="between">
            <span className="health-stat-val">
              {summary.calories.toLocaleString('id-ID')}
              {energy ? ` / ${energy.calorieTarget.toLocaleString('id-ID')} kkal` : ' kkal'}
            </span>
            <span
              className={
                'pill ' +
                (summary.calorieStatus === 'over'
                  ? 'danger'
                  : summary.calorieStatus === 'caution'
                    ? 'lime'
                    : 'ok')
              }
            >
              {summary.calorieStatus === 'over'
                ? 'Melebihi TDEE'
                : summary.calorieStatus === 'caution'
                  ? 'Mendekati target'
                  : 'Aman'}
            </span>
          </div>
          <progress
            max={100}
            value={calPct}
            className={
              summary.calorieStatus === 'over'
                ? 'full'
                : summary.calorieStatus === 'caution'
                  ? 'caution'
                  : 'ok'
            }
            aria-label="Progres kalori harian"
          />
          <small>
            {energy && summary.remainingTarget !== null
              ? summary.remainingTarget >= 0
                ? `Sisa target: ${summary.remainingTarget.toLocaleString('id-ID')} kkal`
                : `Di atas target: ${Math.abs(summary.remainingTarget).toLocaleString('id-ID')} kkal`
              : 'Lengkapi profil untuk menghitung target kalori otomatis.'}
          </small>
        </Panel>

        <Panel title="Makronutrien" className="health-stat">
          <div className="between">
            <span className="health-stat-val">
              Protein {summary.protein.toLocaleString('id-ID')}
              {energy ? ` / ${energy.proteinTarget.toLocaleString('id-ID')} g` : ' g'}
            </span>
          </div>
          <progress max={100} value={proPct} aria-label="Progres protein harian" />
          <div className="health-macro-row">
            <span>
              Karbo:{' '}
              <b className="numeric">
                {summary.carbs !== null ? `${summary.carbs.toLocaleString('id-ID')} g` : '-'}
              </b>
              {summary.partialCarbs ? ' (parsial)' : ''}
            </span>
            <span>
              Lemak:{' '}
              <b className="numeric">
                {summary.fat !== null ? `${summary.fat.toLocaleString('id-ID')} g` : '-'}
              </b>
              {summary.partialFat ? ' (parsial)' : ''}
            </span>
          </div>
        </Panel>

        <Panel title="Defisit / Surplus (vs TDEE)" className="health-stat">
          {energy && summary.balanceVsTdee !== null ? (
            <>
              <div className="between">
                <span className="health-stat-val">
                  {summary.balanceVsTdee < 0
                    ? `Defisit ${Math.abs(summary.balanceVsTdee).toLocaleString('id-ID')} kkal`
                    : summary.balanceVsTdee === 0
                      ? 'Seimbang'
                      : `Surplus +${summary.balanceVsTdee.toLocaleString('id-ID')} kkal`}
                </span>
              </div>
              <small>
                Estimasi TDEE: {energy.tdee.toLocaleString('id-ID')} kkal · BMR:{' '}
                {energy.bmr.toLocaleString('id-ID')} kkal · Berat: {energy.weightKg} kg
              </small>
            </>
          ) : (
            <div className="stack">
              <small>Profil kesehatan belum diisi. Total asupan tercatat {summary.calories} kkal.</small>
              <Button onClick={() => setTab('Berat Badan')}>Lengkapi profil</Button>
            </div>
          )}
        </Panel>
      </section>

      <Tabs items={healthTabs} value={tab} onChange={setTab} />

      {/* TAB 1: CATATAN MAKAN */}
      {tab === 'Catatan Makan' && (
        <div className="health-bento">
          <div id="health-log-panel" className="health-main">
            <Panel title="Catat makanan cepat">
              <div className="stack">
                <div className="row wrap between">
                  <Tabs items={mealTypes} value={mealType} onChange={setMealType} />
                  <div className="portion-chips" role="group" aria-label="Mode pencatatan">
                    <button
                      type="button"
                      className="chip-btn"
                      aria-pressed={logMode === 'katalog'}
                      onClick={() => setLogMode('katalog')}
                    >
                      Dari katalog
                    </button>
                    <button
                      type="button"
                      className="chip-btn"
                      aria-pressed={logMode === 'kustom'}
                      onClick={() => setLogMode('kustom')}
                    >
                      Input kustom (warung)
                    </button>
                  </div>
                </div>

                {logMode === 'katalog' ? (
                  <div className="stack">
                    <Input
                      label="Cari makanan atau racikan"
                      placeholder="Ketik nama makanan, kategori, atau tag (mis. telur, nasi, warung)..."
                      value={foodQuery}
                      onChange={(e) => setFoodQuery(e.target.value)}
                    />
                    <div className="portion-chips">
                      {filteredLogFoods.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          className="chip-btn"
                          aria-pressed={pickedFood?.id === f.id}
                          onClick={() => setPickedFoodId(f.id)}
                        >
                          {f.is_combo ? '[Racikan] ' : ''}
                          {f.name}
                        </button>
                      ))}
                    </div>
                    {pickedFood && preview && (
                      <div className="stack">
                        <div className="between wrap health-pick-row">
                          <div className="grow">
                            <b>{pickedFood.name}</b>
                            <small>
                              1× = {pickedFood.serving_size} {pickedFood.serving_unit} ·{' '}
                              {pickedFood.estimated_price_idr > 0
                                ? rp(Math.round(pickedFood.estimated_price_idr * portion))
                                : 'Tanpa estimasi harga'}
                            </small>
                          </div>
                          <div className="portion-stepper" role="group" aria-label="Jumlah porsi">
                            <Button
                              aria-label="Kurangi porsi"
                              disabled={portion <= 0.25}
                              onClick={() =>
                                setPortionInput(String(Math.max(0.25, round1(portion - 0.5))))
                              }
                            >
                              <Minus size={14} aria-hidden="true" />
                            </Button>
                            <input
                              type="number"
                              aria-label="Jumlah porsi"
                              className="portion-num numeric"
                              min={0.25}
                              max={50}
                              step="0.25"
                              value={portionInput}
                              onChange={(e) => setPortionInput(e.target.value)}
                            />
                            <span className="portion-suffix" aria-hidden="true">
                              ×
                            </span>
                            <Button
                              aria-label="Tambah porsi"
                              disabled={portion >= 50}
                              onClick={() =>
                                setPortionInput(String(Math.min(50, round1(portion + 0.5))))
                              }
                            >
                              <Plus size={14} aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                        <div className="health-macro-row">
                          <span>
                            Pratinjau:{' '}
                            <b className="numeric">{Math.round(preview.calculated_calories)} kkal</b>
                          </span>
                          <span>
                            Protein: <b className="numeric">{round1(preview.calculated_protein_g)} g</b>
                          </span>
                          <span>
                            Karbo: <b className="numeric">{round1(preview.calculated_carbs_g)} g</b>
                          </span>
                          <span>
                            Lemak: <b className="numeric">{round1(preview.calculated_fat_g)} g</b>
                          </span>
                        </div>
                        <div className="row wrap">
                          <Button onClick={() => addToMealQueue(pickedFood, portion)}>
                            <Plus size={16} aria-hidden="true" />
                            Tambah menu
                          </Button>
                        </div>
                      </div>
                    )}
                    {mealQueue.length > 0 && (
                      <div className="meal-queue stack" aria-label="Menu terpilih untuk sesi makan">
                        <div className="between">
                          <span className="row">
                            <UtensilsCrossed size={15} aria-hidden="true" />
                            <b>Daftar menu ({mealQueue.length})</b>
                          </span>
                          <small className="numeric">
                            Total: {queueTotals.cal} kkal · P {queueTotals.pro}g · K {queueTotals.carbs}g
                            · L {queueTotals.fat}g
                            {queueTotals.price > 0 ? ` · ${rp(queueTotals.price)}` : ''}
                          </small>
                        </div>
                        {mealQueue.map((item, idx) => {
                          const s = scaleNutrition(item.food, item.portion)
                          return (
                            <div key={item.food.id} className="line between meal-queue-row">
                              <div className="grow left">
                                <b>{item.food.name}</b>
                                <small className="numeric">
                                  {Math.round(s.calculated_calories)} kkal · P{' '}
                                  {round1(s.calculated_protein_g)}g
                                </small>
                              </div>
                              <div className="row">
                                <input
                                  type="number"
                                  aria-label={`Jumlah porsi ${item.food.name}`}
                                  className="portion-num portion-num-sm numeric"
                                  min={0.25}
                                  max={50}
                                  step="0.25"
                                  value={item.portion}
                                  onChange={(e) => {
                                    const nextVal = Math.max(
                                      0.25,
                                      Math.min(50, Number(e.target.value) || 0.25),
                                    )
                                    setMealQueue((prev) =>
                                      prev.map((m, i) => (i === idx ? { ...m, portion: nextVal } : m)),
                                    )
                                  }}
                                />
                                <IconButton
                                  label={`Hapus ${item.food.name} dari daftar`}
                                  onClick={() =>
                                    setMealQueue((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                >
                                  <Trash2 size={15} />
                                </IconButton>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                    <div className="row wrap">
                      <Input
                        label="Catatan (opsional)"
                        value={logNotes}
                        onChange={(e) => setLogNotes(e.target.value)}
                        placeholder="Mis. tanpa sambal, ekstra kuah"
                      />
                    </div>
                    <div className="row wrap">
                      <Button className="primary" onClick={() => void commitMealSelection()}>
                        <Plus size={16} aria-hidden="true" />
                        {mealQueue.length > 0
                          ? `Catat ${mealQueue.length} menu ke ${mealType}`
                          : `Catat ke ${mealType}`}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form className="form-grid" onSubmit={(e) => void submitCustomLog(e)}>
                    <Input
                      label="Nama menu warung / kustom"
                      required
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Mis. Nasi warteg lauk tongkol"
                    />
                    <Input
                      label="Estimasi kalori (kkal)"
                      type="number"
                      min={0}
                      step="any"
                      required
                      value={customCal}
                      onChange={(e) => setCustomCal(e.target.value)}
                    />
                    <Input
                      label="Estimasi protein (g)"
                      type="number"
                      min={0}
                      step="any"
                      required
                      value={customPro}
                      onChange={(e) => setCustomPro(e.target.value)}
                    />
                    <Input
                      label="Karbohidrat (g, opsional)"
                      type="number"
                      min={0}
                      step="any"
                      value={customCarbs}
                      onChange={(e) => setCustomCarbs(e.target.value)}
                      placeholder="Kosongkan jika belum tahu"
                    />
                    <Input
                      label="Lemak (g, opsional)"
                      type="number"
                      min={0}
                      step="any"
                      value={customFat}
                      onChange={(e) => setCustomFat(e.target.value)}
                      placeholder="Kosongkan jika belum tahu"
                    />
                    <Input
                      label="Catatan (opsional)"
                      value={logNotes}
                      onChange={(e) => setLogNotes(e.target.value)}
                    />
                    <div className="span row">
                      <Button type="submit" className="primary">
                        <Plus size={16} aria-hidden="true" />
                        Simpan menu kustom
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </Panel>
          </div>

          <Panel title={`Daftar makan · ${fmt(selectedDate)}`} className="health-side">
            {dayLogs.length === 0 ? (
              <Empty>Belum ada catatan makan pada tanggal ini.</Empty>
            ) : (
              <div className="stack">
                {mealTypes.map((mt) => {
                  const group = dayLogs.filter((l) => l.meal_type === mt)
                  if (!group.length) return null
                  return (
                    <div key={mt} className="stack">
                      <h3>{mt}</h3>
                      {group.map((l) => (
                        <div key={l.id} className="line between">
                          <div className="grow left">
                            <b>
                              {l.name} ({l.portion_multiplier.toLocaleString('id-ID')}×)
                            </b>
                            <small className="numeric">
                              {Math.round(l.calculated_calories)} kkal · P{' '}
                              {round1(l.calculated_protein_g)}g · K{' '}
                              {l.calculated_carbs_g !== null ? `${round1(l.calculated_carbs_g)}g` : '-'}{' '}
                              · L {l.calculated_fat_g !== null ? `${round1(l.calculated_fat_g)}g` : '-'}
                            </small>
                          </div>
                          <IconButton
                            label={`Hapus ${l.name}`}
                            onClick={() => void commit([], [l.id], 'Catatan makan dihapus')}
                          >
                            <Trash2 size={16} />
                          </IconButton>
                        </div>
                      ))}
                    </div>
                  )
                })}
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* TAB 2: KATALOG MAKANAN */}
      {tab === 'Katalog Makanan' && (
        <div className="stack">
          <Panel
            title={`Katalog Makanan (${filteredCatalog.length} dari ${allFoods.length} menu)`}
            action={
              <div className="row wrap">
                <Button
                  onClick={() => {
                    setShowComboForm((v) => !v)
                    setShowFoodForm(false)
                  }}
                >
                  Buat racikan
                </Button>
                <Button
                  className="primary"
                  onClick={() => {
                    setEditingFood(undefined)
                    setShowFoodForm((v) => !v)
                    setShowComboForm(false)
                  }}
                >
                  <Plus size={16} aria-hidden="true" />
                  Tambah makanan
                </Button>
              </div>
            }
          >
            <div className="stack">
              <div className="health-search-row">
                <Input
                  label="Cari katalog makanan"
                  placeholder="Cari nama makanan, kategori, sumber gizi (TKPI/USDA), atau tag..."
                  value={catQuery}
                  onChange={(e) => {
                    setCatQuery(e.target.value)
                    setCatPage(1)
                  }}
                />
              </div>
              <div className="health-filter-group">
                <span className="health-filter-label">Kategori</span>
                <div className="tag-chips" role="group" aria-label="Filter kategori makanan">
                  {filterCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className="chip-btn"
                      aria-pressed={catCategory === cat}
                      onClick={() => {
                        setCatCategory(cat)
                        setCatPage(1)
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div className="health-filter-group">
                <span className="health-filter-label">Tag cepat</span>
                <div className="tag-chips" role="group" aria-label="Filter tag makanan">
                  {filterTags.map((tg) => (
                    <button
                      key={tg}
                      type="button"
                      className="chip-btn"
                      aria-pressed={catTag === tg}
                      onClick={() => {
                        setCatTag(tg)
                        setCatPage(1)
                      }}
                    >
                      {tg}
                    </button>
                  ))}
                </div>
              </div>

              {showFoodForm && (
                <form className="form-grid" onSubmit={(e) => void saveFoodForm(e)}>
                  <Input label="Nama makanan" name="name" required defaultValue={editingFood?.name} />
                  <Input
                    label="Satuan porsi"
                    name="serving_unit"
                    required
                    defaultValue={editingFood?.serving_unit ?? 'porsi'}
                    placeholder="butir, porsi, mangkuk"
                  />
                  <Input
                    label="Ukuran porsi"
                    name="serving_size"
                    type="number"
                    step="any"
                    min={0.1}
                    required
                    defaultValue={editingFood?.serving_size ?? 1}
                  />
                  <Input
                    label="Kalori (kkal)"
                    name="calories"
                    type="number"
                    step="any"
                    min={0}
                    required
                    defaultValue={editingFood?.calories ?? 0}
                  />
                  <Input
                    label="Protein (g)"
                    name="protein_g"
                    type="number"
                    step="any"
                    min={0}
                    required
                    defaultValue={editingFood?.protein_g ?? 0}
                  />
                  <Input
                    label="Karbohidrat (g)"
                    name="carbs_g"
                    type="number"
                    step="any"
                    min={0}
                    required
                    defaultValue={editingFood?.carbs_g ?? 0}
                  />
                  <Input
                    label="Lemak (g)"
                    name="fat_g"
                    type="number"
                    step="any"
                    min={0}
                    required
                    defaultValue={editingFood?.fat_g ?? 0}
                  />
                  <Input
                    label="Estimasi harga (Rp)"
                    name="estimated_price_idr"
                    type="number"
                    min={0}
                    defaultValue={editingFood?.estimated_price_idr ?? 0}
                  />
                  <Input
                    label="Kategori"
                    name="category"
                    defaultValue={editingFood?.category ?? 'Umum'}
                  />
                  <Input
                    label="Serat (g, opsional)"
                    name="fiber_g"
                    type="number"
                    step="any"
                    min={0}
                    defaultValue={editingFood?.fiber_g ?? ''}
                  />
                  <Input
                    label="Sumber gizi"
                    name="source"
                    defaultValue={editingFood?.source ?? 'Input pengguna'}
                    placeholder="TKPI Kemenkes RI / Label kemasan"
                  />
                  <Input
                    label="Tag (pisah koma)"
                    name="tags"
                    defaultValue={editingFood?.tags.join(', ') ?? ''}
                    placeholder="Tanpa Kulkas, Tinggi Protein"
                  />
                  <div className="span row">
                    <Button type="submit" className="primary">
                      Simpan makanan
                    </Button>
                    <Button
                      onClick={() => {
                        setShowFoodForm(false)
                        setEditingFood(undefined)
                      }}
                    >
                      Batal
                    </Button>
                  </div>
                </form>
              )}

              {showComboForm && (
                <form className="stack" onSubmit={(e) => void saveComboForm(e)}>
                  <Input
                    label="Nama menu racikan"
                    required
                    value={comboName}
                    onChange={(e) => setComboName(e.target.value)}
                    placeholder="Mis. Sarapan Kos"
                  />
                  <Input
                    label="Cari komponen makanan"
                    value={comboQuery}
                    onChange={(e) => setComboQuery(e.target.value)}
                    placeholder="Cari mis. telur, nasi, kopi..."
                  />
                  <div className="portion-chips">
                    {allFoods
                      .filter(
                        (f) =>
                          !f.is_combo &&
                          (!comboQuery.trim() ||
                            f.name.toLowerCase().includes(comboQuery.trim().toLowerCase())),
                      )
                      .slice(0, 16)
                      .map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          className="chip-btn"
                          onClick={() =>
                            setComboItems((prev) => {
                              const idx = prev.findIndex((x) => x.food_id === f.id)
                              if (idx >= 0) {
                                const next = [...prev]
                                next[idx] = {
                                  ...next[idx],
                                  portion_multiplier: round1(next[idx].portion_multiplier + 1),
                                }
                                return next
                              }
                              return [...prev, { food_id: f.id, portion_multiplier: 1 }]
                            })
                          }
                        >
                          + {f.name}
                        </button>
                      ))}
                  </div>
                  {comboItems.length > 0 && (
                    <div className="stack">
                      {comboItems.map((c, i) => (
                        <div key={c.food_id} className="between line">
                          <span>
                            <b>{foodsById.get(c.food_id)?.name}</b> · {c.portion_multiplier}×
                          </span>
                          <IconButton
                            label="Hapus komponen"
                            onClick={() => setComboItems(comboItems.filter((_, j) => j !== i))}
                          >
                            <Trash2 size={16} />
                          </IconButton>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="row">
                    <Button type="submit" className="primary">
                      Simpan racikan
                    </Button>
                    <Button onClick={() => setShowComboForm(false)}>Batal</Button>
                  </div>
                </form>
              )}

              {pagedCatalog.length === 0 ? (
                <Empty>Tidak ada makanan yang cocok dengan filter.</Empty>
              ) : (
                <>
                  <div className="health-catalog-grid">
                    {pagedCatalog.map((f) => (
                      <article key={f.id} className="food-card">
                        <div className="stack">
                          <div className="food-card-head">
                            <div>
                              <b>{f.name}</b>
                              <small>
                                {f.serving_size} {f.serving_unit} · {f.category}
                              </small>
                            </div>
                            <span className="pill numeric">{Math.round(f.calories)} kkal</span>
                          </div>
                          <div className="health-macro-row numeric">
                            <span>P {f.protein_g}g</span>
                            <span>K {f.carbs_g}g</span>
                            <span>L {f.fat_g}g</span>
                            {f.fiber_g !== undefined && f.fiber_g > 0 && <span>Serat {f.fiber_g}g</span>}
                            {f.estimated_price_idr > 0 && <span>{rp(f.estimated_price_idr)}</span>}
                          </div>
                          <small className="food-source">
                            Sumber: {f.source || (f.isBuiltin ? 'TKPI Kemenkes RI' : 'Input pengguna')}
                          </small>
                          {f.tags.length > 0 && (
                            <div className="tag-chips">
                              {f.tags.map((tg) => (
                                <span key={tg} className="pill">
                                  {tg}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="food-card-actions">
                          <Button className="primary grow" onClick={() => openFoodModal(f)}>
                            <Plus size={15} aria-hidden="true" />
                            Catat
                          </Button>
                          {!f.isBuiltin && !f.is_combo && (
                            <IconButton
                              label={`Ubah ${f.name}`}
                              onClick={() => {
                                setEditingFood(f)
                                setShowFoodForm(true)
                                setShowComboForm(false)
                              }}
                            >
                              <Pencil size={15} />
                            </IconButton>
                          )}
                          {!f.isBuiltin && (
                            <IconButton label={`Hapus ${f.name}`} onClick={() => void deleteFood(f)}>
                              <Trash2 size={15} />
                            </IconButton>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                  {totalPages > 1 && (
                    <div className="health-pager">
                      <Button
                        disabled={safePage <= 1}
                        onClick={() => setCatPage((p) => Math.max(1, p - 1))}
                      >
                        Sebelumnya
                      </Button>
                      <small className="numeric">
                        Halaman {safePage} / {totalPages} ({filteredCatalog.length} menu)
                      </small>
                      <Button
                        disabled={safePage >= totalPages}
                        onClick={() => setCatPage((p) => Math.min(totalPages, p + 1))}
                      >
                        Berikutnya
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 3: KEBIASAAN & TIDUR */}
      {tab === 'Kebiasaan & Tidur' && (
        <div className="health-bento">
          <Panel title="Air putih & kafein" className="health-main">
            <div className="stack">
              <div className="between wrap">
                <div className="row">
                  <Droplets size={18} aria-hidden="true" />
                  <div>
                    <div className="water-count">
                      {(waterMl / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} L /{' '}
                      {(waterTarget / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} L
                    </div>
                    <small className="numeric">
                      {glasses} gelas ({waterMl.toLocaleString('id-ID')} ml · 1 gelas = {glassSize} ml)
                    </small>
                  </div>
                </div>
                <div className="water-stepper">
                  <Button
                    aria-label="Kurangi 1 gelas air"
                    disabled={waterMl < glassSize}
                    onClick={() => void saveHabitPatch({ water_ml: Math.max(0, waterMl - glassSize) })}
                  >
                    <Minus size={16} aria-hidden="true" />
                  </Button>
                  <Button
                    className="primary"
                    aria-label="Tambah 1 gelas air"
                    onClick={() => void saveHabitPatch({ water_ml: waterMl + glassSize })}
                  >
                    <Plus size={16} aria-hidden="true" />
                    +1 gelas
                  </Button>
                </div>
              </div>
              <progress
                max={waterTarget}
                value={Math.min(waterTarget, waterMl)}
                className={waterMl >= waterTarget ? 'ok' : ''}
                aria-label="Progres air putih harian"
              />
              <div className="row">
                <Coffee size={18} aria-hidden="true" />
                <Check
                  label="Kafein terakhir sebelum pukul 15.00"
                  checked={existingHabit?.caffeine_before_15 ?? true}
                  onChange={(e) => void saveHabitPatch({ caffeine_before_15: e.target.checked })}
                />
              </div>
            </div>
          </Panel>

          <Panel title="Tidur & aktivitas fisik" className="health-side">
            <div className="stack">
              <div className="between">
                <span className="row">
                  <Moon size={18} aria-hidden="true" />
                  <b>Tidur</b>
                </span>
                {sleepDur !== null && (
                  <span className={'pill ' + (sleepGood ? 'ok' : 'lime')}>
                    {sleepDur.toLocaleString('id-ID')} jam {sleepGood ? '· Ideal' : ''}
                  </span>
                )}
              </div>
              <div className="form-grid">
                <Input
                  label="Jam tidur"
                  type="time"
                  value={activeHabitDraft.sleep_time}
                  onChange={(e) => setHabitDraft({ ...activeHabitDraft, sleep_time: e.target.value })}
                />
                <Input
                  label="Jam bangun"
                  type="time"
                  value={activeHabitDraft.wake_time}
                  onChange={(e) => setHabitDraft({ ...activeHabitDraft, wake_time: e.target.value })}
                />
              </div>
              <div className="row">
                <Footprints size={18} aria-hidden="true" />
                <b>Aktivitas fisik</b>
              </div>
              <Input
                label="Jumlah langkah hari ini"
                type="number"
                min={0}
                value={activeHabitDraft.steps_count}
                onChange={(e) => setHabitDraft({ ...activeHabitDraft, steps_count: e.target.value })}
              />
              <Check
                label="Latihan / olahraga hari ini selesai"
                checked={existingHabit?.workout_done ?? false}
                onChange={(e) => void saveHabitPatch({ workout_done: e.target.checked })}
              />
              <Input
                label="Catatan latihan (opsional)"
                value={activeHabitDraft.workout_note}
                onChange={(e) => setHabitDraft({ ...activeHabitDraft, workout_note: e.target.value })}
                placeholder="Mis. Jalan kaki 6.000 langkah / latihan 15 menit"
              />
              <Button
                className="primary"
                onClick={() => {
                  void saveHabitPatch({
                    sleep_time: activeHabitDraft.sleep_time,
                    wake_time: activeHabitDraft.wake_time,
                    steps_count: Math.max(0, Math.round(Number(activeHabitDraft.steps_count) || 0)),
                    workout_note: activeHabitDraft.workout_note.trim(),
                  }).then(() => setHabitDraft(null))
                }}
              >
                Simpan tidur & aktivitas
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 4: BERAT BADAN & PROFIL */}
      {tab === 'Berat Badan' && (
        <div className="health-bento">
          <Panel title="Profil & target kalori (Mifflin-St Jeor)" className="health-main">
            <form className="form-grid" onSubmit={(e) => void saveProfile(e)}>
              <Input
                label="Usia (tahun)"
                name="age"
                type="number"
                min={10}
                max={120}
                required
                defaultValue={profile?.age ?? 25}
              />
              <label className="field">
                <span>Jenis kelamin</span>
                <span className="select">
                  <select name="gender" defaultValue={profile?.gender ?? 'male'}>
                    <option value="male">Laki-laki</option>
                    <option value="female">Perempuan</option>
                  </select>
                  <ChevronDown size={16} aria-hidden="true" />
                </span>
              </label>
              <Input
                label="Tinggi badan (cm)"
                name="height_cm"
                type="number"
                step="any"
                min={80}
                max={250}
                required
                defaultValue={profile?.height_cm ?? 170}
              />
              <Input
                label="Berat terkini (kg)"
                name="current_weight_kg"
                type="number"
                step="any"
                min={20}
                max={350}
                required
                defaultValue={energy?.weightKg ?? profile?.current_weight_kg ?? 65}
              />
              <Input
                label="Berat tujuan (kg)"
                name="target_weight_kg"
                type="number"
                step="any"
                min={20}
                max={350}
                required
                defaultValue={profile?.target_weight_kg ?? 62}
              />
              <label className="field">
                <span>Tingkat aktivitas</span>
                <span className="select">
                  <select name="activity_level" defaultValue={profile?.activity_level ?? 'light'}>
                    {activityLevels.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {activityLabels[lvl]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} aria-hidden="true" />
                </span>
              </label>
              <Input
                label="Target protein harian (g)"
                name="daily_protein_target_g"
                type="number"
                min={10}
                max={500}
                required
                defaultValue={profile?.daily_protein_target_g ?? 100}
              />
              <Input
                label="Target kalori kustom (opsional)"
                name="daily_calorie_target"
                type="number"
                min={0}
                defaultValue={profile?.daily_calorie_target ?? 0}
                placeholder="Isi 0 untuk otomatis"
              />
              <Input
                label="Target air harian (ml)"
                name="water_target_ml"
                type="number"
                min={500}
                max={10000}
                defaultValue={profile?.water_target_ml ?? 2500}
              />
              <Input
                label="Ukuran 1 gelas (ml)"
                name="glass_size_ml"
                type="number"
                min={100}
                max={1000}
                defaultValue={profile?.glass_size_ml ?? 250}
              />
              <div className="span row between wrap">
                <Button type="submit" className="primary">
                  Simpan profil
                </Button>
                {energy && (
                  <small className="numeric">
                    BMR {energy.bmr} kkal · TDEE {energy.tdee} kkal · Target otomatis {energy.autoTarget}{' '}
                    kkal
                  </small>
                )}
              </div>
            </form>
          </Panel>

          <Panel title="Catat timbangan" className="health-side">
            <form className="stack" onSubmit={(e) => void saveWeight(e)}>
              <Input
                label="Berat badan (kg)"
                type="number"
                step="0.1"
                min={20}
                max={350}
                required
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
              />
              <Input
                label="Lingkar pinggang (cm, opsional)"
                type="number"
                step="0.1"
                min={30}
                max={250}
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
              />
              <Input
                label="Catatan (opsional)"
                value={weightNotes}
                onChange={(e) => setWeightNotes(e.target.value)}
                placeholder="Mis. timbang pagi sebelum makan"
              />
              <Button type="submit" className="primary">
                <Scale size={16} aria-hidden="true" />
                Simpan timbangan
              </Button>
            </form>
          </Panel>

          <Panel title="Tren berat badan mingguan" className="health-full">
            {weightSeries.length === 0 ? (
              <Empty>Belum ada riwayat timbangan. Catat berat badan pertama Anda di atas.</Empty>
            ) : (
              <div className="stack">
                <div
                  role="img"
                  aria-label="Grafik tren berat badan"
                  style={{ height: 220, minWidth: 0 }}
                >
                  <ResponsiveContainer
                    width="100%"
                    height={220}
                    minWidth={1}
                    initialDimension={{ width: 300, height: 220 }}
                  >
                    <LineChart data={weightSeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid
                        stroke="var(--border-subtle)"
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fontFamily: 'var(--font-ui)', fill: 'var(--text-muted)', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={['auto', 'auto']}
                        tick={{ fontFamily: 'var(--font-ui)', fill: 'var(--text-muted)', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        width={48}
                      />
                      <Tooltip contentStyle={chartTooltipStyle} formatter={(v: unknown) => `${v} kg`} />
                      {profile && (
                        <ReferenceLine
                          y={profile.target_weight_kg}
                          stroke="var(--gold-ink)"
                          strokeDasharray="4 4"
                          label={{
                            value: `Target ${profile.target_weight_kg} kg`,
                            fill: 'var(--gold-ink)',
                            fontSize: 12,
                          }}
                        />
                      )}
                      <Line
                        type="monotone"
                        dataKey="weight"
                        name="Berat"
                        stroke="var(--chart-income)"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: 'var(--chart-income)' }}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="stack">
                  {[...data.weight_logs]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .slice(0, 8)
                    .map((w) => (
                      <div key={w.id} className="line between">
                        <div>
                          <b className="numeric">{w.weight_kg} kg</b>
                          <small>
                            {fmt(w.date)}
                            {w.waist_cm ? ` · Pinggang ${w.waist_cm} cm` : ''}
                            {w.notes ? ` · ${w.notes}` : ''}
                          </small>
                        </div>
                        <IconButton
                          label={`Hapus timbangan ${fmt(w.date)}`}
                          onClick={() => void commit([], [w.id], 'Log timbangan dihapus')}
                        >
                          <Trash2 size={16} />
                        </IconButton>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </Panel>
        </div>
      )}
      {modalFood &&
        (() => {
          const qty = Math.max(0.25, Math.min(50, Number(modalPortion) || 1))
          const calc = scaleNutrition(modalFood, qty)
          const wallets = data.wallet.length ? data.wallet : [{ id: '', name: 'Tunai (baru)' }]
          const categories = data.category.filter((c) => !c.parent && !c.archived)
          return (
            <Modal title="Catat makanan" onClose={() => setModalFood(null)}>
              <form className="form-grid" onSubmit={(e) => void submitFoodModal(e)}>
                <div className="span health-modal-info">
                  <div className="between wrap">
                    <div>
                      <b>{modalFood.name}</b>
                      <small>
                        1× = {modalFood.serving_size} {modalFood.serving_unit} ·{' '}
                        {modalFood.source || 'TKPI Kemenkes RI'}
                      </small>
                    </div>
                    <span className="pill numeric">{Math.round(calc.calculated_calories)} kkal</span>
                  </div>
                  <div className="health-macro-row numeric">
                    <span>
                      Protein: <b>{round1(calc.calculated_protein_g)} g</b>
                    </span>
                    <span>
                      Karbo: <b>{round1(calc.calculated_carbs_g)} g</b>
                    </span>
                    <span>
                      Lemak: <b>{round1(calc.calculated_fat_g)} g</b>
                    </span>
                    {modalFood.estimated_price_idr > 0 && (
                      <span>
                        Estimasi: <b>{rp(Math.round(modalFood.estimated_price_idr * qty))}</b>
                      </span>
                    )}
                  </div>
                </div>

                <div className="span">
                  <Tabs items={mealTypes} value={modalMeal} onChange={setModalMeal} />
                </div>

                <div className="field">
                  <span>Jumlah porsi</span>
                  <div className="portion-stepper" role="group" aria-label="Jumlah porsi modal">
                    <Button
                      aria-label="Kurangi porsi"
                      disabled={qty <= 0.25}
                      onClick={() => {
                        const next = Math.max(0.25, round1(qty - 0.5))
                        setModalPortion(String(next))
                        if (modalFood.estimated_price_idr > 0)
                          setExpenseAmount(String(Math.round(modalFood.estimated_price_idr * next)))
                      }}
                    >
                      <Minus size={14} aria-hidden="true" />
                    </Button>
                    <input
                      type="number"
                      aria-label="Jumlah porsi"
                      className="portion-num numeric"
                      min={0.25}
                      max={50}
                      step="0.25"
                      value={modalPortion}
                      onChange={(e) => {
                        setModalPortion(e.target.value)
                        const next = Number(e.target.value)
                        if (next > 0 && modalFood.estimated_price_idr > 0)
                          setExpenseAmount(String(Math.round(modalFood.estimated_price_idr * next)))
                      }}
                    />
                    <span className="portion-suffix" aria-hidden="true">
                      ×
                    </span>
                    <Button
                      aria-label="Tambah porsi"
                      disabled={qty >= 50}
                      onClick={() => {
                        const next = Math.min(50, round1(qty + 0.5))
                        setModalPortion(String(next))
                        if (modalFood.estimated_price_idr > 0)
                          setExpenseAmount(String(Math.round(modalFood.estimated_price_idr * next)))
                      }}
                    >
                      <Plus size={14} aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <Input
                  label="Catatan (opsional)"
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  placeholder="Mis. tanpa sambal"
                />

                <div className="span health-expense-box">
                  <Check
                    label="Sekalian catat sebagai Pengeluaran Keuangan"
                    checked={alsoExpense}
                    onChange={(e) => setAlsoExpense(e.target.checked)}
                  />
                  {alsoExpense && (
                    <div className="form-grid health-expense-fields">
                      <MoneyInput
                        label="Nominal Pengeluaran (Rp)"
                        name="expenseAmount"
                        value={expenseAmount}
                        onValueChange={(val) => setExpenseAmount(val !== undefined ? String(val) : '')}
                      />
                      <DatePicker
                        label="Tanggal"
                        required
                        value={expenseDate}
                        onChange={(e) => {
                          if (e.target.value) setExpenseDate(e.target.value)
                        }}
                      />
                      <Combo
                        label="Dompet"
                        items={wallets}
                        value={expenseWallet}
                        onPick={setExpenseWallet}
                        clear={false}
                      />
                      <Combo
                        label="Kategori"
                        items={categories.length ? categories : [{ id: '', name: 'Umum (baru)' }]}
                        value={expenseCategory}
                        onPick={setExpenseCategory}
                        clear={false}
                      />
                    </div>
                  )}
                </div>

                <footer className="span row between">
                  <Button onClick={() => setModalFood(null)}>Batal</Button>
                  <Button type="submit" className="primary" disabled={modalBusy}>
                    {alsoExpense ? 'Catat makanan & pengeluaran' : 'Simpan'}
                  </Button>
                </footer>
              </form>
            </Modal>
          )
        })()}
    </div>
  )
}
