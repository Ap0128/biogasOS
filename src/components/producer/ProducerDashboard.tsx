'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Factory, Flame, TrendingUp, TrendingDown, Wrench,
  Plus, AlertTriangle, Check, Loader2, ChevronDown,
} from 'lucide-react'
import { cn, formatGas, formatDate } from '@/lib/utils'
import Link from 'next/link'

interface Plant { id: string; unique_id: string; name: string; capacity_m3: number; status: string }
interface ProductionLog { id: string; plant_id: string; date: string; gas_produced_m3: number; efficiency_pct: number; feedstock_kg: number }
interface MaintenanceLog { id: string; plant_id: string; type: string; scheduled_at: string; notes: string | null }

interface Props {
  plants: Plant[]
  recentLogs: ProductionLog[]
  upcomingMaintenance: MaintenanceLog[]
}

export default function ProducerDashboard({ plants, recentLogs, upcomingMaintenance }: Props) {
  const [selectedPlant, setSelectedPlant] = useState(plants[0]?.id ?? '')
  const [showLogForm, setShowLogForm] = useState(false)
  const [form, setForm] = useState({ feedstock_kg: '', gas_produced_m3: '', temperature_c: '', pressure_kpa: '', notes: '' })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  // Stats for selected plant
  const plantLogs = recentLogs.filter(l => l.plant_id === selectedPlant)
  const todayLog = plantLogs.find(l => l.date === new Date().toISOString().split('T')[0])
  const avgGas7d = plantLogs.length > 0
    ? plantLogs.reduce((s, l) => s + l.gas_produced_m3, 0) / plantLogs.length
    : 0
  const latestEfficiency = plantLogs[0]?.efficiency_pct ?? 0
  const trend = plantLogs.length >= 2
    ? ((plantLogs[0].gas_produced_m3 - plantLogs[1].gas_produced_m3) / plantLogs[1].gas_produced_m3) * 100
    : 0

  async function submitLog() {
    if (!form.feedstock_kg || !form.gas_produced_m3) return
    setSubmitting(true)
    await fetch('/api/production/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, plant_id: selectedPlant, date: new Date().toISOString().split('T')[0] }),
    })
    setSubmitting(false)
    setSubmitted(true)
    setShowLogForm(false)
    setTimeout(() => setSubmitted(false), 3000)
  }

  const currentPlant = plants.find(p => p.id === selectedPlant)

  return (
    <div className="space-y-6 max-w-[1200px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Plant Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">{formatDate(new Date().toISOString())} — Daily overview</p>
        </div>

        {/* Plant selector */}
        {plants.length > 1 && (
          <div className="relative">
            <select
              className="input appearance-none pr-8 py-2 text-sm h-9"
              value={selectedPlant}
              onChange={e => setSelectedPlant(e.target.value)}
            >
              {plants.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        )}
      </div>

      {plants.length === 0 ? (
        <div className="card p-16 text-center">
          <Factory size={32} className="mx-auto text-gray-300 mb-3" />
          <h3 className="font-medium text-gray-700">No plants registered</h3>
          <p className="text-sm text-gray-400 mt-1">Contact your admin to register a plant.</p>
        </div>
      ) : (
        <>
          {/* Plant health cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                label: 'Gas Today',
                value: todayLog ? formatGas(todayLog.gas_produced_m3) : '—',
                sub: todayLog ? 'Logged' : 'Not yet logged',
                icon: Flame,
                iconBg: 'bg-orange-50', iconColor: 'text-orange-600',
                alert: !todayLog,
              },
              {
                label: '7-Day Average',
                value: formatGas(avgGas7d),
                sub: `${plantLogs.length} days logged`,
                icon: TrendingUp,
                iconBg: 'bg-blue-50', iconColor: 'text-blue-600',
              },
              {
                label: 'Efficiency',
                value: `${latestEfficiency.toFixed(1)}%`,
                sub: trend > 0 ? `↑ ${trend.toFixed(1)}% vs yesterday` : trend < 0 ? `↓ ${Math.abs(trend).toFixed(1)}% vs yesterday` : 'No change',
                icon: trend >= 0 ? TrendingUp : TrendingDown,
                iconBg: latestEfficiency > 70 ? 'bg-green-50' : 'bg-amber-50',
                iconColor: latestEfficiency > 70 ? 'text-green-600' : 'text-amber-600',
              },
              {
                label: 'Plant Status',
                value: currentPlant?.status === 'active' ? 'Active' : currentPlant?.status ?? '—',
                sub: currentPlant?.unique_id,
                icon: Factory,
                iconBg: currentPlant?.status === 'active' ? 'bg-forest-50' : 'bg-amber-50',
                iconColor: currentPlant?.status === 'active' ? 'text-forest-700' : 'text-amber-600',
              },
            ].map((card, i) => {
              const Icon = card.icon
              return (
                <motion.div
                  key={card.label}
                  className={cn('card p-4', card.alert && 'border-l-2 border-l-amber-400')}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <p className="stat-label">{card.label}</p>
                    <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', card.iconBg)}>
                      <Icon size={15} className={card.iconColor} />
                    </div>
                  </div>
                  <p className="stat-value">{card.value}</p>
                  <p className="text-xs text-gray-400 mt-1">{card.sub}</p>
                </motion.div>
              )
            })}
          </div>

          {/* Today's log entry */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-gray-800">Daily Production Log</h2>
                <p className="text-xs text-gray-400 mt-0.5">Log today's feedstock input and gas output</p>
              </div>
              {todayLog ? (
                <div className="flex items-center gap-1.5 text-xs text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-md">
                  <Check size={12} /> Logged today
                </div>
              ) : (
                <button
                  className="btn-primary text-xs py-2"
                  onClick={() => setShowLogForm(!showLogForm)}
                >
                  <Plus size={13} /> Log Today
                </button>
              )}
            </div>

            {!todayLog && !showLogForm && (
              <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <AlertTriangle size={13} className="text-amber-600 flex-shrink-0" />
                <p className="text-xs text-amber-700">Today's production has not been logged yet.</p>
              </div>
            )}

            {submitted && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                <Check size={13} className="text-green-600" />
                <p className="text-xs text-green-700">Production log submitted successfully.</p>
              </div>
            )}

            {showLogForm && (
              <motion.div
                initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t border-surface-200"
              >
                <div>
                  <label className="label">Feedstock (kg) <span className="text-red-500">*</span></label>
                  <input className="input" type="number" min="0" placeholder="e.g. 500"
                    value={form.feedstock_kg} onChange={e => setForm(f => ({ ...f, feedstock_kg: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Gas Produced (m³) <span className="text-red-500">*</span></label>
                  <input className="input" type="number" min="0" step="0.1" placeholder="e.g. 180"
                    value={form.gas_produced_m3} onChange={e => setForm(f => ({ ...f, gas_produced_m3: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Temperature (°C)</label>
                  <input className="input" type="number" placeholder="e.g. 35"
                    value={form.temperature_c} onChange={e => setForm(f => ({ ...f, temperature_c: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Pressure (kPa)</label>
                  <input className="input" type="number" placeholder="e.g. 101"
                    value={form.pressure_kpa} onChange={e => setForm(f => ({ ...f, pressure_kpa: e.target.value }))} />
                </div>
                <div className="col-span-2 md:col-span-2">
                  <label className="label">Notes</label>
                  <input className="input" placeholder="Optional notes about today's run"
                    value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                </div>

                {/* Efficiency preview */}
                {form.feedstock_kg && form.gas_produced_m3 && (
                  <div className="col-span-2 md:col-span-3 bg-forest-50 border border-forest-100 rounded-lg p-3 flex items-center gap-3">
                    <Flame size={14} className="text-forest-700" />
                    <span className="text-sm text-forest-800">
                      Estimated efficiency: <strong>
                        {((parseFloat(form.gas_produced_m3) / (parseFloat(form.feedstock_kg) * 0.4)) * 100).toFixed(1)}%
                      </strong>
                    </span>
                  </div>
                )}

                <div className="col-span-2 md:col-span-3 flex gap-2">
                  <button className="btn-secondary" onClick={() => setShowLogForm(false)}>Cancel</button>
                  <button
                    className="btn-primary"
                    onClick={submitLog}
                    disabled={submitting || !form.feedstock_kg || !form.gas_produced_m3}
                  >
                    {submitting ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                    {submitting ? 'Saving…' : 'Submit Log'}
                  </button>
                </div>
              </motion.div>
            )}

            {/* Recent logs */}
            {plantLogs.length > 0 && (
              <div className="mt-4 pt-4 border-t border-surface-200">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Recent entries</p>
                <div className="space-y-2">
                  {plantLogs.slice(0, 5).map(log => (
                    <div key={log.id} className="flex items-center gap-4 text-sm">
                      <span className="text-gray-400 w-20 text-xs">{formatDate(log.date)}</span>
                      <span className="font-medium text-gray-700">{formatGas(log.gas_produced_m3)}</span>
                      <span className="text-gray-400">{log.feedstock_kg} kg feedstock</span>
                      <span className={cn(
                        'ml-auto text-xs font-medium',
                        log.efficiency_pct > 70 ? 'text-green-600' : 'text-amber-600'
                      )}>
                        {log.efficiency_pct?.toFixed(1)}% eff.
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Upcoming maintenance */}
          {upcomingMaintenance.length > 0 && (
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-gray-800">Upcoming Maintenance</h2>
                <Link href="/producer/maintenance" className="text-xs text-forest-700 font-medium hover:underline">View all</Link>
              </div>
              <div className="space-y-2">
                {upcomingMaintenance.map(m => (
                  <div key={m.id} className="flex items-center gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <Wrench size={14} className="text-amber-600 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 capitalize">{m.type} check</p>
                      {m.notes && <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{m.notes}</p>}
                    </div>
                    <p className="text-xs text-amber-700 whitespace-nowrap font-medium">
                      {formatDate(m.scheduled_at)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
