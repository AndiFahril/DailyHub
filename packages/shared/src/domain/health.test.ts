import { describe, expect, it } from 'vitest'
import {
  bmrMifflin,
  calcEnergy,
  isHealthySleep,
  scaleNutrition,
  sleepDurationHours,
  summarizeDay,
} from './health'
import { schema, type FoodLog, type HealthProfile, type WeightLog } from './schema'
import { checkLinks } from '../relations'

const baseProfile: HealthProfile = {
  id: 'hp-1',
  kind: 'user_health_profile',
  name: 'Profil Kesehatan',
  age: 26,
  gender: 'male',
  height_cm: 170,
  current_weight_kg: 72,
  target_weight_kg: 65,
  activity_level: 'light',
  daily_calorie_target: 0,
  daily_protein_target_g: 100,
  water_target_ml: 2500,
  glass_size_ml: 250,
  updated_at: '2026-12-30T08:00:00.000Z',
}

describe('health domain calculations', () => {
  it('computes Mifflin-St Jeor BMR for male and female', () => {
    expect(bmrMifflin(72, 170, 26, 'male')).toBeCloseTo(1657.5, 2)
    expect(bmrMifflin(55, 160, 24, 'female')).toBeCloseTo(1269, 2)
  })

  it('computes TDEE, auto calorie target, and uses latest weight log', () => {
    const logs: WeightLog[] = [
      {
        id: 'w1',
        kind: 'weight_logs',
        name: 'Timbang',
        date: '2026-12-01',
        weight_kg: 71,
        waist_cm: null,
        notes: '',
      },
      {
        id: 'w2',
        kind: 'weight_logs',
        name: 'Timbang',
        date: '2026-12-28',
        weight_kg: 68,
        waist_cm: 82,
        notes: '',
      },
    ]
    const energy = calcEnergy(baseProfile, logs)
    expect(energy.weightKg).toBe(68)
    expect(energy.bmr).toBe(1618)
    expect(energy.tdee).toBe(2224)
    expect(energy.autoTarget).toBe(1874)
    expect(energy.calorieTarget).toBe(1874)
  })

  it('floors auto calorie target at BMR for sedentary low-TDEE profiles', () => {
    const smallProfile: HealthProfile = {
      ...baseProfile,
      gender: 'female',
      height_cm: 155,
      current_weight_kg: 48,
      activity_level: 'sedentary',
    }
    const energy = calcEnergy(smallProfile)
    expect(energy.autoTarget).toBe(energy.bmr)
  })

  it('scales portions without premature rounding and rounds display totals', () => {
    const scaled = scaleNutrition({ calories: 75, protein_g: 6.3, carbs_g: 0.6, fat_g: 5.3 }, 1.5)
    expect(scaled.calculated_calories).toBeCloseTo(112.5, 4)
    expect(scaled.calculated_protein_g).toBeCloseTo(9.45, 4)

    const log: FoodLog = {
      id: 'fl-1',
      kind: 'food_logs',
      name: 'Telur rebus',
      date: '2026-12-30',
      meal_type: 'Pagi',
      food_id: '',
      portion_multiplier: 1.5,
      ...scaled,
      notes: '',
      created_at: '2026-12-30T07:00:00.000Z',
    }
    const sum = summarizeDay([log], { calorieTarget: 1700, tdee: 2050, proteinTarget: 100 })
    expect(sum.calories).toBe(113)
    expect(sum.protein).toBe(9.5)
    expect(sum.remainingTarget).toBe(1587)
    expect(sum.balanceVsTdee).toBe(-1937)
    expect(sum.calorieStatus).toBe('ok')
  })

  it('marks partial macros and calorie status transitions (ok -> caution -> over)', () => {
    const customLog: FoodLog = {
      id: 'fl-2',
      kind: 'food_logs',
      name: 'Nasi warteg',
      date: '2026-12-30',
      meal_type: 'Siang',
      food_id: '',
      portion_multiplier: 1,
      calculated_calories: 1600,
      calculated_protein_g: 40,
      calculated_carbs_g: null,
      calculated_fat_g: null,
      notes: '',
      created_at: '2026-12-30T12:00:00.000Z',
    }
    const caution = summarizeDay([customLog], { calorieTarget: 1700, tdee: 2050, proteinTarget: 100 })
    expect(caution.partialCarbs).toBe(true)
    expect(caution.carbs).toBeNull()
    expect(caution.calorieStatus).toBe('caution')

    const over = summarizeDay([{ ...customLog, calculated_calories: 2150 }], {
      calorieTarget: 1700,
      tdee: 2050,
      proteinTarget: 100,
    })
    expect(over.calorieStatus).toBe('over')
    expect(over.balanceVsTdee).toBe(100)
  })

  it('calculates sleep duration across midnight and healthy sleep indicator', () => {
    expect(sleepDurationHours('23:30', '06:30')).toBe(7)
    expect(sleepDurationHours('00:15', '07:45')).toBe(7.5)
    expect(sleepDurationHours('01:30', '07:30')).toBe(6)
    expect(isHealthySleep('23:45', 7.5)).toBe(true)
    expect(isHealthySleep('00:30', 7)).toBe(true)
    expect(isHealthySleep('01:00', 8)).toBe(false)
    expect(isHealthySleep('23:00', 6.5)).toBe(false)
  })

  it('validates health schemas and relational integrity in checkLinks', () => {
    const egg = schema.parse({
      id: 'f-egg',
      kind: 'foods',
      name: 'Telur Rebus',
      serving_unit: 'butir',
      serving_size: 1,
      calories: 75,
      protein_g: 6.3,
      carbs_g: 0.6,
      fat_g: 5.3,
      estimated_price_idr: 3000,
      category: 'Protein',
      tags: ['Tinggi Protein', 'Tanpa Kulkas'],
      is_custom: false,
      is_combo: false,
      components: [],
    })
    const combo = schema.parse({
      id: 'f-combo',
      kind: 'foods',
      name: 'Sarapan Kos',
      serving_unit: 'paket',
      serving_size: 1,
      calories: 150,
      protein_g: 12.6,
      carbs_g: 1.2,
      fat_g: 10.6,
      estimated_price_idr: 6000,
      category: 'Racikan',
      tags: ['Cepat <5 Menit'],
      is_custom: true,
      is_combo: true,
      components: [{ food_id: 'f-egg', portion_multiplier: 2 }],
    })
    expect(() => checkLinks([egg, combo])).not.toThrow()
    expect(() => checkLinks([combo])).toThrow(/Referensi komponen/)
  })
})
