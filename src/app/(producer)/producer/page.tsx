import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import ProducerDashboard from '@/components/producer/ProducerDashboard'
import { subDays } from 'date-fns'

export const metadata: Metadata = { title: 'Dashboard — Producer' }

export default async function ProducerHomePage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const today = new Date().toISOString().split('T')[0]
  const sevenDaysAgo = subDays(new Date(), 7).toISOString().split('T')[0]

  const [plantsResult, logsResult, maintenanceResult] = await Promise.all([
    supabase
      .from('plants')
      .select('*')
      .eq('producer_id', user!.id)
      .order('created_at'),
    supabase
      .from('production_logs')
      .select('*')
      .in('plant_id', await supabase.from('plants').select('id').eq('producer_id', user!.id).then(r => (r.data ?? []).map(p => p.id)))
      .gte('date', sevenDaysAgo)
      .order('date', { ascending: false }),
    supabase
      .from('maintenance_logs')
      .select('*')
      .in('plant_id', await supabase.from('plants').select('id').eq('producer_id', user!.id).then(r => (r.data ?? []).map(p => p.id)))
      .eq('status', 'scheduled')
      .order('scheduled_at')
      .limit(3),
  ])

  return (
    <ProducerDashboard
      plants={plantsResult.data ?? []}
      recentLogs={logsResult.data ?? []}
      upcomingMaintenance={maintenanceResult.data ?? []}
    />
  )
}
