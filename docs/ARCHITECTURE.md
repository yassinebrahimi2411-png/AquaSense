# Architecture (planned except `shared/`)
- `shared/`: pure chemical rules, used by both frontend and API.
- `frontend/`: Astro + React on Vercel; Liquid Glass ported to React (keep MIT notice).
- `backend/`: TypeScript API with Prisma; managed PostgreSQL (Neon or Supabase). API re-runs `shared/` rules.
- Every tenant record carries `organizationId`, enforced server-side.
- Measurements and audit events are append-only; corrections create new records.
- `firmware/`: ESP32-C3. The browser talks BLE directly; the API never does.
