'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Globe, MapPin, Pencil, X, Loader2, Check, Info, IndianRupee } from 'lucide-react'
import { cn, formatDate, formatCurrency } from '@/lib/utils'

interface Plan {
  id: string; name: string; zone_id: string | null
  price_per_m3: number; fixed_monthly_charge: number
  effective_from: string; is_active: boolean; created_at: string
  zone?: { id: string; name: string } | null
}
interface Zone { id: string; name: string }

export default function PricingClient({ initialPlans, zones }: { initialPlans: Plan[]; zones: Zone[] }) {
  const [plans,     setPlans]     = useState(initialPlans)
  const [showModal, setShowModal] = useState(false)
  const [editPlan,  setEditPlan]  = useState<Plan | null>(null)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')
  const [form, setForm] = useState({ name: '', zone_id: '', price_per_m3: '', fixed_monthly_charge: '', effective_from: new Date().toISOString().split('T')[0] })

  function openCreate() {
    setEditPlan(null)
    setForm({ name: '', zone_id: '', price_per_m3: '', fixed_monthly_charge: '', effective_from: new Date().toISOString().split('T')[0] })
    setError(''); setShowModal(true)
  }
  function openEdit(p: Plan) {
    setEditPlan(p)
    setForm({ name: p.name, zone_id: p.zone_id ?? '', price_per_m3: String(p.price_per_m3), fixed_monthly_charge: String(p.fixed_monthly_charge), effective_from: p.effective_from })
    setError(''); setShowModal(true)
  }

  async function handleSave() {
    if (!form.name || !form.price_per_m3) { setError('Name and rate are required'); return }
    setLoading(true); setError('')
    const url    = editPlan ? `/api/pricing/${editPlan.id}` : '/api/pricing'
    const method = editPlan ? 'PATCH' : 'POST'
    const res    = await fetch(url, {
      method, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, zone_id: form.zone_id || null, price_per_m3: parseFloat(form.price_per_m3), fixed_monthly_charge: parseFloat(form.fixed_monthly_charge || '0') }),
    })
    setLoading(false)
    if (!res.ok) { const e = await res.json(); setError(e.message || 'Failed'); return }
    const { plan } = await res.json()
    if (editPlan) setPlans(prev => prev.map(p => p.id === editPlan.id ? { ...p, ...plan } : p))
    else setPlans(prev => [plan, ...prev])
    setShowModal(false)
  }

  const active   = plans.filter(p => p.is_active)
  const inactive = plans.filter(p => !p.is_active)
  const preview  = form.price_per_m3
    ? (10 * parseFloat(form.price_per_m3 || '0') + parseFloat(form.fixed_monthly_charge || '0')).toFixed(2)
    : null

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{active.length} active plan{active.length !== 1 ? 's' : ''}</p>
        <button className="inline-flex items-center gap-2 px-4 py-2 bg-forest-900 text-white text-sm font-medium rounded-md hover:bg-forest-800" onClick={openCreate}>
          <Plus size={14} /> New plan
        </button>
      </div>

      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <Info size={14} className="text-blue-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-blue-700">Zone-specific plans override the global plan for consumers in that zone.</p>
      </div>

      {active.length === 0 ? (
        <div className="bg-white rounded-lg border border-surface-300 p-16 text-center">
          <IndianRupee size={28} className="mx-auto text-gray-300 mb-3" />
          <p className="text-sm font-medium text-gray-600">No pricing plans yet</p>
          <button className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-forest-900 text-white text-sm font-medium rounded-md" onClick={openCreate}>
            <Plus size={13} /> Create first plan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {active.map((plan, i) => (
            <motion.div key={plan.id} className="bg-white rounded-lg border border-surface-300 p-5 group"
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center', plan.zone_id ? 'bg-forest-50' : 'bg-blue-50')}>
                    {plan.zone_id ? <MapPin size={13} className="text-forest-700" /> : <Globe size={13} className="text-blue-600" />}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{plan.name}</p>
                    <p className="text-xs text-gray-400">{plan.zone ? plan.zone.name : 'Global'}</p>
                  </div>
                </div>
                <button onClick={() => openEdit(plan)}
                  className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded flex items-center justify-center text-gray-400 hover:bg-surface-200 transition-all">
                  <Pencil size={12} />
                </button>
              </div>
              <div className="mb-3">
                <div className="flex items-end gap-1">
                  <span className="text-2xl font-bold text-gray-900">₹{plan.price_per_m3}</span>
                  <span className="text-sm text-gray-400 pb-0.5">/ m³</span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">+ ₹{plan.fixed_monthly_charge} fixed / month</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-surface-100">
                <span className="text-xs text-gray-400">From {formatDate(plan.effective_from)}</span>
                <span className="text-xs px-2 py-0.5 rounded font-medium bg-green-50 text-green-700">Active</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {inactive.length > 0 && (
        <div className="opacity-50">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">Inactive / Historical</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {inactive.map(plan => (
              <div key={plan.id} className="bg-white rounded-lg border border-surface-300 p-4">
                <p className="text-sm font-medium text-gray-600">{plan.name}</p>
                <p className="text-lg font-bold text-gray-700 mt-1">₹{plan.price_per_m3}/m³</p>
              </div>
            ))}
          </div>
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
                <h2 className="font-semibold text-gray-800">{editPlan ? 'Edit Rate Plan' : 'Create Rate Plan'}</h2>
                <button className="w-7 h-7 rounded flex items-center justify-center text-gray-400 hover:bg-surface-200" onClick={() => setShowModal(false)}><X size={14} /></button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Plan Name <span className="text-red-500">*</span></label>
                  <input className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
                    placeholder="e.g. Standard Residential" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} autoFocus />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Zone <span className="text-gray-400 font-normal text-xs">(blank = global)</span></label>
                  <select className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500"
                    value={form.zone_id} onChange={e => setForm(f => ({ ...f, zone_id: e.target.value }))}>
                    <option value="">Global — all zones</option>
                    {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Rate / m³ (₹) <span className="text-red-500">*</span></label>
                    <input type="number" min="0" step="0.5"
                      className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500"
                      placeholder="45.00" value={form.price_per_m3} onChange={e => setForm(f => ({ ...f, price_per_m3: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Fixed Monthly (₹)</label>
                    <input type="number" min="0" step="10"
                      className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500"
                      placeholder="120.00" value={form.fixed_monthly_charge} onChange={e => setForm(f => ({ ...f, fixed_monthly_charge: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Effective From</label>
                  <input type="date"
                    className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500"
                    value={form.effective_from} onChange={e => setForm(f => ({ ...f, effective_from: e.target.value }))} />
                </div>
                {preview && (
                  <div className="bg-forest-50 border border-forest-100 rounded-lg p-3">
                    <p className="text-xs font-medium text-forest-800 mb-2">Preview — 10 m³ usage</p>
                    <div className="space-y-1 text-xs text-forest-700">
                      <div className="flex justify-between"><span>Gas (10 × ₹{form.price_per_m3})</span><span>₹{(10 * parseFloat(form.price_per_m3)).toFixed(2)}</span></div>
                      <div className="flex justify-between"><span>Fixed charge</span><span>₹{parseFloat(form.fixed_monthly_charge || '0').toFixed(2)}</span></div>
                      <div className="flex justify-between font-semibold text-forest-900 border-t border-forest-200 pt-1 mt-1"><span>Total</span><span>₹{preview}</span></div>
                    </div>
                  </div>
                )}
                {error && <p className="text-xs text-red-500">{error}</p>}
              </div>
              <div className="flex gap-2 px-5 py-4 border-t border-surface-200">
                <button className="flex-1 px-4 py-2 border border-surface-300 rounded-md text-sm font-medium text-gray-700 hover:bg-surface-100" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-forest-900 text-white text-sm font-medium rounded-md hover:bg-forest-800 disabled:opacity-50"
                  onClick={handleSave} disabled={loading}>
                  {loading ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                  {loading ? 'Saving…' : editPlan ? 'Update Plan' : 'Create Plan'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}