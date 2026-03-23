import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

async function verifyAdmin() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: profile } = await supabase
    .from('users').select('role, status, id').eq('id', user.id).single()
  if (profile?.role !== 'admin' || profile?.status !== 'active') return null
  return { user, profile }
}

export async function POST(req: NextRequest) {
  const auth = await verifyAdmin()
  if (!auth) return NextResponse.json({ message: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  if (!body.name?.trim()) return NextResponse.json({ message: 'Name is required' }, { status: 400 })

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('zones')
    .insert({ name: body.name.trim(), admin_id: auth.user.id, status: 'active' })
    .select()
    .single()

  if (error) return NextResponse.json({ message: error.message }, { status: 500 })

  await supabase.from('audit_logs').insert({
    user_id: auth.user.id,
    action: 'zone_created',
    entity_type: 'zones',
    entity_id: data.id,
    old_value: null,
    new_value: { name: data.name },
  })

  return NextResponse.json({ zone: data }, { status: 201 })
}

export async function GET() {
  const auth = await verifyAdmin()
  if (!auth) return NextResponse.json({ message: 'Forbidden' }, { status: 403 })

  const supabase = createClient()
  const { data, error } = await supabase
    .from('zones')
    .select('*')
    .order('name')

  if (error) return NextResponse.json({ message: error.message }, { status: 500 })
  return NextResponse.json({ zones: data })
}
