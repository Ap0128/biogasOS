'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Factory, X, Loader2, Check, ChevronDown, Zap } from 'lucide-react'
import { cn, formatDate } from '@/lib/utils'
import StatusBadge from '@/components/shared/StatusBadge'

interface Plant {
  id: string; unique_id: string; name: string
  capacity_m3: number; status: string; created_at: string; address: string | null
  zone?: { id: string; name: string } | null
  producer?: { id: string; name: string; unique_id: string } | null
}
interface Zone     { id: string; name: string }
interface Producer { id: string; name: string; unique_id: string }

const STATUS_OPTS = ['active', 'maintenance', 'offline']

export default function PlantsClient({ initialPlants, zones, producers }: { initialPlants: Plant[]; zones: Zone[]; producers: Producer[] }) {
  const [plants,    setPlants]    = useState(initialPlants)
  const [showModal, setShowModal] = useState(false)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')
  const [form, setForm] = useState({ name: '', zone_id: '', producer_id: '', capacity_m3: '', address: '' })

  function openCreate() { setForm({ name: '', zone_id: '', producer_id: '', capacity_m3: '', address: '' }); setError(''); setShowModal(true) }

  async function handleSave() {
    if (!form.name || !form.zone_id || !form.producer_id || !form.capacity_m3) { setError('All required fields must be filled'); return }
    setLoading(true); setError('')
    const res = await fetch('/api/plants', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, capacity_m3: parseFloat(form.capacity_m3) }),
    })
    setLoading(false)
    if (!res.ok) { const e = await res.json(); setError(e.message || 'Failed'); return }
    const { plant } = await res.json()
    const zone     = zones.find(z => z.id === form.zone_id)
    const producer = producers.find(p => p.id === form.producer_id)
    setPlants(prev => [{ ...plant, zone, producer }, ...prev])
    setShowModal(false)
  }

  const active      = plants.filter(p => p.status === 'active').length
  const maintenance = plants.filter(p => p.status === 'maintenance').length
  const offline     = plants.filter(p => p.status === 'offline').length

  return (
    <div className="space-y-5">
      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Active',      value: active,      color: 'text-green-700', bg: 'bg-green-50 border-green-200' },
          { label: 'Maintenance', value: maintenance,  color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
          { label: 'Offline',     value: offline,      color: 'text-red-700',   bg: 'bg-red-50 border-red-200'   },
        ].map(s => (
          <div key={s.label} className={cn('rounded-lg border px-4 py-3', s.bg)}>
            <p className={cn('text-2xl font-bold tabular-nums', s.color)}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <button className="inline-flex items-center gap-2 px-4 py-2 bg-forest-900 text-white text-sm font-medium rounded-md hover:bg-forest-800" onClick={openCreate}>
          <Plus size={14} /> Register plant
        </button>
      </div>

      {plants.length === 0 ? (
        <div className="bg-white rounded-lg border border-surface-300 p-16 text-center">
          <Factory size={28} className="mx-auto text-gray-300 mb-3" />
          <p className="text-sm font-medium text-gray-600">No plants registered</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-surface-300 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-50 border-b border-surface-200">
                  {['Plant', 'ID', 'Zone', 'Producer', 'Capacity', 'Status', 'Registered'].map(h => (
                    <th key={h} className="text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500 px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {plants.map(plant => (
                  <tr key={plant.id} className="border-t border-surface-100 hover:bg-surface-50/60">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-forest-50 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Factory size={13} className="text-forest-700" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-800">{plant.name}</p>
                          {plant.address && <p className="text-xs text-gray-400 truncate max-w-[160px]">{plant.address}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs text-forest-800 bg-forest-50 border border-forest-100 px-2 py-0.5 rounded">{plant.unique_id}</span>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-gray-600">{plant.zone?.name ?? '—'}</td>
                    <td className="px-4 py-3.5 text-sm text-gray-600">{plant.producer?.name ?? '—'}</td>
                    <td className="px-4 py-3.5 text-sm text-gray-600 tabular-nums">
                      <div className="flex items-center gap-1">
                        <Zap size={11} className="text-amber-500" />
                        {plant.capacity_m3.toLocaleString()} m³
                      </div>
                    </td>
                    <td className="px-4 py-3.5"><StatusBadge status={plant.status} /></td>
                    <td className="px-4 py-3.5 text-xs text-gray-400">{formatDate(plant.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={e => { if (e.target === e.currentTarget) setShowModal(false) }}>
            <motion.div className="bg-white rounded-xl w-full max-w-md shadow-xl"
              initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}>
              <div className="flex items-center justify-between px-5 py-4 border-b border-surface-200">
                <h2 className="font-semibold text-gray-800">Register New Plant</h2>
                <button className="w-7 h-7 rounded flex items-center justify-center text-gray-400 hover:bg-surface-200" onClick={() => setShowModal(false)}><X size={14} /></button>
              </div>
              <div className="p-5 space-y-4">
                {[
                  { label: 'Plant Name', key: 'name', type: 'text', placeholder: 'e.g. Kolhapur Plant 1', required: true },
                  { label: 'Capacity (m³/day)', key: 'capacity_m3', type: 'number', placeholder: 'e.g. 500', required: true },
                  { label: 'Address', key: 'address', type: 'text', placeholder: 'Plant location address', required: false },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">{f.label} {f.required && <span className="text-red-500">*</span>}</label>
                    <input type={f.type} className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
                      placeholder={f.placeholder}
                      value={form[f.key as keyof typeof form]}
                      onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
                  </div>
                ))}
                {[
                  { label: 'Zone', key: 'zone_id', options: zones.map(z => ({ value: z.id, label: z.name })), required: true },
                  { label: 'Producer', key: 'producer_id', options: producers.map(p => ({ value: p.id, label: `${p.name} (${p.unique_id})` })), required: true },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">{f.label} {f.required && <span className="text-red-500">*</span>}</label>
                    <select className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500"
                      value={form[f.key as keyof typeof form]}
                      onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}>
                      <option value="">Select {f.label.toLowerCase()}</option>
                      {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                ))}
                {error && <p className="text-xs text-red-500">{error}</p>}
              </div>
              <div className="flex gap-2 px-5 py-4 border-t border-surface-200">
                <button className="flex-1 px-4 py-2 border border-surface-300 rounded-md text-sm font-medium text-gray-700 hover:bg-surface-100" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-forest-900 text-white text-sm font-medium rounded-md disabled:opacity-50"
                  onClick={handleSave} disabled={loading}>
                  {loading ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                  {loading ? 'Registering…' : 'Register Plant'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}