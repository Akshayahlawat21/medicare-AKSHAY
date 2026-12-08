# MediCare REST API Documentation

Base URL: `http://localhost:5000/api`  
Authentication: `Authorization: Bearer <JWT_TOKEN>`

Error response format:
```json
{
  "message": "Human-readable error description",
  "status": 400,
  "timestamp": "2026-12-08T12:00:00.000Z"
}
```

## 1. Auth & Profile
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a new `PATIENT` account |
| POST | `/auth/login` | Public | Login for any role; returns JWT & profile |
| GET | `/auth/me` | Authenticated | Fetch current user & role profile |
| PUT | `/auth/profile` | Authenticated | Update user & role-specific profile |
| PUT | `/auth/password` | Authenticated | Change password |

## 2. Doctors
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/doctors` | Public / Auth | Search (name/specialization/symptom), filter, sort, paginate active doctors |
| GET | `/doctors/specializations` | Public | Distinct specializations and counts |
| GET | `/doctors/:id` | Public / Auth | Doctor profile, timings, reviews, next slot |
| GET | `/doctors/:id/slots?date=YYYY-MM-DD` | Public | Live slot availability from DB |
| GET | `/doctors/me/dashboard` | `DOCTOR` | Doctor KPIs and Today's Queue |
| POST | `/doctors/:id/reviews` | `PATIENT` | Rate & review doctor for a `COMPLETED` visit |

## 3. Appointments
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/appointments` | `PATIENT`, `ADMIN` | Book slot (enforces R1, R2, R3, R9 in DB transaction) |
| GET | `/appointments` | `PATIENT`, `DOCTOR`, `ADMIN` | Role-scoped appointments with search, status, timeframe, pagination |
| GET | `/appointments/today` | `DOCTOR`, `ADMIN` | Today's queue in slot order |
| GET | `/appointments/:id` | `PATIENT`, `DOCTOR`, `ADMIN` | Role-scoped appointment details |
| PATCH | `/appointments/:id/cancel` | `PATIENT`, `ADMIN` | Cancel `CONFIRMED` appointment |
| PATCH | `/appointments/:id/reschedule` | `PATIENT`, `ADMIN` | Reschedule `CONFIRMED` appointment |
| PATCH | `/appointments/:id/status` | `DOCTOR`, `ADMIN` | Mark `COMPLETED` or `NO_SHOW` |

## 4. Prescriptions
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/prescriptions` | `DOCTOR`, `ADMIN` | Create/update Rx linked to own appointment; optionally order lab tests |
| GET | `/prescriptions` | `PATIENT`, `DOCTOR`, `PHARMACIST`, `ADMIN` | Role-scoped Rx list with search & pagination |
| GET | `/prescriptions/:id` | `PATIENT`, `DOCTOR`, `PHARMACIST`, `ADMIN` | Detailed Rx with medicines & lab orders |
| PATCH | `/prescriptions/:id/items/:itemId/delete` | `DOCTOR`, `ADMIN` | Soft-delete a medicine item from Rx |

## 5. Pharmacy & Orders
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/pharmacy/dashboard` | `PHARMACIST`, `ADMIN` | Inventory alerts & order KPIs |
| GET | `/medicines` | Authenticated | Search, filter (`low_stock`, `out_of_stock`, `expired`), paginate |
| POST | `/medicines` | `PHARMACIST`, `ADMIN` | Add medicine |
| PUT | `/medicines/:id` | `PHARMACIST`, `ADMIN` | Update medicine & stock |
| DELETE | `/medicines/:id` | `PHARMACIST`, `ADMIN` | Soft-deactivate medicine |
| POST | `/orders` | `PATIENT`, `ADMIN` | Place order; atomic stock check (`FOR UPDATE`), blocks expired/insufficient stock |
| GET | `/orders` | `PATIENT`, `PHARMACIST`, `ADMIN` | Role-scoped order history |
| PATCH | `/orders/:id/status` | `PHARMACIST`, `ADMIN` | Mark `DELIVERED` or `CANCELLED` (restores stock) |

## 6. Lab Tests
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/lab-tests` | Authenticated | Lab test master catalog |
| POST | `/lab-tests` | `ADMIN` | Create new lab test |
| GET | `/lab-bookings` | `PATIENT`, `DOCTOR`, `ADMIN` | Role-scoped lab bookings |
| POST | `/lab-bookings` | `PATIENT`, `DOCTOR`, `ADMIN` | Book or order lab test |
| PATCH | `/lab-bookings/:id/status` | `ADMIN`, `DOCTOR` | Update status (`BOOKED` → `SAMPLE_COLLECTED` → `REPORT_READY`) |
| GET | `/lab-bookings/:id/report` | `PATIENT`, `DOCTOR`, `ADMIN` | Retrieve structured report data |

## 7. Admin
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/admin/dashboard` | `ADMIN` | Live KPIs, 7-day bar chart, department donut, alerts |
| GET | `/admin/users` | `ADMIN` | List/search/filter users by role & status |
| POST | `/admin/users` | `ADMIN` | Provision `DOCTOR`, `PHARMACIST`, `PATIENT`, or `ADMIN` |
| PUT | `/admin/users/:id` | `ADMIN` | Update profile or activate/deactivate user & doctor availability |
| GET | `/admin/export?type=appointments\|patients\|medicines` | `ADMIN` | Download CSV export |
