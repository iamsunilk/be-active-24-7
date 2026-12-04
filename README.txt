BeActive 24/7 - Drivers Admin Module

This package contains the updated admin-panel frontend. The ASP.NET Core backend was not modified.

Included:
- Driver list from GET /api/admin/drivers
- Status filter: Pending, Approved, Rejected, Blocked
- Search by name, email, license number, or driver ID
- Driver details from GET /api/admin/drivers/{id}
- Approve: POST /api/admin/drivers/{id}/approve
- Reject: POST /api/admin/drivers/{id}/reject
- Block: POST /api/admin/drivers/{id}/block
- Document verification: PUT /api/admin/documents/{id}/verify with JSON boolean

Setup:
1. Extract this package.
2. Open web/admin-panel.
3. Copy .env.example to .env and set VITE_API_URL to your backend base URL.
4. Run: npm install
5. Run: npm run dev

Backend compatibility notes:
- The module uses the existing AdminController routes and DTO shapes found in your uploaded API source.
- Document links use the FilePath returned by the API. The API host must expose those paths for the View link to work.
- No backend files or database schema were changed.
- The TypeScript project check (tsc -b) passed. A Vite production build could not be completed in this environment because the uploaded node_modules lacked the Linux Rollup optional dependency. Run npm install in your environment before building.
