# Giveness (عطاء) - Mosque Donation Platform

## Overview
A mosque donation platform for Abha, Saudi Arabia. Connects donors with mosques needing maintenance or new construction. Features role-based access (user, supervisor, admin), transparent project tracking, and AI-powered tools.

## Current State
- Fully functional MVP with PostgreSQL database, REST API, and React frontend
- All pages connected to real API data
- Seed data loaded with 5 mosques, 4 projects, 4 users in Abha region
- AI features: chatbot support, proximity sorting, priority scoring

## Architecture
- **Database**: PostgreSQL (Neon-backed via Replit) with Drizzle ORM
- **Backend**: Express.js with TypeScript, REST API
- **Frontend**: React + TypeScript, Vite, TailwindCSS, shadcn/ui
- **Routing**: wouter (frontend), Express (backend)
- **State**: @tanstack/react-query for server state, React context for auth

## Key Files
- `shared/schema.ts` - Database schema (8 tables), Zod validation schemas, types
- `server/db.ts` - Database connection
- `server/storage.ts` - Storage interface + Drizzle implementation
- `server/routes.ts` - All API routes (30+ endpoints)
- `server/seed.ts` - Seed data script
- `client/src/lib/api.ts` - Frontend API helper
- `client/src/lib/auth-context.tsx` - Authentication context
- `client/src/lib/i18n.tsx` - Bilingual support (Arabic/English)
- `client/src/components/ai-chatbot.tsx` - AI support chatbot

## Database Tables
1. `users` - id (UUID), nationalId, firstName/secondName/thirdName, password, role, supervisorType
2. `mosques` - id (serial), name/nameEn, location, lat/lng
3. `reports` - id (serial), user/mosque refs, title, description, type, status, aiPriorityScore
4. `projects` - id (serial), report/supervisor refs, funding goal/raised, progress, isVerified
5. `donations` - id (serial), user/project refs, amount, type, paymentMethod
6. `feedback` - id (serial), user/project refs, rating, comment
7. `notifications` - id (serial), user ref, title/message bilingual, isRead
8. `promotion_requests` - id (serial), userId, reason, status (pending/approved/rejected), adminNotes

## User Roles
- **user** (default): Browse projects, donate, submit reports
- **supervisor**: Manage assigned projects, update progress, manage inventory
- **admin**: Dashboard stats, approve/reject reports, manage users

## Admin Access
- Shield icon on login page → dialog for access code
- Default code: ADMIN2024 (env var: ADMIN_ACCESS_CODE)

## Test Accounts (password: 123456)
- Donor: 1234567893 (فاطمة علي الشهري)
- Donor: 1234567894 (يوسف عبدالله القحطاني)
- Supervisor: 1234567891 (سارة أحمد الفايد)
- Supervisor: 1234567892 (خالد محمد العسيري)

## AI Features
1. **Chatbot** - Rule-based bilingual support chatbot (floating button)
2. **Proximity** - GET /api/projects/nearby?lat=X&lng=Y sorts by distance
3. **Priority** - POST /api/ai/priority-score — Gemini 2.5 Flash vision+text analysis of report images, description, cost → score 0-100 + Arabic explanation. Falls back to rule-based on failure.
4. **Gemini Integration** - `server/gemini.ts` with dynamic import of `@google/genai`, uses `AI_INTEGRATIONS_GEMINI_BASE_URL` + `AI_INTEGRATIONS_GEMINI_API_KEY` env vars (Replit AI Integrations, no personal API key needed)

## Recent Changes
- 2026-03-30: In-kind donations: project-detail donation dialog now has toggle between "تبرع مالي" / "تبرع عيني". In-kind form collects contactPhone + inKindDetails. Donations table gets new `contactPhone` column. New supervisor page `/in-kind-donations` shows all in-kind donations for supervisor's projects (donor name, phone, details, project, date). Added to supervisor bottom nav. New API: GET /api/donations/in-kind/supervisor/:id.
- 2026-03-30: Notifications & communication: Bell icon in Header now opens real notifications Sheet (fetches from API, mark-read/mark-all-read). Admin dashboard bell also connected. User dashboard gains "التواصل والدعم" section (triggers chatbot). Admin contact cards (supervisors/users) trigger chatbot. Admin avatar opens profile Sheet with change-password link + logout. Admin dashboard: removed "إشراف المشاريع" section and "إجمالي التبرعات" card.
- 2026-03-30: Admin monitoring dashboard: new page `/monitoring` (admin-only) with stats cards, reports status bars, projects-by-region breakdown, interactive Leaflet map (mosques=green, projects colored by AI priority), supervisor performance table (projects, completion rate, avg response days). Accessible via admin dashboard card and bottom nav. New API endpoints: GET /api/admin/monitoring-stats and GET /api/admin/supervisor-performance. leaflet + react-leaflet installed.
- 2026-03-29: Gemini AI priority scoring: replaces rule-based algorithm with Gemini 2.5 Flash vision+text analysis of report images + description + cost → score 0-100 + Arabic explanation stored in `aiPriorityExplanation` on projects table. Color-coded score display in project cards and detail page. Admin approve flow calls AI before creating project.
- 2026-02-28: Supervisor dashboard redesign: welcome greeting, stats cards (assigned/completed), support chat button, project overview
- 2026-02-28: Supervisor progress page: shows all assigned projects, tap to open update dialog with milestones, photos, remarks
- 2026-02-28: Supervisor bottom nav: removed inventory, added projects page (browse & donate like regular user)
- 2026-02-28: Admin report review workflow: full details dialog with image carousel, submitter stats, funding goal input, supervisor assignment, reject with reason, notifications on accept/reject
- 2026-02-28: Added user report stats API endpoint (GET /api/users/:id/report-stats)
- 2026-02-28: Added notification creation endpoint (POST /api/notifications)
- 2026-02-28: Real image upload in report page (base64 compressed, 50MB body limit)
- 2026-02-23: Added promotion request system (user→supervisor), password change, profile page redesign
- 2026-02-23: User dashboard redesigned with contribution stats and impact section
- 2026-02-23: Password validation (8+ chars, uppercase, lowercase, number, special char)
- 2026-02-15: Initial MVP complete with all features
- Database seeded with Abha mosques and sample data
- All frontend pages migrated from mock to real API data
