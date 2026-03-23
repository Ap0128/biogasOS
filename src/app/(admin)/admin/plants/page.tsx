import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import PlantsClient from '@/components/admin/PlantsClient'

export const metadata: Metadata = { title: 'Plants' }

export default async function PlantsPage() {
  const supabase = createClient()

  const [plantsResult, zonesResult, producersResult] = await Promise.all([
    supabase
      .from('plants')
      .select('*, zone:zones(id,name), producer:users!plants_producer_id_fkey(id,name,unique_id)')
      .order('created_at', { ascending: false }),
    supabase.from('zones').select('id,name').eq('status','active').order('name'),
    supabase.from('users').select('id,name,unique_id').eq('role','producer').eq('status','active').order('name'),
  ])

  return (
    <div className="space-y-5 max-w-[1200px]">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Biogas Plants</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {plantsResult.data?.length ?? 0} plants registered across all zones
        </p>
      </div>
      <PlantsClient
        initialPlants={plantsResult.data ?? []}
        zones={zonesResult.data ?? []}
        producers={producersResult.data ?? []}
      />
    </div>
  )
}