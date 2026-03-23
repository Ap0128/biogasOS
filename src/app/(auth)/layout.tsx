import { Suspense } from 'react'

// Required: wraps all (auth) pages in Suspense so useSearchParams() works
// in Next.js 14 App Router without crashing the page render.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 bg-forest-900 rounded-lg flex items-center justify-center">
            <span className="text-white font-semibold text-sm">B</span>
          </div>
          <div className="w-5 h-5 border-2 border-forest-600 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    }>
      {children}
    </Suspense>
  )
}
