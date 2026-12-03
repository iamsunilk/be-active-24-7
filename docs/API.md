# API outline

All routes are prefixed with `/api`. JWT Bearer authentication is required except registration, login, geo search/reverse and health.

## Auth
- POST `/auth/register/customer`
- POST `/auth/register/driver`
- POST `/auth/login`
- GET `/auth/me`
- PUT `/auth/fcm-token`

## Customer
- GET/POST/PUT/DELETE `/vehicles`
- POST `/bookings/estimate`
- POST `/bookings`
- GET `/bookings/my`
- GET `/bookings/{id}`
- POST `/bookings/{id}/cancel`
- POST `/bookings/{id}/rate`
- GET `/geo/search?q=`
- GET `/geo/reverse?lat=&lng=`
- POST `/support`
- GET `/support/my`

## Driver
- GET/PUT `/driver/profile`
- POST `/driver/documents` (multipart/form-data: type, file)
- GET `/driver/documents`
- POST `/driver/online`, `/driver/offline`
- POST `/driver/offers/{bookingId}/accept`, `/reject`
- GET `/driver/bookings/current`, `/driver/bookings/history`
- POST `/driver/bookings/{id}/arrived`, `/start`, `/complete`, `/cash-received`, `/cancel`
- GET `/driver/earnings?from=&to=`

## Admin
- GET `/admin/dashboard`
- GET `/admin/drivers?status=`, GET `/admin/drivers/{id}`
- POST `/admin/drivers/{id}/approve`, `/reject`, `/block`
- PUT `/admin/documents/{id}/verify`
- GET `/admin/bookings?status=&from=&to=`
- POST `/admin/bookings/{id}/assign`, `/cancel`
- GET `/admin/customers`
- POST `/admin/users/{id}/toggle-active`
- GET `/admin/pricing`, PUT `/admin/pricing/{type}`
- GET `/admin/commissions?status=`, POST `/admin/commissions/settle`
- GET/POST/PUT `/admin/promocodes`
- GET/PUT `/admin/tickets`
- GET `/admin/reports/daily?from=&to=`

## Realtime
SignalR endpoint: `/hubs/ride`. JWT may be supplied as `access_token` query string for WebSocket connections. Hub methods: `JoinBooking(bookingId)`, `UpdateDriverLocation(lat,lng)`. Events include `DriverLocation`.
