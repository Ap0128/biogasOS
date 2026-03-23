import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import ConsumerBills from '@/components/consumer/ConsumerBills'

export const metadata: Metadata = { title: 'My Bills' }

export default async function ConsumerBillsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: invoices } = await supabase
    .from('invoices')
    .select('*')
    .eq('consumer_id', user!.id)
    .order('period_start', { ascending: false })
    .limit(24)

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold text-gray-900">My Bills</h1>
      <ConsumerBills invoices={invoices ?? []} />
    </div>
  )
}
