'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, MapPin, Users, Factory, Truck,
  MoreHorizontal, Pencil, X, Loader2, Check,
} from 'lucide-react'
import { cn, formatDate } from '@/lib/utils'
import StatusBadge from '@/components/shared/StatusBadge'

interface Zone {
  id: string; name: string; status: string
  distributor_count: number; consumer_count: number; plant_count: number
  created_at: string
}

export default function ZonesClient({ initialZones }: { initialZones: Zone[] }) {
  const [zones,     setZones]     = useState(initialZones)
  const [showModal, setShowModal] = useState(false)
  const [editZone,  setEditZone]  = useState<Zone | null>(null)
  const [name,      setName]      = useState('')
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')
  const [menuId,    setMenuId]    = useState<string | null>(null)

  function openCreate() { setEditZone(null); setName(''); setError(''); setShowModal(true) }
  function openEdit(z: Zone) { setEditZone(z); setName(z.name); setError(''); setShowModal(true) }

  async function handleSave() {
    if (!name.trim()) { setError('Zone name is required'); return }
    setLoading(true); setError('')
    const url    = editZone ? `/api/zones/${editZone.id}` : '/api/zones'
    const method = editZone ? 'PATCH' : 'POST'
    const res    = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim() }) })
    setLoading(false)
    if (!res.ok) { const e = await res.json(); setError(e.message || 'Failed'); return }
    const { zone } = await res.json()
    if (editZone) {
      setZones(prev => prev.map(z => z.id === editZone.id ? { ...z, ...zone } : z))
    } else {
      setZones(prev => [{ ...zone, distributor_count: 0, consumer_count: 0, plant_count: 0 }, ...prev])
    }
    setShowModal(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{zones.length} zone{zones.length !== 1 ? 's' : ''} configured</p>
        <button className="inline-flex items-center gap-2 px-4 py-2 bg-forest-900 text-white text-sm font-medium rounded-md hover:bg-forest-800 transition-colors" onClick={openCreate}>
          <Plus size={14} /> Create zone
        </button>
      </div>

      {zones.length === 0 ? (
        <div className="bg-white rounded-lg border border-surface-300 p-16 text-center">
          <MapPin size={28} className="mx-auto text-gray-300 mb-3" />
          <p className="text-sm font-medium text-gray-600">No zones yet</p>
          <p className="text-xs text-gray-400 mt-1">Create your first operational zone to get started.</p>
          <button className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-forest-900 text-white text-sm font-medium rounded-md hover:bg-forest-800" onClick={openCreate}>
            <Plus size={13} /> Create first zone
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {zones.map((zone, i) => (
            <motion.div key={zone.id} className="bg-white rounded-lg border border-surface-300 p-5 relative group"
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-forest-50 border border-forest-100 rounded-lg flex items-center justify-center">
                    <MapPin size={15} className="text-forest-700" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{zone.name}</p>
                    <StatusBadge status={zone.status} />
                  </div>
                </div>
                <div className="relative">
                  <button
                    className="w-7 h-7 rounded flex items-center justify-center text-gray-300 hover:text-gray-600 hover:bg-surface-200 opacity-0 group-hover:opacity-100 transition-all"
                    onClick={() => setMenuId(menuId === zone.id ? null : zone.id)}>
                    <MoreHorizontal size={14} />
                  </button>
                  <AnimatePresence>
                    {menuId === zone.id && (
                      <motion.div className="absolute right-0 top-full mt-1 w-32 bg-white border border-surface-300 rounded-lg shadow-card-hover z-10 overflow-hidden"
                        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                        <button className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-surface-50 w-full"
                          onClick={() => { openEdit(zone); setMenuId(null) }}>
                          <Pencil size={12} /> Edit zone
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { Icon: Factory, value: zone.plant_count,       label: 'Plants'  },
                  { Icon: Truck,   value: zone.distributor_count, label: 'Dist.'   },
                  { Icon: Users,   value: zone.consumer_count,    label: 'Consmt.' },
                ].map(({ Icon, value, label }) => (
                  <div key={label} className="bg-surface-50 rounded-lg px-2 py-2 text-center">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <Icon size={10} className="text-gray-400" />
                      <span className="text-sm font-semibold text-gray-700 tabular-nums">{value}</span>
                    </div>
                    <p className="text-[10px] text-gray-400">{label}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-3">Created {formatDate(zone.created_at)}</p>
            </motion.div>
          ))}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={e => { if (e.target === e.currentTarget) setShowModal(false) }}>
            <motion.div className="bg-white rounded-xl w-full max-w-md shadow-xl"
              initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }} transition={{ duration: 0.16 }}>
              <div className="flex items-center justify-between px-5 py-4 border-b border-surface-200">
                <h2 className="font-semibold text-gray-800">{editZone ? 'Edit Zone' : 'Create New Zone'}</h2>
                <button className="w-7 h-7 rounded flex items-center justify-center text-gray-400 hover:bg-surface-200"
                  onClick={() => setShowModal(false)}>
                  <X size={14} />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Zone Name <span className="text-red-500">*</span></label>
                  <input className="w-full px-3 py-2.5 rounded-md border border-surface-300 bg-white text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
                    placeholder="e.g. Kolhapur North" value={name}
                    onChange={e => setName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSave()} autoFocus />
                  {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-surface-200">
                <button className="px-4 py-2 rounded-md border border-surface-300 text-sm font-medium text-gray-700 hover:bg-surface-100" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="inline-flex items-center gap-2 px-4 py-2 bg-forest-900 text-white text-sm font-medium rounded-md hover:bg-forest-800 disabled:opacity-50"
                  onClick={handleSave} disabled={loading}>
                  {loading ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                  {loading ? 'Saving…' : editZone ? 'Update' : 'Create Zone'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}