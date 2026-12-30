import { it, expect } from 'vitest'
import { fixture } from './fixture'
import { uid } from '@dailyhub/shared/domain/schema'

it('kesehatan: simpan profil, katalog, racikan, catatan makan, kebiasaan, dan berat badan lewat /api/changes', async () => {
  const { register, request, close } = await fixture()
  try {
    const cookie = (await register()).cookie

    // 1. Profil kesehatan (sama persis dengan input pengguna)
    const profile = {
      id: uid(),
      kind: 'user_health_profile',
      name: 'Profil Kesehatan',
      age: 20,
      gender: 'male',
      height_cm: 170,
      current_weight_kg: 72,
      target_weight_kg: 63,
      activity_level: 'sedentary',
      daily_calorie_target: 1688,
      daily_protein_target_g: 100,
      water_target_ml: 2500,
      glass_size_ml: 250,
      updated_at: new Date().toISOString(),
    }
    const r1 = await request('/api/changes', cookie, { rows: [profile], revision: 0 })
    expect(r1.code).toBe(200)

    // 2. Katalog makanan & racikan
    const eggId = uid()
    const egg = {
      id: eggId,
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
    }
    const combo = {
      id: uid(),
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
      tags: ['Racikan'],
      is_custom: true,
      is_combo: true,
      components: [{ food_id: eggId, portion_multiplier: 2 }],
    }
    const r2 = await request('/api/changes', cookie, { rows: [egg, combo], revision: 1 })
    expect(r2.code).toBe(200)

    // 3. Catatan makan (dari katalog & kustom dengan null karbo/lemak)
    const log1 = {
      id: uid(),
      kind: 'food_logs',
      name: 'Telur Rebus',
      date: '2026-12-30',
      meal_type: 'Pagi',
      food_id: eggId,
      portion_multiplier: 1.5,
      calculated_calories: 112.5,
      calculated_protein_g: 9.45,
      calculated_carbs_g: 0.9,
      calculated_fat_g: 7.95,
      notes: '',
      created_at: new Date().toISOString(),
    }
    const log2 = {
      id: uid(),
      kind: 'food_logs',
      name: 'Nasi warteg',
      date: '2026-12-30',
      meal_type: 'Siang',
      food_id: '',
      portion_multiplier: 1,
      calculated_calories: 550,
      calculated_protein_g: 22,
      calculated_carbs_g: null,
      calculated_fat_g: null,
      notes: '',
      created_at: new Date().toISOString(),
    }
    const r3 = await request('/api/changes', cookie, { rows: [log1, log2], revision: 2 })
    expect(r3.code).toBe(200)

    // 4. Kebiasaan & tidur
    const habit = {
      id: uid(),
      kind: 'daily_habits',
      name: 'Kebiasaan 2026-12-30',
      date: '2026-12-30',
      water_ml: 1500,
      sleep_time: '23:30',
      wake_time: '06:30',
      sleep_duration_hours: 7,
      caffeine_before_15: true,
      workout_done: true,
      workout_note: 'Jalan kaki 6.000 langkah',
      steps_count: 6000,
    }
    const r4 = await request('/api/changes', cookie, { rows: [habit], revision: 3 })
    expect(r4.code).toBe(200)

    // 5. Log berat badan
    const weight = {
      id: uid(),
      kind: 'weight_logs',
      name: 'Timbang 2026-12-30',
      date: '2026-12-30',
      weight_kg: 71.5,
      waist_cm: 82,
      notes: 'Pagi',
    }
    const r5 = await request('/api/changes', cookie, { rows: [weight], revision: 4 })
    expect(r5.code).toBe(200)

    // 6. Snapshot mengembalikan semua 7 entri kesehatan
    const snap = await request('/api/snapshot', cookie)
    expect(snap.code).toBe(200)
    expect(snap.body.rows).toHaveLength(7)
  } finally {
    await close()
  }
})
