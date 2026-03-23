import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

async function verifyAdmin() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: p } = await supabase.from('users').select('role,status,id').eq('id', user.id).single()
  if (p?.role !== 'admin' || p?.status !== 'active') return null
  return { user, supabase: createAdminClient() }
}

export async function POST(req: NextRequest) {
  const auth = await verifyAdmin()
  if (!auth) return NextResponse.json({ message: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { name, zone_id, price_per_m3, fixed_monthly_charge, effective_from } = body

  if (!name || !price_per_m3)
    return NextResponse.json({ message: 'Name and rate required' }, { status: 400 })

  const { data, error } = await auth.supabase
    .from('rate_plans')
    .insert({
      name, zone_id: zone_id || null,
      price_per_m3, fixed_monthly_charge: fixed_monthly_charge ?? 0,
      effective_from: effective_from ?? new Date().toISOString().split('T')[0],
      created_by: auth.user.id,
      is_active: true,
    })
    .select('*, zone:zones(id,name)')
    .single()

  if (error) return NextResponse.json({ message: error.message }, { status: 500 })

  await auth.supabase.from('audit_logs').insert({
    user_id: auth.user.id, action: 'price_updated',
    entity_type: 'rate_plans', entity_id: data.id,
    old_value: null, new_value: { name, price_per_m3, zone_id },
  })

  return NextResponse.json({ plan: data }, { status: 201 })
}
