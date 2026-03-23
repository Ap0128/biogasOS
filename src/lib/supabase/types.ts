// Auto-generated types for Supabase schema
// Run: npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/lib/supabase/types.ts

export type UserRole = 'admin' | 'distributor' | 'producer' | 'consumer'
export type UserStatus = 'pending' | 'active' | 'suspended' | 'rejected'
export type ZoneStatus = 'active' | 'inactive'
export type PlantStatus = 'active' | 'maintenance' | 'offline'
export type DeliveryStatus = 'scheduled' | 'in_transit' | 'completed' | 'failed'
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue'
export type ComplaintStatus = 'open' | 'in_progress' | 'resolved' | 'closed'
export type ComplaintCategory = 'no_delivery' | 'low_pressure' | 'billing' | 'equipment' | 'other'
export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cash'
export type MaintenanceType = 'routine' | 'breakdown' | 'inspection'
export type SensorType = 'pressure' | 'flow' | 'temperature' | 'level'

export interface Database {
  public: {
    Tables: {
      users: {
        Row: User
        Insert: Omit<User, 'id' | 'created_at' | 'unique_id'>
        Update: Partial<Omit<User, 'id' | 'created_at' | 'unique_id'>>
      }
      zones: {
        Row: Zone
        Insert: Omit<Zone, 'id' | 'created_at'>
        Update: Partial<Omit<Zone, 'id' | 'created_at'>>
      }
      plants: {
        Row: Plant
        Insert: Omit<Plant, 'id' | 'created_at'>
        Update: Partial<Omit<Plant, 'id' | 'created_at'>>
      }
      production_logs: {
        Row: ProductionLog
        Insert: Omit<ProductionLog, 'id' | 'created_at' | 'efficiency_pct'>
        Update: Partial<Omit<ProductionLog, 'id' | 'created_at'>>
      }
      deliveries: {
        Row: Delivery
        Insert: Omit<Delivery, 'id' | 'created_at'>
        Update: Partial<Omit<Delivery, 'id' | 'created_at'>>
      }
      invoices: {
        Row: Invoice
        Insert: Omit<Invoice, 'id' | 'created_at'>
        Update: Partial<Omit<Invoice, 'id' | 'created_at'>>
      }
      complaints: {
        Row: Complaint
        Insert: Omit<Complaint, 'id' | 'created_at'>
        Update: Partial<Omit<Complaint, 'id' | 'created_at'>>
      }
      audit_logs: {
        Row: AuditLog
        Insert: Omit<AuditLog, 'id' | 'created_at'>
        Update: never // immutable
      }
    }
  }
}

// ─── Entity Types ──────────────────────────────────────────────────────────────

export interface User {
  id: string                  // UUID (Supabase auth uid)
  unique_id: string           // e.g. ADM-0001, DST-0042
  role: UserRole
  status: UserStatus
  name: string
  phone: string
  email: string | null
  zone_id: string | null
  language_pref: 'en' | 'hi' | 'mr'
  proof_document_url: string | null
  proof_type: string | null   // 'aadhaar' | 'gstin' | 'license' | 'id_card'
  avatar_url: string | null
  notes: string | null        // Admin notes on user
  created_at: string
  updated_at: string
}

export interface Zone {
  id: string
  name: string
  admin_id: string
  geom: unknown | null        // PostGIS polygon
  status: ZoneStatus
  distributor_count: number   // computed / view
  consumer_count: number      // computed / view
  plant_count: number         // computed / view
  created_at: string
}

export interface Plant {
  id: string
  unique_id: string           // PRD-PLT-0001
  producer_id: string
  zone_id: string
  name: string
  capacity_m3: number
  location: unknown | null    // PostGIS point
  address: string | null
  status: PlantStatus
  installed_at: string
  created_at: string
}

export interface ProductionLog {
  id: string
  plant_id: string
  date: string
  feedstock_kg: number
  gas_produced_m3: number
  efficiency_pct: number      // computed: gas_produced_m3 / (feedstock_kg * 0.4) * 100
  temperature_c: number | null
  pressure_kpa: number | null
  notes: string | null
  logged_by: string
  created_at: string
}

export interface Delivery {
  id: string
  unique_id: string           // DST-DLV-0001
  consumer_id: string
  distributor_id: string
  zone_id: string
  scheduled_at: string
  completed_at: string | null
  quantity_m3: number
  status: DeliveryStatus
  proof_photo_url: string | null
  gps_lat: number | null
  gps_lng: number | null
  notes: string | null
  created_at: string
}

export interface Invoice {
  id: string
  unique_id: string           // INV-2024-00001
  consumer_id: string
  connection_id: string
  period_start: string
  period_end: string
  units_consumed: number
  unit_rate: number
  fixed_charge: number
  total_amount: number
  status: InvoiceStatus
  due_date: string
  paid_at: string | null
  created_at: string
}

export interface Complaint {
  id: string
  unique_id: string           // TKT-0001
  consumer_id: string
  distributor_id: string | null
  zone_id: string
  category: ComplaintCategory
  description: string
  status: ComplaintStatus
  priority: 'low' | 'medium' | 'high'
  photo_url: string | null
  resolved_at: string | null
  resolution_notes: string | null
  created_at: string
}

export interface AuditLog {
  id: string
  user_id: string
  action: string
  entity_type: string
  entity_id: string
  old_value: Record<string, unknown> | null
  new_value: Record<string, unknown> | null
  ip_address: string | null
  created_at: string
}

// ─── UI / Helper Types ─────────────────────────────────────────────────────────

export interface DashboardStats {
  total_users: number
  active_users: number
  pending_approvals: number
  total_zones: number
  total_plants: number
  gas_produced_today_m3: number
  deliveries_today: number
  deliveries_completed: number
  revenue_this_month: number
  open_complaints: number
}

export interface UserWithZone extends User {
  zone?: Pick<Zone, 'id' | 'name'>
}
