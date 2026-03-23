'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CheckCircle, XCircle, ChevronDown, ChevronUp,
  Phone, Mail, Clock, FileText, ExternalLink, Loader2,
} from 'lucide-react'
import { ROLE_META, formatDateTime, formatPhone, timeAgo } from '@/lib/utils'
import StatusBadge from '@/components/shared/StatusBadge'
import RoleBadge   from '@/components/shared/RoleBadge'
import type { UserRole } from '@/lib/supabase/types'

interface PendingUser {
  id: string; unique_id: string; name: string; phone: string
  email: string | null; role: string; status: string
  proof_type: string | null; proof_document_url: string | null
  created_at: string; zone?: { id: string; name: string } | null
}

export default function ApprovalsClient({ initialPending }: { initialPending: PendingUser[] }) {
  const [users,    setUsers]    = useState(initialPending)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [loading,  setLoading]  = useState<Record<string, 'approving' | 'rejecting'>>({})
  const [notes,    setNotes]    = useState<Record<string, string>>({})

  const pending  = users.filter(u => u.status === 'pending').length
  const rejected = users.filter(u => u.status === 'rejected').length

  async function decide(userId: string, status: 'active' | 'rejected') {
    setLoading(prev => ({ ...prev, [userId]: status === 'active' ? 'approving' : 'rejecting' }))
    const res = await fetch(`/api/users/${userId}/status`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status, notes: notes[userId] }),
    })
    setLoading(prev => { const n = { ...prev }; delete n[userId]; return n })
    if (res.ok) {
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, status } : u))
      setExpanded(null)
    }
  }

  if (users.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-surface-300 p-16 text-center">
        <CheckCircle size={36} className="mx-auto text-green-400 mb-3" />
        <p className="font-medium text-gray-700">No pending approvals</p>
        <p className="text-sm text-gray-400 mt-1">All registration requests have been processed.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="flex gap-3">
        <div className="bg-white rounded-lg border border-surface-300 px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center">
            <Clock size={14} className="text-amber-600" />
          </div>
          <div>
            <p className="text-xl font-semibold text-gray-900">{pending}</p>
            <p className="text-xs text-gray-500">Pending</p>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-surface-300 px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center">
            <XCircle size={14} className="text-red-500" />
          </div>
          <div>
            <p className="text-xl font-semibold text-gray-900">{rejected}</p>
            <p className="text-xs text-gray-500">Rejected</p>
          </div>
        </div>
      </div>

      {/* Cards */}
      <div className="space-y-2">
        {users.map(user => {
          const isExpanded = expanded === user.id
          const busy       = loading[user.id]
          const meta       = ROLE_META[user.role as UserRole]

          return (
            <div key={user.id} className="bg-white rounded-lg border border-surface-300 overflow-hidden">
              {/* Header */}
              <div
                className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-surface-50 transition-colors"
                onClick={() => setExpanded(isExpanded ? null : user.id)}
              >
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-semibold text-sm flex-shrink-0 ${meta?.bg} ${meta?.color}`}>
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-gray-800">{user.name}</p>
                    <RoleBadge role={user.role as UserRole} />
                    <StatusBadge status={user.status} />
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-xs text-gray-400 font-mono">{user.unique_id}</span>
                    <span className="text-gray-300">·</span>
                    <span className="text-xs text-gray-400">{timeAgo(user.created_at)}</span>
                  </div>
                </div>

                {/* Quick approve/reject on pending */}
                {user.status === 'pending' && !isExpanded && (
                  <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                    <button
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded-md text-xs font-medium hover:bg-green-100 disabled:opacity-50"
                      onClick={() => decide(user.id, 'active')} disabled={!!busy}>
                      {busy === 'approving' ? <Loader2 size={11} className="animate-spin" /> : <CheckCircle size={11} />}
                      Approve
                    </button>
                    <button
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-md text-xs font-medium hover:bg-red-100 disabled:opacity-50"
                      onClick={() => decide(user.id, 'rejected')} disabled={!!busy}>
                      {busy === 'rejecting' ? <Loader2 size={11} className="animate-spin" /> : <XCircle size={11} />}
                      Reject
                    </button>
                  </div>
                )}
                <div className="text-gray-400 flex-shrink-0">
                  {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </div>
              </div>

              {/* Expanded detail */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5 border-t border-surface-200 pt-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Details column */}
                        <div className="space-y-3">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Details</p>
                          {[
                            { Icon: Phone, label: 'Phone', value: formatPhone(user.phone) },
                            ...(user.email ? [{ Icon: Mail, label: 'Email', value: user.email }] : []),
                            { Icon: Clock, label: 'Applied', value: formatDateTime(user.created_at) },
                            ...(user.proof_type ? [{ Icon: FileText, label: 'Document', value: user.proof_type.replace(/_/g,' ') }] : []),
                          ].map(({ Icon, label, value }) => (
                            <div key={label} className="flex items-center gap-3 text-sm">
                              <Icon size={13} className="text-gray-400 flex-shrink-0" />
                              <span className="text-gray-400 w-16 flex-shrink-0 text-xs">{label}</span>
                              <span className="text-gray-700">{value}</span>
                            </div>
                          ))}

                          {user.proof_document_url && (
                            <a href={user.proof_document_url} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-2 p-3 border border-surface-300 rounded-lg hover:border-forest-400 hover:bg-forest-50 transition-all text-sm text-gray-700 mt-2">
                              <FileText size={14} className="text-forest-600" />
                              <span className="flex-1">View uploaded document</span>
                              <ExternalLink size={12} className="text-gray-400" />
                            </a>
                          )}
                        </div>

                        {/* Decision column */}
                        {user.status === 'pending' && (
                          <div className="space-y-3">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Decision</p>
                            <div>
                              <label className="text-xs font-medium text-gray-600 block mb-1.5">Admin notes (optional)</label>
                              <textarea className="input text-sm resize-none" rows={3}
                                placeholder="Add notes about this approval or rejection…"
                                value={notes[user.id] ?? ''}
                                onChange={e => setNotes(p => ({ ...p, [user.id]: e.target.value }))}
                              />
                            </div>
                            <div className="flex gap-2">
                              <button
                                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50"
                                onClick={() => decide(user.id, 'active')} disabled={!!busy}>
                                {busy === 'approving' ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                                Approve & Activate
                              </button>
                              <button
                                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-red-50 text-red-700 border border-red-200 text-sm font-medium rounded-lg hover:bg-red-100 disabled:opacity-50"
                                onClick={() => decide(user.id, 'rejected')} disabled={!!busy}>
                                {busy === 'rejecting' ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                                Reject
                              </button>
                            </div>
                          </div>
                        )}

                        {user.status === 'rejected' && (
                          <div className="space-y-3">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Re-evaluate</p>
                            <p className="text-sm text-gray-500">This application was previously rejected.</p>
                            <button
                              className="flex items-center gap-2 px-4 py-2.5 bg-forest-900 text-white text-sm font-medium rounded-lg hover:bg-forest-800 disabled:opacity-50"
                              onClick={() => decide(user.id, 'active')} disabled={!!busy}>
                              {busy === 'approving' && <Loader2 size={13} className="animate-spin" />}
                              Approve & Activate
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </div>
  )
}