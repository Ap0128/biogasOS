import { timeAgo, ROLE_META } from '@/lib/utils'
import { Activity } from 'lucide-react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

interface ActivityItem {
  id: string
  action: string
  entity_type: string
  created_at: string
  users?: { name: string; role: string; unique_id: string } | null
}

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  user_created:       { label: 'User created',        color: 'bg-blue-500'   },
  user_approved:      { label: 'User approved',        color: 'bg-green-500'  },
  user_suspended:     { label: 'User suspended',       color: 'bg-red-500'    },
  zone_created:       { label: 'Zone created',         color: 'bg-purple-500' },
  plant_registered:   { label: 'Plant registered',     color: 'bg-forest-600' },
  delivery_confirmed: { label: 'Delivery confirmed',   color: 'bg-sky-500'    },
  invoice_generated:  { label: 'Invoice generated',    color: 'bg-amber-500'  },
  payment_received:   { label: 'Payment received',     color: 'bg-green-600'  },
  complaint_raised:   { label: 'Complaint raised',     color: 'bg-orange-500' },
  price_updated:      { label: 'Pricing updated',      color: 'bg-indigo-500' },
}

export default function RecentActivity({ activity }: { activity: ActivityItem[] }) {
  return (
    <div className="card p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-gray-800">Recent Activity</h2>
          <p className="text-xs text-gray-400 mt-0.5">System-wide audit trail</p>
        </div>
        <Link
          href="/admin/audit"
          className="flex items-center gap-1 text-xs text-forest-700 font-medium hover:text-forest-900"
        >
          Full log <ArrowRight size={12} />
        </Link>
      </div>

      {activity.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-8">
          <Activity size={20} className="text-gray-300 mb-2" />
          <p className="text-sm text-gray-400">No activity yet</p>
        </div>
      ) : (
        <div className="flex-1 space-y-0 overflow-y-auto">
          {activity.map((item, i) => {
            const config = ACTION_LABELS[item.action] ?? { label: item.action.replace(/_/g, ' '), color: 'bg-gray-400' }
            const user = item.users
            const roleColor = user ? (ROLE_META[user.role as keyof typeof ROLE_META]?.color ?? 'text-gray-500') : 'text-gray-500'
            return (
              <div key={item.id} className="flex gap-3 py-2.5 border-b border-surface-100 last:border-0">
                {/* Timeline dot */}
                <div className="flex flex-col items-center flex-shrink-0 mt-1">
                  <div className={`w-2 h-2 rounded-full ${config.color}`} />
                  {i < activity.length - 1 && <div className="w-px flex-1 bg-surface-300 mt-1" />}
                </div>
                <div className="flex-1 min-w-0 pb-1">
                  <p className="text-sm text-gray-700">{config.label}</p>
                  {user && (
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={`text-xs font-medium ${roleColor}`}>{user.name}</span>
                      <span className="text-gray-300">·</span>
                      <span className="text-xs text-gray-400 font-mono">{user.unique_id}</span>
                    </div>
                  )}
                  <p className="text-xs text-gray-400 mt-0.5">{timeAgo(item.created_at)}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
