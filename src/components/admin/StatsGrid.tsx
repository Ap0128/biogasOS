import {
  Users, MapPin, Factory, Flame,
  Truck, IndianRupee, AlertCircle, Clock,
} from 'lucide-react'
import { cn, formatCurrency, formatGas } from '@/lib/utils'

interface Stats {
  totalUsers: number
  activeUsers: number
  pendingApprovals: number
  totalZones: number
  activePlants: number
  totalPlants: number
  gasProducedToday: number
  deliveriesToday: number
  deliveriesCompleted: number
  revenueThisMonth: number
  openComplaints: number
}

const cards = (s: Stats) => [
  {
    label: 'Total Users',
    value: s.totalUsers.toLocaleString('en-IN'),
    sub:   `${s.activeUsers} active`,
    Icon:  Users,
    bg:    'bg-blue-50', color: 'text-blue-600',
    accent: '',
  },
  {
    label: 'Pending Approvals',
    value: String(s.pendingApprovals),
    sub:   'awaiting review',
    Icon:  Clock,
    bg:    'bg-amber-50', color: 'text-amber-600',
    accent: s.pendingApprovals > 0 ? 'border-l-[3px] border-l-amber-400' : '',
  },
  {
    label: 'Active Zones',
    value: String(s.totalZones),
    sub:   'operational',
    Icon:  MapPin,
    bg:    'bg-purple-50', color: 'text-purple-600',
    accent: '',
  },
  {
    label: 'Biogas Plants',
    value: String(s.activePlants),
    sub:   `of ${s.totalPlants} total`,
    Icon:  Factory,
    bg:    'bg-forest-50', color: 'text-forest-700',
    accent: '',
  },
  {
    label: 'Gas Today',
    value: formatGas(s.gasProducedToday),
    sub:   'all plants',
    Icon:  Flame,
    bg:    'bg-orange-50', color: 'text-orange-600',
    accent: '',
  },
  {
    label: "Today's Deliveries",
    value: `${s.deliveriesCompleted}/${s.deliveriesToday}`,
    sub:   'done / scheduled',
    Icon:  Truck,
    bg:    'bg-sky-50', color: 'text-sky-600',
    accent: '',
  },
  {
    label: 'Revenue This Month',
    value: formatCurrency(s.revenueThisMonth),
    sub:   'paid invoices',
    Icon:  IndianRupee,
    bg:    'bg-green-50', color: 'text-green-600',
    accent: '',
  },
  {
    label: 'Open Complaints',
    value: String(s.openComplaints),
    sub:   'needs attention',
    Icon:  AlertCircle,
    bg:    'bg-red-50', color: 'text-red-600',
    accent: s.openComplaints > 3 ? 'border-l-[3px] border-l-red-400' : '',
  },
]

export default function StatsGrid({ stats }: { stats: Stats }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards(stats).map(({ label, value, sub, Icon, bg, color, accent }) => (
        <div
          key={label}
          className={cn(
            'bg-white rounded-lg border border-surface-300 shadow-card p-4',
            accent
          )}
        >
          <div className="flex items-start justify-between mb-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 leading-tight pr-2">
              {label}
            </p>
            <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0', bg)}>
              <Icon size={15} className={color} />
            </div>
          </div>
          <p className="text-2xl font-semibold text-gray-900 tabular-nums">{value}</p>
          <p className="text-xs text-gray-400 mt-1">{sub}</p>
        </div>
      ))}
    </div>
  )
}