'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, MapPin, Factory, Truck,
  BarChart3, FileText, Bell, Settings, LogOut,
  ShieldCheck, CircleDot,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { User } from '@/lib/supabase/types'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface Props { user: User }

const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [
      { href: '/admin',           icon: LayoutDashboard, label: 'Dashboard',     exact: true },
      { href: '/admin/approvals', icon: ShieldCheck,     label: 'Approvals',     badge: 'pending' },
    ],
  },
  {
    label: 'Management',
    items: [
      { href: '/admin/users',       icon: Users,    label: 'Users'         },
      { href: '/admin/zones',       icon: MapPin,   label: 'Zones'         },
      { href: '/admin/plants',      icon: Factory,  label: 'Plants'        },
      { href: '/admin/distributors',icon: Truck,    label: 'Distributors'  },
    ],
  },
  {
    label: 'Finance',
    items: [
      { href: '/admin/pricing',  icon: BarChart3, label: 'Pricing & Plans' },
      { href: '/admin/invoices', icon: FileText,  label: 'Invoices'        },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/admin/announcements', icon: Bell,      label: 'Announcements' },
      { href: '/admin/audit',         icon: FileText,  label: 'Audit Log'     },
      { href: '/admin/settings',      icon: Settings,  label: 'Settings'      },
    ],
  },
]

export default function AdminSidebar({ user }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  function isActive(href: string, exact = false) {
    if (exact) return pathname === href
    return pathname === href || pathname.startsWith(href + '/')
  }

  return (
    <aside className="app-sidebar flex flex-col">
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-5 h-[60px] border-b border-surface-300 flex-shrink-0">
        <div className="w-7 h-7 bg-forest-900 rounded-lg flex items-center justify-center">
          <span className="text-white font-semibold text-xs tracking-tight">B</span>
        </div>
        <div>
          <p className="font-semibold text-gray-900 text-sm leading-none">BiogasOS</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Admin Console</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_SECTIONS.map(section => (
          <div key={section.label}>
            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map(item => {
                const active = isActive(item.href, item.exact)
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn('nav-item', active && 'active')}
                  >
                    <Icon size={16} className="flex-shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    {item.badge === 'pending' && (
                      <PendingBadge userId={user.id} />
                    )}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className="flex-shrink-0 border-t border-surface-300 p-3">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-md">
          <div className="w-8 h-8 rounded-full bg-forest-100 border border-forest-200 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-semibold text-forest-800">
              {user.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-800 truncate">{user.name}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <CircleDot size={9} className="text-green-500" />
              <span className="text-[10px] text-gray-400 font-mono">{user.unique_id}</span>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-7 h-7 rounded-md flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-surface-200 transition-all"
            title="Sign out"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </aside>
  )
}

// Async badge that fetches pending user count
function PendingBadge({ userId }: { userId: string }) {
  // This is rendered client-side, so we use a simple static indicator
  // In production, this would be populated via SWR/React Query
  return (
    <span className="inline-flex items-center justify-center min-w-[18px] h-4.5 px-1 rounded text-[10px] font-semibold bg-amber-100 text-amber-700 border border-amber-200">
      ●
    </span>
  )
}
