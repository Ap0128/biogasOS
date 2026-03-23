import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { UserRole } from './supabase/types'

// ─── Tailwind merge helper ─────────────────────────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ─── Unique ID generation ──────────────────────────────────────────────────────
const ROLE_PREFIX: Record<UserRole, string> = {
  admin:       'ADM',
  distributor: 'DST',
  producer:    'PRD',
  consumer:    'CSM',
}

/**
 * Generates a human-readable unique ID for a user.
 * Format: ROLE-NNNN  e.g. ADM-0001, DST-0042
 */
export function generateUserId(role: UserRole, sequence: number): string {
  const prefix = ROLE_PREFIX[role]
  const padded = String(sequence).padStart(4, '0')
  return `${prefix}-${padded}`
}

export function generatePlantId(sequence: number): string {
  return `PLT-${String(sequence).padStart(4, '0')}`
}

export function generateInvoiceId(year: number, sequence: number): string {
  return `INV-${year}-${String(sequence).padStart(5, '0')}`
}

export function generateDeliveryId(sequence: number): string {
  return `DLV-${String(sequence).padStart(5, '0')}`
}

export function generateTicketId(sequence: number): string {
  return `TKT-${String(sequence).padStart(4, '0')}`
}

// ─── Role metadata ─────────────────────────────────────────────────────────────
export const ROLE_META: Record<UserRole, { label: string; color: string; bg: string; border: string; description: string }> = {
  admin: {
    label: 'Administrator',
    color: 'text-blue-700',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    description: 'Full system access — user management, pricing, compliance',
  },
  distributor: {
    label: 'Distributor',
    color: 'text-orange-700',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    description: 'Zone-level delivery operations and inventory management',
  },
  producer: {
    label: 'Producer',
    color: 'text-forest-700',
    bg: 'bg-forest-50',
    border: 'border-forest-200',
    description: 'Biogas plant operations — production logs and maintenance',
  },
  consumer: {
    label: 'Consumer',
    color: 'text-purple-700',
    bg: 'bg-purple-50',
    border: 'border-purple-200',
    description: 'End user — bills, delivery tracking, complaints',
  },
}

export const PROOF_TYPES: Record<UserRole, { value: string; label: string }[]> = {
  admin: [
    { value: 'government_id', label: 'Government Photo ID' },
    { value: 'appointment_letter', label: 'Appointment Letter' },
  ],
  distributor: [
    { value: 'gstin', label: 'GSTIN Certificate' },
    { value: 'business_license', label: 'Business License' },
    { value: 'aadhaar', label: 'Aadhaar Card' },
  ],
  producer: [
    { value: 'plant_registration', label: 'Plant Registration (MNRE)' },
    { value: 'gstin', label: 'GSTIN Certificate' },
    { value: 'aadhaar', label: 'Aadhaar Card' },
  ],
  consumer: [
    { value: 'aadhaar', label: 'Aadhaar Card' },
    { value: 'voter_id', label: 'Voter ID' },
    { value: 'ration_card', label: 'Ration Card' },
  ],
}

// ─── Formatters ────────────────────────────────────────────────────────────────
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatGas(m3: number): string {
  if (m3 >= 1000) return `${(m3 / 1000).toFixed(1)}k m³`
  return `${m3.toFixed(1)} m³`
}

export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  }).format(new Date(dateStr))
}

export function formatDateTime(dateStr: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(dateStr))
}

export function formatPhone(phone: string): string {
  // Format Indian phone: +91 XXXXX XXXXX
  const clean = phone.replace(/\D/g, '')
  if (clean.length === 12 && clean.startsWith('91')) {
    return `+91 ${clean.slice(2, 7)} ${clean.slice(7)}`
  }
  if (clean.length === 10) {
    return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`
  }
  return phone
}

export function timeAgo(dateStr: string): string {
  const now = Date.now()
  const then = new Date(dateStr).getTime()
  const diff = Math.floor((now - then) / 1000)

  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
  return formatDate(dateStr)
}

// ─── Status helpers ────────────────────────────────────────────────────────────
export const STATUS_COLORS = {
  active:      { bg: 'bg-green-50',   text: 'text-green-700',  border: 'border-green-200',  dot: 'bg-green-500'  },
  pending:     { bg: 'bg-amber-50',   text: 'text-amber-700',  border: 'border-amber-200',  dot: 'bg-amber-500'  },
  suspended:   { bg: 'bg-red-50',     text: 'text-red-700',    border: 'border-red-200',    dot: 'bg-red-500'    },
  rejected:    { bg: 'bg-red-50',     text: 'text-red-700',    border: 'border-red-200',    dot: 'bg-red-400'    },
  completed:   { bg: 'bg-green-50',   text: 'text-green-700',  border: 'border-green-200',  dot: 'bg-green-500'  },
  in_transit:  { bg: 'bg-blue-50',    text: 'text-blue-700',   border: 'border-blue-200',   dot: 'bg-blue-500'   },
  scheduled:   { bg: 'bg-surface-200',text: 'text-gray-600',   border: 'border-surface-300',dot: 'bg-gray-400'   },
  failed:      { bg: 'bg-red-50',     text: 'text-red-700',    border: 'border-red-200',    dot: 'bg-red-500'    },
  paid:        { bg: 'bg-green-50',   text: 'text-green-700',  border: 'border-green-200',  dot: 'bg-green-500'  },
  sent:        { bg: 'bg-blue-50',    text: 'text-blue-700',   border: 'border-blue-200',   dot: 'bg-blue-500'   },
  draft:       { bg: 'bg-surface-200',text: 'text-gray-600',   border: 'border-surface-300',dot: 'bg-gray-400'   },
  overdue:     { bg: 'bg-red-50',     text: 'text-red-700',    border: 'border-red-200',    dot: 'bg-red-500'    },
  open:        { bg: 'bg-amber-50',   text: 'text-amber-700',  border: 'border-amber-200',  dot: 'bg-amber-500'  },
  in_progress: { bg: 'bg-blue-50',    text: 'text-blue-700',   border: 'border-blue-200',   dot: 'bg-blue-500'   },
  resolved:    { bg: 'bg-green-50',   text: 'text-green-700',  border: 'border-green-200',  dot: 'bg-green-500'  },
  closed:      { bg: 'bg-surface-200',text: 'text-gray-500',   border: 'border-surface-300',dot: 'bg-gray-400'   },
  maintenance: { bg: 'bg-amber-50',   text: 'text-amber-700',  border: 'border-amber-200',  dot: 'bg-amber-500'  },
  offline:     { bg: 'bg-red-50',     text: 'text-red-700',    border: 'border-red-200',    dot: 'bg-red-500'    },
  inactive:    { bg: 'bg-surface-200',text: 'text-gray-500',   border: 'border-surface-300',dot: 'bg-gray-400'   },
}
