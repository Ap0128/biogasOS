import { cn, ROLE_META } from '@/lib/utils'
import type { UserRole } from '@/lib/supabase/types'

interface Props {
  role: UserRole
  size?: 'sm' | 'md'
}

export default function RoleBadge({ role, size = 'sm' }: Props) {
  const meta = ROLE_META[role]
  return (
    <span className={cn(
      'badge',
      meta.bg, meta.color, meta.border,
      size === 'sm' ? 'text-xs' : 'text-sm px-2.5 py-1'
    )}>
      {meta.label}
    </span>
  )
}
