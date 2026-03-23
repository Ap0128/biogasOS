import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AdminSidebar from '@/components/admin/AdminSidebar'
import AdminTopbar  from '@/components/admin/AdminTopbar'

const ADMIN_EMAIL = 'admin@biogasos.internal'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient()

  // Must be authenticated
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  let profile: {
    id: string; unique_id: string; role: string; status: string
    name: string; phone: string | null; email: string | null
    zone_id: string | null; language_pref: string
    proof_document_url: string | null; proof_type: string | null
    avatar_url: string | null; notes: string | null
    created_at: string; updated_at: string
    zone?: { id: string; name: string } | null
  } | null = null

  if (user.email === ADMIN_EMAIL) {
    // ── Hardcoded admin: fetch or auto-create the profile row ────────────────
    // We use maybeSingle() so it returns null instead of throwing when no row.
    const { data: existing } = await supabase
      .from('users')
      .select('*, zone:zones(id,name)')
      .eq('id', user.id)
      .maybeSingle()

    if (existing) {
      profile = existing
    } else {
      // First time: auto-insert the admin row so the panel works immediately.
      // The admin bypass in middleware already let them through, so we just
      // make the row exist for the rest of the app to reference.
      const { data: created } = await supabase
        .from('users')
        .upsert({
          id:            user.id,
          unique_id:     'ADM-0001',
          role:          'admin',
          status:        'active',
          name:          'Admin',
          phone:         null,
          email:         ADMIN_EMAIL,
          language_pref: 'en',
          zone_id:       null,
        }, { onConflict: 'id', ignoreDuplicates: false })
        .select('*, zone:zones(id,name)')
        .single()

      // Even if upsert fails (RLS, duplicate phone etc), use a fallback object
      profile = created ?? {
        id:                 user.id,
        unique_id:          'ADM-0001',
        role:               'admin',
        status:             'active',
        name:               'Admin',
        phone:              null,
        email:              ADMIN_EMAIL,
        zone_id:            null,
        language_pref:      'en',
        proof_document_url: null,
        proof_type:         null,
        avatar_url:         null,
        notes:              null,
        created_at:         new Date().toISOString(),
        updated_at:         new Date().toISOString(),
        zone:               null,
      }
    }
  } else {
    // ── Regular user: must have an active admin row ───────────────────────────
    const { data } = await supabase
      .from('users')
      .select('*, zone:zones(id,name)')
      .eq('id', user.id)
      .maybeSingle()

    if (!data || data.role !== 'admin') redirect('/login')
    if (data.status !== 'active') redirect('/pending')
    profile = data
  }

  return (
    <div className="min-h-screen bg-surface">
      <AdminSidebar user={profile as Parameters<typeof AdminSidebar>[0]['user']} />
      <AdminTopbar  user={profile as Parameters<typeof AdminTopbar>[0]['user']} />
      <main className="app-main">
        <div className="p-6 animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  )
}
