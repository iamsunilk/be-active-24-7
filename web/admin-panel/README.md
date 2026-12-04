# BeActive 24/7 — Admin Panel

React + Vite + TypeScript starter wired to the existing BeActive247 ASP.NET Core API.

## Run locally (PowerShell)

```powershell
cd C:\Users\sandy\Videos\be-active-24-7
# Copy/extract this folder into: web\admin-panel
cd web\admin-panel
Copy-Item .env.example .env
npm install
npm run dev
```

Open the URL printed by Vite (normally http://localhost:5173).

Set `VITE_API_URL` in `.env` to the actual backend origin. The default is `http://localhost:5000`.

## Current implementation

- Admin login uses `POST /api/auth/login`, stores JWT locally, and rejects non-Admin roles.
- Authenticated Axios client sends `Authorization: Bearer <token>`.
- Dashboard reads `GET /api/admin/dashboard`.
- Initial data tables call existing API routes for bookings, drivers, customers, pricing, commissions, promo codes, tickets and daily reports.
- Responsive navigation and BeActive brand styling.

## Next implementation milestones

1. Add verified admin actions (approve/reject/block driver, verify docs, cancel/assign booking, toggle customer, update pricing, settle commission, ticket reply, promo CRUD).
2. Add Leaflet map + SignalR driver location updates.
3. Add pagination, filters, detail drawers and CSV export.

## Important

This is the first working scaffold, not the finished admin product. Confirm the backend is running and CORS permits the Vite origin. Do not commit real secrets in `.env`.
