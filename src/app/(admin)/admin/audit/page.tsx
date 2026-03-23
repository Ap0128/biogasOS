import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import AuditLogClient from '@/components/admin/AuditLogClient'

export const metadata: Metadata = { title: 'Audit Log' }

export default async function AuditPage() {
  const supabase = createClient()

  const { data: logs } = await supabase
    .from('audit_logs')
    .select('*, user:users(name, role, unique_id)')
    .order('created_at', { ascending: false })
    .limit(200)

  return (
    <div className="space-y-5 max-w-[1200px]">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Audit Log</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Immutable record of all system actions. Cannot be edited or deleted.
        </p>
      </div>
      <AuditLogClient initialLogs={logs ?? []} />
    </div>
  )
}
