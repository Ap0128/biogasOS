import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import ZonesClient from '@/components/admin/ZonesClient'

export const metadata: Metadata = { title: 'Zones' }

export default async function ZonesPage() {
  const supabase = createClient()

  const { data: zones } = await supabase
    .from('zones')
    .select(`
      *,
      admin:users!zones_admin_id_fkey(name),
      distributor_users:users!users_zone_id_fkey(id, role)
    `)
    .order('created_at', { ascending: false })

  // Aggregate counts
  const zonesWithCounts = (zones ?? []).map(z => ({
    ...z,
    distributor_count: (z.distributor_users ?? []).filter((u: { role: string }) => u.role === 'distributor').length,
    consumer_count:    (z.distributor_users ?? []).filter((u: { role: string }) => u.role === 'consumer').length,
    plant_count: 0, // would be from plants join
  }))

  return (
    <div className="space-y-5 max-w-[1100px]">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Zones</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Geographic operational zones for the distribution network.
        </p>
      </div>
      <ZonesClient initialZones={zonesWithCounts} />
    </div>
  )
}
