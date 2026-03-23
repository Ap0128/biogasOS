import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import InvoicesClient from '@/components/admin/InvoicesClient'

export const metadata: Metadata = { title: 'Invoices' }

export default async function InvoicesPage() {
  const supabase = createClient()

  const { data: invoices } = await supabase
    .from('invoices')
    .select('*, consumer:users!invoices_consumer_id_fkey(id,name,unique_id,phone)')
    .order('created_at', { ascending: false })
    .limit(200)

  const summary = {
    total:   invoices?.length ?? 0,
    paid:    invoices?.filter(i => i.status === 'paid').length    ?? 0,
    overdue: invoices?.filter(i => i.status === 'overdue').length ?? 0,
    pending: invoices?.filter(i => i.status === 'sent').length    ?? 0,
    revenue: invoices?.filter(i => i.status === 'paid')
              .reduce((s, i) => s + (i.total_amount ?? 0), 0) ?? 0,
  }

  return (
    <div className="space-y-5 max-w-[1300px]">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Invoices</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {summary.total} invoices · {summary.paid} paid · {summary.overdue} overdue
        </p>
      </div>
      <InvoicesClient invoices={invoices ?? []} summary={summary} />
    </div>
  )
}