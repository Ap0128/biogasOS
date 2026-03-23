import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

// ─── Constants ────────────────────────────────────────────────────────────────
// The hardcoded admin email used by the admin bypass login.
// Must match what's in Supabase Auth and the login page.
const ADMIN_EMAIL = 'admin@biogasos.internal'

const ROLE_PATHS: Record<string, string> = {
  admin:       '/admin',
  distributor: '/distributor',
  producer:    '/producer',
  consumer:    '/consumer',
}

const PUBLIC_PREFIXES = ['/login', '/signup', '/pending', '/api/']

function isPublic(p: string) {
  return PUBLIC_PREFIXES.some(prefix => p.startsWith(prefix))
}

// ─── Middleware ────────────────────────────────────────────────────────────────
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // ── 1. Guard: env vars must be valid URLs ─────────────────────────────────
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

  if (!supabaseUrl.startsWith('http')) {
    // Env not configured — only allow public paths
    return isPublic(pathname)
      ? NextResponse.next()
      : NextResponse.redirect(new URL('/login', request.url))
  }

  // ── 2. Build Supabase client + response ───────────────────────────────────
  let response = NextResponse.next({ request })

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        list.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        )
      },
    },
  })

  // ── 3. Get session user (never throws) ────────────────────────────────────
  let user: { id: string; email?: string | null } | null = null
  try {
    const { data } = await supabase.auth.getUser()
    user = data.user
  } catch {
    user = null
  }

  // ── 4. Not logged in ──────────────────────────────────────────────────────
  if (!user) {
    if (isPublic(pathname)) return response
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  // ── 5. ADMIN FAST PATH ────────────────────────────────────────────────────
  // The hardcoded admin (admin@biogasos.internal) completely skips the users
  // table query. This is the most important fix — it prevents the redirect
  // loop that caused the infinite loading spinner.
  if (user.email === ADMIN_EMAIL) {
    if (pathname === '/login' || pathname === '/signup') {
      return NextResponse.redirect(new URL('/admin', request.url))
    }
    // Admin can access any path — no further checks needed
    return response
  }

  // ── 6. Logged-in regular user on a public page ────────────────────────────
  if (isPublic(pathname)) {
    // Only redirect away from login/signup — not from /pending
    if (pathname === '/login' || pathname === '/signup') {
      try {
        const { data: p } = await supabase
          .from('users').select('role, status').eq('id', user.id).single()

        if (!p) return response
        if (p.status === 'pending' || p.status === 'rejected')
          return NextResponse.redirect(new URL('/pending', request.url))
        if (p.status === 'suspended') {
          await supabase.auth.signOut()
          return NextResponse.redirect(new URL('/login?error=account_suspended', request.url))
        }
        return NextResponse.redirect(new URL(ROLE_PATHS[p.role] ?? '/login', request.url))
      } catch {
        return response
      }
    }
    return response
  }

  // ── 7. Logged-in regular user on a protected page ─────────────────────────
  let profile: { role: string; status: string } | null = null
  try {
    const { data } = await supabase
      .from('users').select('role, status').eq('id', user.id).single()
    profile = data
  } catch {
    return response // DB error — let the page handle it
  }

  if (!profile) {
    return NextResponse.redirect(new URL('/signup', request.url))
  }

  if (profile.status === 'pending' || profile.status === 'rejected') {
    return NextResponse.redirect(new URL('/pending', request.url))
  }

  if (profile.status === 'suspended') {
    await supabase.auth.signOut()
    return NextResponse.redirect(new URL('/login?error=account_suspended', request.url))
  }

  if (pathname === '/') {
    return NextResponse.redirect(new URL(ROLE_PATHS[profile.role] ?? '/login', request.url))
  }

  // Block cross-role navigation
  const mine   = ROLE_PATHS[profile.role]
  const others = Object.values(ROLE_PATHS).filter(p => p !== mine)
  if (others.some(p => pathname.startsWith(p))) {
    return NextResponse.redirect(new URL(mine ?? '/login', request.url))
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
