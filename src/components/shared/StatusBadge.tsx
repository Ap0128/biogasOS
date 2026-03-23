import { cn, STATUS_COLORS } from '@/lib/utils'

interface Props {
  status: string
  showDot?: boolean
  size?: 'sm' | 'md'
}

export default function StatusBadge({ status, showDot = true, size = 'sm' }: Props) {
  const colors = STATUS_COLORS[status as keyof typeof STATUS_COLORS] ?? STATUS_COLORS.inactive
  return (
    <span className={cn(
      'badge',
      colors.bg, colors.text, colors.border,
      size === 'sm' ? 'text-xs' : 'text-sm px-2.5 py-1'
    )}>
      {showDot && (
        <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', colors.dot)} />
      )}
      {status.replace(/_/g, ' ')}
    </span>
  )
}
