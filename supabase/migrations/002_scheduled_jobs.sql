-- ============================================================
-- BiogasOS — Scheduled Jobs (pg_cron)
-- Migration 002 — Background automation
-- ============================================================

-- Auto-overdue invoice sweep — daily at 1am IST (UTC+5:30 → 19:30 UTC prev day)
SELECT cron.schedule(
  'overdue-invoice-sweep',
  '30 19 * * *',
  $$
  UPDATE invoices
  SET status = 'overdue'
  WHERE status = 'sent'
    AND due_date < CURRENT_DATE;
  $$
);

-- Monthly invoice generation — 1st of each month at 2am IST
SELECT cron.schedule(
  'monthly-invoice-generation',
  '30 20 1 * *',
  $$
  -- Generate invoices for all active connections in the previous month
  WITH prev_month AS (
    SELECT
      date_trunc('month', CURRENT_DATE - INTERVAL '1 month') AS period_start,
      date_trunc('month', CURRENT_DATE) - INTERVAL '1 day'   AS period_end
  ),
  new_invoices AS (
    SELECT
      c.id AS connection_id,
      c.consumer_id,
      pm.period_start::DATE,
      pm.period_end::DATE,
      COALESCE(SUM(ur.units_consumed_m3), 0) AS units_consumed,
      COALESCE(rp.price_per_m3, 45)          AS unit_rate,
      COALESCE(rp.fixed_monthly_charge, 120) AS fixed_charge
    FROM connections c
    CROSS JOIN prev_month pm
    LEFT JOIN usage_readings ur
      ON ur.connection_id = c.id
      AND ur.reading_date BETWEEN pm.period_start AND pm.period_end
    LEFT JOIN rate_plans rp ON rp.id = c.rate_plan_id AND rp.is_active = TRUE
    WHERE c.status = 'active'
    GROUP BY c.id, c.consumer_id, pm.period_start, pm.period_end, rp.price_per_m3, rp.fixed_monthly_charge
  )
  INSERT INTO invoices (
    unique_id, consumer_id, connection_id,
    period_start, period_end,
    units_consumed, unit_rate, fixed_charge,
    status, due_date
  )
  SELECT
    'INV-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(nextval('invoice_seq')::TEXT, 5, '0'),
    ni.consumer_id,
    ni.connection_id,
    ni.period_start,
    ni.period_end,
    ni.units_consumed,
    ni.unit_rate,
    ni.fixed_charge,
    'sent',
    (ni.period_end + INTERVAL '15 days')::DATE
  FROM new_invoices ni
  WHERE NOT EXISTS (
    SELECT 1 FROM invoices
    WHERE connection_id = ni.connection_id
      AND period_start = ni.period_start
  );
  $$
);

-- Predictive maintenance alert — daily at 3am IST
SELECT cron.schedule(
  'predictive-maintenance-check',
  '30 21 * * *',
  $$
  -- Flag plants whose output dropped >15% below 7-day rolling average
  WITH rolling AS (
    SELECT
      plant_id,
      AVG(gas_produced_m3) OVER (
        PARTITION BY plant_id
        ORDER BY date
        ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING
      ) AS avg_7d,
      gas_produced_m3,
      date
    FROM production_logs
    WHERE date >= CURRENT_DATE - INTERVAL '8 days'
  ),
  anomalies AS (
    SELECT plant_id, gas_produced_m3, avg_7d
    FROM rolling
    WHERE date = CURRENT_DATE - INTERVAL '1 day'
      AND avg_7d > 0
      AND gas_produced_m3 < (avg_7d * 0.85)
      AND NOT EXISTS (
        SELECT 1 FROM maintenance_logs ml
        WHERE ml.plant_id = rolling.plant_id
          AND ml.scheduled_at::DATE = CURRENT_DATE - INTERVAL '1 day'
      )
  )
  -- In production: call Edge Function to send SMS/push notifications
  -- For now: insert maintenance_logs with auto-flag
  INSERT INTO maintenance_logs (plant_id, type, scheduled_at, notes, status)
  SELECT
    plant_id,
    'inspection',
    NOW(),
    FORMAT('Auto-alert: output %.1f m³ vs 7d avg %.1f m³ (%.0f%% drop)',
      gas_produced_m3, avg_7d,
      ((avg_7d - gas_produced_m3) / avg_7d * 100)
    ),
    'scheduled'
  FROM anomalies
  ON CONFLICT DO NOTHING;
  $$
);

-- Cleanup old sensor readings older than 90 days (keep storage lean)
SELECT cron.schedule(
  'sensor-data-cleanup',
  '0 0 * * 0',  -- every Sunday midnight UTC
  $$
  DELETE FROM sensor_readings WHERE recorded_at < NOW() - INTERVAL '90 days';
  $$
);

-- ─── Invoice sequence ─────────────────────────────────────────────────────────
CREATE SEQUENCE IF NOT EXISTS invoice_seq START 1;
