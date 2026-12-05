# BeActive 24/7 Customer Website

Customer-facing company website and online booking portal. Built with React, TypeScript and Vite.

## Features

- Public landing page describing BeActive 24/7 driver services
- Customer registration and login through the ASP.NET Core API
- Vehicle management
- Driver booking with pickup/destination search using the existing `/api/geo/search` endpoint
- Fare estimation and booking creation
- Booking history, profile and customer support

## Run locally

1. Install Node.js (use the version supported by the project's Vite version).
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `VITE_API_URL` to your API base URL, including `/api`.
4. Run `npm run dev`.

## Production build

- Set `VITE_API_URL` to the public HTTPS API URL before building.
- Run `npm run build`; deploy the generated `dist` directory to a static hosting provider.
- Configure the host to serve `index.html` for application routes (SPA fallback).
- Configure backend CORS to allow the exact deployed customer website origin.

## API routes used

- `POST /auth/register/customer`
- `POST /auth/login`
- `GET /auth/me`
- `GET|POST|PUT|DELETE /vehicles`
- `GET /geo/search`
- `POST /bookings/estimate`
- `POST /bookings`
- `GET /bookings/my`
- `GET /bookings/{id}` and `GET /bookings/{id}/tracking`
- `POST /bookings/{id}/cancel` and `POST /bookings/{id}/rate`
- `POST /support` and `GET /support/my`

The API must be running and reachable for authentication, location search, fare estimates and bookings. Do not put database credentials, JWT signing keys or other server secrets in this frontend project.
