import { redirect } from 'next/navigation'

// Middleware handles all redirects based on auth state + role.
// This page is a fallback that should never render.
export default function RootPage() {
  redirect('/login')
}
