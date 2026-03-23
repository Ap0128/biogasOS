import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import DistributorDashboard from '@/components/distributor/DistributorDashboard'

export const metadata: Metadata = { title: 'Dashboard — Distributor' }

export default async function DistributorHomePage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const today = new Date().toISOString().split('T')[0]

  const [deliveriesResult, inventoryResult, complaintsResult] = await Promise.all([
    supabase
      .from('deliveries')
      .select('*, consumer:users!deliveries_consumer_id_fkey(name, phone)')
      .eq('distributor_id', user!.id)
      .gte('scheduled_at', today)
      .order('scheduled_at'),
    supabase
      .from('inventory')
      .select('*')
      .eq('distributor_id', user!.id)
      .single(),
    supabase
      .from('complaints')
      .select('id', { count: 'exact' })
      .eq('distributor_id', user!.id)
      .in('status', ['open', 'in_progress']),
  ])

  return (
    <DistributorDashboard
      deliveries={deliveriesResult.data ?? []}
      inventory={inventoryResult.data}
      openComplaints={complaintsResult.count ?? 0}
    />
  )
}
