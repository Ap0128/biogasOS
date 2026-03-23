import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ProducerSidebar from '@/components/producer/ProducerSidebar'
import ProducerTopbar from '@/components/producer/ProducerTopbar'

export default async function ProducerLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('*, zone:zones(id,name)')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'producer') redirect('/login')
  if (profile.status !== 'active') redirect('/pending')

  return (
    <div className="min-h-screen bg-surface">
      <ProducerSidebar user={profile} />
      <ProducerTopbar user={profile} />
      <main className="app-main">
        <div className="p-6 page-enter">{children}</div>
      </main>
    </div>
  )
}
