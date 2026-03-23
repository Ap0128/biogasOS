'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Bell, Globe, MapPin, X, Loader2, Check, Trash2 } from 'lucide-react'
import { cn, formatDateTime, timeAgo } from '@/lib/utils'

interface Announcement {
  id: string; title: string; body: string; language: string
  zone_id: string | null; published_at: string; expires_at: string | null; created_at: string
  zone?: { id: string; name: string } | null
  creator?: { name: string } | null
}
interface Zone { id: string; name: string }

export default function AnnouncementsClient({ initialAnnouncements, zones }: { initialAnnouncements: Announcement[]; zones: Zone[] }) {
  const [items,     setItems]     = useState(initialAnnouncements)
  const [showModal, setShowModal] = useState(false)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')
  const [form, setForm] = useState({ title: '', body: '', zone_id: '', language: 'en', expires_at: '' })

  function openCreate() { setForm({ title: '', body: '', zone_id: '', language: 'en', expires_at: '' }); setError(''); setShowModal(true) }

  async function handleSave() {
    if (!form.title.trim() || !form.body.trim()) { setError('Title and body are required'); return }
    setLoading(true); setError('')
    const res = await fetch('/api/announcements', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, zone_id: form.zone_id || null, expires_at: form.expires_at || null }),
    })
    setLoading(false)
    if (!res.ok) { const e = await res.json(); setError(e.message || 'Failed'); return }
    const { announcement } = await res.json()
    const zone = zones.find(z => z.id === form.zone_id)
    setItems(prev => [{ ...announcement, zone: zone ?? null, creator: { name: 'You' } }, ...prev])
    setShowModal(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button className="inline-flex items-center gap-2 px-4 py-2 bg-forest-900 text-white text-sm font-medium rounded-md hover:bg-forest-800" onClick={openCreate}>
          <Plus size={14} /> New announcement
        </button>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-lg border border-surface-300 p-16 text-center">
          <Bell size={28} className="mx-auto text-gray-300 mb-3" />
          <p className="text-sm font-medium text-gray-600">No announcements yet</p>
          <p className="text-xs text-gray-400 mt-1">Broadcast a notice to all users or a specific zone.</p>
          <button className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-forest-900 text-white text-sm font-medium rounded-md" onClick={openCreate}>
            <Plus size={13} /> Create first announcement
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, i) => {
            const isGlobal  = !item.zone_id
            const isExpired = item.expires_at && new Date(item.expires_at) < new Date()

            return (
              <motion.div key={item.id} className={cn('bg-white rounded-lg border p-5', isExpired ? 'border-surface-300 opacity-60' : 'border-surface-300')}
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5', isGlobal ? 'bg-blue-50' : 'bg-forest-50')}>
                      {isGlobal ? <Globe size={14} className="text-blue-600" /> : <MapPin size={14} className="text-forest-700" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-gray-800">{item.title}</p>
                        <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full',
                          isGlobal ? 'bg-blue-50 text-blue-700' : 'bg-forest-50 text-forest-700')}>
                          {isGlobal ? 'All users' : item.zone?.name}
                        </span>
                        {isExpired && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-surface-200 text-gray-500">Expired</span>}
                      </div>
                      <p className="text-sm text-gray-600 mt-1.5 leading-relaxed">{item.body}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                        <span>By {item.creator?.name ?? 'Admin'}</span>
                        <span>·</span>
                        <span>{timeAgo(item.published_at)}</span>
                        {item.expires_at && <><span>·</span><span>Expires {formatDateTime(item.expires_at)}</span></>}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={e => { if (e.target === e.currentTarget) setShowModal(false) }}>
            <motion.div className="bg-white rounded-xl w-full max-w-lg shadow-xl"
              initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}>
              <div className="flex items-center justify-between px-5 py-4 border-b border-surface-200">
                <h2 className="font-semibold text-gray-800">New Announcement</h2>
                <button className="w-7 h-7 rounded flex items-center justify-center text-gray-400 hover:bg-surface-200" onClick={() => setShowModal(false)}><X size={14} /></button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Title <span className="text-red-500">*</span></label>
                  <input className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
                    placeholder="e.g. Scheduled maintenance on 25th March"
                    value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} autoFocus />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Body <span className="text-red-500">*</span></label>
                  <textarea className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100 resize-none"
                    rows={4} placeholder="Full announcement message…"
                    value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Audience</label>
                    <select className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500"
                      value={form.zone_id} onChange={e => setForm(f => ({ ...f, zone_id: e.target.value }))}>
                      <option value="">All users (system-wide)</option>
                      {zones.map(z => <option key={z.id} value={z.id}>{z.name} zone only</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Expires</label>
                    <input type="datetime-local" className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500"
                      value={form.expires_at} onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))} />
                  </div>
                </div>
                {error && <p className="text-xs text-red-500">{error}</p>}
              </div>
              <div className="flex gap-2 px-5 py-4 border-t border-surface-200">
                <button className="flex-1 px-4 py-2 border border-surface-300 rounded-md text-sm font-medium text-gray-700 hover:bg-surface-100" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-forest-900 text-white text-sm font-medium rounded-md disabled:opacity-50"
                  onClick={handleSave} disabled={loading}>
                  {loading ? <Loader2 size={13} className="animate-spin" /> : <Bell size={13} />}
                  {loading ? 'Publishing…' : 'Publish Announcement'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}