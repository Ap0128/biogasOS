'use client'

import { useState, useRef, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight, ArrowLeft, Loader2, AlertCircle,
  Mail, Lock, Phone, Eye, EyeOff, User,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

type AuthTab   = 'email' | 'phone'
type PhoneStep = 'phone' | 'otp'

// ─── Hardcoded admin credentials ─────────────────────────────────────────────
// To access admin panel: username = admin, password = admin1234
// This bypasses Supabase auth and uses a fixed admin email internally.
const ADMIN_USERNAME   = 'admin'
const ADMIN_PASSWORD   = 'admin1234'
const ADMIN_EMAIL      = 'admin@biogasos.internal' // must exist in Supabase auth

function LoginInner() {
  const router       = useRouter()
  const searchParams = useSearchParams()
  const supabase     = createClient()

  const [tab,     setTab]     = useState<AuthTab>('email')
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  // Email / username + password fields
  const [identifier, setIdentifier] = useState('')   // username OR email
  const [password,   setPassword]   = useState('')
  const [showPass,   setShowPass]   = useState(false)

  // Phone OTP fields
  const [phone,    setPhone]    = useState('')
  const [step,     setStep]     = useState<PhoneStep>('phone')
  const [otp,      setOtp]      = useState(['', '', '', '', '', ''])
  const [cooldown, setCooldown] = useState(0)
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])

  const urlError = searchParams.get('error')
  const redirect = searchParams.get('redirect') || '/'

  const ERROR_MESSAGES: Record<string, string> = {
    account_suspended:    'Your account has been suspended. Contact the administrator.',
    auth_callback_failed: 'Authentication failed. Please try again.',
  }

  useEffect(() => {
    if (cooldown > 0) {
      const t = setTimeout(() => setCooldown(c => c - 1), 1000)
      return () => clearTimeout(t)
    }
  }, [cooldown])

  async function redirectByRole() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    const { data: profile } = await supabase
      .from('users')
      .select('role, status')
      .eq('id', user.id)
      .single()

    if (!profile) { router.push('/signup'); return }

    if (profile.status === 'pending' || profile.status === 'rejected') {
      router.push('/pending'); return
    }
    if (profile.status === 'suspended') {
      await supabase.auth.signOut()
      router.push('/login?error=account_suspended'); return
    }

    const PATHS: Record<string, string> = {
      admin:       '/admin',
      distributor: '/distributor',
      producer:    '/producer',
      consumer:    '/consumer',
    }
    router.push(PATHS[profile.role] ?? redirect)
  }

  // ── Email / password login ────────────────────────────────────────────────
  async function handleEmailLogin() {
    setError('')
    if (!identifier.trim()) { setError('Please enter your username or email.'); return }
    if (!password)          { setError('Please enter your password.'); return }

    setLoading(true)

    // ── Admin shortcut ─────────────────────────────────────────────────────
    // If username = "admin" and password = "admin1234", log in as admin
    if (
      identifier.trim().toLowerCase() === ADMIN_USERNAME &&
      password === ADMIN_PASSWORD
    ) {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email:    ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
      })
      setLoading(false)
      if (authErr) {
        // Admin Supabase user might not exist yet — show setup instruction
        setError(
          'Admin account not found in Supabase. ' +
          'Create a user with email admin@biogasos.internal and password admin1234 ' +
          'in Supabase Auth, then set their role to admin in the users table.'
        )
        return
      }
      router.push('/admin')
      return
    }

    // ── Regular user: treat identifier as email ────────────────────────────
    const email = identifier.includes('@')
      ? identifier.trim()
      : identifier.trim() // if no @, still pass as-is (Supabase will reject non-email)

    const { error: authErr } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    setLoading(false)

    if (authErr) {
      setError(
        authErr.message === 'Invalid login credentials'
          ? 'Incorrect email or password. Please try again.'
          : authErr.message
      )
      return
    }
    await redirectByRole()
  }

  // ── Phone OTP ─────────────────────────────────────────────────────────────
  async function handleSendOtp() {
    setError('')
    const cleaned = phone.replace(/\D/g, '').replace(/^91/, '')
    if (cleaned.length !== 10) { setError('Enter a valid 10-digit mobile number'); return }
    setLoading(true)
    const { error: authErr } = await supabase.auth.signInWithOtp({ phone: `+91${cleaned}` })
    setLoading(false)
    if (authErr) { setError(authErr.message); return }
    setStep('otp'); setCooldown(30)
  }

  async function handleVerifyOtp() {
    setError('')
    const code = otp.join('')
    if (code.length !== 6) { setError('Enter the complete 6-digit OTP'); return }
    setLoading(true)
    const cleaned = phone.replace(/\D/g, '').replace(/^91/, '')
    const { error: authErr } = await supabase.auth.verifyOtp({
      phone: `+91${cleaned}`, token: code, type: 'sms',
    })
    setLoading(false)
    if (authErr) { setError('Invalid or expired OTP. Please try again.'); return }
    await redirectByRole()
  }

  function handleOtpChange(index: number, value: string) {
    if (!/^\d?$/.test(value)) return
    const next = [...otp]; next[index] = value; setOtp(next)
    if (value && index < 5) otpRefs.current[index + 1]?.focus()
  }
  function handleOtpKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace' && !otp[index] && index > 0) otpRefs.current[index - 1]?.focus()
    if (e.key === 'Enter') handleVerifyOtp()
  }

  return (
    <div className="min-h-screen bg-surface flex">

      {/* ── Brand panel ── */}
      <div className="hidden lg:flex flex-col justify-between w-[400px] bg-forest-900 p-10 text-white">
        <div>
          <div className="flex items-center gap-2.5 mb-16">
            <div className="w-8 h-8 bg-white/15 rounded-lg flex items-center justify-center">
              <span className="text-white font-semibold text-sm">B</span>
            </div>
            <span className="font-semibold text-lg tracking-tight">BiogasOS</span>
          </div>
          <h2 className="text-3xl font-medium leading-snug mb-4">
            Manage your biogas operations in one place
          </h2>
          <p className="text-forest-200 text-sm leading-relaxed">
            Production tracking, delivery management, consumer billing —
            fully integrated for Maharashtra's biogas network.
          </p>
        </div>

        {/* Admin hint box */}
        <div className="border border-white/20 rounded-xl p-4 bg-white/5">
          <p className="text-xs font-semibold text-white/60 uppercase tracking-wide mb-2">Admin Access</p>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-white/50 w-20">Username</span>
              <code className="text-white font-mono bg-white/10 px-2 py-0.5 rounded">admin</code>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-white/50 w-20">Password</span>
              <code className="text-white font-mono bg-white/10 px-2 py-0.5 rounded">admin1234</code>
            </div>
          </div>
        </div>
      </div>

      {/* ── Form panel ── */}
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-[400px]">

          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-7 h-7 bg-forest-900 rounded-lg flex items-center justify-center">
              <span className="text-white font-semibold text-xs">B</span>
            </div>
            <span className="font-semibold text-gray-900">BiogasOS</span>
          </div>

          <h1 className="text-2xl font-semibold text-gray-900 mb-1">Sign in</h1>
          <p className="text-sm text-gray-500 mb-6">Access your BiogasOS portal</p>

          {urlError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg mb-5 text-sm text-red-700">
              <AlertCircle size={14} className="flex-shrink-0" />
              {ERROR_MESSAGES[urlError] ?? 'An error occurred. Please try again.'}
            </div>
          )}

          {/* Tab switcher */}
          <div className="flex bg-surface-100 border border-surface-300 rounded-lg p-1 mb-6">
            {([
              { id: 'email' as AuthTab, Icon: Mail,  label: 'Username / Email' },
              { id: 'phone' as AuthTab, Icon: Phone, label: 'Mobile OTP'       },
            ]).map(t => (
              <button key={t.id}
                onClick={() => { setTab(t.id); setError(''); setStep('phone') }}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-all',
                  tab === t.id
                    ? 'bg-white text-gray-800 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                )}
              >
                <t.Icon size={14} />
                <span className="hidden sm:inline">{t.label}</span>
                <span className="sm:hidden">{t.id === 'email' ? 'Login' : 'OTP'}</span>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">

            {/* ══ EMAIL / USERNAME TAB ══ */}
            {tab === 'email' && (
              <motion.div key="email"
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }}
                className="space-y-4"
              >
                <div>
                  <label className="label">Username or Email</label>
                  <div className="relative">
                    <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      className="input pl-9"
                      placeholder="admin  or  you@example.com"
                      value={identifier}
                      onChange={e => setIdentifier(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleEmailLogin()}
                      autoFocus
                      autoCapitalize="none"
                      autoCorrect="off"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Password</label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      className="input pl-9 pr-10"
                      placeholder="Your password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleEmailLogin()}
                    />
                    <button type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      onClick={() => setShowPass(s => !s)}>
                      {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                    <AlertCircle size={13} className="flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button className="btn-primary w-full" onClick={handleEmailLogin} disabled={loading}>
                  {loading && <Loader2 size={14} className="animate-spin" />}
                  {loading ? 'Signing in…' : 'Sign In'}
                  {!loading && <ArrowRight size={14} />}
                </button>

                {/* Admin quick hint on mobile */}
                <div className="lg:hidden p-3 bg-forest-50 border border-forest-100 rounded-lg text-xs text-forest-800">
                  <strong>Admin:</strong> username <code className="bg-forest-100 px-1 rounded">admin</code> / password <code className="bg-forest-100 px-1 rounded">admin1234</code>
                </div>
              </motion.div>
            )}

            {/* ══ PHONE OTP TAB ══ */}
            {tab === 'phone' && (
              <motion.div key="phone"
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }}
              >
                <AnimatePresence mode="wait">
                  {step === 'phone' && (
                    <motion.div key="ph"
                      initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }} className="space-y-4"
                    >
                      <div>
                        <label className="label">Mobile Number</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500 font-medium select-none">+91</span>
                          <input type="tel" className="input pl-12" placeholder="98765 43210"
                            value={phone} onChange={e => setPhone(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleSendOtp()}
                            maxLength={13} autoFocus />
                        </div>
                      </div>
                      {error && (
                        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                          <AlertCircle size={13} className="flex-shrink-0" /> {error}
                        </div>
                      )}
                      <button className="btn-primary w-full" onClick={handleSendOtp} disabled={loading}>
                        {loading && <Loader2 size={14} className="animate-spin" />}
                        {loading ? 'Sending OTP…' : 'Send OTP'}
                        {!loading && <ArrowRight size={14} />}
                      </button>
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700">
                        <strong>Note:</strong> Requires Twilio/MSG91 in Supabase.
                        Use <strong>Username / Email</strong> tab if SMS is not configured.
                      </div>
                    </motion.div>
                  )}

                  {step === 'otp' && (
                    <motion.div key="otp"
                      initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }} className="space-y-4"
                    >
                      <button className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700"
                        onClick={() => { setStep('phone'); setOtp(['','','','','','']); setError('') }}>
                        <ArrowLeft size={14} /> Change number
                      </button>
                      <p className="text-sm text-gray-600">
                        OTP sent to <span className="font-medium text-gray-800">+91 {phone}</span>
                      </p>
                      <div className="flex gap-2">
                        {otp.map((digit, i) => (
                          <input key={i} ref={el => { otpRefs.current[i] = el }}
                            type="text" inputMode="numeric" className="otp-input"
                            maxLength={1} value={digit}
                            onChange={e => handleOtpChange(i, e.target.value)}
                            onKeyDown={e => handleOtpKeyDown(i, e)}
                            autoFocus={i === 0} />
                        ))}
                      </div>
                      {error && (
                        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                          <AlertCircle size={13} className="flex-shrink-0" /> {error}
                        </div>
                      )}
                      <button className="btn-primary w-full" onClick={handleVerifyOtp} disabled={loading}>
                        {loading && <Loader2 size={14} className="animate-spin" />}
                        {loading ? 'Verifying…' : 'Verify & Sign In'}
                        {!loading && <ArrowRight size={14} />}
                      </button>
                      <div className="text-center">
                        {cooldown > 0
                          ? <p className="text-sm text-gray-400">Resend in {cooldown}s</p>
                          : <button className="text-sm text-forest-700 font-medium hover:underline" onClick={handleSendOtp}>Resend OTP</button>
                        }
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-center text-sm text-gray-500 mt-8">
            New to BiogasOS?{' '}
            <Link href="/signup" className="text-forest-700 font-medium hover:underline">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-forest-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <LoginInner />
    </Suspense>
  )
}
