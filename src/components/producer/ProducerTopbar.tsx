'use client'
import { usePathname } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import type { User } from '@/lib/supabase/types'

const LABELS: Record<string, string> = {
  '/producer': 'Dashboard',
  '/producer/production': 'Production Log',
  '/producer/maintenance': 'Maintenance',
  '/producer/digestate': 'Digestate Tracker',
  '/producer/earnings': 'Earnings',
}

export default function ProducerTopbar({ user }: { user: User }) {
  const pathname = usePathname()
  const label = LABELS[pathname] ?? 'Producer'
  return (
    <header className="app-topbar flex items-center px-6 gap-2">
      <span className="text-gray-400 text-sm">Producer</span>
      <ChevronRight size={13} className="text-gray-300" />
      <span className="text-sm font-medium text-gray-800">{label}</span>
      <div className="ml-auto text-xs text-gray-400 font-mono">{user.unique_id}</div>
    </header>
  )
}
