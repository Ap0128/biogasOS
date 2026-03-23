import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import UsersTable from '@/components/admin/UsersTable'

export const metadata: Metadata = { title: 'Users' }

export default async function UsersPage() {
  const supabase = createClient()

  const [usersResult, zonesResult] = await Promise.all([
    supabase
      .from('users')
      .select('*, zone:zones(id, name)')
      .order('created_at', { ascending: false }),
    supabase.from('zones').select('id, name').eq('status', 'active').order('name'),
  ])

  return (
    <div className="space-y-5 max-w-[1400px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Users</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {usersResult.data?.length ?? 0} total users across all roles
          </p>
        </div>
      </div>

      <UsersTable
        initialUsers={usersResult.data ?? []}
        zones={zonesResult.data ?? []}
      />
    </div>
  )
}
