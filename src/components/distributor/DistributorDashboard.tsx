'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Package, AlertTriangle, MessageSquare,
  CheckCircle, Clock, Navigation, Camera, Loader2,
} from 'lucide-react'
import { cn, formatGas } from '@/lib/utils'
import StatusBadge from '@/components/shared/StatusBadge'

interface Delivery {
  id: string
  unique_id: string
  quantity_m3: number
  status: string
  scheduled_at: string
  consumer?: { name: string; phone: string } | null
}

interface Inventory {
  gas_available_m3: number
  last_replenished_at: string | null
}

interface Props {
  deliveries: Delivery[]
  inventory: Inventory | null
  openComplaints: number
}

export default function DistributorDashboard({ deliveries, inventory, openComplaints }: Props) {
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [localDeliveries, setLocalDeliveries] = useState(deliveries)

  const completed  = localDeliveries.filter(d => d.status === 'completed').length
  const pending    = localDeliveries.filter(d => d.status === 'scheduled' || d.status === 'in_transit').length
  const gasLow     = (inventory?.gas_available_m3 ?? 0) < 100
  const totalToDeliver = localDeliveries.reduce((s, d) => s + d.quantity_m3, 0)

  async function markDelivered(id: string) {
    setUpdatingId(id)
    const res = await fetch(`/api/deliveries/${id}/complete`, { method: 'PATCH' })
    if (res.ok) {
      setLocalDeliveries(prev =>
        prev.map(d => d.id === id ? { ...d, status: 'completed', completed_at: new Date().toISOString() } : d)
      )
    }
    setUpdatingId(null)
  }

  return (
    <div className="space-y-5">
      {/* Date + greeting */}
      <div>
        <p className="text-xs text-gray-400">
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <h1 className="text-lg font-semibold text-gray-900 mt-0.5">Today's Run Sheet</h1>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-3">
        <SummaryCard
          value={`${completed}/${localDeliveries.length}`}
          label="Delivered"
          color="text-green-700"
          bg="bg-green-50 border-green-100"
        />
        <SummaryCard
          value={formatGas(inventory?.gas_available_m3 ?? 0)}
          label="In Stock"
          color={gasLow ? 'text-red-700' : 'text-gray-700'}
          bg={gasLow ? 'bg-red-50 border-red-100' : 'bg-surface-100 border-surface-200'}
          alert={gasLow}
        />
        <SummaryCard
          value={String(openComplaints)}
          label="Complaints"
          color={openComplaints > 0 ? 'text-amber-700' : 'text-gray-700'}
          bg={openComplaints > 0 ? 'bg-amber-50 border-amber-100' : 'bg-surface-100 border-surface-200'}
        />
      </div>

      {/* Gas low warning */}
      {gasLow && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
          <AlertTriangle size={14} className="text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-700">
            Gas stock critically low ({formatGas(inventory?.gas_available_m3 ?? 0)}). Contact admin for replenishment.
          </p>
        </div>
      )}

      {/* Progress bar */}
      {localDeliveries.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-gray-500">{completed} of {localDeliveries.length} deliveries done</span>
            <span className="text-xs font-medium text-gray-700">{Math.round((completed / localDeliveries.length) * 100)}%</span>
          </div>
          <div className="h-2 bg-surface-300 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-forest-600 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${(completed / localDeliveries.length) * 100}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          </div>
        </div>
      )}

      {/* Delivery list */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-700">Deliveries</h2>

        {localDeliveries.length === 0 ? (
          <div className="card p-10 text-center">
            <CheckCircle size={28} className="mx-auto text-green-400 mb-2" />
            <p className="text-sm font-medium text-gray-600">No deliveries scheduled today</p>
          </div>
        ) : (
          localDeliveries.map((delivery, i) => {
            const isDone = delivery.status === 'completed'
            return (
              <motion.div
                key={delivery.id}
                className={cn(
                  'card p-4 transition-all duration-200',
                  isDone && 'opacity-60'
                )}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: isDone ? 0.6 : 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    {/* Stop number */}
                    <div className={cn(
                      'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0',
                      isDone ? 'bg-green-100 text-green-700' : 'bg-surface-200 text-gray-600'
                    )}>
                      {isDone ? <CheckCircle size={14} /> : i + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-sm text-gray-800">{delivery.consumer?.name}</p>
                        <StatusBadge status={delivery.status} />
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{delivery.consumer?.phone}</p>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="text-xs font-medium text-forest-700 bg-forest-50 border border-forest-100 px-2 py-0.5 rounded">
                          {delivery.quantity_m3} m³
                        </span>
                        <span className="text-xs text-gray-400 font-mono">{delivery.unique_id}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  {!isDone && (
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button className="w-8 h-8 rounded-lg bg-surface-100 flex items-center justify-center text-gray-500 hover:bg-surface-200">
                        <Navigation size={14} />
                      </button>
                      <button className="w-8 h-8 rounded-lg bg-surface-100 flex items-center justify-center text-gray-500 hover:bg-surface-200">
                        <Camera size={14} />
                      </button>
                      <button
                        className="flex items-center gap-1.5 px-3 h-8 bg-forest-900 text-white text-xs font-medium rounded-lg hover:bg-forest-800 disabled:opacity-60 transition-colors"
                        onClick={() => markDelivered(delivery.id)}
                        disabled={updatingId === delivery.id}
                      >
                        {updatingId === delivery.id
                          ? <Loader2 size={12} className="animate-spin" />
                          : <CheckCircle size={12} />
                        }
                        Done
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })
        )}
      </div>
    </div>
  )
}

function SummaryCard({ value, label, color, bg, alert }: {
  value: string; label: string; color: string; bg: string; alert?: boolean
}) {
  return (
    <div className={cn('rounded-xl border p-3 text-center', bg)}>
      <p className={cn('text-lg font-bold tabular-nums', color)}>{value}</p>
      <p className="text-[10px] text-gray-500 mt-0.5">{label}</p>
      {alert && <span className="text-[9px] text-red-500 font-medium">LOW</span>}
    </div>
  )
}
