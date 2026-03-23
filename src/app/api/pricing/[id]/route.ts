import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  const { data: p } = await supabase.from('users').select('role,status').eq('id', user.id).single()
  if (p?.role !== 'admin' || p?.status !== 'active')
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const adminSupa = createAdminClient()

  const { data, error } = await adminSupa
    .from('rate_plans')
    .update({
      name: body.name,
      zone_id: body.zone_id || null,
      price_per_m3: body.price_per_m3,
      fixed_monthly_charge: body.fixed_monthly_charge ?? 0,
      effective_from: body.effective_from,
    })
    .eq('id', params.id)
    .select('*, zone:zones(id,name)')
    .single()

  if (error) return NextResponse.json({ message: error.message }, { status: 500 })

  await adminSupa.from('audit_logs').insert({
    user_id: user.id, action: 'price_updated',
    entity_type: 'rate_plans', entity_id: params.id,
    old_value: null, new_value: body,
  })

  return NextResponse.json({ plan: data })
}
