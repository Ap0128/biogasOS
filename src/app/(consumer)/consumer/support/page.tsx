import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import ConsumerSupport from '@/components/consumer/ConsumerSupport'

export const metadata: Metadata = { title: 'Support' }

export default async function ConsumerSupportPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: complaints } = await supabase
    .from('complaints')
    .select('*')
    .eq('consumer_id', user!.id)
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold text-gray-900">Support</h1>
      <ConsumerSupport initialComplaints={complaints ?? []} consumerId={user!.id} />
    </div>
  )
}
