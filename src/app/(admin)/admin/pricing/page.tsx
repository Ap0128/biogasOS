import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import PricingClient from '@/components/admin/PricingClient'

export const metadata: Metadata = { title: 'Pricing & Plans' }

export default async function PricingPage() {
  const supabase = createClient()

  const [plansResult, zonesResult] = await Promise.all([
    supabase
      .from('rate_plans')
      .select('*, zone:zones(id,name), creator:users!rate_plans_created_by_fkey(name)')
      .order('created_at', { ascending: false }),
    supabase.from('zones').select('id, name').eq('status', 'active').order('name'),
  ])

  return (
    <div className="space-y-5 max-w-[1000px]">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Pricing & Plans</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Set gas rates per zone or globally. Changes take effect from the next billing cycle.
        </p>
      </div>
      <PricingClient
        initialPlans={plansResult.data ?? []}
        zones={zonesResult.data ?? []}
      />
    </div>
  )
}
