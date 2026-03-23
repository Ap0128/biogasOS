'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  IndianRupee, Truck, FileText, MessageSquare,
  CheckCircle, Clock, AlertCircle, ChevronRight,
  Zap, Droplets,
} from 'lucide-react'
import { cn, formatCurrency, formatDate } from '@/lib/utils'

interface Props {
  user: { name: string; unique_id: string; zone?: { name: string } | null } | null
  pendingInvoice: { id: string; unique_id: string; total_amount: number; due_date: string; status: string } | null
  todayDelivery: { id: string; unique_id: string; status: string; quantity_m3: number; scheduled_at: string } | null
  connection: { meter_id: string; status: string; rate_plan?: { price_per_m3: number; fixed_monthly_charge: number } | null } | null
}

const DELIVERY_STATUS_CONFIG = {
  scheduled:  { label: 'Scheduled',   icon: Clock,        color: 'text-blue-600',  bg: 'bg-blue-50',  border: 'border-blue-200' },
  in_transit: { label: 'On the way',  icon: Truck,        color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
  completed:  { label: 'Delivered',   icon: CheckCircle,  color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' },
  failed:     { label: 'Missed',      icon: AlertCircle,  color: 'text-red-600',   bg: 'bg-red-50',   border: 'border-red-200'   },
}

export default function ConsumerHome({ user, pendingInvoice, todayDelivery, connection }: Props) {
  const firstName = user?.name.split(' ')[0] ?? 'there'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const deliveryConfig = todayDelivery
    ? DELIVERY_STATUS_CONFIG[todayDelivery.status as keyof typeof DELIVERY_STATUS_CONFIG] ?? DELIVERY_STATUS_CONFIG.scheduled
    : null

  return (
    <div className="space-y-4">
      {/* Greeting */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-gray-500 text-sm">{greeting},</p>
        <h1 className="text-xl font-semibold text-gray-900">{firstName} 👋</h1>
        {user?.zone && (
          <p className="text-xs text-gray-400 mt-0.5">
            {user.zone.name} · <span className="font-mono">{user.unique_id}</span>
          </p>
        )}
      </motion.div>

      {/* Current bill — hero card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.06 }}
      >
        {pendingInvoice ? (
          <div className={cn(
            'rounded-2xl p-5 text-white relative overflow-hidden',
            pendingInvoice.status === 'overdue'
              ? 'bg-gradient-to-br from-red-700 to-red-900'
              : 'bg-gradient-to-br from-forest-800 to-forest-950'
          )}>
            {/* Background texture */}
            <div className="absolute inset-0 opacity-10" style={{
              backgroundImage: 'radial-gradient(circle at 20% 80%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }} />

            <div className="relative">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-xs text-white/60 uppercase tracking-wide font-medium">Current Bill</p>
                  <p className="text-xs text-white/50 font-mono mt-0.5">{pendingInvoice.unique_id}</p>
                </div>
                {pendingInvoice.status === 'overdue' && (
                  <span className="text-xs font-semibold bg-red-500/30 border border-red-400/30 text-red-100 px-2 py-1 rounded-full">
                    Overdue
                  </span>
                )}
              </div>

              <p className="text-4xl font-bold tracking-tight mb-1">
                {formatCurrency(pendingInvoice.total_amount)}
              </p>
              <p className="text-sm text-white/60">
                Due {formatDate(pendingInvoice.due_date)}
              </p>

              <Link
                href="/consumer/bills"
                className="mt-5 flex items-center justify-center gap-2 w-full py-3 bg-white/15 hover:bg-white/25 backdrop-blur border border-white/20 rounded-xl text-sm font-semibold text-white transition-all"
              >
                <IndianRupee size={15} />
                Pay Now
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl p-5 bg-gradient-to-br from-forest-800 to-forest-950 text-white">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle size={20} className="text-green-400" />
              <p className="font-semibold">No pending bills</p>
            </div>
            <p className="text-sm text-white/60">Your account is up to date.</p>
          </div>
        )}
      </motion.div>

      {/* Today's delivery */}
      {todayDelivery && deliveryConfig && (
        <motion.div
          className={cn('card p-4 border', deliveryConfig.border)}
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        >
          <div className="flex items-center gap-3">
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', deliveryConfig.bg)}>
              {(() => { const Icon = deliveryConfig.icon; return <Icon size={18} className={deliveryConfig.color} /> })()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-800">Today's Delivery</p>
              <p className={cn('text-xs font-medium', deliveryConfig.color)}>{deliveryConfig.label}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-sm font-semibold text-gray-800">{todayDelivery.quantity_m3} m³</p>
              <p className="text-xs text-gray-400 font-mono">{todayDelivery.unique_id}</p>
            </div>
          </div>

          {/* Delivery progress bar */}
          {(todayDelivery.status === 'scheduled' || todayDelivery.status === 'in_transit') && (
            <div className="mt-3 flex items-center gap-2">
              {(['scheduled', 'in_transit', 'completed'] as const).map((s, i) => (
                <div key={s} className="flex-1 flex flex-col items-center gap-1">
                  <div className={cn(
                    'w-full h-1.5 rounded-full',
                    i <= (['scheduled', 'in_transit', 'completed'].indexOf(todayDelivery.status))
                      ? 'bg-forest-600' : 'bg-surface-300'
                  )} />
                  <span className="text-[9px] text-gray-400 capitalize">{s.replace('_', ' ')}</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Connection info */}
      {connection && (
        <motion.div
          className="card p-4"
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}
        >
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">My Connection</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2">
              <Zap size={13} className="text-amber-500" />
              <div>
                <p className="text-xs text-gray-400">Meter ID</p>
                <p className="text-sm font-mono font-medium text-gray-800">{connection.meter_id}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Droplets size={13} className="text-blue-500" />
              <div>
                <p className="text-xs text-gray-400">Rate</p>
                <p className="text-sm font-medium text-gray-800">
                  ₹{connection.rate_plan?.price_per_m3 ?? '—'}/m³
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Quick actions */}
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
      >
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Quick Actions</p>
        <div className="grid grid-cols-2 gap-3">
          {[
            { href: '/consumer/bills',    icon: FileText,      label: 'View Bills',       color: 'bg-blue-50 text-blue-700 border-blue-100'   },
            { href: '/consumer/delivery', icon: Truck,         label: 'Track Delivery',   color: 'bg-orange-50 text-orange-700 border-orange-100' },
            { href: '/consumer/support',  icon: MessageSquare, label: 'Raise Complaint',  color: 'bg-red-50 text-red-700 border-red-100'       },
            { href: '/consumer/notices',  icon: AlertCircle,   label: 'Announcements',    color: 'bg-purple-50 text-purple-700 border-purple-100' },
          ].map(action => {
            const Icon = action.icon
            return (
              <Link
                key={action.href}
                href={action.href}
                className={cn(
                  'flex items-center justify-between px-4 py-3.5 rounded-xl border font-medium text-sm transition-all hover:shadow-card-hover active:scale-[0.98]',
                  action.color
                )}
              >
                <div className="flex items-center gap-2">
                  <Icon size={15} />
                  {action.label}
                </div>
                <ChevronRight size={14} className="opacity-50" />
              </Link>
            )
          })}
        </div>
      </motion.div>
    </div>
  )
}
