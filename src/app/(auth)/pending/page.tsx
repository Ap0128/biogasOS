'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Clock, CheckCircle, XCircle, LogOut, RefreshCw } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { ROLE_META, formatDateTime } from '@/lib/utils'
import type { User } from '@/lib/supabase/types'

export default function PendingPage() {
  const router = useRouter()
  const supabase = createClient()

  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    loadProfile()

    // Subscribe to real-time status changes
    const channel = supabase
      .channel('user-status')
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'users',
      }, payload => {
        const updated = payload.new as User
        setUser(updated)
        if (updated.status === 'active') {
          const ROLE_PATHS: Record<string, string> = {
            admin: '/admin', distributor: '/distributor', producer: '/producer', consumer: '/consumer',
          }
          setTimeout(() => router.push(ROLE_PATHS[updated.role] ?? '/'), 1500)
        }
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function loadProfile() {
    const { data: { user: authUser } } = await supabase.auth.getUser()
    if (!authUser) { router.push('/login'); return }

    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.id)
      .single()

    setUser(data)
    setLoading(false)

    if (data?.status === 'active') {
      const ROLE_PATHS: Record<string, string> = {
        admin: '/admin', distributor: '/distributor', producer: '/producer', consumer: '/consumer',
      }
      router.push(ROLE_PATHS[data.role] ?? '/')
    }
  }

  async function checkStatus() {
    setChecking(true)
    await loadProfile()
    setChecking(false)
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-forest-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const statusConfig = {
    pending: {
      icon: Clock,
      iconBg: 'bg-amber-50 border-amber-200',
      iconColor: 'text-amber-600',
      title: 'Application under review',
      message: 'Your registration request has been submitted successfully. An administrator will verify your details and activate your account.',
      badge: 'Pending Review',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    rejected: {
      icon: XCircle,
      iconBg: 'bg-red-50 border-red-200',
      iconColor: 'text-red-600',
      title: 'Application not approved',
      message: 'Your registration request could not be approved at this time. Please contact the administrator for more information.',
      badge: 'Not Approved',
      badgeColor: 'bg-red-50 text-red-700 border-red-200',
    },
    active: {
      icon: CheckCircle,
      iconBg: 'bg-green-50 border-green-200',
      iconColor: 'text-green-600',
      title: 'Account activated!',
      message: 'Your account is active. Redirecting you to the dashboard…',
      badge: 'Active',
      badgeColor: 'bg-green-50 text-green-700 border-green-200',
    },
  }

  const status = (user?.status ?? 'pending') as keyof typeof statusConfig
  const config = statusConfig[status] || statusConfig.pending
  const Icon = config.icon

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <motion.div
        className="w-full max-w-md"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-forest-900 rounded-lg flex items-center justify-center">
              <span className="text-white font-semibold text-xs">B</span>
            </div>
            <span className="font-semibold text-gray-900">BiogasOS</span>
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>

        {/* Status card */}
        <div className="card p-8 text-center">
          <div className={`w-16 h-16 rounded-full border-2 ${config.iconBg} flex items-center justify-center mx-auto mb-5`}>
            <Icon size={28} className={config.iconColor} />
          </div>

          <span className={`badge ${config.badgeColor} mb-4`}>{config.badge}</span>

          <h1 className="text-xl font-semibold text-gray-900 mb-2">{config.title}</h1>
          <p className="text-sm text-gray-500 leading-relaxed mb-6">{config.message}</p>

          {/* User details */}
          {user && (
            <div className="bg-surface-100 rounded-lg p-4 text-left space-y-3 mb-6">
              <DetailRow label="Name" value={user.name} />
              <DetailRow label="Mobile" value={user.phone} />
              {user.email && <DetailRow label="Email" value={user.email} />}
              <DetailRow label="Role" value={
                <span className={`badge ${ROLE_META[user.role].bg} ${ROLE_META[user.role].border} ${ROLE_META[user.role].color}`}>
                  {ROLE_META[user.role].label}
                </span>
              } />
              <DetailRow label="Unique ID" value={
                <span className="font-mono text-sm font-medium text-forest-800">{user.unique_id}</span>
              } />
              <DetailRow label="Submitted" value={user.created_at ? formatDateTime(user.created_at) : '—'} />
            </div>
          )}

          {status === 'pending' && (
            <button
              className="btn-secondary w-full"
              onClick={checkStatus}
              disabled={checking}
            >
              {checking ? <RefreshCw size={14} className="animate-spin" /> : <RefreshCw size={14} />}
              {checking ? 'Checking…' : 'Check status'}
            </button>
          )}

          {status === 'active' && (
            <div className="flex items-center justify-center gap-2 text-sm text-green-600">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse-dot" />
              Redirecting to dashboard…
            </div>
          )}
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Questions? Contact your zone administrator or call our support line.
        </p>
      </motion.div>
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-xs text-gray-500 whitespace-nowrap">{label}</span>
      <span className="text-sm text-gray-800 text-right">{value}</span>
    </div>
  )
}
