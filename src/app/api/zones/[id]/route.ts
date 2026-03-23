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
  if (!body.name?.trim()) return NextResponse.json({ message: 'Name required' }, { status: 400 })

  const adminSupa = createAdminClient()
  const { data, error } = await adminSupa
    .from('zones')
    .update({ name: body.name.trim(), status: body.status ?? 'active' })
    .eq('id', params.id)
    .select()
    .single()

  if (error) return NextResponse.json({ message: error.message }, { status: 500 })

  await adminSupa.from('audit_logs').insert({
    user_id: user.id, action: 'zone_updated',
    entity_type: 'zones', entity_id: params.id,
    old_value: null, new_value: { name: body.name },
  })

  return NextResponse.json({ zone: data })
}
