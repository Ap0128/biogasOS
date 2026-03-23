-- ============================================================
-- BiogasOS — Complete Database Schema
-- Migration 001 — Initial setup
-- Run in Supabase SQL Editor or via CLI
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- ─── ENUMS ────────────────────────────────────────────────────────────────────

CREATE TYPE user_role     AS ENUM ('admin', 'distributor', 'producer', 'consumer');
CREATE TYPE user_status   AS ENUM ('pending', 'active', 'suspended', 'rejected');
CREATE TYPE zone_status   AS ENUM ('active', 'inactive');
CREATE TYPE plant_status  AS ENUM ('active', 'maintenance', 'offline');
CREATE TYPE delivery_status AS ENUM ('scheduled', 'in_transit', 'completed', 'failed');
CREATE TYPE invoice_status  AS ENUM ('draft', 'sent', 'paid', 'overdue');
CREATE TYPE complaint_status AS ENUM ('open', 'in_progress', 'resolved', 'closed');
CREATE TYPE complaint_category AS ENUM ('no_delivery', 'low_pressure', 'billing', 'equipment', 'other');
CREATE TYPE payment_method AS ENUM ('upi', 'card', 'netbanking', 'cash');
CREATE TYPE maintenance_type AS ENUM ('routine', 'breakdown', 'inspection');
CREATE TYPE sensor_type AS ENUM ('pressure', 'flow', 'temperature', 'level');
CREATE TYPE disposal_method AS ENUM ('sold', 'used', 'waste');
CREATE TYPE complaint_priority AS ENUM ('low', 'medium', 'high');
CREATE TYPE reading_source AS ENUM ('manual', 'iot', 'estimated');

-- ─── CORE TABLES ──────────────────────────────────────────────────────────────

-- Zones (created before users because users reference zones)
CREATE TABLE zones (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  admin_id    UUID NOT NULL,                        -- FK set after users table
  geom        GEOMETRY(POLYGON, 4326),              -- PostGIS polygon
  status      zone_status NOT NULL DEFAULT 'active',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Users (extends Supabase auth.users via id)
CREATE TABLE users (
  id                   UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  unique_id            TEXT NOT NULL UNIQUE,         -- ADM-0001, DST-0042, etc.
  role                 user_role   NOT NULL,
  status               user_status NOT NULL DEFAULT 'pending',
  name                 TEXT NOT NULL,
  phone                TEXT NOT NULL UNIQUE,
  email                TEXT,
  zone_id              UUID REFERENCES zones(id) ON DELETE SET NULL,
  language_pref        TEXT NOT NULL DEFAULT 'en' CHECK (language_pref IN ('en', 'hi', 'mr')),
  proof_document_url   TEXT,
  proof_type           TEXT,
  avatar_url           TEXT,
  notes                TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add FK from zones back to users (admin_id)
ALTER TABLE zones ADD CONSTRAINT zones_admin_id_fkey
  FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE RESTRICT;

-- Plants (biogas production plants)
CREATE TABLE plants (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  unique_id     TEXT NOT NULL UNIQUE,               -- PLT-0001
  producer_id   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  zone_id       UUID NOT NULL REFERENCES zones(id)  ON DELETE RESTRICT,
  name          TEXT NOT NULL,
  capacity_m3   NUMERIC(10, 2) NOT NULL CHECK (capacity_m3 > 0),
  location      GEOMETRY(POINT, 4326),
  address       TEXT,
  status        plant_status NOT NULL DEFAULT 'active',
  installed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── PRODUCTION TABLES ────────────────────────────────────────────────────────

CREATE TABLE production_logs (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plant_id         UUID NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  date             DATE NOT NULL,
  feedstock_kg     NUMERIC(10, 2) NOT NULL CHECK (feedstock_kg >= 0),
  gas_produced_m3  NUMERIC(10, 3) NOT NULL CHECK (gas_produced_m3 >= 0),
  efficiency_pct   NUMERIC(5, 2) GENERATED ALWAYS AS (
                     CASE WHEN feedstock_kg > 0
                     THEN ROUND((gas_produced_m3 / (feedstock_kg * 0.4)) * 100, 2)
                     ELSE 0 END
                   ) STORED,
  temperature_c    NUMERIC(5, 2),
  pressure_kpa     NUMERIC(7, 2),
  notes            TEXT,
  logged_by        UUID NOT NULL REFERENCES users(id),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(plant_id, date)                            -- one log per plant per day
);

CREATE TABLE maintenance_logs (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plant_id       UUID NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  type           maintenance_type NOT NULL,
  scheduled_at   TIMESTAMPTZ NOT NULL,
  completed_at   TIMESTAMPTZ,
  technician_id  UUID REFERENCES users(id),
  cost           NUMERIC(10, 2),
  notes          TEXT,
  status         TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sensor_readings (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plant_id    UUID NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  sensor_type sensor_type NOT NULL,
  value       NUMERIC(12, 4) NOT NULL,
  unit        TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── DISTRIBUTION TABLES ──────────────────────────────────────────────────────

CREATE TABLE inventory (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  distributor_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  zone_id             UUID NOT NULL REFERENCES zones(id),
  gas_available_m3    NUMERIC(10, 3) NOT NULL DEFAULT 0 CHECK (gas_available_m3 >= 0),
  last_replenished_at TIMESTAMPTZ,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(distributor_id, zone_id)
);

CREATE TABLE deliveries (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  unique_id       TEXT NOT NULL UNIQUE,             -- DLV-00001
  consumer_id     UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  distributor_id  UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  zone_id         UUID NOT NULL REFERENCES zones(id),
  scheduled_at    TIMESTAMPTZ NOT NULL,
  completed_at    TIMESTAMPTZ,
  quantity_m3     NUMERIC(8, 3) NOT NULL CHECK (quantity_m3 > 0),
  status          delivery_status NOT NULL DEFAULT 'scheduled',
  proof_photo_url TEXT,
  gps_lat         NUMERIC(10, 7),
  gps_lng         NUMERIC(10, 7),
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE routes (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  distributor_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date             DATE NOT NULL,
  stop_order       JSONB NOT NULL DEFAULT '[]',      -- [{consumer_id, quantity_m3, address}]
  optimized_at     TIMESTAMPTZ,
  total_distance_km NUMERIC(8, 2),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(distributor_id, date)
);

CREATE TABLE digestate_logs (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plant_id       UUID NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  date           DATE NOT NULL,
  quantity_kg    NUMERIC(10, 2) NOT NULL CHECK (quantity_kg >= 0),
  disposal_type  disposal_method NOT NULL DEFAULT 'waste',
  buyer_id       UUID REFERENCES users(id),
  price_per_kg   NUMERIC(6, 2),
  total_amount   NUMERIC(10, 2) GENERATED ALWAYS AS (
                   CASE WHEN price_per_kg IS NOT NULL
                   THEN ROUND(quantity_kg * price_per_kg, 2) ELSE NULL END
                 ) STORED,
  notes          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── CONSUMER & BILLING TABLES ────────────────────────────────────────────────

CREATE TABLE rate_plans (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                TEXT NOT NULL,
  zone_id             UUID REFERENCES zones(id) ON DELETE SET NULL,  -- null = global
  price_per_m3        NUMERIC(8, 2) NOT NULL CHECK (price_per_m3 >= 0),
  fixed_monthly_charge NUMERIC(8, 2) NOT NULL DEFAULT 0,
  effective_from      DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active           BOOLEAN NOT NULL DEFAULT TRUE,
  created_by          UUID NOT NULL REFERENCES users(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE connections (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  consumer_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  zone_id          UUID NOT NULL REFERENCES zones(id),
  meter_id         TEXT NOT NULL UNIQUE,
  rate_plan_id     UUID REFERENCES rate_plans(id) ON DELETE SET NULL,
  connection_date  DATE NOT NULL DEFAULT CURRENT_DATE,
  status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'terminated')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE usage_readings (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  connection_id    UUID NOT NULL REFERENCES connections(id) ON DELETE CASCADE,
  reading_date     DATE NOT NULL,
  units_consumed_m3 NUMERIC(10, 3) NOT NULL CHECK (units_consumed_m3 >= 0),
  previous_reading  NUMERIC(10, 3),
  recorded_by       UUID REFERENCES users(id),
  source            reading_source NOT NULL DEFAULT 'manual',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE invoices (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  unique_id       TEXT NOT NULL UNIQUE,             -- INV-2025-00001
  consumer_id     UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  connection_id   UUID NOT NULL REFERENCES connections(id),
  period_start    DATE NOT NULL,
  period_end      DATE NOT NULL,
  units_consumed  NUMERIC(10, 3) NOT NULL DEFAULT 0,
  unit_rate       NUMERIC(8, 2) NOT NULL,
  fixed_charge    NUMERIC(8, 2) NOT NULL DEFAULT 0,
  total_amount    NUMERIC(10, 2) GENERATED ALWAYS AS (
                    ROUND((units_consumed * unit_rate) + fixed_charge, 2)
                  ) STORED,
  status          invoice_status NOT NULL DEFAULT 'draft',
  due_date        DATE NOT NULL,
  paid_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id      UUID NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
  method          payment_method NOT NULL DEFAULT 'upi',
  transaction_ref TEXT,
  gateway         TEXT DEFAULT 'razorpay',
  amount          NUMERIC(10, 2) NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed', 'refunded')),
  gateway_response JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── SUPPORT & COMMUNICATION ──────────────────────────────────────────────────

CREATE TABLE complaints (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  unique_id        TEXT NOT NULL UNIQUE,            -- TKT-0001
  consumer_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  distributor_id   UUID REFERENCES users(id) ON DELETE SET NULL,
  zone_id          UUID NOT NULL REFERENCES zones(id),
  category         complaint_category NOT NULL DEFAULT 'other',
  description      TEXT NOT NULL,
  status           complaint_status NOT NULL DEFAULT 'open',
  priority         complaint_priority NOT NULL DEFAULT 'medium',
  photo_url        TEXT,
  resolved_at      TIMESTAMPTZ,
  resolution_notes TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE announcements (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  zone_id      UUID REFERENCES zones(id) ON DELETE CASCADE,  -- null = system-wide
  title        TEXT NOT NULL,
  body         TEXT NOT NULL,
  created_by   UUID NOT NULL REFERENCES users(id),
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at   TIMESTAMPTZ,
  language     TEXT NOT NULL DEFAULT 'en',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Audit log (IMMUTABLE — no UPDATE or DELETE allowed)
CREATE TABLE audit_logs (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES users(id),
  action       TEXT NOT NULL,
  entity_type  TEXT NOT NULL,
  entity_id    TEXT NOT NULL,
  old_value    JSONB,
  new_value    JSONB,
  ip_address   INET,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Carbon offsets tracking
CREATE TABLE carbon_offsets (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plant_id             UUID NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  period_start         DATE NOT NULL,
  period_end           DATE NOT NULL,
  gas_produced_m3      NUMERIC(12, 3) NOT NULL,
  estimated_co2_saved_kg NUMERIC(12, 3) GENERATED ALWAYS AS (
                          ROUND(gas_produced_m3 * 2.204, 3)   -- ~2.204 kg CO2 per m3 biogas vs fossil fuel
                        ) STORED,
  calculation_method   TEXT NOT NULL DEFAULT 'IPCC_2006',
  export_ready         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── INDEXES ──────────────────────────────────────────────────────────────────

-- Users
CREATE INDEX idx_users_role     ON users(role);
CREATE INDEX idx_users_status   ON users(status);
CREATE INDEX idx_users_zone_id  ON users(zone_id);
CREATE INDEX idx_users_phone    ON users(phone);
CREATE INDEX idx_users_unique_id ON users(unique_id);

-- Production
CREATE INDEX idx_production_plant_date ON production_logs(plant_id, date DESC);
CREATE INDEX idx_production_date       ON production_logs(date DESC);

-- Distribution
CREATE INDEX idx_deliveries_consumer    ON deliveries(consumer_id);
CREATE INDEX idx_deliveries_distributor ON deliveries(distributor_id);
CREATE INDEX idx_deliveries_scheduled   ON deliveries(scheduled_at);
CREATE INDEX idx_deliveries_status      ON deliveries(status);

-- Billing
CREATE INDEX idx_invoices_consumer ON invoices(consumer_id);
CREATE INDEX idx_invoices_status   ON invoices(status);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);
CREATE INDEX idx_payments_invoice  ON payments(invoice_id);

-- Complaints
CREATE INDEX idx_complaints_consumer    ON complaints(consumer_id);
CREATE INDEX idx_complaints_distributor ON complaints(distributor_id);
CREATE INDEX idx_complaints_status      ON complaints(status);
CREATE INDEX idx_complaints_zone        ON complaints(zone_id);

-- Audit
CREATE INDEX idx_audit_user       ON audit_logs(user_id);
CREATE INDEX idx_audit_action     ON audit_logs(action);
CREATE INDEX idx_audit_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_entity     ON audit_logs(entity_type, entity_id);

-- Sensor (time-series)
CREATE INDEX idx_sensor_plant_time ON sensor_readings(plant_id, recorded_at DESC);

-- PostGIS spatial
CREATE INDEX idx_zones_geom  ON zones USING GIST(geom);
CREATE INDEX idx_plants_location ON plants USING GIST(location);

-- ─── UPDATED_AT TRIGGER ───────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at       BEFORE UPDATE ON users       FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_zones_updated_at       BEFORE UPDATE ON zones       FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_plants_updated_at      BEFORE UPDATE ON plants      FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_deliveries_updated_at  BEFORE UPDATE ON deliveries  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_invoices_updated_at    BEFORE UPDATE ON invoices    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_complaints_updated_at  BEFORE UPDATE ON complaints  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_inventory_updated_at   BEFORE UPDATE ON inventory   FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─── PREVENT AUDIT LOG MUTATIONS ─────────────────────────────────────────────

CREATE OR REPLACE FUNCTION deny_audit_mutation()
RETURNS TRIGGER AS $$ BEGIN
  RAISE EXCEPTION 'audit_logs is immutable — updates and deletes are not permitted';
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_no_update BEFORE UPDATE ON audit_logs FOR EACH ROW EXECUTE FUNCTION deny_audit_mutation();
CREATE TRIGGER trg_audit_no_delete BEFORE DELETE ON audit_logs FOR EACH ROW EXECUTE FUNCTION deny_audit_mutation();

-- ─── ROW LEVEL SECURITY ───────────────────────────────────────────────────────

ALTER TABLE users         ENABLE ROW LEVEL SECURITY;
ALTER TABLE zones         ENABLE ROW LEVEL SECURITY;
ALTER TABLE plants        ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE sensor_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory     ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries    ENABLE ROW LEVEL SECURITY;
ALTER TABLE routes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE digestate_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_plans    ENABLE ROW LEVEL SECURITY;
ALTER TABLE connections   ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices      ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments      ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaints    ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs    ENABLE ROW LEVEL SECURITY;
ALTER TABLE carbon_offsets ENABLE ROW LEVEL SECURITY;

-- Helper: get calling user's role
CREATE OR REPLACE FUNCTION auth_user_role() RETURNS TEXT AS $$
  SELECT role::TEXT FROM users WHERE id = auth.uid()
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION auth_user_zone_id() RETURNS UUID AS $$
  SELECT zone_id FROM users WHERE id = auth.uid()
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION auth_is_admin() RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM users
    WHERE id = auth.uid() AND role = 'admin' AND status = 'active'
  )
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- ── users RLS ──
CREATE POLICY users_select_own         ON users FOR SELECT USING (id = auth.uid());
CREATE POLICY users_select_admin       ON users FOR SELECT USING (auth_is_admin());
CREATE POLICY users_select_distributor ON users FOR SELECT USING (
  auth_user_role() = 'distributor' AND zone_id = auth_user_zone_id()
);
CREATE POLICY users_update_own         ON users FOR UPDATE USING (id = auth.uid());
CREATE POLICY users_update_admin       ON users FOR UPDATE USING (auth_is_admin());

-- ── zones RLS ──
CREATE POLICY zones_select_all   ON zones FOR SELECT USING (TRUE);  -- zones are visible to all authenticated
CREATE POLICY zones_mutate_admin ON zones FOR ALL    USING (auth_is_admin());

-- ── plants RLS ──
CREATE POLICY plants_select_admin     ON plants FOR SELECT USING (auth_is_admin());
CREATE POLICY plants_select_producer  ON plants FOR SELECT USING (producer_id = auth.uid());
CREATE POLICY plants_select_zone      ON plants FOR SELECT USING (
  zone_id = auth_user_zone_id()
);
CREATE POLICY plants_mutate_admin     ON plants FOR ALL USING (auth_is_admin());
CREATE POLICY plants_mutate_producer  ON plants FOR INSERT WITH CHECK (producer_id = auth.uid());

-- ── production_logs RLS ──
CREATE POLICY prod_logs_admin    ON production_logs FOR SELECT USING (auth_is_admin());
CREATE POLICY prod_logs_producer ON production_logs FOR ALL USING (
  plant_id IN (SELECT id FROM plants WHERE producer_id = auth.uid())
);

-- ── deliveries RLS ──
CREATE POLICY deliveries_consumer    ON deliveries FOR SELECT USING (consumer_id = auth.uid());
CREATE POLICY deliveries_distributor ON deliveries FOR ALL USING (
  distributor_id = auth.uid()
  OR (auth_user_role() = 'distributor' AND zone_id = auth_user_zone_id())
);
CREATE POLICY deliveries_admin       ON deliveries FOR ALL USING (auth_is_admin());

-- ── invoices RLS ──
CREATE POLICY invoices_consumer ON invoices FOR SELECT USING (consumer_id = auth.uid());
CREATE POLICY invoices_admin    ON invoices FOR ALL    USING (auth_is_admin());
CREATE POLICY invoices_distributor ON invoices FOR SELECT USING (
  auth_user_role() = 'distributor' AND
  consumer_id IN (
    SELECT id FROM users WHERE zone_id = auth_user_zone_id() AND role = 'consumer'
  )
);

-- ── payments RLS ──
CREATE POLICY payments_consumer ON payments FOR SELECT USING (
  invoice_id IN (SELECT id FROM invoices WHERE consumer_id = auth.uid())
);
CREATE POLICY payments_consumer_insert ON payments FOR INSERT WITH CHECK (
  invoice_id IN (SELECT id FROM invoices WHERE consumer_id = auth.uid())
);
CREATE POLICY payments_admin ON payments FOR ALL USING (auth_is_admin());

-- ── complaints RLS ──
CREATE POLICY complaints_consumer    ON complaints FOR ALL USING (consumer_id = auth.uid());
CREATE POLICY complaints_distributor ON complaints FOR ALL USING (
  distributor_id = auth.uid()
  OR (auth_user_role() = 'distributor' AND zone_id = auth_user_zone_id())
);
CREATE POLICY complaints_admin ON complaints FOR ALL USING (auth_is_admin());

-- ── inventory RLS ──
CREATE POLICY inventory_distributor ON inventory FOR ALL USING (distributor_id = auth.uid());
CREATE POLICY inventory_admin       ON inventory FOR ALL USING (auth_is_admin());

-- ── rate_plans RLS ──
CREATE POLICY rate_plans_read  ON rate_plans FOR SELECT USING (TRUE);
CREATE POLICY rate_plans_admin ON rate_plans FOR ALL   USING (auth_is_admin());

-- ── connections RLS ──
CREATE POLICY connections_consumer ON connections FOR SELECT USING (consumer_id = auth.uid());
CREATE POLICY connections_admin    ON connections FOR ALL    USING (auth_is_admin());

-- ── announcements RLS ──
CREATE POLICY announcements_read  ON announcements FOR SELECT USING (
  zone_id IS NULL  -- system-wide
  OR zone_id = auth_user_zone_id()
);
CREATE POLICY announcements_admin ON announcements FOR ALL USING (auth_is_admin());

-- ── audit_logs RLS ──
CREATE POLICY audit_admin       ON audit_logs FOR SELECT USING (auth_is_admin());
CREATE POLICY audit_insert_all  ON audit_logs FOR INSERT WITH CHECK (user_id = auth.uid() OR auth_is_admin());

-- ── carbon_offsets RLS ──
CREATE POLICY carbon_producer ON carbon_offsets FOR SELECT USING (
  plant_id IN (SELECT id FROM plants WHERE producer_id = auth.uid())
);
CREATE POLICY carbon_admin ON carbon_offsets FOR ALL USING (auth_is_admin());

-- ─── STORAGE BUCKETS ──────────────────────────────────────────────────────────

-- Run these via Supabase dashboard or API after creating the buckets:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('delivery-proofs', 'delivery-proofs', false);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('invoices', 'invoices', false);

-- Storage RLS
-- CREATE POLICY "Users upload own docs" ON storage.objects FOR INSERT
--   WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
-- CREATE POLICY "Users read own docs" ON storage.objects FOR SELECT
--   USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
-- CREATE POLICY "Admin read all docs" ON storage.objects FOR SELECT
--   USING (bucket_id = 'documents' AND auth_is_admin());

-- ─── SEED: DEFAULT RATE PLAN ──────────────────────────────────────────────────

-- Uncomment after creating first admin user:
-- INSERT INTO rate_plans (name, price_per_m3, fixed_monthly_charge, created_by)
-- VALUES ('Standard Residential', 45.00, 120.00, '<admin_user_id>');
