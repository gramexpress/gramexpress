# GramExpress

Hackathon scaffold for the GramExpress customer mobile app and backend API, based on the April 2026 PRD.

## Workspace

- `apps/customer-app` - Expo React Native customer app
- `apps/api` - Express + Socket.io + MongoDB-ready backend
- `prd.md` - product requirements and build scope
- `UI Elements` - visual references supplied by the team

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

## Notes

- The customer app now talks to the local backend for OTP, nearby shops, shop products, order creation, order history, tracking, intent parsing, and support chat
- English is the default language and the user can switch to Kannada from login or profile
- Socket.io order updates are enabled in the API and wired into the tracking screen
- The Expo app still has an existing React Native JSX TypeScript mismatch in this local setup, so `npx tsc --noEmit` for `apps/customer-app` is not currently a reliable validation step
