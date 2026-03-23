import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient()
    const adminSupa = createAdminClient()

    // Verify calling user is admin
    const { data: { user: authUser } } = await supabase.auth.getUser()
    if (!authUser) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

    const { data: caller } = await supabase
      .from('users')
      .select('role, status')
      .eq('id', authUser.id)
      .single()

    if (caller?.role !== 'admin' || caller?.status !== 'active') {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
    }

    const body = await req.json()
    const { status, notes } = body

    const validStatuses = ['active', 'pending', 'suspended', 'rejected']
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ message: 'Invalid status' }, { status: 400 })
    }

    // Fetch old value for audit
    const { data: oldUser } = await adminSupa
      .from('users')
      .select('status, notes')
      .eq('id', params.id)
      .single()

    // Update
    const { data, error } = await adminSupa
      .from('users')
      .update({
        status,
        notes: notes ?? oldUser?.notes ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ message: error.message }, { status: 500 })
    }

    // Audit
    const actionMap: Record<string, string> = {
      active: 'user_approved', suspended: 'user_suspended', rejected: 'user_rejected',
    }
    await adminSupa.from('audit_logs').insert({
      user_id: authUser.id,
      action: actionMap[status] ?? 'user_status_changed',
      entity_type: 'users',
      entity_id: params.id,
      old_value: { status: oldUser?.status },
      new_value: { status, notes },
    })

    return NextResponse.json({ user: data })
  } catch (err) {
    console.error('[user-status]', err)
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 })
  }
}
