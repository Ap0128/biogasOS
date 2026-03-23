# BiogasOS — Distribution Management System

A production-grade, multi-role web application for managing biogas production, distribution, and consumer billing across Maharashtra, India.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router) |
| Styling | Tailwind CSS + shadcn/ui |
| Animations | Framer Motion |
| Charts | Recharts |
| Database | Supabase (PostgreSQL + PostGIS) |
| Auth | Supabase Auth (OTP phone login) |
| Realtime | Supabase Realtime |
| Storage | Supabase Storage |
| Scheduled Jobs | Supabase pg_cron |
| Validation | Zod |
| Deployment | Vercel + Supabase Cloud |

---

## Project Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/          — OTP phone login
│   │   ├── signup/         — 5-step registration with role + proof
│   │   └── pending/        — Awaiting admin approval
│   ├── (admin)/admin/
│   │   ├── page.tsx        — Dashboard
│   │   ├── approvals/      — Review pending users
│   │   ├── users/          — User management
│   │   ├── zones/          — Zone management
│   │   ├── pricing/        — Rate plan management
│   │   └── audit/          — Immutable audit log
│   ├── (distributor)/distributor/
│   │   └── page.tsx        — Run sheet + delivery management
│   ├── (producer)/producer/
│   │   └── page.tsx        — Plant health + production logging
│   ├── (consumer)/consumer/
│   │   ├── page.tsx        — Bill overview + delivery status
│   │   ├── bills/          — Invoice list + UPI payment
│   │   └── support/        — Raise and track complaints
│   └── api/
│       ├── auth/callback/  — Supabase auth callback
│       ├── users/          — Create, update status
│       ├── zones/          — CRUD
│       ├── pricing/        — CRUD
│       ├── production/log/ — Log daily production
│       ├── deliveries/     — Mark deliveries complete
│       └── complaints/     — Raise new complaint
├── components/
│   ├── admin/              — All admin portal components
│   ├── distributor/        — Mobile-first distributor components
│   ├── producer/           — Producer portal components
│   ├── consumer/           — Simplified consumer components
│   └── shared/             — StatusBadge, RoleBadge
├── lib/
│   ├── supabase/           — client / server / admin / middleware
│   ├── validations/        — Zod schemas
│   └── utils.ts            — cn, formatters, ID generators
├── middleware.ts            — Role-based route protection
└── types/                  — TypeScript DB types
supabase/
└── migrations/
    ├── 001_initial_schema.sql  — All tables, indexes, RLS policies
    └── 002_scheduled_jobs.sql  — pg_cron automation
```

---

## Quick Start

### 1. Clone and install

```bash
git clone <repo>
cd biogas-system
npm install
```

### 2. Create Supabase project

1. Go to [supabase.com](https://supabase.com) → New project
2. Copy your **Project URL** and **anon key** from Settings → API
3. Copy your **service role key** (keep this secret)

### 3. Configure environment

```bash
cp .env.example .env.local
# Fill in your Supabase credentials
```

### 4. Run database migrations

In Supabase **SQL Editor**, run each migration file in order:

```bash
# 1. Core schema
supabase/migrations/001_initial_schema.sql

# 2. Scheduled jobs (requires pg_cron extension)
supabase/migrations/002_scheduled_jobs.sql
```

Or via Supabase CLI:
```bash
npx supabase db push
```

### 5. Configure Supabase Auth

In Supabase Dashboard → Authentication → Settings:
- Enable **Phone** provider
- Set SMS provider (Twilio or MSG91)
- Add `http://localhost:3000/api/auth/callback` to Redirect URLs

### 6. Create Storage Buckets

In Supabase Dashboard → Storage → New bucket:
- `documents` (private) — user proof documents
- `delivery-proofs` (private) — delivery confirmation photos
- `invoices` (private) — generated invoice PDFs

### 7. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Unique ID System

Every user gets a role-prefixed unique ID assigned at registration:

| Role | Format | Example |
|---|---|---|
| Admin | `ADM-NNNN` | `ADM-0001` |
| Distributor | `DST-NNNN` | `DST-0042` |
| Producer | `PRD-NNNN` | `PRD-0007` |
| Consumer | `CSM-NNNN` | `CSM-1204` |
| Plant | `PLT-NNNN` | `PLT-0003` |
| Invoice | `INV-YYYY-NNNNN` | `INV-2025-00042` |
| Delivery | `DLV-NNNNN` | `DLV-00891` |
| Ticket | `TKT-NNNN` | `TKT-0056` |

---

## Role Access Matrix

| Feature | Admin | Distributor | Producer | Consumer |
|---|---|---|---|---|
| All users / all zones | ✅ | ❌ | ❌ | ❌ |
| Approve / suspend users | ✅ | ❌ | ❌ | ❌ |
| Zone management | ✅ | ❌ | ❌ | ❌ |
| Pricing / rate plans | ✅ | ❌ | ❌ | ❌ |
| Audit log | ✅ | ❌ | ❌ | ❌ |
| Delivery run sheet | ❌ | ✅ (own zone) | ❌ | ❌ |
| Mark delivery complete | ❌ | ✅ | ❌ | ❌ |
| Production logging | ❌ | ❌ | ✅ (own plants) | ❌ |
| Maintenance logs | ❌ | ❌ | ✅ (own plants) | ❌ |
| View own bills | ❌ | ❌ | ❌ | ✅ |
| Pay bills | ❌ | ❌ | ❌ | ✅ |
| Raise complaints | ❌ | ❌ | ❌ | ✅ |

All enforced at **PostgreSQL RLS level** — not just the application layer.

---

## Security Architecture

- **Row Level Security (RLS)**: Every table has policies. A consumer querying `invoices` gets only their own rows — enforced at the DB level.
- **JWT Auth**: All API calls verified via Supabase JWT. Middleware validates role before routing.
- **Service Role isolation**: Admin client (`SUPABASE_SERVICE_ROLE_KEY`) only used server-side for admin operations.
- **Input validation**: All API inputs validated with Zod before touching the database.
- **Audit log immutability**: Trigger-level protection prevents any UPDATE or DELETE on `audit_logs`.
- **Environment separation**: 3 Supabase projects recommended — dev / staging / prod.

---

## Development Phases

| Phase | Scope | Status |
|---|---|---|
| **Phase 1** | Auth, admin portal, user management, zones | ✅ Built |
| **Phase 2** | Producer + distributor portals, delivery flow | ✅ Built |
| **Phase 3** | Billing, Razorpay UPI integration, invoices | 🔄 Next |
| **Phase 4** | Analytics, MNRE reports, IoT bridge, i18n | Planned |
| **Phase 5** | PWA offline, load testing, security audit | Planned |

---

## Phase 3 — Next Steps (Billing)

```
1. Wire Razorpay to /consumer/bills Pay Now button
2. Implement payment webhook at /api/payments/webhook
3. Generate invoice PDFs via Supabase Edge Functions
4. Add distributor earnings ledger dashboard
5. Add overdue invoice SMS reminders via MSG91
```

---

## Deployment

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod

# Set environment variables in Vercel Dashboard:
# NEXT_PUBLIC_SUPABASE_URL
# NEXT_PUBLIC_SUPABASE_ANON_KEY
# SUPABASE_SERVICE_ROLE_KEY
```

---

## License

Confidential — Internal project planning document.
