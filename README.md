# SolarConnect – Solar System Registration & Installation Services Platform

SolarConnect is a full-stack web application for rooftop solar system registration, dynamic cost & PM Surya Ghar subsidy estimation, real-time application tracking, DISCOM documentation verification, service appointment scheduling, and administrative operations.

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Recharts, Lucide React
- **Backend**: Node.js 22, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, `multer` (secure file uploads), `pdfkit` (PDF registration receipts), Server-Sent Events (SSE) for real-time updates
- **Database**: Built-in Node.js SQLite (`node:sqlite` with WAL mode & relational foreign keys) + optional Supabase PostgreSQL & Storage schema (`supabase/schema.sql`)

## Key Features

1. **Homepage & SEO**: Solar-themed responsive UI (navy, green, yellow, white), 5-step process guide, benefits, testimonials, FAQ accordion, WhatsApp quick support button, Google Maps location embed, and real-time contact enquiry form.
2. **Customer & Solar System Registration (`/register-solar`)**: Full customer, electricity connection (consumer number, DISCOM, monthly bill), capacity (`1, 2, 3, 5, 10 kW`), system type (`On-Grid`, `Off-Grid`, `Hybrid`), rooftop readiness, and multi-document upload with unique Application ID generation (`SC-2026-XXXXXX`) and downloadable PDF receipt.
3. **PM Surya Ghar Subsidy Assistance (`/subsidy`)**: Subsidy structure table, eligibility criteria, step-by-step guidance, interactive document checklist, live readiness tracker, link to `https://pmsuryaghar.gov.in/`, and clear non-affiliation disclaimer.
4. **Dynamic Solar Cost Calculator (`/calculator`)**: Real-time backend calculation for installation cost, eligible subsidy estimate, net cost, monthly/annual savings, payback period, and 25-year cumulative savings Recharts graph.
5. **Customer Dashboard (`/dashboard`)**: Profile editing, 7-stage status tracker, protected document viewer/re-upload, PDF receipt download, service request booking, and live SSE notifications.
6. **Admin Operations Panel (`/admin`)**: Role-protected dashboard with KPIs, Recharts analytics, customer & application search/filtering/pagination, 7-status updates with instant customer notifications, document verification (`Verified`/`Rejected`), service ticket dispatch, enquiry management, and CSV exports.

## Local Setup

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```
2. **Configure environment variables**:
   - Copy `.env.example` values into `backend/.env` and `frontend/.env` (already preconfigured for local development).
   - Change `JWT_SECRET` before production deployment.
3. **Seed demo records (optional)**:
   ```bash
   npm run seed
   ```
   *(Server also auto-seeds demo records on startup when `ENABLE_DEMO_MODE=true` and the database is empty. All demo records are clearly badged.)*
4. **Run locally**:
   ```bash
   ./start.sh
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5001/api/public/health`

## Production Deployment

### Option A: Single Container (Docker / Render / Railway / Fly.io)
The `Dockerfile` builds the React frontend (`frontend/dist`) and serves both the API and static SPA from Express on port `5001`:
```bash
docker compose up --build -d
```
Mount persistent volumes for `/app/backend/data` and `/app/backend/uploads`.

### Option B: Cloud Postgres & Storage (Supabase)
Apply `supabase/schema.sql` in your Supabase SQL Editor to provision `profiles`, `applications`, `documents`, `service_requests`, RLS policies, and the private `solar-documents` storage bucket.
