import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('users').select('role, status').eq('id', user.id).single()
  if (profile?.role !== 'producer' || profile?.status !== 'active')
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { plant_id, date, feedstock_kg, gas_produced_m3, temperature_c, pressure_kpa, notes } = body

  if (!plant_id || !date || !feedstock_kg || !gas_produced_m3)
    return NextResponse.json({ message: 'Missing required fields' }, { status: 400 })

  // Verify plant belongs to this producer
  const { data: plant } = await supabase
    .from('plants').select('id').eq('id', plant_id).eq('producer_id', user.id).single()
  if (!plant) return NextResponse.json({ message: 'Plant not found' }, { status: 404 })

  const adminSupa = createAdminClient()
  const { data, error } = await adminSupa
    .from('production_logs')
    .upsert({
      plant_id, date,
      feedstock_kg: parseFloat(feedstock_kg),
      gas_produced_m3: parseFloat(gas_produced_m3),
      temperature_c: temperature_c ? parseFloat(temperature_c) : null,
      pressure_kpa: pressure_kpa ? parseFloat(pressure_kpa) : null,
      notes: notes || null,
      logged_by: user.id,
    }, { onConflict: 'plant_id,date' })
    .select()
    .single()

  if (error) return NextResponse.json({ message: error.message }, { status: 500 })

  await adminSupa.from('audit_logs').insert({
    user_id: user.id, action: 'production_logged',
    entity_type: 'production_logs', entity_id: data.id,
    old_value: null, new_value: { plant_id, date, gas_produced_m3 },
  })

  return NextResponse.json({ log: data }, { status: 201 })
}
