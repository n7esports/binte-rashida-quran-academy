# Binte Rashida Quran Academy

Full-stack Next.js (App Router, TypeScript) + Tailwind CSS + Supabase web application for **Binte Rashida Quran Academy**.

## Brand Assets
Drop your exported logo files into `public/images/`:
- `public/images/logo-light.png` (for light backgrounds / header)
- `public/images/logo-dark.png` (for dark backgrounds / footer)

The `BrandLogo` component automatically loads them and falls back cleanly to a serif wordmark if they are not yet present.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Supabase and email credentials (Resend or SMTP).
3. Run the database schema and seed scripts in your Supabase SQL Editor:
   - `supabase/schema.sql`
   - `supabase/seed.sql`
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open:
   - Public Landing Page: `/`
   - Admin & Teacher Dashboard: `/admin`
   - Parent Portal: `/portal`

## API Routes
- `GET /api/programs` — Returns active academy programs, FAQs, and published testimonials.
- `POST /api/trials` — Validates with Zod, applies IP rate limiting, saves to `trial_requests`, generates a unique `BRQA-XXXXXX` code, and sends confirmation emails.
- `POST /api/admin/attendance` — Records student attendance and triggers a missed-class parent email alert when marked `absent`.
- `POST /api/admin/trials/convert` — Converts an approved trial request into an active `students` record.

## Deployment (Vercel)
Push this repository to GitHub, import it into Vercel, add the environment variables from `.env.example`, and deploy.
