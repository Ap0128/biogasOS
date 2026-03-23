import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ConsumerBottomNav from '@/components/consumer/ConsumerBottomNav'
import ConsumerTopbar from '@/components/consumer/ConsumerTopbar'

export default async function ConsumerLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('*, zone:zones(id,name)')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'consumer') redirect('/login')
  if (profile.status !== 'active') redirect('/pending')

  return (
    <div className="min-h-screen bg-surface">
      <ConsumerTopbar user={profile} />
      <main className="pb-20 pt-[56px] min-h-screen">
        <div className="p-4 max-w-lg mx-auto page-enter">{children}</div>
      </main>
      <ConsumerBottomNav />
    </div>
  )
}
