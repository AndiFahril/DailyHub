import type { Food, FoodLog, HealthProfile, WeightLog } from './schema'

export const activityFactors = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
} as const

export const activityLabels: Record<keyof typeof activityFactors, string> = {
  sedentary: 'Jarang olahraga (1,2×)',
  light: 'Ringan 1-3×/minggu (1,375×)',
  moderate: 'Sedang 3-5×/minggu (1,55×)',
}

export function round1(n: number) {
  return Math.round(n * 10) / 10
}

export function bmrMifflin(weightKg: number, heightCm: number, age: number, gender: 'male' | 'female') {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (gender === 'male' ? 5 : -161)
}

export function latestWeightKg(profile: HealthProfile, weightLogs: WeightLog[]) {
  if (!weightLogs.length) return profile.current_weight_kg
  const sorted = [...weightLogs].sort((a, b) => b.date.localeCompare(a.date))
  return sorted[0].weight_kg
}

export function calcEnergy(profile: HealthProfile, weightLogs: WeightLog[] = []) {
  const weightKg = latestWeightKg(profile, weightLogs)
  const bmr = bmrMifflin(weightKg, profile.height_cm, profile.age, profile.gender)
  const tdee = bmr * activityFactors[profile.activity_level]
  const autoTarget = Math.max(bmr, tdee - 350)
  return {
    weightKg,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    autoTarget: Math.round(autoTarget),
    calorieTarget: Math.round(profile.daily_calorie_target || autoTarget),
    proteinTarget: round1(profile.daily_protein_target_g),
  }
}

export function scaleNutrition(
  food: Pick<Food, 'calories' | 'protein_g' | 'carbs_g' | 'fat_g'>,
  multiplier: number,
) {
  return {
    calculated_calories: food.calories * multiplier,
    calculated_protein_g: food.protein_g * multiplier,
    calculated_carbs_g: food.carbs_g * multiplier,
    calculated_fat_g: food.fat_g * multiplier,
  }
}

export function summarizeDay(
  logs: FoodLog[],
  energy?: { calorieTarget: number; tdee: number; proteinTarget: number },
) {
  let rawCal = 0
  let rawPro = 0
  let rawCarbs = 0
  let rawFat = 0
  let partialCarbs = false
  let partialFat = false
  let hasCarbs = false
  let hasFat = false

  for (const l of logs) {
    rawCal += l.calculated_calories
    rawPro += l.calculated_protein_g
    if (l.calculated_carbs_g === null) partialCarbs = true
    else {
      rawCarbs += l.calculated_carbs_g
      hasCarbs = true
    }
    if (l.calculated_fat_g === null) partialFat = true
    else {
      rawFat += l.calculated_fat_g
      hasFat = true
    }
  }

  const calories = Math.round(rawCal)
  const protein = round1(rawPro)
  const carbs = hasCarbs ? round1(rawCarbs) : null
  const fat = hasFat ? round1(rawFat) : null

  const target = energy?.calorieTarget ?? null
  const tdee = energy?.tdee ?? null
  const remainingTarget = target !== null ? target - calories : null
  const balanceVsTdee = tdee !== null ? calories - tdee : null

  let calorieStatus: 'ok' | 'caution' | 'over' = 'ok'
  if (tdee !== null && calories > tdee) calorieStatus = 'over'
  else if (target !== null && calories >= target * 0.85) calorieStatus = 'caution'

  return {
    calories,
    protein,
    carbs,
    fat,
    partialCarbs,
    partialFat,
    remainingTarget,
    balanceVsTdee,
    calorieStatus,
  }
}

export function sleepDurationHours(sleepTime: string, wakeTime: string): number | null {
  if (!sleepTime || !wakeTime) return null
  const [sh, sm] = sleepTime.split(':').map(Number)
  const [wh, wm] = wakeTime.split(':').map(Number)
  if ([sh, sm, wh, wm].some((x) => Number.isNaN(x))) return null
  const start = sh * 60 + sm
  let end = wh * 60 + wm
  if (end <= start) end += 24 * 60
  return round1((end - start) / 60)
}

export function isHealthySleep(sleepTime: string, durationHours: number | null) {
  if (!sleepTime || durationHours === null || durationHours < 7) return false
  const [h, m] = sleepTime.split(':').map(Number)
  const mins = h * 60 + m
  return mins >= 20 * 60 || mins <= 30
}
