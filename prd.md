# GramExpress — AI Agent PRD
### Product Requirements Document | EDWINNOVA 2026 | WILDCARD Domain
**Version:** 1.0 | **Date:** April 2026 | **Team:** GramExpress

---

## 1. Overview

GramExpress is a hyper-local quick commerce platform built for rural Karnataka — specifically Hassan, Tumkur, and Mandya taluks. It connects customers to their nearest kirana stores, medical shops, and bakeries for 30-minute doorstep delivery with **zero warehouses**.

This PRD defines the scope, tech stack, AI agent architecture, task breakdown, and UI references for the full MVP build within a **48-hour hackathon sprint**.

---

## 2. Tech Stack

### 2.1 Mobile (Customer App + Shop Partner App)

| Layer | Technology | Reason |
|---|---|---|
| Framework | React Native (Android-first) | Single codebase for both customer and shop apps |
| UI Library | React Native Paper + Custom components | Material-style with Kannada font support |
| Navigation | React Navigation v6 | Stack + Tab navigation |
| State Management | Zustand | Lightweight, team-familiar |
| Local Storage | AsyncStorage | Persist auth tokens, cart state |

### 2.2 Backend

| Layer | Technology | Reason |
|---|---|---|
| Runtime | Node.js + Express.js | REST APIs, order state machine |
| Real-time | Socket.io | Live order tracking, rider location push |
| Database | MongoDB Atlas | Flexible schema for orders, shops, products |
| Auth | Firebase Authentication (OTP) | Phone-number login, no password friction |
| Notifications | Firebase Cloud Messaging (FCM) | Push alerts to shops and customers |
| Payments | Razorpay SDK | UPI + COD flag management |
| Maps | Google Maps API | Nearest-shop detection via Haversine, rider tracking |
| Hosting | Render / Railway (free tier) | Zero-cost prototype deployment |

### 2.3 AI Agent Layer *(Core of this PRD)*

| Component | Technology | Role |
|---|---|---|
| Agent Runtime | Node.js custom agent loop | Orchestrates tool calls and decisions |
| LLM | Claude claude-sonnet-4-20250514 via Anthropic API | Reasoning, intent parsing, recommendations |
| Order Intent Engine | Claude + structured prompt | Parses natural language orders in Kannada/English |
| Smart Routing Agent | Haversine + LLM re-ranking | Selects optimal shop from candidates |
| Demand Forecasting Agent | MongoDB aggregation + Claude | Predicts high-demand SKUs per taluk per time window |
| Customer Support Agent | Claude conversational agent | Handles order status, complaints, refund requests |
| Shop Onboarding Agent | WhatsApp Business API + Claude | Guides kirana owners through onboarding via chat |

### 2.4 Admin Dashboard

| Layer | Technology |
|---|---|
| Framework | React.js (Vite) |
| Charts | Recharts |
| Styling | Tailwind CSS |
| Auth | Firebase Admin SDK |

---

## 3. UI Reference Guide

> **Note for designers and developers:** The team will supply a folder of UI reference images. All screens below must be designed referencing those images. The aesthetic direction is **warm, earthy, Kannada-native** — think deep saffron, forest green, off-white cream backgrounds. Typography must include Kannada script support (Noto Sans Kannada). Avoid urban/minimal dark-mode aesthetics that feel foreign to rural users.

### Reference Folder Structure Expected
```
/ui-references/
  customer-app/
    home-screen.png
    product-listing.png
    order-tracking.png
    otp-login.png
  shop-partner-app/
    incoming-order.png
    order-management.png
  admin-dashboard/
    overview.png
    analytics.png
```

### UI Design Tokens (match to references)

```js
const theme = {
  colors: {
    primary: "#E07B39",       // Warm saffron — primary CTA
    secondary: "#2D6A4F",     // Forest green — accents, success
    background: "#FDF6EC",    // Cream white — all screen backgrounds
    card: "#FFFFFF",
    text: "#1C1C1C",
    textSecondary: "#6B6B6B",
    danger: "#C0392B",
    warning: "#F39C12",
  },
  fonts: {
    display: "Poppins-Bold",       // English headings
    body: "Noto Sans Kannada",     // Kannada body text
    mono: "JetBrains Mono",        // Order IDs, prices
  },
  radius: {
    card: 16,
    button: 12,
    badge: 8,
  }
}
```

---

## 4. AI Agent Architecture

```
Customer / Shop Input
        │
        ▼
┌─────────────────────────────────┐
│       Intent Parser Agent        │
│  (Claude — Kannada/English NLU) │
└────────────┬────────────────────┘
             │
    ┌────────▼─────────┐
    │  Route Selector   │  ← Order? → Order Routing Agent
    │  (Agent Router)   │  ← Support? → Support Agent
    └───────────────────┘  ← Onboard? → Onboarding Agent
                           ← Forecast? → Demand Agent
```

### 4.1 Intent Parser Agent

**Purpose:** Accepts free-text input (Kannada/Hinglish/English) and extracts structured order intent.

**System Prompt Skeleton:**
```
You are GramExpress's order assistant for rural Karnataka.
Extract: item_name, quantity, urgency (normal/urgent), language (kn/en/hi).
Always respond in JSON. If item is a medicine, set category: "medical".
If unclear, ask ONE clarifying question in the user's detected language.
```

**Input:** `"ನನಗೆ 2 ಲೀಟರ್ Amul ಹಾಲು ಮತ್ತು Dolo 650 ಬೇಕು"`
**Output:**
```json
{
  "items": [
    { "name": "Amul Milk", "qty": 2, "unit": "litre", "category": "grocery" },
    { "name": "Dolo 650", "qty": 1, "unit": "strip", "category": "medical" }
  ],
  "urgency": "normal",
  "detected_language": "kn"
}
```

### 4.2 Smart Routing Agent

**Purpose:** Given a parsed order and customer GPS, select the best shop.

**Logic:**
1. Query MongoDB for shops within 3 km radius.
2. Filter by: open status, stock availability for all items.
3. Pass candidates to Claude for re-ranking based on: rating, past fulfillment speed, item availability score.
4. Return top shop with ETA estimate.

**Tool calls available to agent:**
- `get_nearby_shops(lat, lng, radius_km)`
- `check_stock(shop_id, items[])`
- `get_shop_rating(shop_id)`
- `estimate_eta(shop_lat, shop_lng, customer_lat, customer_lng)`

### 4.3 Customer Support Agent

**Purpose:** Handle order status queries, complaints, and refund requests autonomously.

**Capabilities:**
- Check live order status via Socket.io event log
- Initiate Razorpay refund via API if order cancelled
- Escalate to human if confidence < 0.7

**Escalation trigger:**
```
If agent_confidence < 0.7 OR topic == "legal" OR refund_amount > ₹500:
  → flag for human review, notify PM via FCM
```

### 4.4 Shop Onboarding Agent (WhatsApp-Native)

**Purpose:** Guide a kirana owner through shop registration via WhatsApp chat — zero paperwork.

**Flow:**
```
1. "Namaskara! GramExpress shop onboarding. Shop hesaru?"
2. Collect: shop_name, owner_name, phone, address (pin drop or text)
3. Ask for 3 photos: shop front, product shelf, menu/price list
4. Auto-generate shop profile in MongoDB
5. Send confirmation + shop_id via WhatsApp
```

**Completion target:** < 15 minutes per shop

### 4.5 Demand Forecasting Agent

**Purpose:** Predict top-selling items per taluk per time window to help shops pre-stock.

**Input:** Aggregated order history (no PII) from MongoDB
**Output:** Weekly report — top 10 SKUs by taluk, peak order hours
**Delivery:** WhatsApp message to enrolled shop partners every Monday 8 AM

---

## 5. Feature Scope — MVP (48-Hour Build)

### 5.1 Customer App Screens

| Screen | Description | AI Agent Involved |
|---|---|---|
| Splash / OTP Login | Firebase phone auth, Kannada welcome copy | None |
| Home | Nearby shops, category pills (Grocery, Medical, Bakery, Snacks) | None |
| Shop Detail | Product grid, search bar | Intent Parser (search) |
| Cart | Item list, COD/UPI toggle, delivery address | None |
| Order Placed | Confirmation, live tracking map | None |
| Order Tracking | Socket.io live status — Confirmed → Packed → Out for Delivery → Delivered | None |
| Support Chat | In-app chat UI | Customer Support Agent |

### 5.2 Shop Partner App Screens

| Screen | Description | AI Agent Involved |
|---|---|---|
| Login | OTP via Firebase | None |
| Incoming Orders | FCM-triggered notification card, Accept / Reject CTA | None |
| Active Orders | Orders in progress, mark as Ready | None |
| Demand Insights | Weekly top-selling items chart | Demand Forecasting Agent |

### 5.3 Admin Dashboard

| Section | Description |
|---|---|
| Overview | Total orders, GMV, active riders, active shops |
| Order Map | Live Google Maps view of active orders |
| Shop Management | Add / remove / pause shops |
| Analytics | Revenue by day, top SKUs, taluk-wise breakdown |
| Agent Logs | View all AI agent decisions, confidence scores, escalations |

---

## 6. Task Breakdown by Member

### Skanda S Basavanahalli — Product Manager

| Task ID | Task | Hours | Deliverable |
|---|---|---|---|
| PM-01 | Finalise PRD, share with all members | 0–2 | This document |
| PM-02 | Create sprint board (GitHub Projects / Notion) with all tasks | 2–4 | Sprint board live |
| PM-03 | Define MongoDB schema (orders, users, shops, products, riders) | 4–6 | Schema doc |
| PM-04 | Sprint review at Hour 6 — unblock blockers | 6 | Review notes |
| PM-05 | Sprint review at Hour 16 | 16 | Review notes |
| PM-06 | Sprint review at Hour 28 | 28 | Review notes |
| PM-07 | Sprint review at Hour 38 | 38 | Review notes |
| PM-08 | Write AI agent system prompts (Intent Parser, Support, Onboarding) | 8–14 | Prompt files |
| PM-09 | Integration test: end-to-end order flow | 38–42 | Test report |
| PM-10 | Demo recording + presentation polish | 44–48 | Demo video + slides |

---

### Kshamay P Bharadwaj — Full-Stack Developer

| Task ID | Task | Hours | Deliverable |
|---|---|---|---|
| FS-01 | Repo setup: monorepo structure, ESLint, folder conventions | 0–2 | GitHub repo |
| FS-02 | Firebase config (Auth + FCM) for both apps | 2–4 | Firebase project live |
| FS-03 | MongoDB Atlas setup, connect to Express | 4–6 | DB connection live |
| FS-04 | Auth APIs: POST /register, POST /verify-otp | 6–10 | Auth endpoints |
| FS-05 | Shop APIs: GET /shops/nearby (Haversine), GET /shop/:id/products | 10–16 | Shop endpoints |
| FS-06 | Order API: POST /order (nearest-shop routing logic) | 16–22 | Order creation live |
| FS-07 | AI Agent integration: Intent Parser API wrapper (Anthropic SDK) | 22–26 | `/api/agent/parse-intent` endpoint |
| FS-08 | Smart Routing Agent: tool call loop for shop selection | 26–30 | Routing agent live |
| FS-09 | Support Agent: conversational endpoint with escalation logic | 30–34 | `/api/agent/support` endpoint |
| FS-10 | Razorpay webhook handler, payment status update | 34–38 | Payment confirmed flow |
| FS-11 | End-to-end integration test with PM | 38–42 | Pass all test cases |
| FS-12 | Deploy backend to Render, share API base URL | 42–44 | Live API URL |

---

### Sachin — Frontend Developer (Customer App + Admin Dashboard)

| Task ID | Task | Hours | Deliverable |
|---|---|---|---|
| FE-01 | React Native project init, navigation setup, theme config | 0–4 | App boots, theme applied |
| FE-02 | OTP Login screen (UI ref: `otp-login.png`) | 4–8 | Login screen live |
| FE-03 | Home screen — shop cards, category pills (UI ref: `home-screen.png`) | 8–14 | Home screen live |
| FE-04 | Shop Detail screen — product grid, search bar | 14–18 | Shop detail screen |
| FE-05 | Cart screen — item list, COD/UPI toggle, address input | 18–22 | Cart screen live |
| FE-06 | Order Tracking screen — live status with Socket.io (UI ref: `order-tracking.png`) | 22–28 | Tracking screen live |
| FE-07 | Support Chat screen — chat UI connected to Support Agent API | 28–32 | Chat screen live |
| FE-08 | Admin Dashboard (React.js) — Overview, Order Map, Analytics | 32–40 | Dashboard live |
| FE-09 | Connect all screens to backend APIs | 38–42 | Full flow connected |
| FE-10 | Kannada string translations for all UI labels | 42–44 | i18n done |

---

### Mohammed Maaz — Frontend Designer (Shop Partner App + UX)

| Task ID | Task | Hours | Deliverable |
|---|---|---|---|
| UX-01 | Wireframes for all screens (customer + shop) based on UI reference images | 0–4 | Figma / sketches shared |
| UX-02 | Design system: colors, typography, component specs in Figma | 4–6 | Design tokens doc |
| UX-03 | Shop Partner App — OTP Login screen | 6–10 | Shop login screen |
| UX-04 | Shop Partner App — Incoming Orders screen (UI ref: `incoming-order.png`) | 10–16 | Incoming order screen |
| UX-05 | Shop Partner App — Active Orders / Mark Ready screen | 16–20 | Active orders screen |
| UX-06 | Shop Partner App — Demand Insights screen (weekly top SKUs chart) | 20–24 | Insights screen |
| UX-07 | Connect shop app to backend APIs (FCM order notification, accept/reject) | 24–30 | Shop app fully connected |
| UX-08 | UX polish pass: transitions, loading states, empty states for both apps | 30–36 | Polished UX |
| UX-09 | Onboarding Agent WhatsApp flow mockup (for demo) | 36–40 | WhatsApp flow screenshot |
| UX-10 | Final UI QA — check all screens on Android device | 40–44 | QA sign-off |

---

### Trisha D — Backend Developer

| Task ID | Task | Hours | Deliverable |
|---|---|---|---|
| BE-01 | Node.js + Express project scaffold, folder structure, middleware setup | 0–4 | Server running on port 3000 |
| BE-02 | MongoDB schemas: User, Shop, Product, Order, Rider | 4–8 | Mongoose models |
| BE-03 | Order state machine: Pending → Confirmed → Packed → Out for Delivery → Delivered | 8–14 | State transitions via REST |
| BE-04 | Socket.io integration: emit order status events to customer and shop rooms | 14–20 | Real-time events live |
| BE-05 | Google Maps API integration: geocoding, distance matrix for ETA | 20–24 | ETA endpoint live |
| BE-06 | FCM notification triggers: new order → shop, status change → customer | 24–28 | Notifications firing |
| BE-07 | Demand Forecasting Agent: MongoDB aggregation pipeline + Claude summary | 28–34 | Weekly report generation |
| BE-08 | Razorpay SDK integration: create order, verify signature | 34–38 | Payment flow end-to-end |
| BE-09 | API documentation (Postman collection) | 38–40 | Postman collection exported |
| BE-10 | Load test: simulate 20 concurrent orders, check Socket.io stability | 40–44 | Load test pass |

---

## 7. 48-Hour Sprint Timeline

```
Hour 0–6    │ Setup, schema, Firebase, wireframes, repo
Hour 6–16   │ Auth, shop listing, product APIs, login screens
Hour 16–28  │ Order placement, routing algorithm, FCM, tracking screens
Hour 28–38  │ AI agents live (Intent Parser, Support, Routing), shop app accept/reject
Hour 38–44  │ Razorpay, end-to-end test, admin dashboard, QA
Hour 44–48  │ Bug fixes, demo recording, slides polish
```

**Sprint Reviews:** Hours 6, 16, 28, 38 — PM-led, max 15 min each

---

## 8. API Reference (Key Endpoints)

```
POST   /api/auth/send-otp           → Send OTP to phone
POST   /api/auth/verify-otp         → Verify OTP, return JWT

GET    /api/shops/nearby?lat=&lng=  → Return shops within 3km (Haversine)
GET    /api/shops/:id/products      → Product list for shop

POST   /api/orders                  → Create order, trigger routing agent
GET    /api/orders/:id              → Get order status
PATCH  /api/orders/:id/status       → Update status (shop / rider action)

POST   /api/agent/parse-intent      → AI: parse natural language order
POST   /api/agent/support           → AI: customer support chat turn
POST   /api/agent/route-shop        → AI: select best shop for order

POST   /api/payments/create         → Razorpay order creation
POST   /api/payments/verify         → Razorpay signature verification (webhook)

GET    /api/admin/overview          → GMV, orders, active shops summary
GET    /api/admin/agent-logs        → All AI agent decisions + confidence
```

---

## 9. MongoDB Schema Snapshots

### Order Document
```json
{
  "_id": "ObjectId",
  "customer_id": "ObjectId",
  "shop_id": "ObjectId",
  "rider_id": "ObjectId | null",
  "items": [
    { "product_id": "ObjectId", "name": "Amul Milk", "qty": 2, "price": 62 }
  ],
  "status": "confirmed",
  "payment_method": "upi | cod",
  "payment_status": "paid | pending",
  "total_amount": 200,
  "delivery_fee": 20,
  "agent_routing_log": {
    "candidates_considered": 4,
    "selected_shop_reason": "Nearest open shop with full stock",
    "confidence": 0.91
  },
  "created_at": "ISODate",
  "delivered_at": "ISODate | null"
}
```

### Shop Document
```json
{
  "_id": "ObjectId",
  "name": "Raju Kirana",
  "owner_name": "Raju",
  "phone": "+918XXXXXXXX",
  "type": "kirana | medical | bakery",
  "location": { "type": "Point", "coordinates": [76.10, 13.00] },
  "is_open": true,
  "rating": 4.3,
  "onboarded_via": "whatsapp",
  "products": ["ObjectId[]"]
}
```

---

## 10. AI Agent Confidence & Escalation Policy

| Agent | Confidence Threshold | Action Below Threshold |
|---|---|---|
| Intent Parser | 0.75 | Ask clarifying question in detected language |
| Smart Routing | 0.80 | Show top 2 shops to customer for manual pick |
| Support Agent | 0.70 | Escalate to PM via FCM alert |
| Demand Forecasting | 0.65 | Append disclaimer in report: "Low data — check manually" |

---

## 11. Success Metrics (Hackathon Demo)

| Metric | Target |
|---|---|
| End-to-end order flow | < 3 minutes demo run |
| AI intent parsing accuracy | > 85% on 10 test inputs |
| Shop accept → rider pickup time | < 5 min simulated |
| Screens built | 100% of MVP scope |
| Payment flow | Razorpay sandbox confirmed |
| Kannada UI | All primary screens translated |

---

## 12. Out of Scope (Post-Hackathon)

- Rider app (separate React Native app — Phase 2)
- GramPass subscription flow
- FMCG brand advertising panel
- Production Razorpay KYC
- WhatsApp Business API production approval
- Series A pitch deck

---


---

*"We are not building the next Blinkit. We are building what Blinkit cannot."*
*— Team GramExpress*