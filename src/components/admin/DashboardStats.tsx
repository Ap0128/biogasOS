'use client'

import { motion } from 'framer-motion'
import {
  Users, MapPin, Factory, Flame, Truck,
  IndianRupee, AlertCircle, Clock,
} from 'lucide-react'
import { cn, formatCurrency, formatGas } from '@/lib/utils'

interface Stats {
  totalUsers: number
  activeUsers: number
  pendingApprovals: number
  totalZones: number
  totalPlants: number
  activePlants: number
  gasProducedToday: number
  deliveriesToday: number
  deliveriesCompleted: number
  revenueThisMonth: number
  openComplaints: number
}

interface StatCard {
  label: string
  value: string
  sub?: string
  icon: React.ElementType
  iconBg: string
  iconColor: string
  accent?: string
  trend?: { value: string; positive: boolean }
}

export default function DashboardStats({ stats }: { stats: Stats }) {
  const cards: StatCard[] = [
    {
      label: 'Total Users',
      value: stats.totalUsers.toLocaleString('en-IN'),
      sub: `${stats.activeUsers} active`,
      icon: Users,
      iconBg: 'bg-blue-50',
      iconColor: 'text-blue-600',
    },
    {
      label: 'Pending Approvals',
      value: String(stats.pendingApprovals),
      sub: 'awaiting review',
      icon: Clock,
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-600',
      accent: stats.pendingApprovals > 0 ? 'border-l-amber-400' : '',
    },
    {
      label: 'Active Zones',
      value: String(stats.totalZones),
      sub: 'operational zones',
      icon: MapPin,
      iconBg: 'bg-purple-50',
      iconColor: 'text-purple-600',
    },
    {
      label: 'Biogas Plants',
      value: String(stats.activePlants),
      sub: `of ${stats.totalPlants} total`,
      icon: Factory,
      iconBg: 'bg-forest-50',
      iconColor: 'text-forest-700',
    },
    {
      label: 'Gas Produced Today',
      value: formatGas(stats.gasProducedToday),
      sub: 'across all plants',
      icon: Flame,
      iconBg: 'bg-orange-50',
      iconColor: 'text-orange-600',
    },
    {
      label: "Today's Deliveries",
      value: `${stats.deliveriesCompleted}/${stats.deliveriesToday}`,
      sub: 'completed vs scheduled',
      icon: Truck,
      iconBg: 'bg-sky-50',
      iconColor: 'text-sky-600',
    },
    {
      label: 'Revenue This Month',
      value: formatCurrency(stats.revenueThisMonth),
      sub: 'from paid invoices',
      icon: IndianRupee,
      iconBg: 'bg-green-50',
      iconColor: 'text-green-600',
    },
    {
      label: 'Open Complaints',
      value: String(stats.openComplaints),
      sub: 'needs attention',
      icon: AlertCircle,
      iconBg: 'bg-red-50',
      iconColor: 'text-red-600',
      accent: stats.openComplaints > 5 ? 'border-l-red-400' : '',
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map((card, i) => {
        const Icon = card.icon
        return (
          <motion.div
            key={card.label}
            className={cn(
              'card p-4 border-l-2',
              card.accent || 'border-l-transparent'
            )}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: i * 0.04 }}
          >
            <div className="flex items-start justify-between mb-3">
              <p className="stat-label leading-tight">{card.label}</p>
              <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0', card.iconBg)}>
                <Icon size={15} className={card.iconColor} />
              </div>
            </div>
            <p className="stat-value">{card.value}</p>
            {card.sub && (
              <p className="text-xs text-gray-400 mt-1">{card.sub}</p>
            )}
          </motion.div>
        )
      })}
    </div>
  )
}
