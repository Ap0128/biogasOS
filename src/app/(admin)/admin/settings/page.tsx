import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import SettingsClient from '@/components/admin/SettingsClient'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage() {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('users')
    .select('*')
    .eq('id', user!.id)
    .maybeSingle()

  return (
    <div className="space-y-5 max-w-[800px]">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Manage your admin profile and system configuration.
        </p>
      </div>
      <SettingsClient profile={profile} />
    </div>
  )
}
