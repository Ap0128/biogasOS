'use client'

import { motion } from 'framer-motion'
import { IndianRupee, Download, CheckCircle, Clock, AlertCircle } from 'lucide-react'
import { cn, formatCurrency, formatDate } from '@/lib/utils'

interface Invoice {
  id: string; unique_id: string; period_start: string; period_end: string
  units_consumed: number; unit_rate: number; fixed_charge: number
  total_amount: number; status: string; due_date: string; paid_at: string | null
}

const STATUS_CONFIG = {
  sent:    { icon: Clock,        label: 'Due',     bg: 'bg-blue-50',   border: 'border-blue-200',  text: 'text-blue-700'  },
  overdue: { icon: AlertCircle,  label: 'Overdue', bg: 'bg-red-50',    border: 'border-red-200',   text: 'text-red-700'   },
  paid:    { icon: CheckCircle,  label: 'Paid',    bg: 'bg-green-50',  border: 'border-green-200', text: 'text-green-700' },
  draft:   { icon: Clock,        label: 'Draft',   bg: 'bg-surface-100', border: 'border-surface-300', text: 'text-gray-500' },
}

export default function ConsumerBills({ invoices }: { invoices: Invoice[] }) {
  if (invoices.length === 0) {
    return (
      <div className="card p-12 text-center">
        <IndianRupee size={28} className="mx-auto text-gray-300 mb-3" />
        <p className="text-sm font-medium text-gray-600">No bills yet</p>
        <p className="text-xs text-gray-400 mt-1">Bills are generated at the end of each month.</p>
      </div>
    )
  }

  const unpaid = invoices.filter(i => i.status === 'sent' || i.status === 'overdue')

  return (
    <div className="space-y-3">
      {/* Total due banner */}
      {unpaid.length > 0 && (
        <div className="rounded-xl bg-gradient-to-r from-forest-800 to-forest-900 p-4 text-white">
          <p className="text-xs text-white/60 mb-1">Total Outstanding</p>
          <p className="text-2xl font-bold">
            {formatCurrency(unpaid.reduce((s, i) => s + i.total_amount, 0))}
          </p>
          <p className="text-xs text-white/60 mt-1">{unpaid.length} unpaid invoice{unpaid.length > 1 ? 's' : ''}</p>
          <button className="mt-3 w-full py-2.5 bg-white text-forest-900 rounded-lg text-sm font-semibold hover:bg-white/90 transition-colors flex items-center justify-center gap-2">
            <IndianRupee size={14} />
            Pay All via UPI
          </button>
        </div>
      )}

      {/* Invoice list */}
      {invoices.map((invoice, i) => {
        const cfg = STATUS_CONFIG[invoice.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.draft
        const StatusIcon = cfg.icon
        const isPaid = invoice.status === 'paid'

        return (
          <motion.div
            key={invoice.id}
            className={cn('card p-4', !isPaid && `border ${cfg.border}`)}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="text-sm font-semibold text-gray-800">
                  {formatDate(invoice.period_start)} – {formatDate(invoice.period_end)}
                </p>
                <p className="text-xs text-gray-400 font-mono mt-0.5">{invoice.unique_id}</p>
              </div>
              <span className={cn('badge', cfg.bg, cfg.text, cfg.border)}>
                <StatusIcon size={10} />
                {cfg.label}
              </span>
            </div>

            {/* Breakdown */}
            <div className="space-y-1.5 py-3 border-t border-b border-surface-100">
              <BillRow label={`Gas (${invoice.units_consumed} m³ × ₹${invoice.unit_rate})`}
                value={formatCurrency(invoice.units_consumed * invoice.unit_rate)} />
              {invoice.fixed_charge > 0 && (
                <BillRow label="Fixed monthly charge" value={formatCurrency(invoice.fixed_charge)} />
              )}
            </div>

            <div className="flex items-center justify-between mt-3">
              <div>
                <p className="text-lg font-bold text-gray-900">{formatCurrency(invoice.total_amount)}</p>
                {isPaid && invoice.paid_at ? (
                  <p className="text-xs text-green-600">Paid on {formatDate(invoice.paid_at)}</p>
                ) : (
                  <p className="text-xs text-gray-400">Due {formatDate(invoice.due_date)}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button className="w-8 h-8 rounded-lg bg-surface-100 flex items-center justify-center text-gray-500 hover:bg-surface-200" title="Download PDF">
                  <Download size={14} />
                </button>
                {!isPaid && (
                  <button className="flex items-center gap-1.5 px-4 py-2 bg-forest-900 text-white text-sm font-semibold rounded-lg hover:bg-forest-800 transition-colors">
                    <IndianRupee size={13} />
                    Pay Now
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}

function BillRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-700">{value}</span>
    </div>
  )
}
