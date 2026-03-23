'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { Bell, Search, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { User } from '@/lib/supabase/types'

interface Props { user: User }

const BREADCRUMB_MAP: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/approvals': 'Approvals',
  '/admin/users': 'Users',
  '/admin/zones': 'Zones',
  '/admin/plants': 'Plants',
  '/admin/distributors': 'Distributors',
  '/admin/pricing': 'Pricing & Plans',
  '/admin/invoices': 'Invoices',
  '/admin/announcements': 'Announcements',
  '/admin/audit': 'Audit Log',
  '/admin/settings': 'Settings',
}

export default function AdminTopbar({ user }: Props) {
  const pathname = usePathname()
  const [searchOpen, setSearchOpen] = useState(false)

  // Build breadcrumb segments
  const segments = pathname.split('/').filter(Boolean)
  const breadcrumbs = segments.map((_, i) => {
    const path = '/' + segments.slice(0, i + 1).join('/')
    return { path, label: BREADCRUMB_MAP[path] ?? capitalize(segments[i]) }
  })

  return (
    <header className="app-topbar flex items-center px-6 gap-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 flex-1 min-w-0">
        {breadcrumbs.map((crumb, i) => (
          <div key={crumb.path} className="flex items-center gap-1.5 min-w-0">
            {i > 0 && <ChevronRight size={13} className="text-gray-300 flex-shrink-0" />}
            <span className={cn(
              'text-sm truncate',
              i === breadcrumbs.length - 1
                ? 'font-medium text-gray-800'
                : 'text-gray-400'
            )}>
              {crumb.label}
            </span>
          </div>
        ))}
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Search */}
        <button
          onClick={() => setSearchOpen(true)}
          className={cn(
            'flex items-center gap-2 px-3 py-1.5 rounded-md border text-sm text-gray-400',
            'hover:bg-surface-100 hover:border-surface-400 hover:text-gray-600 transition-all duration-150',
            'border-surface-300 bg-surface-50'
          )}
        >
          <Search size={13} />
          <span className="hidden sm:inline text-xs">Search…</span>
          <kbd className="hidden sm:inline text-[10px] bg-surface-200 px-1 py-0.5 rounded font-mono text-gray-400">⌘K</kbd>
        </button>

        {/* Notifications */}
        <button className="relative w-8 h-8 rounded-md flex items-center justify-center text-gray-500 hover:bg-surface-200 hover:text-gray-700 transition-all">
          <Bell size={16} />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-amber-500 rounded-full" />
        </button>

        {/* Avatar */}
        <div className="flex items-center gap-2 pl-2 border-l border-surface-300">
          <div className="w-7 h-7 rounded-full bg-forest-100 border border-forest-200 flex items-center justify-center">
            <span className="text-xs font-semibold text-forest-800">
              {user.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <span className="hidden sm:block text-sm font-medium text-gray-700 max-w-[120px] truncate">
            {user.name}
          </span>
        </div>
      </div>
    </header>
  )
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, ' ')
}
