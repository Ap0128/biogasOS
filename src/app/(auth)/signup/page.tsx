'use client'

import { useState, Suspense } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight, ArrowLeft, User, Truck,
  Factory, Home, Check, Loader2,
  Mail, Lock, Eye, EyeOff,
} from 'lucide-react'
import { cn, ROLE_META } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import type { UserRole } from '@/lib/supabase/types'

// ─── Admin is NOT an option here ─────────────────────────────────────────────
// Admin access is only via the hardcoded login (username: admin / admin1234).
// Regular users can only register as producer, distributor, or consumer.

type SignupRole = 'distributor' | 'producer' | 'consumer'
type Step = 'credentials' | 'details' | 'role' | 'done'
const STEP_ORDER: Step[] = ['credentials', 'details', 'role', 'done']

const ROLE_OPTIONS: { value: SignupRole; label: string; icon: React.ElementType; description: string }[] = [
  {
    value:       'producer',
    label:       'Producer',
    icon:        Factory,
    description: 'Biogas plant operator — log daily production, track plant health.',
  },
  {
    value:       'distributor',
    label:       'Distributor',
    icon:        Truck,
    description: 'Zone-level delivery operator — manage deliveries and inventory.',
  },
  {
    value:       'consumer',
    label:       'Consumer',
    icon:        Home,
    description: 'End user — view bills, track deliveries, raise complaints.',
  },
]

function SignupInner() {
  const router   = useRouter()
  const supabase = createClient()

  const [step,    setStep]    = useState<Step>('credentials')
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  // Credentials
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [confirm,  setConfirm]  = useState('')
  const [showPass, setShowPass] = useState(false)

  // Profile
  const [name, setName] = useState('')
  const [role, setRole] = useState<SignupRole | null>(null)

  const stepIndex = STEP_ORDER.indexOf(step)

  // ── Step 1: validate credentials ─────────────────────────────────────────
  function handleCredentialsNext() {
    setError('')
    if (!email.trim())        { setError('Please enter your email address.'); return }
    if (!email.includes('@')) { setError('Please enter a valid email address.'); return }
    if (!password)            { setError('Please enter a password.'); return }
    if (password.length < 6)  { setError('Password must be at least 6 characters.'); return }
    if (password !== confirm)  { setError('Passwords do not match.'); return }
    setStep('details')
  }

  // ── Final submit ──────────────────────────────────────────────────────────
  async function handleSubmit() {
    if (!role || !name.trim()) {
      setError('Please complete all required fields.')
      return
    }
    setLoading(true)
    setError('')

    try {
      // 1. Create Supabase auth user
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email:    email.trim(),
        password,
        options:  { data: { name: name.trim() } },
      })
      if (signUpErr) throw new Error(signUpErr.message)
      if (!signUpData.user) throw new Error('Sign up failed. Please try again.')

      const userId = signUpData.user.id

      // 2. Create user profile row via API
      // Document upload is disabled for now — will be enabled in a future update.
      const res = await fetch('/api/users/create', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id:                 userId,
          name:               name.trim(),
          email:              email.trim(),
          phone:              null,
          role,
          // proof fields disabled temporarily
          proof_type:         null,
          proof_document_url: null,
          language_pref:      'en',
          status:             'pending',
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.message || 'Profile creation failed.')
      }

      setStep('done')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface flex">

      {/* ── Brand panel ── */}
      <div className="hidden lg:flex flex-col justify-between w-[400px] bg-forest-900 p-10 text-white">
        <div>
          <div className="flex items-center gap-2.5 mb-12">
            <div className="w-8 h-8 bg-white/15 rounded-lg flex items-center justify-center">
              <span className="text-white font-semibold text-sm">B</span>
            </div>
            <span className="font-semibold text-lg tracking-tight">BiogasOS</span>
          </div>
          <h2 className="text-3xl font-medium leading-snug mb-4">
            Join the biogas distribution network
          </h2>
          <p className="text-forest-200 text-sm leading-relaxed">
            Connecting producers, distributors, and consumers across Maharashtra
            under a single unified platform.
          </p>
        </div>

        <div className="space-y-4">
          {ROLE_OPTIONS.map(r => {
            const Icon = r.icon
            return (
              <div key={r.value} className="flex items-center gap-3">
                <div className="w-7 h-7 bg-white/10 rounded-md flex items-center justify-center flex-shrink-0">
                  <Icon size={14} />
                </div>
                <div>
                  <p className="text-sm font-medium">{r.label}</p>
                  <p className="text-xs text-forest-300">{r.description}</p>
                </div>
              </div>
            )
          })}

          <div className="border-t border-white/10 pt-4 mt-2">
            <p className="text-xs text-forest-300">
              Admin access is managed separately. Contact your system administrator.
            </p>
          </div>
        </div>
      </div>

      {/* ── Form panel ── */}
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-[440px]">

          {/* Progress dots */}
          {step !== 'done' && (
            <div className="flex items-center gap-1.5 mb-8">
              {STEP_ORDER.slice(0, -1).map((s, i) => (
                <div key={s} className={cn('step-dot',
                  i < stepIndex ? 'done' : i === stepIndex ? 'active' : 'inactive'
                )} />
              ))}
            </div>
          )}

          <AnimatePresence mode="wait">

            {/* ══ STEP 1: CREDENTIALS ══ */}
            {step === 'credentials' && (
              <motion.div key="creds"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.18 }}
              >
                <h1 className="text-2xl font-semibold text-gray-900 mb-1">Create your account</h1>
                <p className="text-sm text-gray-500 mb-6">
                  Set up your email and password. Your account will be reviewed by an admin before activation.
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="label">Email Address <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="email" className="input pl-9"
                        placeholder="you@example.com"
                        value={email} onChange={e => setEmail(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleCredentialsNext()}
                        autoFocus
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label">Password <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        className="input pl-9 pr-10"
                        placeholder="Minimum 6 characters"
                        value={password} onChange={e => setPassword(e.target.value)}
                      />
                      <button type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        onClick={() => setShowPass(s => !s)}>
                        {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="label">Confirm Password <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        className="input pl-9"
                        placeholder="Re-enter your password"
                        value={confirm} onChange={e => setConfirm(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleCredentialsNext()}
                      />
                    </div>
                  </div>

                  {/* Live password match indicator */}
                  {confirm.length > 0 && (
                    <div className={cn(
                      'flex items-center gap-2 text-xs font-medium',
                      password === confirm ? 'text-green-600' : 'text-red-500'
                    )}>
                      {password === confirm
                        ? <><Check size={12} /> Passwords match</>
                        : <><span className="text-red-500">✕</span> Passwords do not match</>
                      }
                    </div>
                  )}

                  {error && <p className="text-sm text-red-600">{error}</p>}

                  <button className="btn-primary w-full" onClick={handleCredentialsNext}>
                    Continue <ArrowRight size={14} />
                  </button>
                </div>

                <p className="text-center text-sm text-gray-500 mt-6">
                  Already have an account?{' '}
                  <Link href="/login" className="text-forest-700 font-medium hover:underline">Sign in</Link>
                </p>
              </motion.div>
            )}

            {/* ══ STEP 2: DETAILS ══ */}
            {step === 'details' && (
              <motion.div key="details"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.18 }}
              >
                <button className="flex items-center gap-1 text-sm text-gray-500 mb-6 hover:text-gray-700"
                  onClick={() => { setStep('credentials'); setError('') }}>
                  <ArrowLeft size={14} /> Back
                </button>
                <h1 className="text-2xl font-semibold text-gray-900 mb-1">Your name</h1>
                <p className="text-sm text-gray-500 mb-6">This will be shown on your account and visible to admins.</p>

                <div className="space-y-4">
                  <div>
                    <label className="label">Full Name <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input className="input pl-9" placeholder="e.g. Rajan Patil"
                        value={name} onChange={e => setName(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && name.trim() && setStep('role')}
                        autoFocus />
                    </div>
                  </div>

                  {/* Email read-only summary */}
                  <div className="flex items-center gap-2 px-3 py-2.5 bg-surface-50 border border-surface-300 rounded-md">
                    <Mail size={13} className="text-gray-400 flex-shrink-0" />
                    <span className="text-sm text-gray-600 truncate">{email}</span>
                    <span className="ml-auto text-xs text-green-600 font-medium flex-shrink-0">✓ Set</span>
                  </div>

                  {error && <p className="text-sm text-red-600">{error}</p>}

                  <button className="btn-primary w-full" disabled={!name.trim()}
                    onClick={() => { setError(''); setStep('role') }}>
                    Continue <ArrowRight size={14} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* ══ STEP 3: ROLE ══ */}
            {step === 'role' && (
              <motion.div key="role"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.18 }}
              >
                <button className="flex items-center gap-1 text-sm text-gray-500 mb-6 hover:text-gray-700"
                  onClick={() => setStep('details')}>
                  <ArrowLeft size={14} /> Back
                </button>
                <h1 className="text-2xl font-semibold text-gray-900 mb-1">What is your role?</h1>
                <p className="text-sm text-gray-500 mb-6">
                  Choose the role that matches your position in the biogas network.
                </p>

                <div className="space-y-3">
                  {ROLE_OPTIONS.map(r => {
                    const selected = role === r.value
                    const Icon     = r.icon
                    const meta     = ROLE_META[r.value]
                    return (
                      <button key={r.value}
                        className={cn(
                          'w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-all duration-150',
                          selected
                            ? 'border-forest-500 bg-forest-50 shadow-sm'
                            : 'border-surface-300 bg-white hover:border-surface-400 hover:bg-surface-50'
                        )}
                        onClick={() => setRole(r.value)}
                      >
                        {/* Icon */}
                        <div className={cn(
                          'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                          selected ? 'bg-forest-900 text-white' : `${meta.bg} ${meta.color}`
                        )}>
                          <Icon size={19} />
                        </div>

                        {/* Text */}
                        <div className="flex-1 min-w-0">
                          <p className={cn(
                            'text-sm font-semibold',
                            selected ? 'text-forest-900' : 'text-gray-800'
                          )}>
                            {r.label}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                            {r.description}
                          </p>
                        </div>

                        {/* Radio indicator */}
                        <div className={cn(
                          'w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all',
                          selected
                            ? 'border-forest-600 bg-forest-600'
                            : 'border-surface-400 bg-white'
                        )}>
                          {selected && <Check size={11} className="text-white" strokeWidth={3} />}
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Note about admin */}
                <div className="mt-4 p-3 bg-surface-100 border border-surface-300 rounded-lg">
                  <p className="text-xs text-gray-500">
                    Looking for admin access? Admin accounts are not self-registered.
                    Contact your system administrator.
                  </p>
                </div>

                {/*
                  ──────────────────────────────────────────────────
                  DOCUMENT UPLOAD — TEMPORARILY DISABLED
                  Will be re-enabled in a future update once storage
                  bucket permissions and type issues are resolved.
                  ──────────────────────────────────────────────────

                <div>
                  <label className="label">Document Type</label>
                  <select ...>...</select>
                </div>
                <div>
                  <label className="label">Upload Document</label>
                  <input type="file" ... />
                  ...
                </div>
                */}

                {error && <p className="text-sm text-red-600 mt-3">{error}</p>}

                <button
                  className="btn-primary w-full mt-5"
                  disabled={!role || loading}
                  onClick={handleSubmit}
                >
                  {loading && <Loader2 size={14} className="animate-spin" />}
                  {loading ? 'Creating account…' : 'Submit Registration'}
                  {!loading && <ArrowRight size={14} />}
                </button>
              </motion.div>
            )}

            {/* ══ DONE ══ */}
            {step === 'done' && (
              <motion.div key="done"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                className="text-center"
              >
                <div className="w-16 h-16 bg-forest-50 border-2 border-forest-200 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Check size={28} className="text-forest-700" />
                </div>
                <h1 className="text-2xl font-semibold text-gray-900 mb-2">Registration submitted!</h1>
                <p className="text-sm text-gray-500 mb-4 max-w-xs mx-auto">
                  Your account is pending admin verification. You'll get access once an admin approves your request.
                </p>

                <div className="text-left bg-surface-50 border border-surface-300 rounded-xl p-4 mb-6 max-w-xs mx-auto space-y-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Account summary</p>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Email</span>
                    <span className="font-medium text-gray-800 truncate max-w-[160px]">{email}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Name</span>
                    <span className="font-medium text-gray-800">{name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Role</span>
                    <span className={cn('font-medium capitalize', role && ROLE_META[role]?.color)}>
                      {role}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Status</span>
                    <span className="text-amber-600 font-medium">Pending review</span>
                  </div>
                </div>

                <button className="btn-secondary w-full max-w-xs" onClick={() => router.push('/pending')}>
                  Check application status
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

export default function SignupPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-forest-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <SignupInner />
    </Suspense>
  )
}
