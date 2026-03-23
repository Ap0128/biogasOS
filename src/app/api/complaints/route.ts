import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('users')
    .select('role, status, zone_id')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'consumer' || profile?.status !== 'active')
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { category, description, photo_url } = body

  if (!category || !description?.trim())
    return NextResponse.json({ message: 'Category and description are required' }, { status: 400 })

  const adminSupa = createAdminClient()

  // Get sequence for unique ID
  const { count } = await adminSupa
    .from('complaints').select('id', { count: 'exact', head: true })
  const unique_id = `TKT-${String((count ?? 0) + 1).padStart(4, '0')}`

  // Find distributor for consumer's zone
  const { data: distributor } = await adminSupa
    .from('users')
    .select('id')
    .eq('zone_id', profile.zone_id)
    .eq('role', 'distributor')
    .eq('status', 'active')
    .limit(1)
    .single()
    .catch(() => ({ data: null }))

  const { data, error } = await adminSupa
    .from('complaints')
    .insert({
      unique_id,
      consumer_id: user.id,
      distributor_id: distributor?.id ?? null,
      zone_id: profile.zone_id!,
      category,
      description: description.trim(),
      photo_url: photo_url ?? null,
      status: 'open',
      priority: 'medium',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ message: error.message }, { status: 500 })

  await adminSupa.from('audit_logs').insert({
    user_id: user.id, action: 'complaint_raised',
    entity_type: 'complaints', entity_id: data.id,
    old_value: null, new_value: { category, unique_id },
  })

  return NextResponse.json({ complaint: data }, { status: 201 })
}
