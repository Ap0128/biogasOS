'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, FileText, Truck, MessageSquare, Bell } from 'lucide-react'
import { cn } from '@/lib/utils'

const TABS = [
  { href: '/consumer',            icon: Home,          label: 'Home',      exact: true },
  { href: '/consumer/bills',      icon: FileText,      label: 'Bills'      },
  { href: '/consumer/delivery',   icon: Truck,         label: 'Delivery'   },
  { href: '/consumer/support',    icon: MessageSquare, label: 'Support'    },
  { href: '/consumer/notices',    icon: Bell,          label: 'Notices'    },
]

export default function ConsumerBottomNav() {
  const pathname = usePathname()
  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-surface-300 z-30">
      <div className="flex h-full max-w-lg mx-auto">
        {TABS.map(tab => {
          const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href)
          const Icon = tab.icon
          return (
            <Link key={tab.href} href={tab.href}
              className={cn('flex-1 flex flex-col items-center justify-center gap-1 transition-all',
                active ? 'text-purple-700' : 'text-gray-400 hover:text-gray-600'
              )}>
              <Icon size={20} strokeWidth={active ? 2 : 1.5} />
              <span className={cn('text-[10px]', active && 'font-semibold')}>{tab.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
