'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, MessageSquare, ChevronDown, X,
  Camera, Loader2, Check, AlertCircle,
} from 'lucide-react'
import { cn, timeAgo } from '@/lib/utils'
import StatusBadge from '@/components/shared/StatusBadge'

interface Complaint {
  id: string; unique_id: string; category: string; description: string
  status: string; priority: string; created_at: string; resolved_at: string | null; resolution_notes: string | null
}

const CATEGORIES = [
  { value: 'no_delivery',  label: 'No Delivery',          emoji: '🚚' },
  { value: 'low_pressure', label: 'Low Gas Pressure',     emoji: '💨' },
  { value: 'billing',      label: 'Billing Issue',        emoji: '💳' },
  { value: 'equipment',    label: 'Equipment Problem',    emoji: '🔧' },
  { value: 'other',        label: 'Other Issue',          emoji: '📋' },
]

export default function ConsumerSupport({
  initialComplaints,
  consumerId,
}: {
  initialComplaints: Complaint[]
  consumerId: string
}) {
  const [complaints, setComplaints] = useState(initialComplaints)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ category: '', description: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const openCount = complaints.filter(c => c.status === 'open' || c.status === 'in_progress').length

  async function handleSubmit() {
    if (!form.category || !form.description.trim()) {
      setError('Please select a category and describe the issue.')
      return
    }
    setSubmitting(true); setError('')
    const res = await fetch('/api/complaints', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (!res.ok) {
      const e = await res.json()
      setError(e.message || 'Failed to submit complaint')
      setSubmitting(false); return
    }
    const { complaint } = await res.json()
    setComplaints(prev => [complaint, ...prev])
    setShowForm(false)
    setForm({ category: '', description: '' })
    setSubmitting(false)
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      {openCount > 0 && (
        <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl">
          <AlertCircle size={14} className="text-amber-600 flex-shrink-0" />
          <p className="text-sm text-amber-700">
            You have <strong>{openCount}</strong> open complaint{openCount > 1 ? 's' : ''}. We're working on it.
          </p>
        </div>
      )}

      {/* New complaint button */}
      <button
        className="w-full flex items-center justify-center gap-2 py-3.5 border-2 border-dashed border-surface-400 rounded-xl text-sm font-medium text-gray-600 hover:border-forest-400 hover:text-forest-700 hover:bg-forest-50/50 transition-all"
        onClick={() => setShowForm(true)}
      >
        <Plus size={16} /> Raise New Complaint
      </button>

      {/* New complaint form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            className="card p-5 space-y-4"
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-800">New Complaint</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            </div>

            {/* Category picker */}
            <div>
              <label className="label">What's the issue? <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-1 gap-2">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat.value}
                    onClick={() => setForm(f => ({ ...f, category: cat.value }))}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 rounded-xl border text-left text-sm font-medium transition-all',
                      form.category === cat.value
                        ? 'border-forest-500 bg-forest-50 text-forest-800'
                        : 'border-surface-300 bg-white text-gray-700 hover:border-surface-400'
                    )}
                  >
                    <span className="text-lg">{cat.emoji}</span>
                    {cat.label}
                    {form.category === cat.value && (
                      <Check size={14} className="ml-auto text-forest-600" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="label">Describe the problem <span className="text-red-500">*</span></label>
              <textarea
                className="input resize-none"
                rows={4}
                placeholder="Please describe what happened in detail…"
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              />
            </div>

            {/* Photo upload (placeholder) */}
            <button className="w-full flex items-center justify-center gap-2 py-2.5 border border-surface-300 rounded-xl text-sm text-gray-500 hover:bg-surface-50 transition-colors">
              <Camera size={14} /> Attach photo (optional)
            </button>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle size={13} className="text-red-600" />
                <p className="text-xs text-red-700">{error}</p>
              </div>
            )}

            <div className="flex gap-2">
              <button className="btn-secondary flex-1" onClick={() => setShowForm(false)}>Cancel</button>
              <button
                className="btn-primary flex-1"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                {submitting ? 'Submitting…' : 'Submit Complaint'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Complaint history */}
      {complaints.length > 0 ? (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Your Complaints</p>
          {complaints.map((complaint, i) => {
            const catConfig = CATEGORIES.find(c => c.value === complaint.category)
            return (
              <motion.div
                key={complaint.id}
                className="card p-4"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{catConfig?.emoji ?? '📋'}</span>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{catConfig?.label ?? complaint.category}</p>
                      <p className="text-xs text-gray-400 font-mono">{complaint.unique_id}</p>
                    </div>
                  </div>
                  <StatusBadge status={complaint.status} />
                </div>

                <p className="text-sm text-gray-600 line-clamp-2">{complaint.description}</p>

                <div className="flex items-center justify-between mt-3 pt-2 border-t border-surface-100">
                  <p className="text-xs text-gray-400">{timeAgo(complaint.created_at)}</p>
                  {complaint.resolution_notes && (
                    <p className="text-xs text-green-600 font-medium">Resolved ✓</p>
                  )}
                </div>

                {complaint.resolution_notes && (
                  <div className="mt-2 p-2.5 bg-green-50 border border-green-100 rounded-lg">
                    <p className="text-xs text-green-800">{complaint.resolution_notes}</p>
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>
      ) : !showForm ? (
        <div className="card p-10 text-center">
          <MessageSquare size={24} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm text-gray-500">No complaints raised yet</p>
        </div>
      ) : null}
    </div>
  )
}
