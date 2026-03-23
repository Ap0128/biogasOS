import { Suspense } from 'react'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import StatsGrid           from '@/components/admin/StatsGrid'
import StatsSkeleton       from '@/components/admin/StatsSkeleton'
import ProductionChart     from '@/components/admin/ProductionChart'
import PendingApprovalsWidget from '@/components/admin/PendingApprovalsWidget'
import RecentActivity      from '@/components/admin/RecentActivity'
import ZoneOverview        from '@/components/admin/ZoneOverview'

export const metadata: Metadata = { title: 'Dashboard — BiogasOS Admin' }

// ─── Skeleton placeholder for any card ───────────────────────────────────────
function CardSkeleton({ className = 'h-64' }: { className?: string }) {
  return (
    <div className={`bg-white rounded-lg border border-surface-300 animate-pulse ${className}`} />
  )
}

// ─── Each section is its own async server component ──────────────────────────
// They stream independently so the page shell renders immediately.

async function StatsSection() {
  const supabase   = createClient()
  const today      = new Date().toISOString().split('T')[0]
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()

  const [
    usersRes, pendingRes, zonesRes, plantsRes,
    prodRes, delRes, revRes, compRes,
  ] = await Promise.all([
    supabase.from('users').select('id, status'),
    supabase.from('users').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('zones').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('plants').select('id, status'),
    supabase.from('production_logs').select('gas_produced_m3').eq('date', today),
    supabase.from('deliveries').select('id, status').gte('scheduled_at', today),
    supabase.from('invoices').select('total_amount').eq('status', 'paid').gte('paid_at', monthStart),
    supabase.from('complaints').select('id', { count: 'exact', head: true }).in('status', ['open', 'in_progress']),
  ])

  const allUsers  = usersRes.data  ?? []
  const allPlants = plantsRes.data ?? []
  const allDel    = delRes.data    ?? []

  return (
    <StatsGrid stats={{
      totalUsers:          allUsers.length,
      activeUsers:         allUsers.filter(u => u.status === 'active').length,
      pendingApprovals:    pendingRes.count ?? 0,
      totalZones:          zonesRes.count  ?? 0,
      activePlants:        allPlants.filter(p => p.status === 'active').length,
      totalPlants:         allPlants.length,
      gasProducedToday:    (prodRes.data ?? []).reduce((s, r) => s + (r.gas_produced_m3 ?? 0), 0),
      deliveriesToday:     allDel.length,
      deliveriesCompleted: allDel.filter(d => d.status === 'completed').length,
      revenueThisMonth:    (revRes.data ?? []).reduce((s, r) => s + (r.total_amount ?? 0), 0),
      openComplaints:      compRes.count ?? 0,
    }} />
  )
}

async function ChartSection() {
  const supabase = createClient()
  const from = new Date(Date.now() - 14 * 86400000).toISOString().split('T')[0]
  const { data } = await supabase
    .from('production_logs')
    .select('date, gas_produced_m3')
    .gte('date', from)
    .order('date')
  return <ProductionChart rawLogs={data ?? []} />
}

async function ApprovalsSection() {
  const supabase = createClient()
  const { data } = await supabase
    .from('users')
    .select('id, name, role, status, unique_id, created_at, email, phone')
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(6)
  return <PendingApprovalsWidget users={data ?? []} />
}

async function ZonesSection() {
  const supabase = createClient()
  const { data: zonesRaw } = await supabase
    .from('zones')
    .select('id, name, status')
    .eq('status', 'active')
    .limit(6)

  const zones = await Promise.all((zonesRaw ?? []).map(async zone => {
    const [d, c, p] = await Promise.all([
      supabase.from('users').select('id', { count: 'exact', head: true }).eq('zone_id', zone.id).eq('role', 'distributor'),
      supabase.from('users').select('id', { count: 'exact', head: true }).eq('zone_id', zone.id).eq('role', 'consumer'),
      supabase.from('plants').select('id', { count: 'exact', head: true }).eq('zone_id', zone.id),
    ])
    return { ...zone, distributor_count: d.count ?? 0, consumer_count: c.count ?? 0, plant_count: p.count ?? 0 }
  }))

  return <ZoneOverview zones={zones} />
}

async function ActivitySection() {
  const supabase = createClient()
  const { data } = await supabase
    .from('audit_logs')
    .select('id, action, entity_type, created_at, user_id')
    .order('created_at', { ascending: false })
    .limit(10)
  return <RecentActivity activity={data ?? []} />
}

// ─── Page — shell renders instantly, sections stream in ───────────────────────
export default function AdminDashboardPage() {
  const dateStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div className="space-y-6 max-w-[1400px]">

      {/* Header — always instant */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">{dateStr}</p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 border border-green-200 rounded-md">
          <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
          <span className="text-xs font-medium text-green-700">Live</span>
        </div>
      </div>

      {/* Stats — stream independently */}
      <Suspense fallback={<StatsSkeleton />}>
        {/* @ts-expect-error async RSC */}
        <StatsSection />
      </Suspense>

      {/* Main grid */}
      <div className="grid grid-cols-12 gap-5">

        <div className="col-span-12 xl:col-span-8">
          <Suspense fallback={<CardSkeleton className="h-[290px]" />}>
            {/* @ts-expect-error async RSC */}
            <ChartSection />
          </Suspense>
        </div>

        <div className="col-span-12 xl:col-span-4">
          <Suspense fallback={<CardSkeleton className="h-[290px]" />}>
            {/* @ts-expect-error async RSC */}
            <ApprovalsSection />
          </Suspense>
        </div>

        <div className="col-span-12 lg:col-span-7">
          <Suspense fallback={<CardSkeleton className="h-[220px]" />}>
            {/* @ts-expect-error async RSC */}
            <ZonesSection />
          </Suspense>
        </div>

        <div className="col-span-12 lg:col-span-5">
          <Suspense fallback={<CardSkeleton className="h-[220px]" />}>
            {/* @ts-expect-error async RSC */}
            <ActivitySection />
          </Suspense>
        </div>

      </div>
    </div>
  )
}
