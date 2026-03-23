'use client'

import { useRouter } from 'next/navigation'
import { Bell, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@/lib/supabase/types'

export default function DistributorTopbar({ user }: { user: User & { zone?: { name: string } | null } }) {
  const router = useRouter()
  const supabase = createClient()

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <header className="fixed top-0 left-0 right-0 h-14 bg-white border-b border-surface-300 flex items-center px-4 z-30">
      <div className="flex-1">
        <p className="font-semibold text-sm text-gray-900">{user.name}</p>
        <p className="text-[10px] text-gray-400">
          {user.zone?.name ?? 'Unassigned zone'} · <span className="font-mono">{user.unique_id}</span>
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button className="relative w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-surface-200">
          <Bell size={16} />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-amber-500 rounded-full" />
        </button>
        <button className="w-8 h-8 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-800 text-xs font-semibold"
          onClick={handleSignOut} title="Sign out">
          {user.name.charAt(0).toUpperCase()}
        </button>
      </div>
    </header>
  )
}
