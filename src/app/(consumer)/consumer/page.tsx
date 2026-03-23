import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import ConsumerHome from '@/components/consumer/ConsumerHome'

export const metadata: Metadata = { title: 'My Account' }

export default async function ConsumerDashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const today = new Date().toISOString().split('T')[0]

  const [profileResult, invoiceResult, deliveryResult, connectionResult] = await Promise.all([
    supabase.from('users').select('*, zone:zones(id,name)').eq('id', user!.id).single(),
    supabase
      .from('invoices')
      .select('*')
      .eq('consumer_id', user!.id)
      .in('status', ['sent', 'overdue'])
      .order('due_date')
      .limit(1)
      .single(),
    supabase
      .from('deliveries')
      .select('*')
      .eq('consumer_id', user!.id)
      .gte('scheduled_at', today)
      .order('scheduled_at')
      .limit(1)
      .single(),
    supabase
      .from('connections')
      .select('*, rate_plan:rate_plans(price_per_m3, fixed_monthly_charge)')
      .eq('consumer_id', user!.id)
      .single(),
  ])

  return (
    <ConsumerHome
      user={profileResult.data}
      pendingInvoice={invoiceResult.data}
      todayDelivery={deliveryResult.data}
      connection={connectionResult.data}
    />
  )
}
