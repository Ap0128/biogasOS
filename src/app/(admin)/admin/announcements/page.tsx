import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import AnnouncementsClient from '@/components/admin/AnnouncementsClient'

export const metadata: Metadata = { title: 'Announcements' }

export default async function AnnouncementsPage() {
  const supabase = createClient()

  const [announcementsResult, zonesResult] = await Promise.all([
    supabase
      .from('announcements')
      .select('*, zone:zones(id,name), creator:users!announcements_created_by_fkey(name)')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase.from('zones').select('id,name').eq('status','active').order('name'),
  ])

  return (
    <div className="space-y-5 max-w-[900px]">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Announcements</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Broadcast notices to users — system-wide or by zone.
        </p>
      </div>
      <AnnouncementsClient
        initialAnnouncements={announcementsResult.data ?? []}
        zones={zonesResult.data ?? []}
      />
    </div>
  )
}