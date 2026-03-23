'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, MoreHorizontal, UserCheck, UserX,
  Eye, Download, ChevronDown, X, Filter,
} from 'lucide-react'
import Link from 'next/link'
import { cn, ROLE_META, formatDate, formatPhone } from '@/lib/utils'
import StatusBadge from '@/components/shared/StatusBadge'
import RoleBadge   from '@/components/shared/RoleBadge'
import type { UserRole, UserStatus } from '@/lib/supabase/types'

interface User {
  id: string; unique_id: string; name: string; phone: string
  email: string | null; role: UserRole; status: UserStatus
  created_at: string; zone?: { id: string; name: string } | null
}
interface Zone { id: string; name: string }

const ROLES: Array<{ value: UserRole | 'all'; label: string }> = [
  { value: 'all',         label: 'All Roles'   },
  { value: 'admin',       label: 'Admin'       },
  { value: 'distributor', label: 'Distributor' },
  { value: 'producer',    label: 'Producer'    },
  { value: 'consumer',    label: 'Consumer'    },
]

const STATUSES: Array<{ value: UserStatus | 'all'; label: string }> = [
  { value: 'all',       label: 'All Status' },
  { value: 'active',    label: 'Active'     },
  { value: 'pending',   label: 'Pending'    },
  { value: 'suspended', label: 'Suspended'  },
  { value: 'rejected',  label: 'Rejected'   },
]

export default function UsersTable({ initialUsers, zones }: { initialUsers: User[]; zones: Zone[] }) {
  const [users,        setUsers]        = useState(initialUsers)
  const [search,       setSearch]       = useState('')
  const [roleFilter,   setRoleFilter]   = useState<UserRole | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<UserStatus | 'all'>('all')
  const [menuId,       setMenuId]       = useState<string | null>(null)
  const [loading,      setLoading]      = useState<string | null>(null)

  const filtered = useMemo(() => users.filter(u => {
    const q = search.toLowerCase()
    const matchSearch  = !q || [u.name, u.phone, u.email ?? '', u.unique_id].some(v => v.toLowerCase().includes(q))
    const matchRole    = roleFilter   === 'all' || u.role   === roleFilter
    const matchStatus  = statusFilter === 'all' || u.status === statusFilter
    return matchSearch && matchRole && matchStatus
  }), [users, search, roleFilter, statusFilter])

  async function updateStatus(userId: string, status: UserStatus) {
    setMenuId(null)
    setLoading(userId)
    const res = await fetch(`/api/users/${userId}/status`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status }),
    })
    setLoading(null)
    if (res.ok) setUsers(prev => prev.map(u => u.id === userId ? { ...u, status } : u))
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-lg border border-surface-300 p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-8 h-9 text-sm" placeholder="Search name, phone, ID…"
            value={search} onChange={e => setSearch(e.target.value)} />
          {search && (
            <button className="absolute right-2.5 top-1/2 -translate-y-1/2" onClick={() => setSearch('')}>
              <X size={12} className="text-gray-400" />
            </button>
          )}
        </div>

        <div className="relative">
          <select className="input h-9 text-sm appearance-none pr-7 cursor-pointer"
            value={roleFilter} onChange={e => setRoleFilter(e.target.value as UserRole | 'all')}>
            {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
          <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>

        <div className="relative">
          <select className="input h-9 text-sm appearance-none pr-7 cursor-pointer"
            value={statusFilter} onChange={e => setStatusFilter(e.target.value as UserStatus | 'all')}>
            {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>

        <span className="ml-auto text-xs text-gray-400">{filtered.length} of {users.length}</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-surface-300 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-surface-50 border-b border-surface-200">
                <th className="text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500 px-5 py-3">User</th>
                <th className="text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500 px-4 py-3">ID</th>
                <th className="text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500 px-4 py-3">Role</th>
                <th className="text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500 px-4 py-3">Status</th>
                <th className="text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500 px-4 py-3">Zone</th>
                <th className="text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500 px-4 py-3">Phone</th>
                <th className="text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500 px-4 py-3">Joined</th>
                <th className="w-10 px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-16 text-sm text-gray-400">
                    No users match the current filters
                  </td>
                </tr>
              ) : filtered.map(user => (
                <tr key={user.id} className="border-t border-surface-100 hover:bg-surface-50/60 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0',
                        ROLE_META[user.role]?.bg, ROLE_META[user.role]?.color)}>
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{user.name}</p>
                        {user.email && <p className="text-xs text-gray-400 truncate">{user.email}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="font-mono text-xs text-forest-800 bg-forest-50 border border-forest-100 px-2 py-0.5 rounded">
                      {user.unique_id}
                    </span>
                  </td>
                  <td className="px-4 py-3.5"><RoleBadge role={user.role} /></td>
                  <td className="px-4 py-3.5"><StatusBadge status={user.status} /></td>
                  <td className="px-4 py-3.5 text-sm text-gray-500">{user.zone?.name ?? <span className="text-gray-300">—</span>}</td>
                  <td className="px-4 py-3.5 text-xs font-mono text-gray-500">{formatPhone(user.phone)}</td>
                  <td className="px-4 py-3.5 text-xs text-gray-400">{formatDate(user.created_at)}</td>
                  <td className="px-4 py-3.5 relative">
                    <button
                      className={cn('w-7 h-7 rounded flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-surface-200 transition-all',
                        loading === user.id && 'opacity-50 cursor-wait')}
                      onClick={() => setMenuId(menuId === user.id ? null : user.id)}
                      disabled={loading === user.id}
                    >
                      <MoreHorizontal size={14} />
                    </button>

                    <AnimatePresence>
                      {menuId === user.id && (
                        <motion.div
                          className="absolute right-4 top-full mt-1 w-44 bg-white border border-surface-300 rounded-lg shadow-card-hover z-20 overflow-hidden"
                          initial={{ opacity: 0, scale: 0.95, y: -4 }}
                          animate={{ opacity: 1, scale: 1,    y:  0 }}
                          exit={{    opacity: 0, scale: 0.95, y: -4 }}
                          transition={{ duration: 0.1 }}
                        >
                          {user.status !== 'active' && (
                            <button className="flex items-center gap-2 px-3 py-2 text-sm text-green-700 hover:bg-green-50 w-full"
                              onClick={() => updateStatus(user.id, 'active')}>
                              <UserCheck size={13} /> Activate
                            </button>
                          )}
                          {user.status === 'active' && (
                            <button className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 w-full"
                              onClick={() => updateStatus(user.id, 'suspended')}>
                              <UserX size={13} /> Suspend
                            </button>
                          )}
                          {user.status === 'pending' && (
                            <button className="flex items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-red-50 w-full"
                              onClick={() => updateStatus(user.id, 'rejected')}>
                              <X size={13} /> Reject
                            </button>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}