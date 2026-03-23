import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import ApprovalsClient from '@/components/admin/ApprovalsClient'

export const metadata: Metadata = { title: 'Approvals' }

export default async function ApprovalsPage() {
  const supabase = createClient()

  const { data: pending } = await supabase
    .from('users')
    .select('*, zone:zones(id, name)')
    .in('status', ['pending', 'rejected'])
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-5 max-w-[1100px]">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Approvals</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Review and verify user registration requests before activating access.
        </p>
      </div>
      <ApprovalsClient initialPending={pending ?? []} />
    </div>
  )
}
