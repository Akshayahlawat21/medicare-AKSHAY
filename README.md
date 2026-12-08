# MediCare — Smart Hospital & Pharmacy Management System

A full-stack, role-based Hospital & Pharmacy Management application built with **React**, **Node.js (Express)**, and **PostgreSQL**. Every dashboard metric, doctor slot, prescription, medicine inventory count, and lab report is backed by real REST APIs and PostgreSQL transactions — zero hard-coded frontend lists.

---

## Tech Stack & Versions

| Layer | Choice | Libraries / Tools |
|---|---|---|
| **Frontend** | React 18 (Vite 7) | React Router v7, Axios, Tailwind CSS v3, Recharts, Lucide React |
| **Backend** | Node.js (v22+) + Express 4 | `pg` (node-postgres), `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `morgan` |
| **Database** | PostgreSQL 16 | Partial unique indexes, check constraints, JSONB timings, `pg_dump` |

---

## Demo Accounts (Seeded)

| Role | Email | Password | Portal Capabilities |
|---|---|---|---|
| **Admin** | `admin@medicare.in` | `admin123` | Hospital KPIs, 7-day & department charts, doctor/patient management, CSV export, lab desk |
| **Doctor** | `dr.rao@medicare.in` | `doctor123` | Today's queue in slot order, mark Complete/No-show, write digital prescriptions, order lab tests |
| **Patient** | `priya@medicare.in` | `patient123` | Search doctors (by name/specialty/symptom), book live slots, view/print Rx, order medicines, book lab tests |
| **Pharmacist** | `pharma@medicare.in` | `pharma123` | Medicine CRUD, low-stock (`< 10`) & expiry alerts, order fulfilment (`PENDING` → `DELIVERED` / `CANCELLED`) |

> **Note:** Self-registration (`/register`) creates `PATIENT` accounts only. `DOCTOR` and `PHARMACIST` accounts are provisioned by `ADMIN` via `/admin/users` or via the seed script.

---

## Folder Structure

```text
medicare/
├── README.md
├── .gitignore
├── frontend/                   # React + Vite + Tailwind CSS client
│   ├── src/
│   │   ├── api/                # Axios client + JWT interceptors
│   │   ├── components/         # Layout, ProtectedRoute, StatusBadge, Pagination, Skeletons
│   │   ├── context/            # AuthContext, ToastContext, CartContext
│   │   └── pages/              # Patient, Doctor, Pharmacist, Admin & Auth screens
├── backend/                    # Express REST API
│   ├── .env.example
│   ├── src/
│   │   ├── config/db.js        # PostgreSQL pool
│   │   ├── db/seed.js          # Schema runner + deterministic realistic seed
│   │   ├── middleware/         # JWT authenticate, authorize(...roles), global error handler
│   │   ├── routes/             # auth, doctors, appointments, prescriptions, pharmacy, labs, patients, admin
│   │   └── utils/validators.js # Slot generation, email/phone/date validation, pagination
│   └── tests/api.test.js       # Automated integration tests (RBAC + R1–R10)
├── database/
│   ├── schema.sql              # DDL with FKs, indexes, partial unique indexes, check constraints
│   └── medicare_dump.sql       # Full pg_dump (schema + seed data)
└── docs/
    ├── API_DOCS.md             # Endpoint & error reference
    ├── ER_DIAGRAM.md           # Mermaid ER diagram
    ├── medicare_postman_collection.json
    └── screenshots/            # App screenshots for README
```

---

## 10-Minute Setup Guide

### 1. Restore Database (`medicare_dump.sql`)

```bash
# Create the database
createdb -U postgres medicare

# Restore full schema + seed data from the dump file
psql -U postgres -d medicare -f database/medicare_dump.sql
```

*(Alternatively, `cd backend && npm run seed` executes `database/schema.sql` and seeds fresh relative-date data.)*

### 2. Start Backend API (`http://localhost:5000`)

```bash
cd backend
cp .env.example .env
# Default .env values:
# PORT=5000
# DATABASE_URL=postgresql://postgres:postgres@localhost:5432/medicare
# JWT_SECRET=medicare_super_secret_jwt_key_change_in_production
# CLIENT_URL=http://localhost:5173
npm install
npm run dev
```

### 3. Start Frontend App (`http://localhost:5173`)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser and sign in using any of the demo accounts above.

### 4. Run Automated Backend Verification Tests

```bash
cd backend
npm test
```

---

## Features

- **Role-Based Authentication & RBAC**: JWT login for `PATIENT`, `DOCTOR`, `PHARMACIST`, and `ADMIN` with strict backend route guards (`401`/`403`) and self-registration restricted to patients.
- **Doctor Search & Profile**: Search by doctor name, specialization, or symptom (e.g. `fever` → General Physician); filter by fee, rating, experience, and today/tomorrow availability; sort and paginate; view reviews and clinic timings.
- **Live Appointment Booking**: Real-time slot availability per doctor/date, weekly-off and past-slot blocking, reschedule/cancel flows, and Doctor's Today's Queue with `COMPLETED` / `NO_SHOW` actions.
- **Digital Prescriptions**: Doctors write prescriptions linked to visits from the medicine master (and order lab tests directly); patients view, print/save as PDF, and send prescribed medicines straight to their pharmacy cart.
- **Pharmacy & Stock Management**: Pharmacist CRUD for medicines with low-stock (`< 10`) and expiry alerts, patient cart + checkout with atomic stock decrement, and order fulfilment (`PENDING` → `DELIVERED` / `CANCELLED`).
- **Lab Tests & Reports**: Master test catalog, patient/doctor test booking, status workflow (`BOOKED` → `SAMPLE_COLLECTED` → `REPORT_READY`), and printable diagnostic reports.
- **Live Dashboards & CSV Export**: Role-specific dashboards backed by PostgreSQL queries, Recharts 7-day bar chart and department-wise donut chart on Admin Overview, user management, and CSV exports.

---

## Key Business Rules & Edge Cases Handled

1. **No Double-Booking (`R1`)**: Enforced both at service-level transaction (`SELECT ... FOR UPDATE`) and DB-level partial unique index (`UNIQUE(doctor_id, appointment_date, slot_time) WHERE status <> 'CANCELLED'`), returning `409 Conflict: "Slot already booked"`.
2. **Date, Timings & Weekly-Off Validation (`R2`)**: Rejects past slots, dates outside doctor's configured working hours/break window, and doctor's `weeklyOff` day with `400 Invalid date/slot`.
3. **Patient Overlap & Completed State Guard (`R3`)**: Prevents a patient from booking two different doctors at the exact same date and slot (`idx_appointments_patient_active_slot`), and blocks cancelling/rescheduling `COMPLETED` appointments.
4. **Atomic Medicine Stock Decrement (`R4`)**: Order creation locks selected medicine rows with `SELECT ... FOR UPDATE`, rejects `0` stock or `qty > stock` (`400: "Only X left in stock"`), enforces `CHECK (stock >= 0)`, and restores stock if a `PENDING` order is cancelled.
5. **Expired Medicines Blocked (`R8`)**: Medicines with `expiry_date < CURRENT_DATE` are flagged to pharmacists/admins and blocked from patient ordering (`400`).
6. **Strict Backend RBAC & Data Scoping (`R5`, `R6`)**: JWT-derived `req.user` scopes all patient and doctor queries; unauthenticated requests return `401` and wrong roles return `403`.
7. **Deactivated Doctor Edge Case (`R9`)**: Setting `is_available = false` hides the doctor from patient search and blocks new bookings (`400`), while preserving historical appointments and prescriptions.
8. **Soft-Delete on Prescription Medicines**: Removing a medicine from an existing prescription sets `is_deleted = TRUE` on `prescription_items` to preserve auditability.

---

## Screenshots

### Login & Role Selection
![MediCare Login & Role Selection](docs/screenshots/login-role-selection.jpg)

### Patient Dashboard
![MediCare Patient Dashboard](docs/screenshots/patient-dashboard.jpg)

### Admin Overview & Analytics
![MediCare Admin Overview](docs/screenshots/admin-overview.jpg)

---

## Limitations / Future Enhancements
- Payments, SMS reminders, and lab PDF generation are simulated (printable browser PDF view is built in for Prescriptions & Lab Reports).
- Real-time WebSocket slot locking notifications could be layered on top of the existing transactional DB locking.
