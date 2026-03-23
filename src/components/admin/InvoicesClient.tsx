'use client'

import { useState, useMemo } from 'react'
import { Search, X, ChevronDown, IndianRupee, Download } from 'lucide-react'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import StatusBadge from '@/components/shared/StatusBadge'

interface Invoice {
  id: string; unique_id: string; period_start: string; period_end: string
  units_consumed: number; unit_rate: number; fixed_charge: number
  total_amount: number; status: string; due_date: string; paid_at: string | null; created_at: string
  consumer?: { id: string; name: string; unique_id: string; phone: string } | null
}
interface Summary { total: number; paid: number; overdue: number; pending: number; revenue: number }

const STATUS_OPTS = ['all', 'sent', 'paid', 'overdue', 'draft']

export default function InvoicesClient({ invoices, summary }: { invoices: Invoice[]; summary: Summary }) {
  const [search,  setSearch]  = useState('')
  const [status,  setStatus]  = useState('all')

  const filtered = useMemo(() => invoices.filter(inv => {
    const q          = search.toLowerCase()
    const matchSearch = !q || [inv.unique_id, inv.consumer?.name ?? '', inv.consumer?.unique_id ?? ''].some(v => v.toLowerCase().includes(q))
    const matchStatus = status === 'all' || inv.status === status
    return matchSearch && matchStatus
  }), [invoices, search, status])

  return (
    <div className="space-y-5">
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total',   value: summary.total,              color: 'text-gray-800',  bg: 'bg-white border-surface-300'    },
          { label: 'Paid',    value: summary.paid,               color: 'text-green-700', bg: 'bg-green-50 border-green-200'   },
          { label: 'Pending', value: summary.pending,            color: 'text-blue-700',  bg: 'bg-blue-50 border-blue-200'     },
          { label: 'Overdue', value: summary.overdue,            color: 'text-red-700',   bg: 'bg-red-50 border-red-200'       },
        ].map(s => (
          <div key={s.label} className={cn('rounded-lg border px-4 py-3', s.bg)}>
            <p className={cn('text-2xl font-bold tabular-nums', s.color)}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Revenue banner */}
      <div className="flex items-center gap-3 px-5 py-4 bg-forest-900 rounded-lg text-white">
        <IndianRupee size={20} className="text-forest-300" />
        <div>
          <p className="text-xs text-forest-300 uppercase tracking-wide font-medium">Total Revenue Collected</p>
          <p className="text-2xl font-bold mt-0.5">{formatCurrency(summary.revenue)}</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-lg border border-surface-300 p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="w-full pl-8 pr-8 py-2 h-9 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
            placeholder="Search invoice or consumer…" value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button className="absolute right-2.5 top-1/2 -translate-y-1/2" onClick={() => setSearch('')}><X size={11} className="text-gray-400" /></button>}
        </div>
        <div className="relative">
          <select className="input h-9 text-sm appearance-none pr-7 cursor-pointer"
            value={status} onChange={e => setStatus(e.target.value)}>
            {STATUS_OPTS.map(s => <option key={s} value={s}>{s === 'all' ? 'All Status' : s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
          <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
        <span className="ml-auto text-xs text-gray-400">{filtered.length} invoices</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-surface-300 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-surface-50 border-b border-surface-200">
                {['Invoice', 'Consumer', 'Period', 'Units', 'Amount', 'Status', 'Due', ''].map(h => (
                  <th key={h} className="text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500 px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-16 text-sm text-gray-400">No invoices match filters</td></tr>
              ) : filtered.map(inv => (
                <tr key={inv.id} className="border-t border-surface-100 hover:bg-surface-50/60">
                  <td className="px-4 py-3.5">
                    <span className="font-mono text-xs text-forest-800 bg-forest-50 border border-forest-100 px-2 py-0.5 rounded">{inv.unique_id}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    {inv.consumer ? (
                      <div>
                        <p className="text-sm font-medium text-gray-800">{inv.consumer.name}</p>
                        <p className="text-xs text-gray-400 font-mono">{inv.consumer.unique_id}</p>
                      </div>
                    ) : <span className="text-gray-400 text-sm">—</span>}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-gray-500 whitespace-nowrap">
                    {formatDate(inv.period_start)} – {formatDate(inv.period_end)}
                  </td>
                  <td className="px-4 py-3.5 text-sm text-gray-600 tabular-nums">{inv.units_consumed} m³</td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-gray-800 tabular-nums">{formatCurrency(inv.total_amount)}</td>
                  <td className="px-4 py-3.5"><StatusBadge status={inv.status} /></td>
                  <td className="px-4 py-3.5 text-xs text-gray-500 whitespace-nowrap">
                    {inv.paid_at ? <span className="text-green-600">Paid {formatDate(inv.paid_at)}</span> : formatDate(inv.due_date)}
                  </td>
                  <td className="px-4 py-3.5">
                    <button className="w-7 h-7 rounded flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-surface-200 transition-all" title="Download PDF">
                      <Download size={13} />
                    </button>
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