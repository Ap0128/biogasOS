'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  User, Mail, Phone, Shield, Key, Check,
  Loader2, AlertCircle, CircleDot, Info,
} from 'lucide-react'
import { cn, ROLE_META, formatDate } from '@/lib/utils'

interface Profile {
  id: string; name: string; email: string | null; phone: string | null
  unique_id: string; role: string; status: string; created_at: string
}

export default function SettingsClient({ profile }: { profile: Profile | null }) {
  const [name,     setName]     = useState(profile?.name     ?? '')
  const [email,    setEmail]    = useState(profile?.email    ?? '')
  const [saving,   setSaving]   = useState(false)
  const [saved,    setSaved]    = useState(false)
  const [error,    setError]    = useState('')

  // Password change
  const [currentPw,  setCurrentPw]  = useState('')
  const [newPw,      setNewPw]      = useState('')
  const [confirmPw,  setConfirmPw]  = useState('')
  const [pwSaving,   setPwSaving]   = useState(false)
  const [pwSaved,    setPwSaved]    = useState(false)
  const [pwError,    setPwError]    = useState('')

  async function handleSaveProfile() {
    if (!name.trim()) { setError('Name is required'); return }
    setSaving(true); setError(''); setSaved(false)
    try {
      const res = await fetch(`/api/users/${profile?.id}/profile`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ name: name.trim(), email: email.trim() || null }),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.message) }
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  async function handleChangePassword() {
    setPwError(''); setPwSaved(false)
    if (!newPw)              { setPwError('Enter a new password'); return }
    if (newPw.length < 6)   { setPwError('Password must be at least 6 characters'); return }
    if (newPw !== confirmPw) { setPwError('Passwords do not match'); return }
    setPwSaving(true)
    try {
      const res = await fetch('/api/auth/change-password', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.message) }
      setPwSaved(true)
      setCurrentPw(''); setNewPw(''); setConfirmPw('')
      setTimeout(() => setPwSaved(false), 4000)
    } catch (err: unknown) {
      setPwError(err instanceof Error ? err.message : 'Failed to change password')
    } finally {
      setPwSaving(false)
    }
  }

  const roleMeta = profile ? ROLE_META[profile.role as keyof typeof ROLE_META] : null

  return (
    <div className="space-y-5">

      {/* Account overview card */}
      <motion.div
        className="bg-white rounded-lg border border-surface-300 p-6"
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-4 mb-6">
          <div className={cn(
            'w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold flex-shrink-0',
            roleMeta?.bg ?? 'bg-surface-200',
            roleMeta?.color ?? 'text-gray-600'
          )}>
            {(profile?.name ?? 'A').charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-lg font-semibold text-gray-900">{profile?.name ?? 'Admin'}</p>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              {roleMeta && (
                <span className={cn('text-xs font-semibold px-2 py-0.5 rounded', roleMeta.bg, roleMeta.color, roleMeta.border, 'border')}>
                  {roleMeta.label}
                </span>
              )}
              <div className="flex items-center gap-1">
                <CircleDot size={10} className="text-green-500" />
                <span className="text-xs font-mono text-gray-400">{profile?.unique_id}</span>
              </div>
              <span className="text-xs text-gray-400">
                Member since {profile?.created_at ? formatDate(profile.created_at) : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* System info */}
        <div className="grid grid-cols-2 gap-3 p-4 bg-surface-50 rounded-lg border border-surface-200">
          {[
            { icon: Shield,   label: 'Role',      value: profile?.role    ?? '—' },
            { icon: CircleDot,label: 'Status',    value: profile?.status  ?? '—' },
            { icon: Key,      label: 'Unique ID', value: profile?.unique_id ?? '—', mono: true },
            { icon: Mail,     label: 'Account',   value: profile?.email ?? profile?.phone ?? '—' },
          ].map(({ icon: Icon, label, value, mono }) => (
            <div key={label} className="flex items-center gap-2">
              <Icon size={13} className="text-gray-400 flex-shrink-0" />
              <span className="text-xs text-gray-400 w-16 flex-shrink-0">{label}</span>
              <span className={cn('text-sm text-gray-700 capitalize truncate', mono && 'font-mono text-xs text-forest-800')}>{value}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Edit profile */}
      <motion.div
        className="bg-white rounded-lg border border-surface-300 p-6"
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
      >
        <h2 className="text-sm font-semibold text-gray-800 mb-5 flex items-center gap-2">
          <User size={15} className="text-gray-400" /> Profile Information
        </h2>
        <div className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
            <input
              className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
              placeholder="Your full name"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email Address</label>
            <input
              type="email"
              className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
              placeholder="your@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <AlertCircle size={13} className="flex-shrink-0" /> {error}
            </div>
          )}
          {saved && (
            <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
              <Check size={13} /> Profile saved successfully
            </div>
          )}

          <button
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-forest-900 text-white text-sm font-medium rounded-md hover:bg-forest-800 disabled:opacity-50 transition-colors"
            onClick={handleSaveProfile}
            disabled={saving}
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </motion.div>

      {/* Change password */}
      <motion.div
        className="bg-white rounded-lg border border-surface-300 p-6"
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
      >
        <h2 className="text-sm font-semibold text-gray-800 mb-5 flex items-center gap-2">
          <Key size={15} className="text-gray-400" /> Change Password
        </h2>

        <div className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Current Password</label>
            <input
              type="password"
              className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
              placeholder="••••••••"
              value={currentPw}
              onChange={e => setCurrentPw(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">New Password</label>
            <input
              type="password"
              className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
              placeholder="Minimum 6 characters"
              value={newPw}
              onChange={e => setNewPw(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm New Password</label>
            <input
              type="password"
              className="w-full px-3 py-2.5 rounded-md border border-surface-300 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-100"
              placeholder="Re-enter new password"
              value={confirmPw}
              onChange={e => setConfirmPw(e.target.value)}
            />
            {confirmPw && newPw !== confirmPw && (
              <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
            )}
          </div>

          {pwError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <AlertCircle size={13} className="flex-shrink-0" /> {pwError}
            </div>
          )}
          {pwSaved && (
            <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
              <Check size={13} /> Password changed successfully
            </div>
          )}

          <button
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-forest-900 text-white text-sm font-medium rounded-md hover:bg-forest-800 disabled:opacity-50 transition-colors"
            onClick={handleChangePassword}
            disabled={pwSaving || !newPw || newPw !== confirmPw}
          >
            {pwSaving ? <Loader2 size={13} className="animate-spin" /> : <Key size={13} />}
            {pwSaving ? 'Updating…' : 'Update Password'}
          </button>
        </div>
      </motion.div>

      {/* System info card */}
      <motion.div
        className="bg-white rounded-lg border border-surface-300 p-6"
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
      >
        <h2 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Info size={15} className="text-gray-400" /> System Information
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { label: 'Application',  value: 'BiogasOS v1.0'         },
            { label: 'Region',       value: 'Maharashtra, India'     },
            { label: 'Database',     value: 'Supabase (PostgreSQL)'  },
            { label: 'Auth',         value: 'Supabase Auth'          },
            { label: 'Hosting',      value: 'Vercel + Supabase Cloud'},
            { label: 'Phase',        value: 'Phase 1 — Admin Portal' },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between py-2.5 border-b border-surface-100 last:border-0">
              <span className="text-xs text-gray-400">{label}</span>
              <span className="text-sm font-medium text-gray-700">{value}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
