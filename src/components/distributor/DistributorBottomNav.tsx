'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Truck, Package, MessageSquare, BarChart3 } from 'lucide-react'
import { cn } from '@/lib/utils'

const TABS = [
  { href: '/distributor',            icon: LayoutDashboard, label: 'Home',      exact: true },
  { href: '/distributor/deliveries', icon: Truck,           label: 'Deliveries' },
  { href: '/distributor/inventory',  icon: Package,         label: 'Inventory'  },
  { href: '/distributor/complaints', icon: MessageSquare,   label: 'Complaints' },
  { href: '/distributor/reports',    icon: BarChart3,       label: 'Reports'    },
]

export default function DistributorBottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-surface-300 z-30 safe-area-inset-bottom">
      <div className="flex h-full max-w-2xl mx-auto">
        {TABS.map(tab => {
          const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href)
          const Icon = tab.icon
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                'flex-1 flex flex-col items-center justify-center gap-1 transition-all duration-150',
                active ? 'text-orange-700' : 'text-gray-400 hover:text-gray-600'
              )}
            >
              <Icon size={20} strokeWidth={active ? 2 : 1.5} />
              <span className={cn('text-[10px] font-medium', active && 'font-semibold')}>{tab.label}</span>
              {active && <span className="absolute bottom-0 w-5 h-0.5 bg-orange-600 rounded-t-full" />}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
