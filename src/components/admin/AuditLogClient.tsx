'use client'

import { useState, useMemo } from 'react'
import { Search, Shield, ChevronRight, ChevronDown, X } from 'lucide-react'
import { cn, formatDateTime } from '@/lib/utils'

interface Log {
  id: string; action: string; entity_type: string; entity_id: string
  old_value: Record<string, unknown> | null; new_value: Record<string, unknown> | null
  created_at: string
  user?: { name: string; role: string; unique_id: string } | null
}

const ACTION_META: Record<string, { label: string; dot: string; cat: string }> = {
  user_created:        { label: 'User created',       dot: 'bg-blue-500',   cat: 'users'    },
  user_approved:       { label: 'User approved',      dot: 'bg-green-500',  cat: 'users'    },
  user_suspended:      { label: 'User suspended',     dot: 'bg-red-500',    cat: 'users'    },
  user_rejected:       { label: 'User rejected',      dot: 'bg-red-400',    cat: 'users'    },
  user_status_changed: { label: 'Status changed',     dot: 'bg-amber-500',  cat: 'users'    },
  zone_created:        { label: 'Zone created',       dot: 'bg-purple-500', cat: 'zones'    },
  zone_updated:        { label: 'Zone updated',       dot: 'bg-purple-400', cat: 'zones'    },
  plant_registered:    { label: 'Plant registered',   dot: 'bg-forest-600', cat: 'plants'   },
  delivery_confirmed:  { label: 'Delivery confirmed', dot: 'bg-sky-500',    cat: 'delivery' },
  invoice_generated:   { label: 'Invoice generated',  dot: 'bg-amber-500',  cat: 'billing'  },
  payment_received:    { label: 'Payment received',   dot: 'bg-green-600',  cat: 'billing'  },
  complaint_raised:    { label: 'Complaint raised',   dot: 'bg-orange-500', cat: 'support'  },
  production_logged:   { label: 'Production logged',  dot: 'bg-teal-500',   cat: 'plants'   },
  price_updated:       { label: 'Price updated',      dot: 'bg-indigo-500', cat: 'billing'  },
}

const CATS = ['all', 'users', 'zones', 'plants', 'delivery', 'billing', 'support']

export default function AuditLogClient({ initialLogs }: { initialLogs: Log[] }) {
  const [search,     setSearch]     = useState('')
  const [cat,        setCat]        = useState('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const filtered = useMemo(() => initialLogs.filter(log => {
    const q         = search.toLowerCase()
    const matchSearch = !q || [log.action, log.entity_type, log.entity_id, log.user?.name ?? '', log.user?.unique_id ?? ''].some(v => v.toLowerCase().includes(q))
    const meta        = ACTION_META[log.action]
    const matchCat    = cat === 'all' || meta?.cat === cat
    return matchSearch && matchCat
  }), [initialLogs, search, cat])

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-lg border border-surface-300 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="w-full pl-8 pr-8 py-2 h-9 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
            placeholder="Search actions, users…" value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button className="absolute right-2.5 top-1/2 -translate-y-1/2" onClick={() => setSearch('')}><X size={11} className="text-gray-400" /></button>}
        </div>
        <div className="flex items-center gap-1 bg-surface-100 rounded-md p-0.5">
          {CATS.map(c => (
            <button key={c} onClick={() => setCat(c)}
              className={cn('px-3 py-1 rounded text-xs font-medium capitalize transition-all',
                cat === c ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700')}>
              {c}
            </button>
          ))}
        </div>
        <span className="text-xs text-gray-400 ml-auto">{filtered.length} entries</span>
      </div>

      {/* Immutability notice */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-lg">
        <Shield size={13} className="text-amber-600 flex-shrink-0" />
        <p className="text-xs text-amber-700">This log is <strong>immutable</strong> — no entries can be edited or deleted. Enforced at the database level.</p>
      </div>

      {/* Log table */}
      <div className="bg-white rounded-lg border border-surface-300 overflow-hidden">
        {filtered.length === 0 ? (
          <p className="text-center py-16 text-sm text-gray-400">No log entries match the current filters</p>
        ) : (
          <div className="divide-y divide-surface-100">
            {filtered.map((log, i) => {
              const meta       = ACTION_META[log.action] ?? { label: log.action.replace(/_/g,' '), dot: 'bg-gray-400', cat: 'other' }
              const isExpanded = expandedId === log.id
              const hasDiff    = log.old_value || log.new_value

              return (
                <div key={log.id}>
                  <div
                    className={cn('flex items-center gap-4 px-5 py-3.5 hover:bg-surface-50 transition-colors', hasDiff && 'cursor-pointer')}
                    onClick={() => hasDiff && setExpandedId(isExpanded ? null : log.id)}>
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${meta.dot}`} />

                    <div className="w-40 flex-shrink-0">
                      <p className="text-xs font-medium text-gray-700">{meta.label}</p>
                      <p className="text-[10px] text-gray-400 font-mono mt-0.5">{log.entity_type}</p>
                    </div>

                    <div className="w-28 flex-shrink-0">
                      <span className="font-mono text-[10px] text-gray-500 bg-surface-100 px-1.5 py-0.5 rounded">
                        {log.entity_id.slice(0, 8)}…
                      </span>
                    </div>

                    <div className="flex-1 min-w-0 flex items-center gap-2">
                      {log.user ? (
                        <>
                          <span className="text-xs text-gray-700 truncate">{log.user.name}</span>
                          <span className="text-[10px] text-gray-400 font-mono">{log.user.unique_id}</span>
                        </>
                      ) : (
                        <span className="text-xs text-gray-400">System</span>
                      )}
                    </div>

                    <div className="flex-shrink-0 text-right">
                      <p className="text-xs text-gray-500">{formatDateTime(log.created_at)}</p>
                    </div>

                    {hasDiff && (
                      <div className="flex-shrink-0 ml-1">
                        {isExpanded ? <ChevronDown size={13} className="text-gray-400" /> : <ChevronRight size={13} className="text-gray-400" />}
                      </div>
                    )}
                  </div>

                  {/* Diff panel */}
                  {isExpanded && hasDiff && (
                    <div className="px-5 pb-4 grid grid-cols-2 gap-4 bg-surface-50 border-t border-surface-200">
                      {log.old_value && (
                        <div className="pt-3">
                          <p className="text-[10px] font-semibold text-red-500 uppercase tracking-wide mb-2">Before</p>
                          <pre className="text-xs bg-red-50 border border-red-100 rounded p-3 overflow-auto text-red-800 font-mono leading-relaxed">
                            {JSON.stringify(log.old_value, null, 2)}
                          </pre>
                        </div>
                      )}
                      {log.new_value && (
                        <div className="pt-3">
                          <p className="text-[10px] font-semibold text-green-600 uppercase tracking-wide mb-2">After</p>
                          <pre className="text-xs bg-green-50 border border-green-100 rounded p-3 overflow-auto text-green-800 font-mono leading-relaxed">
                            {JSON.stringify(log.new_value, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}