---
name: beactive-builder
description: Builds the complete BeActive 24/7 acting-driver platform from scratch — .NET 8 Web API + SQL Server backend, React admin panel, React customer website, and two React Native (Expo) mobile apps (customer app and driver app). Free-version first, cash-only, commission tracked manually, with payment and SMS hooks ready for later. Use this skill whenever the user mentions BeActive, BeActive 24/7, acting driver app, call driver app, driver booking platform, or asks to create, scaffold, generate, set up, continue, or fix any part of this project (backend, database, admin panel, website, customer app, driver app), even if they only say "run the skill" or "build my app".
---

# BeActive 24/7 — Full Platform Builder

## What this project is

BeActive 24/7 connects **car owners** with **acting drivers** who drive the customer's OWN car
(hourly, one-way drop, round trip, outstation, daily). The platform earns a **commission** per ride.

This skill builds the **FREE VERSION**:
- Cash payment only. The app calculates fare + commission and records the commission as "Due" from the driver. Admin marks it "Settled" after the driver pays (e.g., UPI outside the app).
- Email + password login (no SMS OTP).
- Free maps: react-native-maps for display, OpenStreetMap (Nominatim) for address search, Haversine distance for fare estimates.
- Android first; tested with Expo Go or a shared APK.
- Every paid feature sits behind an interface (`IPaymentService`, `ISmsService`, `IFileStorage`, `INotificationService`) so it can be swapped later without rewrites.

## How to run this skill

Work through the phases **in order**. After each phase: build it, fix every error, then continue.
Do not stop to ask questions unless truly blocked (e.g., a required tool is not installed).
If the project folder already exists, detect which phases are done and continue from the first incomplete one.
At the end, print the final report described in Phase 8.

## Phase 0 — Prerequisites check

Run and report versions:
```
dotnet --version        # need 8.x or newer
node --version          # need 18+ (20 LTS preferred)
npm --version
sqlcmd -?  or  check SQL Server Express / LocalDB availability
git --version
```
If something is missing, tell the user exactly what to install (all free):
- .NET 8 SDK, Node.js LTS, SQL Server Express or Developer Edition (or LocalDB with Visual Studio), Git, Expo Go app on an Android phone.
Install EF tools: `dotnet tool install --global dotnet-ef` (skip if present).

## Phase 1 — Folder structure

Create this structure in the current directory:
```
BeActive247/
├── backend/
│   ├── BeActive.sln
│   ├── BeActive.Api/              # Controllers, Hubs, Program.cs, appsettings
│   ├── BeActive.Core/             # Entities, Enums, DTOs, Interfaces, business services
│   └── BeActive.Infrastructure/   # EF Core DbContext, Migrations, service implementations
├── web/
│   ├── admin-panel/               # React + Vite + TypeScript
│   └── customer-web/              # React + Vite + TypeScript
├── mobile/
│   ├── customer-app/              # Expo + TypeScript + expo-router
│   └── driver-app/                # Expo + TypeScript + expo-router
├── docs/
│   └── API.md
├── .gitignore
└── README.md
```
Run `git init` at the root. `.gitignore` must cover bin/, obj/, node_modules/, .expo/, dist/, appsettings.Development.json secrets, wwwroot/uploads/.

## Phase 2 — Backend (.NET 8 + SQL Server)

### 2.1 Projects and packages
```
dotnet new sln -n BeActive
dotnet new webapi -n BeActive.Api --use-controllers
dotnet new classlib -n BeActive.Core
dotnet new classlib -n BeActive.Infrastructure
```
References: Api → Core, Infrastructure. Infrastructure → Core.
Packages:
- Infrastructure: Microsoft.EntityFrameworkCore.SqlServer, Microsoft.EntityFrameworkCore.Tools, BCrypt.Net-Next
- Api: Microsoft.AspNetCore.Authentication.JwtBearer, Microsoft.EntityFrameworkCore.Design, Swashbuckle.AspNetCore

### 2.2 Enums (Core/Enums)
- `UserRole`: Customer, Driver, Admin
- `BookingType`: Hourly, OneWayDrop, RoundTrip, Outstation, Daily
- `BookingStatus`: Requested, Searching, Assigned, DriverArrived, Started, Completed, CancelledByCustomer, CancelledByDriver, CancelledByAdmin, NoDriverFound
- `DriverApprovalStatus`: Pending, Approved, Rejected, Blocked
- `DocumentType`: DrivingLicense, Aadhaar, Photo, PoliceVerification
- `TransmissionType`: Manual, Automatic
- `PaymentMethod`: Cash (Upi, Card, Wallet reserved for later)
- `PaymentStatus`: Pending, Paid
- `CommissionStatus`: Due, Settled
- `TicketStatus`: Open, InProgress, Resolved

### 2.3 Entities (Core/Entities) — all have `Id` (int), `CreatedAt`, `UpdatedAt`
- **User**: FullName, Email (unique), Phone, PasswordHash, Role, IsActive, FcmToken?
- **Driver**: UserId (1-1 User), LicenseNumber, ExperienceYears, CanDriveManual, CanDriveAutomatic, ApprovalStatus, IsOnline, CurrentLat?, CurrentLng?, LastLocationAt?, RatingAverage, TotalRides
- **DriverDocument**: DriverId, Type, FilePath, IsVerified, Remarks
- **Vehicle**: CustomerId (UserId), Brand, Model, PlateNumber, Transmission, IsDefault
- **Booking**: BookingCode (e.g., "BA" + yyMMdd + 4 random digits), CustomerId, DriverId?, VehicleId, Type, Status, PickupAddress, PickupLat, PickupLng, DropAddress?, DropLat?, DropLng?, ScheduledAt, IsScheduled, BookedHours?, BookedDays?, EstimatedDistanceKm, EstimatedFare, TripOtp (4 digits), StartedAt?, EndedAt?, ActualDistanceKm?, FinalFare?, CommissionAmount?, DriverEarning?, CancelReason?, CurrentOfferDriverId?, OfferExpiresAt?
- **BookingStatusHistory**: BookingId, Status, ChangedByUserId?, Note
- **TripLocation**: BookingId, Lat, Lng, RecordedAt (for route + actual distance)
- **Payment**: BookingId, Amount, Method, Status, ProviderTransactionId?
- **Commission**: BookingId, DriverId, Amount, Status, SettledAt?
- **Rating**: BookingId, FromUserId, ToUserId, Stars (1–5), Comment
- **PricingRule**: Type (BookingType), BaseFare, PerHourRate, PerKmRate, MinHours, NightChargePercent, ExtraHourRate, OutstationDailyAllowance, CommissionPercent, IsActive
- **PromoCode**: Code, DiscountPercent, MaxDiscount, ValidFrom, ValidTo, IsActive (store now, apply later)
- **SupportTicket**: UserId, BookingId?, Subject, Message, Status, AdminReply?

### 2.4 DbContext (Infrastructure/Data/AppDbContext.cs)
- Configure decimals as `decimal(10,2)`, coordinates as `float`.
- Unique indexes: User.Email, Booking.BookingCode, Vehicle.PlateNumber per customer.
- Index on Driver (IsOnline, ApprovalStatus) and Booking (Status, ScheduledAt).
- Override SaveChanges to set CreatedAt/UpdatedAt automatically.
- Seed data:
  - Admin user: admin@beactive.com / Admin@123 (BCrypt hashed) — print a warning to change it.
  - PricingRules (INR, editable by admin):

| Type | Base | PerHour | PerKm | MinHours | Night % | ExtraHour | Daily allowance | Commission % |
|---|---|---|---|---|---|---|---|---|
| Hourly | 99 | 120 | 0 | 2 | 20 | 130 | 0 | 20 |
| OneWayDrop | 149 | 0 | 14 | 0 | 20 | 0 | 0 | 20 |
| RoundTrip | 149 | 110 | 0 | 3 | 20 | 120 | 0 | 20 |
| Outstation | 0 | 0 | 0 | 0 | 0 | 100 | 1200 | 15 |
| Daily | 0 | 0 | 0 | 0 | 0 | 120 | 900 | 15 |

Connection string (appsettings.json), default to LocalDB/Express with trusted connection:
`Server=localhost\\SQLEXPRESS;Database=BeActive247;Trusted_Connection=True;TrustServerCertificate=True`
Then: `dotnet ef migrations add InitialCreate -p BeActive.Infrastructure -s BeActive.Api` and `dotnet ef database update ...`. If the database server is not reachable, still create the migration and tell the user how to run the update.

### 2.5 Business services (interfaces in Core, implementations in Infrastructure)
- **IAuthService**: Register (customer or driver), Login → JWT (claims: userId, role, name), 7-day expiry. Passwords via BCrypt.
- **IFareService**:
  - `EstimateDistanceKm = Haversine(pickup, drop) × 1.3` (road factor). No paid API.
  - Hourly/RoundTrip: Base + PerHourRate × max(BookedHours, MinHours)
  - OneWayDrop: Base + PerKmRate × distance
  - Outstation/Daily: OutstationDailyAllowance × BookedDays
  - Night charge: add NightChargePercent if trip starts between 22:00 and 06:00
  - Final fare at trip end: recompute using actual duration (extra hours × ExtraHourRate, rounded up to the next hour after a 15-minute grace) and actual GPS distance for OneWayDrop.
  - Commission = FinalFare × CommissionPercent / 100 (round to 2 decimals); DriverEarning = FinalFare − Commission.
- **IBookingService**: create, cancel, assign, arrive, start (verify TripOtp), complete, history, status history entries on every change.
- **IDispatchService** + `DispatchBackgroundService` (HostedService, runs every 5s):
  - For bookings in Searching (and scheduled bookings 30 minutes before ScheduledAt), find online, approved drivers with a location update in the last 2 minutes, matching transmission skill, within 5 km (expand to 10 km after 2 minutes), ordered by Haversine distance.
  - Offer to the nearest driver not yet offered (track offered driver IDs in a `BookingOffer` table or a JSON column), set OfferExpiresAt = now + 30s, push via SignalR.
  - On timeout, move to the next driver. After 5 minutes with no acceptance → NoDriverFound and notify customer + admins.
  - Driver accept must be atomic (check Status == Searching and CurrentOfferDriverId == driver in one update) to prevent double assignment.
- **IPaymentService** → `CashPaymentService`: on completion create Payment (Cash, Paid when the driver confirms cash received) and Commission (Due). Leave a `// TODO: RazorpayPaymentService` note.
- **ISmsService** → `ConsoleSmsService` (logs only).
- **INotificationService** → `FcmNotificationService` if `Firebase:ServerKeyPath` is configured, otherwise `LogNotificationService`. SignalR is the primary real-time channel either way.
- **IFileStorage** → `LocalFileStorage` saving to `wwwroot/uploads/{driverId}/`, allow jpg/png/pdf ≤ 5 MB.
- **IGeoService**: proxy to Nominatim (`https://nominatim.openstreetmap.org/search` and `/reverse`), restricted to country code `in`, with a proper `User-Agent: BeActive247/1.0 (contact email from config)` header, in-memory cache for 24h, and simple rate limiting (max 1 request/second) to respect the free usage policy.

### 2.6 SignalR hub (Api/Hubs/RideHub.cs) at `/hubs/ride`
- JWT auth via `access_token` query string.
- On connect, add to groups: `user-{userId}`; drivers also `driver-{driverId}`; admins `admins`.
- Client → server: `UpdateDriverLocation(lat, lng)` (updates Driver row; if in an active trip, also saves TripLocation and forwards to the customer), `JoinBooking(bookingId)`.
- Server → client events: `RideOffer`, `RideOfferExpired`, `BookingUpdated`, `DriverLocation`, `NoDriverFound`, `AdminBookingChanged`.

### 2.7 REST API (all under `/api`, JSON, Swagger enabled in Development)
Auth
- POST `/auth/register/customer`, POST `/auth/register/driver`, POST `/auth/login`, GET `/auth/me`, PUT `/auth/fcm-token`

Customer (role Customer)
- GET/POST/PUT/DELETE `/vehicles`
- POST `/bookings/estimate` → fare breakdown
- POST `/bookings`, GET `/bookings/my`, GET `/bookings/{id}`, POST `/bookings/{id}/cancel`
- POST `/bookings/{id}/rate`
- GET `/geo/search?q=`, GET `/geo/reverse?lat=&lng=`
- POST `/support`, GET `/support/my`

Driver (role Driver)
- GET/PUT `/driver/profile`, POST `/driver/documents` (multipart), GET `/driver/documents`
- POST `/driver/online`, POST `/driver/offline`
- POST `/driver/offers/{bookingId}/accept`, POST `/driver/offers/{bookingId}/reject`
- POST `/driver/bookings/{id}/arrived`, `/start` (body: otp), `/complete`, `/cash-received`, `/cancel`
- GET `/driver/bookings/current`, GET `/driver/bookings/history`
- GET `/driver/earnings?from=&to=` → total rides, total fare, commission due, net earnings

Admin (role Admin)
- GET `/admin/dashboard` → today's rides, active rides, online drivers, revenue, commission due/settled
- GET `/admin/drivers?status=`, GET `/admin/drivers/{id}`, POST `/admin/drivers/{id}/approve|reject|block`
- PUT `/admin/documents/{id}/verify`
- GET `/admin/bookings?status=&from=&to=`, POST `/admin/bookings/{id}/assign` (body: driverId), POST `/admin/bookings/{id}/cancel`
- GET `/admin/customers`, POST `/admin/users/{id}/toggle-active`
- GET/PUT `/admin/pricing`
- GET `/admin/commissions?status=`, POST `/admin/commissions/settle` (body: driverId or commissionIds)
- GET/POST/PUT `/admin/promocodes`
- GET `/admin/tickets`, PUT `/admin/tickets/{id}`
- GET `/admin/reports/daily?from=&to=`

### 2.8 Program.cs essentials
JWT auth + role policies, CORS (allow the two web apps and Expo during development), SignalR, Swagger with JWT button, static files for uploads, global exception middleware returning `{ message }`, FluentValidation-style model validation via DataAnnotations, listen on `http://0.0.0.0:5000` so phones on the same Wi-Fi can connect.

Write `docs/API.md` listing every endpoint. Run `dotnet build` — zero errors before moving on.

## Phase 3 — Admin Panel (web/admin-panel)

`npm create vite@latest admin-panel -- --template react-ts`
Packages: react-router-dom, axios, @microsoft/signalr, tailwindcss (+ @tailwindcss/vite), leaflet, react-leaflet, recharts, react-hot-toast, dayjs.

Structure: `src/api/` (axios instance with JWT interceptor, base URL from `VITE_API_URL`), `src/hooks/useRideHub.ts`, `src/context/AuthContext.tsx`, `src/components/`, `src/pages/`.

Pages:
1. Login (admin only)
2. Dashboard — stat cards + rides-per-day chart
3. Live Map — Leaflet with OpenStreetMap tiles, online drivers + active trips, updated via SignalR
4. Bookings — filter table; detail drawer with status history; **Manual Assign** (list nearby approved online drivers sorted by distance) and Cancel
5. Drivers — Pending / Approved / Rejected / Blocked tabs; detail page with document previews, verify, approve, reject, block
6. Customers — list, activate/deactivate
7. Pricing — editable table of PricingRules
8. Commissions — Due list grouped by driver, "Mark Settled"
9. Promo Codes — CRUD
10. Support Tickets — reply and change status
11. Reports — date range, rides, revenue, commission, CSV export (client-side)

Clean, responsive layout with a sidebar. Brand colors: primary #0E7C66 (green), accent #F5A623 (amber). Run `npm run build` — fix all errors.

## Phase 4 — Customer Website (web/customer-web)

Same Vite + TS + Tailwind setup. Pages:
- Landing page: hero ("Your car, our driver — 24/7"), services (Hourly, One-way, Round trip, Outstation, Daily), how it works, safety (verified drivers, trip OTP, live tracking), FAQ, "Become a driver" section, footer.
- Login / Register
- Book a Driver: vehicle select (or add), booking type, pickup/drop with Nominatim search via `/api/geo/search` (debounced 500 ms), date/time, hours/days, fare estimate, confirm (Cash)
- My Bookings + Booking detail with live driver location on a Leaflet map and the Trip OTP shown clearly
- Profile & vehicles
- Driver signup page that explains the process and links to the driver app download

Run `npm run build` — fix all errors.

## Phase 5 — Customer App (mobile/customer-app)

`npx create-expo-app@latest customer-app --template default` (TypeScript, expo-router).
Packages (install with `npx expo install` where possible): expo-location, expo-secure-store, expo-notifications, react-native-maps, axios, @microsoft/signalr, dayjs.

Config: `src/config.ts` with `API_URL` read from `app.json` `extra.apiUrl` (default `http://192.168.x.x:5000` — add a clear comment telling the user to put their PC's LAN IP). Store JWT in SecureStore.

Screens (expo-router):
- `(auth)/login`, `(auth)/register`
- `(tabs)/home` — map centered on current location, "Where should the driver pick up?" card, booking type chips
- `book/details` — vehicle, drop location, schedule now/later, hours/days, fare breakdown, Confirm (Cash)
- `book/searching` — animated searching state, cancel button; listens for `BookingUpdated` / `NoDriverFound`
- `ride/[id]` — assigned driver card (name, photo, rating, experience), **Trip OTP**, live driver marker, call driver (Linking tel:), SOS button (calls 112 via `tel:112` and shares location text), status timeline
- `ride/[id]/complete` — fare summary (pay cash to driver) + rating
- `(tabs)/bookings`, `(tabs)/vehicles`, `(tabs)/profile` (support ticket form, logout)

Handle SignalR reconnects; refetch booking on reconnect. Run `npx tsc --noEmit` — fix all errors.

## Phase 6 — Driver App (mobile/driver-app)

Same Expo setup plus expo-image-picker and expo-document-picker.

Screens:
- `(auth)/login`, `(auth)/register` (name, email, phone, password, license number, experience, manual/automatic)
- `onboarding/documents` — upload License, Aadhaar, Photo, Police Verification; shows approval status. Block all ride features until ApprovalStatus = Approved.
- `(tabs)/home` — big Online/Offline toggle; when online, send location every 10 s via `UpdateDriverLocation` (foreground location only for the free version); today's earnings summary
- Ride offer modal — pickup address, distance from driver, booking type, estimated fare & earning, 30 s countdown, Accept / Reject
- `trip/[id]` — navigate button (opens Google Maps app via `https://www.google.com/maps/dir/?api=1&destination=lat,lng` — free), Arrived, enter OTP to Start, live trip timer, Complete → fare shown → "Cash Received" button
- `(tabs)/history`, `(tabs)/earnings` (daily/weekly totals, commission due), `(tabs)/profile`

Run `npx tsc --noEmit` — fix all errors.

## Phase 7 — Quality pass

- Every endpoint validates role + ownership (a customer cannot read another customer's booking; a driver only their assigned booking).
- Status transitions are enforced server-side with a single allowed-transitions map; invalid transitions return 400.
- All lists paginated (`page`, `pageSize`, default 20).
- Loading, empty, and error states in every screen.
- No secrets committed; JWT key in appsettings.Development.json with a placeholder in appsettings.json.
- Add a small xUnit test project `BeActive.Tests` covering FareService (each booking type, night charge, extra hours) and the status transition map. Run `dotnet test`.

## Phase 8 — README and final report

Write `README.md` with:
1. What the project is
2. Prerequisites (all free)
3. How to run, in order:
   - Backend: update connection string → `dotnet ef database update` → `dotnet run --project BeActive.Api` → Swagger at `http://localhost:5000/swagger`
   - Admin panel: `cd web/admin-panel && npm install && npm run dev`
   - Customer web: `cd web/customer-web && npm install && npm run dev`
   - Mobile apps: set LAN IP in app.json → `npx expo start` → scan QR with Expo Go (phone and PC on the same Wi-Fi; allow port 5000 in the Windows firewall)
4. Default admin login and a reminder to change it
5. A full test walkthrough: register driver → upload docs → admin approves → driver goes online → customer books → driver accepts → OTP start → complete → cash received → commission appears as Due → admin settles
6. Free hosting options for testing: backend on Azure App Service free tier or Render (Docker), database on Azure SQL Database free offer, web apps on Vercel or Netlify, APK via `eas build -p android --profile preview` (EAS free plan) shared directly
7. **Upgrade path to paid version**: RazorpayPaymentService, MSG91/Firebase phone OTP (ISmsService), Google Places/Directions (IGeoService), Azure Blob (IFileStorage), Play Store / App Store publishing, background location for drivers, Redis for driver locations

Final report to the user (in chat): what was built, phases completed, build/test results, any steps the user must do manually (e.g., install SQL Server, set LAN IP), and the exact commands to start everything.

## Rules while building

- Keep code simple, readable, and consistent; use async/await throughout; DTOs for all API input/output (never expose entities directly).
- Use the exact names in this file so phases connect correctly.
- Prefer free tools only. Never add a paid service, API key requirement, or payment SDK in the free version.
- If a command fails, read the error, fix it, and retry before moving on.
- Do not delete user changes when re-running; update files carefully.
