# Giveness (عطاء) — Mosque Donation Platform

A full-stack web platform that connects donors with mosques in the Abha region (Saudi Arabia) that need maintenance or new construction. Built as a graduation project.

منصة تبرعات للمساجد في منطقة أبها، تربط المتبرعين بالمساجد التي تحتاج إلى صيانة أو بناء، مع متابعة شفافة لتقدم المشاريع. (مشروع تخرج)

## Features

- **Role-based access**: donor (user), supervisor, and admin, each with its own dashboard
- **Reports → projects workflow**: users report mosque issues with photos; admins review, set a funding goal, and assign a supervisor
- **Donations**: monetary and in-kind donations, with transparent funding and progress tracking
- **AI priority scoring**: Google Gemini analyzes report images, description and cost to give a 0–100 priority score with an Arabic explanation (falls back to rule-based scoring)
- **Proximity sorting**: shows the projects nearest to the donor
- **Admin monitoring**: statistics, an interactive Leaflet map, and supervisor performance tables
- **Notifications**, a bilingual support chatbot, and full Arabic/English (RTL) support

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, wouter, Leaflet |
| Backend | Node.js, Express, TypeScript, JWT auth, bcrypt |
| Database | PostgreSQL (Neon), Drizzle ORM, Zod |
| AI | Google Gemini 2.5 Flash (`@google/genai`) |

## Project Structure

```
client/   React frontend (pages, components, i18n, auth context)
server/   Express API (routes, storage layer, Gemini integration, seed data)
shared/   Database schema and shared types
```

## Running Locally

```bash
npm install
# set the environment variables below
npm run db:push   # create the database tables
npm run dev       # http://localhost:5000
```

Environment variables:

- `DATABASE_URL`: PostgreSQL connection string
- `ADMIN_ACCESS_CODE`: access code for the admin login
- `AI_INTEGRATIONS_GEMINI_API_KEY` / `AI_INTEGRATIONS_GEMINI_BASE_URL`: Gemini API access (optional; falls back to rule-based scoring)

## Team | فريق المشروع

Designed and developed jointly by both team members, who worked together on every part of the project: frontend, backend, database and AI integration.

عمل عضوا الفريق معًا على جميع أجزاء المشروع: الواجهات، والخادم، وقاعدة البيانات، وتكامل الذكاء الاصطناعي.

- [ahalmathami](https://github.com/ahalmathami): Full-stack developer
- [ziz-21](https://github.com/ziz-21): Full-stack developer
