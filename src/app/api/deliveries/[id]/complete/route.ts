import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('users').select('role, status').eq('id', user.id).single()
  if (profile?.role !== 'distributor' || profile?.status !== 'active')
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })

  // Verify delivery belongs to this distributor
  const adminSupa = createAdminClient()
  const { data: delivery } = await adminSupa
    .from('deliveries').select('id, distributor_id, status, quantity_m3, consumer_id')
    .eq('id', params.id).single()

  if (!delivery) return NextResponse.json({ message: 'Delivery not found' }, { status: 404 })
  if (delivery.distributor_id !== user.id)
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
  if (delivery.status === 'completed')
    return NextResponse.json({ message: 'Already completed' }, { status: 409 })

  const body = await req.json().catch(() => ({}))
  const { proof_photo_url, gps_lat, gps_lng, notes } = body

  const { data, error } = await adminSupa
    .from('deliveries')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString(),
      proof_photo_url: proof_photo_url ?? null,
      gps_lat: gps_lat ?? null,
      gps_lng: gps_lng ?? null,
      notes: notes ?? null,
    })
    .eq('id', params.id)
    .select()
    .single()

  if (error) return NextResponse.json({ message: error.message }, { status: 500 })

  // Deduct from inventory
  await adminSupa.rpc('decrement_inventory', {
    p_distributor_id: user.id,
    p_quantity: delivery.quantity_m3,
  }).catch(() => null) // non-critical

  await adminSupa.from('audit_logs').insert({
    user_id: user.id, action: 'delivery_confirmed',
    entity_type: 'deliveries', entity_id: params.id,
    old_value: { status: delivery.status },
    new_value: { status: 'completed' },
  })

  return NextResponse.json({ delivery: data })
}
