# SEPM Project Report Outline
## Smart Emergency SOS & Alert System

Use this structured outline to prepare your college **Software Engineering and Project Management (SEPM)** project report. Every section maps directly to what has been implemented in this repository.

---

### 1. Abstract
- Brief summary of the Smart Emergency SOS & Alert System: a full-stack web application built with React, TypeScript, Tailwind CSS, Node.js, Express, and MySQL.
- Highlights the core problem (delayed emergency communication), the solution (one-tap SOS with confirmation, one-time geolocation, Google Maps link, Nodemailer alerts, and Alert History), and key engineering priorities (privacy-first location access, `bcrypt` + `HttpOnly` JWT security, and safe **Demo Mode** simulation).

### 2. Introduction
- **2.1 Background:** Need for accessible, browser-based emergency alerting without requiring native app installation.
- **2.2 Motivation:** Helping students and individuals quickly alert trusted contacts with accurate location links while keeping data private.
- **2.3 Prototype Disclaimer:** Clarify that this is an academic SEPM prototype with Demo Mode simulation, not a certified emergency dispatch service.

### 3. Problem Statement
- Manual calling/texting during an emergency is slow and error-prone.
- Many student prototypes lack proper authentication, SQL injection protection, rate limiting, and safe testing modes.
- Continuous background GPS tracking raises privacy concerns.

### 4. Objectives and Scope
- **4.1 Objectives:**
  - Secure user registration, login, and profile management.
  - CRUD management of trusted emergency contacts.
  - One-tap SOS trigger with confirmation modal and duplicate-alert prevention.
  - One-time browser geolocation (and graceful handling when permission is denied).
  - Safe notification simulation in Demo Mode and honest SMTP relay status logging (`ACCEPTED_BY_SMTP`, `SIMULATED`, `FAILED`).
- **4.2 Scope:** Web-based emergency alert and contact management system with MySQL persistence; excludes paid SMS gateways and official emergency dispatch integration.

### 5. Software Requirements Specification (SRS)
- **5.1 Hardware & Software Environment:** Node.js, MySQL 8.x, modern web browser with Geolocation API, Windows/Linux/macOS development environment.
- **5.2 User Classes:** Registered User (manages profile, contacts, SOS alerts, and alert history).

### 6. Functional and Non-Functional Requirements
- **6.1 Functional Requirements:**
  - FR-1: User Registration, Login, Logout (`POST /api/auth/*`).
  - FR-2: Protected Profile Viewing & Editing (`GET/PUT /api/profile`).
  - FR-3: Emergency Contacts CRUD (`GET/POST/PUT/DELETE /api/contacts`).
  - FR-4: One-Tap SOS with Confirmation & One-Time Geolocation (`POST /api/alerts/sos`).
  - FR-5: Alert History, Filtering, and Resolve/Cancel Actions (`GET /api/alerts`, `PATCH /api/alerts/:id/status`).
- **6.2 Non-Functional Requirements:**
  - NFR-1: Security (`bcrypt`, `HttpOnly` JWT cookies, Zod validation, parameterized SQL, rate limiting, CORS, Helmet).
  - NFR-2: Privacy (no background `watchPosition`, per-user data isolation).
  - NFR-3: Usability & Responsiveness (Blue/white theme with red SOS accents, desktop + mobile layouts).
  - NFR-4: Reliability (atomic DB transactions, server-enforced Demo Mode).

### 7. System Design and Architecture
- **7.1 3-Tier Architecture Diagram:** React + TypeScript Frontend ↔ Express + TypeScript REST API ↔ MySQL Database (+ Nodemailer SMTP / Demo Simulator).
- **7.2 Component Breakdown:** Frontend pages/hooks/context vs Backend routes/controllers/validators/middleware.
- **7.3 SOS Workflow Sequence:** Confirm Modal → One-Time `getCurrentPosition` → `POST /api/alerts/sos` → Duplicate Check → Save `alerts` → Simulate/Send `alert_notifications` → Return Summary.

### 8. Use Case Diagram
- **Actor:** Registered User.
- **Use Cases:**
  1. Register / Login / Logout
  2. Edit Profile & Medical Notes
  3. Manage Emergency Contacts (Add, Edit, Delete)
  4. Trigger SOS Alert (with Confirm / Cancel)
  5. Share One-Time Location (or Fallback if Denied)
  6. View Alert History & Notification Logs
  7. Resolve or Cancel Active Alert
- *(Draw using Draw.io / Lucidchart / Mermaid for the final report.)*

### 9. Database Design / ER Diagram
- **9.1 Entity-Relationship Summary:**
  - `users` (1) ──< `emergency_contacts` (N)
  - `users` (1) ──< `alerts` (N)
  - `alerts` (1) ──< `alert_notifications` (N)
  - `emergency_contacts` (1) ──< `alert_notifications` (N, `ON DELETE SET NULL`)
- **9.2 Table Schemas:** Document columns, primary/foreign keys, and `ENUM` types from `database/schema.sql` and `database/migrations/001_add_alert_accuracy.sql`.

### 10. Implementation Details
- **10.1 Backend Implementation:** Express setup, `mysql2` connection pool, Zod validators, `bcrypt` + JWT `HttpOnly` cookie flow, rate limiters, Nodemailer service with HTML escaping and Demo Mode lock.
- **10.2 Frontend Implementation:** React Router protected routes, `AuthContext` (with `/api/health` Demo Mode sync), `useSos` hook, `SosButton` confirmation modal, responsive Tailwind CSS cards and tables.
- **10.3 Incremental SEPM Phases:** Summarize Phases 1–5 (Setup → Auth → Profile & Contacts → SOS & History → Security, Polish & Docs).

### 11. Testing and Results
- **11.1 Test Strategy:** TypeScript compilation & Vite production builds, automated API/security test suite, and browser/MySQL Workbench manual testing.
- **11.2 Sample Test Case Table:**
  - TC-01: User registration & `bcrypt` hash verification
  - TC-02: Unauthenticated request rejection (`401`)
  - TC-03: Cross-user contact/alert isolation (`404`)
  - TC-04: SOS with location permission granted (Google Maps link + `accuracy_meters`)
  - TC-05: SOS with location permission denied (`PERMISSION_DENIED`, `maps_link = NULL`)
  - TC-06: Server-side Demo Mode enforcement (`SIMULATED` even if `isDemo: false`)
  - TC-07: Duplicate active SOS prevention (`409`)
  - TC-08: Resolving & cancelling active alerts (`RESOLVED` / `CANCELLED`)

### 12. Screenshots to Include
1. Home / Landing page (with System Health Check)
2. Registration and Login pages (showing validation errors)
3. Dashboard with **Demo Mode Active** banner and red **SOS** button
4. SOS Confirmation Modal (with optional message and prototype disclaimer)
5. Dashboard **Active Alert Banner** with Google Maps link and Resolve/Cancel buttons
6. Emergency Contacts page (card grid + Add/Edit modal + Delete confirmation)
7. Profile Settings page (editable medical/contact details)
8. Alert History page (status filter tabs + per-contact `Simulated` notification log)
9. MySQL Workbench query output showing `users` (`$2b$` hashes), `alerts`, and `alert_notifications`

### 13. Limitations and Future Enhancements
- **Limitations:** College prototype (not connected to emergency services), email-only notifications, SMTP acceptance does not prove message was read.
- **Future Enhancements:** SMS/push alerts, "I am safe" resolution email, password reset flow, nearby hospital/police finder.

### 14. Conclusion
- Summarize how the project satisfies all SEPM objectives: clean modular architecture, verified security controls, privacy-respecting one-time geolocation, and safe Demo Mode testing.

### 15. References
- React & TypeScript Documentation (`https://react.dev`, `https://www.typescriptlang.org`)
- Express.js Documentation (`https://expressjs.com`)
- MySQL 8.4 Reference Manual (`https://dev.mysql.com/doc/`)
- Nodemailer Documentation (`https://nodemailer.com`)
- Zod Validation Library (`https://zod.dev`)
- MDN Web Docs — Geolocation API (`https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API`)
- OWASP Cheat Sheet Series (Authentication, SQL Injection Prevention)
