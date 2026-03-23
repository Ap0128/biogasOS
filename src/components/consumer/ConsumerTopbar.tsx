'use client'
import { Bell, LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@/lib/supabase/types'

export default function ConsumerTopbar({ user }: { user: User & { zone?: { name: string } | null } }) {
  const router = useRouter()
  const supabase = createClient()
  async function signOut() { await supabase.auth.signOut(); router.push('/login') }
  return (
    <header className="fixed top-0 left-0 right-0 h-14 bg-white border-b border-surface-300 flex items-center px-4 z-30">
      <div className="flex-1">
        <p className="font-semibold text-sm text-gray-900">BiogasOS</p>
        <p className="text-[10px] text-gray-400">{user.zone?.name ?? 'My Account'}</p>
      </div>
      <div className="flex items-center gap-2">
        <button className="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-surface-200">
          <Bell size={16} />
        </button>
        <button
          onClick={signOut}
          className="w-8 h-8 rounded-full bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-800 text-xs font-semibold"
        >
          {user.name.charAt(0)}
        </button>
      </div>
    </header>
  )
}
