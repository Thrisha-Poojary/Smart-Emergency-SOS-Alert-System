# Smart Emergency SOS & Alert System

A full-stack, security-focused web application built as a third-year engineering **Software Engineering and Project Management (SEPM)** project. It enables registered users to manage emergency contacts, trigger a one-tap SOS alert with optional one-time browser geolocation, generate a Google Maps location link, notify trusted contacts via email (with safe **Demo Mode** simulation), and track or resolve alerts in an Alert History dashboard.

> **Important Notice:** This application is a **college SEPM prototype**, not a certified emergency dispatch service. In a real life-threatening emergency, always contact official emergency services directly. When `DEMO_MODE_DEFAULT=true`, notifications are **simulated** and no real emails are sent.

---

## Problem Statement

During personal safety emergencies, users often struggle to quickly share their exact location and alert multiple trusted contacts at once. Standard messaging apps require unlocking, selecting contacts, and typing details manually under stress, while many prototypes lack basic security controls such as password hashing, session protection, ownership checks, or safe testing modes.

## Objectives

1. Provide a fast, mobile-friendly **One-Tap SOS** workflow with an accidental-trigger confirmation modal.
2. Protect user privacy by requesting **one-time browser geolocation** only after SOS confirmation—never tracking location in the background.
3. Still record SOS alerts safely even if location permission is denied or unavailable.
4. Store users, emergency contacts, alerts, and notification logs securely in **MySQL** using parameterized queries.
5. Support safe local testing and college demonstrations via **Demo Mode** (`SIMULATED` notifications without sending real emails).
6. Apply practical web security controls (`bcrypt`, `HttpOnly` JWT cookies, Zod validation, ownership checks, rate limiting, and HTML escaping).

---

## Main Features

- **User Authentication:** Registration, login, logout, and session persistence using `bcrypt` password hashing and `HttpOnly` JWT cookies.
- **Profile Management:** View and edit full name, phone number, blood group, home/campus address, and medical notes.
- **Emergency Contacts Management:** Add, edit, and delete multiple contacts (`Parent`, `Sibling`, `Friend`, `Spouse`, `Other`), mark a primary contact, and confirm before deletion.
- **One-Tap SOS Trigger:** Prominent red SOS button with confirmation dialog, optional emergency message, duplicate active-alert prevention, and clear loading/success/error states.
- **One-Time Geolocation & Google Maps Link:** Captures latitude, longitude, and GPS accuracy once on SOS confirmation and generates a `https://www.google.com/maps?q=<lat>,<lng>` link (or records `PERMISSION_DENIED` / `UNAVAILABLE` if location is not shared).
- **Email Notification Service (Nodemailer):**
  - **Demo Mode (`DEMO_MODE_DEFAULT=true`):** Enforced on the server; records `SIMULATED` notification logs without contacting any SMTP server.
  - **Live Mode (`DEMO_MODE_DEFAULT=false`):** Dispatches HTML-escaped alert emails via SMTP and records `ACCEPTED_BY_SMTP` or `FAILED` accurately (never claiming an email was read).
- **Alert History & Status Management:** Filterable history (`All`, `Active`, `Resolved`, `Cancelled`) showing timestamps, Demo/Live badges, location status, Google Maps links, per-contact notification logs, and **Mark Resolved** / **Cancel Alert** actions.

---

## Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons, Browser Geolocation API |
| **Backend** | Node.js, Express, TypeScript, Zod, Nodemailer, `bcrypt`, `jsonwebtoken`, `helmet`, `cors`, `cookie-parser`, `express-rate-limit` |
| **Database** | MySQL 8.x (`mysql2/promise`) |

---

## System Architecture

```text
+--------------------------------------------------+
|        Frontend (React + TypeScript + Vite)      |
|  - Blue/White UI with Red SOS Accents            |
|  - Browser Geolocation API (One-time on confirm) |
+------------------------+-------------------------+
                         | HTTP/HTTPS REST JSON + HttpOnly Cookie
                         v
+--------------------------------------------------+
|          Backend (Node.js + Express + TS)        |
|  - JWT Auth Middleware & Ownership Checks        |
|  - Zod Input Validation & Rate Limiters          |
|  - Nodemailer (Simulated in Demo Mode)           |
+------------------------+-------------------------+
                         | Parameterized SQL (?)
                         v
+--------------------------------------------------+
|                Database (MySQL)                  |
|  users | emergency_contacts | alerts |           |
|  alert_notifications                             |
+--------------------------------------------------+
```

---

## Project Folder Structure

```text
Smart-Emergency-SOS/
├── client/                         # React + TypeScript + Tailwind frontend
│   ├── .env.example                # Frontend environment variable template
│   ├── index.html                  # App entry HTML (Title: Smart Emergency SOS)
│   └── src/
│       ├── components/             # Navbar, ProtectedRoute, SosButton
│       ├── context/                # AuthContext (session & Demo Mode sync)
│       ├── hooks/                  # useSos (confirmation, 1-time GPS, API)
│       ├── pages/                  # Home, Register, Login, Dashboard, Profile, Contacts, AlertHistory
│       ├── services/               # api.ts (fetch wrapper with credentials: 'include')
│       ├── types/                  # TypeScript interfaces
│       └── App.tsx                 # Route definitions
├── server/                         # Node.js + Express + TypeScript backend
│   ├── .env.example                # Backend environment variable template
│   └── src/
│       ├── config/                 # env.ts, db.ts (MySQL pool + health check)
│       ├── controllers/            # auth, profile, contacts, alerts controllers
│       ├── middleware/             # auth.middleware.ts, rateLimit.middleware.ts
│       ├── routes/                 # auth, profile, contacts, alerts routes
│       ├── types/                  # Express Request & DB row types
│       ├── utils/                  # authCookie.ts, mailer.ts (Nodemailer + HTML escaping)
│       ├── validators/             # Zod schemas for all inputs
│       └── index.ts                # Express app setup & route mounting
├── database/
│   ├── schema.sql                  # Full MySQL schema (4 tables)
│   └── migrations/
│       └── 001_add_alert_accuracy.sql  # Safe migration adding accuracy_meters
└── docs/
    └── SEPM_PROJECT_REPORT_OUTLINE.md  # College SEPM report structure
```

---

## Database Design & Main Tables

1. **`users`**: Stores account credentials (`email`, `password_hash` via `bcrypt`) and emergency profile details (`full_name`, `phone`, `blood_group`, `medical_notes`, `address`).
2. **`emergency_contacts`**: Stores each user's trusted contacts (`user_id` FK, `name`, `relationship`, `email`, `phone`, `is_primary`).
3. **`alerts`**: Stores SOS events (`user_id` FK, `status`: `ACTIVE` | `RESOLVED` | `CANCELLED`, `location_status`: `AVAILABLE` | `PERMISSION_DENIED` | `UNAVAILABLE`, `latitude`, `longitude`, `accuracy_meters`, `maps_link`, `message`, `is_demo`, `triggered_at`, `resolved_at`).
4. **`alert_notifications`**: Logs each contact notification attempt (`alert_id` FK, `contact_id` FK, `contact_name`, `contact_email`, `delivery_status`: `SIMULATED` | `ACCEPTED_BY_SMTP` | `FAILED`, `smtp_response`, `error_message`, `sent_at`).

---

## Functional & Non-Functional Requirements

### Functional Requirements
- Users can register, log in, log out, and view/edit their own profile.
- Users can create, read, update, and delete multiple emergency contacts.
- Users can trigger an SOS alert after confirming a modal dialog.
- The system captures one-time GPS coordinates (if permitted), generates a Google Maps link, and records alerts even when location permission is denied.
- Users can view alert history, filter by status, inspect per-contact notification statuses, and resolve or cancel active alerts.

### Non-Functional Requirements
- **Security:** `bcrypt` password hashing, `HttpOnly` JWT cookies, Zod validation, parameterized SQL, rate limiting, and strict per-user ownership checks.
- **Privacy:** No continuous background GPS tracking; location is only requested at SOS confirmation.
- **Responsiveness:** Clean blue-and-white interface with red SOS accents usable on desktop and mobile screens.
- **Reliability:** Atomic transactions for primary-contact updates and duplicate active-SOS prevention (`409 Conflict`).

---

## Installation & Setup Instructions

### Prerequisites
- **Node.js** (v18+ recommended; tested on Node v26)
- **MySQL 8.x** (e.g., MySQL Server + MySQL Workbench)

### 1. Install Dependencies
From the project root (`Smart-Emergency-SOS`):

```powershell
# Note: On Windows PowerShell with restricted execution policy, use npm.cmd
npm.cmd --prefix server install
npm.cmd --prefix client install
```

### 2. Database Setup
1. Open **MySQL Workbench** and connect to your local MySQL server.
2. Open and execute [`database/schema.sql`](database/schema.sql) to create the `smart_emergency_sos` database and all four tables.
3. *(If upgrading an older Phase 1 database, first check whether the `accuracy_meters` column already exists in `alerts` by running `DESCRIBE alerts;` in MySQL Workbench. If `accuracy_meters` is missing, execute [`database/migrations/001_add_alert_accuracy.sql`](database/migrations/001_add_alert_accuracy.sql).)*

### 3. Environment Configuration (Placeholders Only)
Copy the example environment files without overwriting existing files:

```powershell
if (-not (Test-Path server\.env)) { Copy-Item server\.env.example server\.env }
if (-not (Test-Path client\.env)) { Copy-Item client\.env.example client\.env }
```

Edit **`server/.env`** and fill in your local values:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=smart_emergency_sos

JWT_SECRET=replace_with_a_long_random_secret_key
JWT_EXPIRES_IN=7d

DEMO_MODE_DEFAULT=true
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_test_smtp_user
SMTP_PASS=your_test_smtp_password
SMTP_FROM="Smart Emergency SOS <no-reply@smartsos.local>"
```

Check **`client/.env`**:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 4. Run Backend and Frontend

**Terminal 1 (Backend):**
```powershell
npm.cmd --prefix server run dev
```

**Terminal 2 (Frontend):**
```powershell
npm.cmd --prefix client run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Demo Mode Explanation

- When `DEMO_MODE_DEFAULT=true` in `server/.env`, **Demo Mode is enforced on the server**—even if a request sends `isDemo: false`.
- In Demo Mode, triggering an SOS still validates input, captures one-time location (if permitted), creates the alert in MySQL (`is_demo = true`), and writes `alert_notifications` rows with `delivery_status = 'SIMULATED'`, **without sending any real emails**.
- **Live Mode Warning:** Setting `DEMO_MODE_DEFAULT=false` with valid `SMTP_*` credentials in `server/.env` **can send real emergency emails** to saved contacts. Only use Live Mode with a safe test inbox (such as Ethereal or Mailtrap) or when intentionally testing real delivery; **keep `DEMO_MODE_DEFAULT=true` enabled for college demonstrations and local testing.**

---

## Testing Performed

### Automated Checks (Verified via CLI & Scripts)
- **Build & Type Checks:** `npm.cmd --prefix client run build`, `npm.cmd --prefix server run typecheck`, and `npm.cmd --prefix server run build` all pass cleanly.
- **Automated API & Security Verification:** Verified `/api/health` MySQL connectivity, `401` rejection on unauthenticated routes, `bcrypt` password hashing, `HttpOnly` cookie auth, profile update, contact CRUD, cross-user `404` isolation, server-enforced Demo Mode, duplicate active SOS `409` prevention, `PERMISSION_DENIED` fallback, and resolving/cancelling alerts.

### Manual Browser Testing (User-Verified During Phases 1–4)
- **End-to-End UI Flows:** Verified registration, login, logout, profile editing, emergency contact CRUD, SOS confirmation modal, browser geolocation permission prompt, Google Maps link generation, Demo Mode simulated notifications, and Alert History status updates in the browser and MySQL Workbench.

---

## Security Measures

- Passwords hashed with `bcrypt` (12 salt rounds); `password_hash` is never returned in API responses.
- JWT tokens stored in `HttpOnly`, `SameSite=Lax` cookies (inaccessible to client JavaScript).
- All SQL queries use parameterized `?` placeholders via `mysql2`.
- All request payloads validated with **Zod** schemas.
- Strict ownership checks (`WHERE id = ? AND user_id = ?`) on profiles, contacts, and alerts.
- Rate limiting on `/api/auth/register` & `/api/auth/login` (20 req / 15 min) and `/api/alerts/sos` (5 req / 10 min).
- HTML escaping on user-provided fields in email templates.
- `helmet()` security headers and CORS restricted to `CLIENT_URL`.

---

## Limitations

- College prototype only; not connected to official emergency dispatch networks (112 / 911 / 100).
- Email notifications only (no SMS, WhatsApp, or voice call integration).
- Browser geolocation accuracy depends on device hardware (Wi-Fi/IP vs GPS) and user permission.
- `ACCEPTED_BY_SMTP` confirms mail server relay acceptance only, not whether a recipient read the email.

## Future Enhancements

- SMS / push notification fallback for contacts without email access.
- Optional "I am safe" follow-up email when an active alert is resolved.
- Password reset flow via time-limited email tokens.
- Nearby hospital / police station lookup links alongside the Google Maps coordinates.
