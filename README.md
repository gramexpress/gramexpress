# GramExpress

Hackathon scaffold for the GramExpress customer mobile app and backend API, based on the April 2026 PRD.

## Workspace

- `apps/customer-app` - Expo React Native customer app
- `apps/shop-partner-app` - Expo React Native app for kirana, medical, and bakery partners
- `apps/rider-app` - Expo React Native app for delivery partners
- `apps/admin-dashboard` - Vite + React operations dashboard
- `apps/api` - Express + Socket.io + MongoDB-ready backend
- `prd.md` - product requirements and build scope
- `UI Elements` - visual references supplied by the team
- `SETUP_GUIDE.txt` - step-by-step local setup, keys, and `.env` guide

## Install

```bash
npm install
```

## Run The API

```bash
npm run api:start
```

The backend starts on `http://localhost:3000`.

- Health check: `http://localhost:3000/api/health`
- Without `apps/api/.env`, it runs in demo mode using seeded data
- To use MongoDB Atlas, copy `apps/api/.env.example` to `apps/api/.env` and set `MONGODB_URI`
- The health response now also shows whether Firebase, Razorpay, and Google Maps are configured

## Run The Customer App

In a second terminal:

```bash
npm run customer:start
```

For Expo Go on Android, use LAN mode first so the app can automatically reach your local backend.

If you must use tunnel mode, set `EXPO_PUBLIC_API_URL` first:

```bash
copy apps\customer-app\.env.example apps\customer-app\.env
```

Then update the IP in `apps/customer-app/.env` to your laptop's LAN IP and run:

```bash
npm run customer:tunnel
```

Then open Expo Go and scan the QR code.

## Run The Shop Partner App

In another terminal:

```bash
npm run shop:start
```

Demo shop phones:

- `+919900010101` - Srinivasa Kirana
- `+919900010202` - Apollo Pharmacy
- `+919900010303` - Mandya Bakes

## Run The Rider App

In another terminal:

```bash
npm run rider:start
```

Demo rider phone:

- `+919900011111` - Ramesh K

The rider app requests foreground location so it can sync live coordinates to the backend.

## Run The Admin Dashboard

In another terminal:

```bash
npm run admin:dev
```

The admin dashboard runs on `http://localhost:5173` and talks to the API at `http://localhost:3000/api` by default.

Pending shop and rider approvals can now be actioned directly from the dashboard.

## External Integrations

Copy `apps/api/.env.example` to `apps/api/.env` and fill the providers you want to enable:

- `GOOGLE_MAPS_API_KEY` for real geocoding and ETA estimates
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` for Firebase Admin token verification and FCM delivery
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` for live Razorpay order creation and signature verification

When Firebase Admin is configured, the API exposes:

- `POST /api/auth/firebase` to verify a Firebase ID token and create or update the customer session
- `POST /api/devices/register` to attach a customer, shop, or rider device token for push notifications

When Razorpay is configured, `POST /api/payments/create` returns a real Razorpay order instead of the demo fallback, and `POST /api/payments/verify` checks the payment signature with your secret.

## Notes

- The customer app now talks to the local backend for OTP, nearby shops, shop products, order creation, order history, tracking, intent parsing, and support chat
- English is the default language and the user can switch to Kannada from login or profile
- The customer app now also supports role-based onboarding for user, shop owner, and rider in one app shell
- Socket.io order updates are enabled in the API and wired into the tracking screen
- Shop partners can accept, reject, and progress orders from the dedicated partner app
- Riders can sign in, sync live location, and move assigned orders from packed to delivered
- Admin can approve or reject pending shop and rider registrations from the dashboard
- Push notifications and Firebase-backed customer auth are now provider-ready in the backend, but they still need your real Firebase project credentials to be live
- Razorpay is now provider-ready in the backend, but customer-side checkout still needs your chosen frontend payment flow
- `apps/customer-app` TypeScript now validates with `npx tsc --noEmit`
