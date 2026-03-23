import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { generateUserId } from '@/lib/utils'
import { signupSchema } from '@/lib/validations/auth'
import type { UserRole } from '@/lib/supabase/types'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const supabase = createAdminClient()

    // Validate auth — must be calling on behalf of own UID
    const { data: { user: authUser } } = await (await import('@/lib/supabase/server')).createClient().auth.getUser()
    if (!authUser) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }
    if (authUser.id !== body.id) {
      return NextResponse.json({ message: 'Cannot create profile for another user' }, { status: 403 })
    }

    // Check duplicate
    const { data: existing } = await supabase.from('users').select('id').eq('id', body.id).single()
    if (existing) {
      return NextResponse.json({ message: 'Profile already exists' }, { status: 409 })
    }

    // Generate unique role-based ID
    const { count } = await supabase
      .from('users')
      .select('id', { count: 'exact', head: true })
      .eq('role', body.role)
    const sequence = (count ?? 0) + 1
    const unique_id = generateUserId(body.role as UserRole, sequence)

    // Create profile
    const { data, error } = await supabase.from('users').insert({
      id: body.id,
      unique_id,
      name: body.name,
      phone: body.phone,
      email: body.email ?? null,
      role: body.role,
      status: 'pending',
      proof_type: body.proof_type,
      proof_document_url: body.proof_document_url,
      language_pref: body.language_pref ?? 'en',
      zone_id: null,
    }).select().single()

    if (error) {
      console.error('[create-user]', error)
      return NextResponse.json({ message: error.message }, { status: 500 })
    }

    // Write audit log
    await supabase.from('audit_logs').insert({
      user_id: body.id,
      action: 'user_created',
      entity_type: 'users',
      entity_id: body.id,
      old_value: null,
      new_value: { role: body.role, status: 'pending', unique_id },
    })

    return NextResponse.json({ user: data }, { status: 201 })
  } catch (err) {
    console.error('[create-user] unexpected error', err)
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 })
  }
}
