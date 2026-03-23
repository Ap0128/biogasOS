import Link from 'next/link'
import { ArrowRight, Clock, UserCheck, Users } from 'lucide-react'
import { timeAgo, ROLE_META } from '@/lib/utils'
import type { UserRole } from '@/lib/supabase/types'

interface PendingUser {
  id: string
  name: string
  role: string
  status: string
  unique_id: string
  created_at: string
  email: string | null
  phone: string | null
}

export default function PendingApprovalsWidget({ users }: { users: PendingUser[] }) {
  return (
    <div className="bg-white rounded-lg border border-surface-300 shadow-card p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-gray-800">Pending Approvals</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {users.length > 0 ? `${users.length} awaiting review` : 'All clear'}
          </p>
        </div>
        {users.length > 0 && (
          <Link
            href="/admin/approvals"
            className="flex items-center gap-1 text-xs text-forest-700 font-medium hover:text-forest-900 transition-colors"
          >
            View all <ArrowRight size={12} />
          </Link>
        )}
      </div>

      {users.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-6 text-center">
          <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center mb-3">
            <UserCheck size={18} className="text-green-600" />
          </div>
          <p className="text-sm font-medium text-gray-700">All caught up!</p>
          <p className="text-xs text-gray-400 mt-0.5">No pending registrations</p>
        </div>
      ) : (
        <div className="flex-1 space-y-1 overflow-y-auto">
          {users.map(u => {
            const meta = ROLE_META[u.role as UserRole]
            return (
              <Link
                key={u.id}
                href={`/admin/approvals`}
                className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-surface-50 transition-colors group"
              >
                {/* Avatar */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 ${meta?.bg ?? 'bg-surface-200'} ${meta?.color ?? 'text-gray-600'}`}>
                  {u.name.charAt(0).toUpperCase()}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{u.name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${meta?.bg ?? 'bg-surface-200'} ${meta?.color ?? 'text-gray-600'}`}>
                      {meta?.label ?? u.role}
                    </span>
                    <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
                      <Clock size={9} /> {timeAgo(u.created_at)}
                    </span>
                  </div>
                </div>

                <ArrowRight size={13} className="text-gray-300 group-hover:text-gray-500 flex-shrink-0 transition-colors" />
              </Link>
            )
          })}
        </div>
      )}

      {users.length > 0 && (
        <Link
          href="/admin/approvals"
          className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 bg-forest-900 text-white text-xs font-semibold rounded-lg hover:bg-forest-800 transition-colors"
        >
          <Users size={13} /> Review all {users.length} application{users.length > 1 ? 's' : ''}
        </Link>
      )}
    </div>
  )
}