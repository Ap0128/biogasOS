'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, Flame, Wrench, Leaf,
  IndianRupee, CircleDot, LogOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@/lib/supabase/types'

const NAV = [
  { href: '/producer',             icon: LayoutDashboard, label: 'Dashboard',   exact: true },
  { href: '/producer/production',  icon: Flame,           label: 'Production Log' },
  { href: '/producer/maintenance', icon: Wrench,          label: 'Maintenance'  },
  { href: '/producer/digestate',   icon: Leaf,            label: 'Digestate'    },
  { href: '/producer/earnings',    icon: IndianRupee,     label: 'Earnings'     },
]

export default function ProducerSidebar({ user }: { user: User & { zone?: { name: string } | null } }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function signOut() { await supabase.auth.signOut(); router.push('/login') }

  return (
    <aside className="app-sidebar flex flex-col">
      <div className="flex items-center gap-2.5 px-5 h-[60px] border-b border-surface-300 flex-shrink-0">
        <div className="w-7 h-7 bg-forest-900 rounded-lg flex items-center justify-center">
          <Flame size={13} className="text-white" />
        </div>
        <div>
          <p className="font-semibold text-gray-900 text-sm leading-none">BiogasOS</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Producer Portal</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-0.5">
          {NAV.map(item => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href)
            const Icon = item.icon
            return (
              <Link key={item.href} href={item.href} className={cn('nav-item', active && 'active')}>
                <Icon size={16} className="flex-shrink-0" />
                {item.label}
              </Link>
            )
          })}
        </div>
      </nav>

      <div className="flex-shrink-0 border-t border-surface-300 p-3">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-forest-100 border border-forest-200 flex items-center justify-center text-xs font-semibold text-forest-800">
            {user.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-800 truncate">{user.name}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <CircleDot size={9} className="text-green-500" />
              <span className="text-[10px] text-gray-400 font-mono">{user.unique_id}</span>
            </div>
          </div>
          <button onClick={signOut} className="w-7 h-7 rounded-md flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-surface-200">
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </aside>
  )
}
