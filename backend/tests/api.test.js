/**
 * MediCare Automated Integration Tests (Node 22+ built-in test runner)
 * Tests RBAC, all Business Rules R1-R10, and end-to-end flows against live PostgreSQL.
 *
 * Usage:
 *   Start server (or let test spawn app on ephemeral port) and run:
 *   node --test tests/api.test.js
 */
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
require('dotenv').config();

const app = require('../src/app');
const db = require('../src/config/db');

let server;
let baseUrl;

async function req(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  const text = await res.text();
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

function getNextWorkingDate(offsetDays = 3, weeklyOffDay = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  while (d.getDay() === weeklyOffDay) {
    d.setDate(d.getDate() + 1);
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getNextSundayDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  while (d.getDay() !== 0) {
    d.setDate(d.getDate() + 1);
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

describe('MediCare API — End-to-End Business Rules & RBAC', () => {
  let patientToken;
  let patient2Token;
  let doctorToken;
  let pharmaToken;
  let adminToken;
  let bookedApptId;

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}/api`;

    const login = async (email, password) => {
      const r = await req('/auth/login', { method: 'POST', body: { email, password } });
      assert.equal(r.status, 200, `Login failed for ${email}: ${JSON.stringify(r.data)}`);
      return r.data.token;
    };

    patientToken = await login('priya@medicare.in', 'patient123');
    patient2Token = await login('aarav@medicare.in', 'patient123');
    doctorToken = await login('dr.rao@medicare.in', 'doctor123');
    pharmaToken = await login('pharma@medicare.in', 'pharma123');
    adminToken = await login('admin@medicare.in', 'admin123');
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await db.pool.end();
  });

  it('Health endpoint returns connected database', async () => {
    const r = await req('/health');
    assert.equal(r.status, 200);
    assert.equal(r.data.database, 'connected');
  });

  it('RBAC: rejects unauthenticated (401) and wrong role (403)', async () => {
    const unauth = await req('/admin/dashboard');
    assert.equal(unauth.status, 401);

    const wrongRole = await req('/admin/dashboard', { token: patientToken });
    assert.equal(wrongRole.status, 403);

    const docPharmacy = await req('/pharmacy/dashboard', { token: doctorToken });
    assert.equal(docPharmacy.status, 403);
  });

  it('R7: rejects duplicate email and invalid phone on register', async () => {
    const dup = await req('/auth/register', {
      method: 'POST',
      body: { name: 'Dup User', email: 'priya@medicare.in', password: 'password123', phone: '9876543210' },
    });
    assert.equal(dup.status, 409);

    const badPhone = await req('/auth/register', {
      method: 'POST',
      body: { name: 'Bad Phone', email: 'unique_phone_test@medicare.in', password: 'password123', phone: '123' },
    });
    assert.equal(badPhone.status, 400);
  });

  it('R10: Doctor search supports symptom mapping, filtering, sorting, and pagination', async () => {
    const r = await req('/doctors?search=fever&page=1&limit=5');
    assert.equal(r.status, 200);
    assert.ok(r.data.data.some((d) => d.specialization === 'General Physician'));
    assert.ok(r.data.pagination.total >= 1);
  });

  it('R2: rejects past dates and weekly-off (Sunday) bookings', async () => {
    const past = await req('/appointments', {
      method: 'POST',
      token: patientToken,
      body: { doctor_id: 1, appointment_date: '2020-01-10', slot_time: '10:00', reason: 'Checkup' },
    });
    assert.equal(past.status, 400);

    const sunday = getNextSundayDate();
    const offDay = await req('/appointments', {
      method: 'POST',
      token: patientToken,
      body: { doctor_id: 1, appointment_date: sunday, slot_time: '10:00', reason: 'Checkup' },
    });
    assert.equal(offDay.status, 400);
  });

  it('R1 & R3: books live slot and blocks double-booking (409) + patient overlapping booking (409)', async () => {
    const testDate = getNextWorkingDate(4, 0);

    // Patient 1 books Dr. Rao at 11:00
    const book1 = await req('/appointments', {
      method: 'POST',
      token: patientToken,
      body: { doctor_id: 1, appointment_date: testDate, slot_time: '11:00', reason: 'Test cardiac review' },
    });
    assert.equal(book1.status, 201);
    bookedApptId = book1.data.appointment.id;

    // Patient 2 tries to book same doctor + date + slot -> 409 Slot already booked
    const doubleBook = await req('/appointments', {
      method: 'POST',
      token: patient2Token,
      body: { doctor_id: 1, appointment_date: testDate, slot_time: '11:00', reason: 'Overlap attempt' },
    });
    assert.equal(doubleBook.status, 409);

    // Patient 1 tries to book another doctor at the EXACT same date & slot -> 409
    const patientOverlap = await req('/appointments', {
      method: 'POST',
      token: patientToken,
      body: { doctor_id: 2, appointment_date: testDate, slot_time: '11:00', reason: 'Another doc same time' },
    });
    assert.equal(patientOverlap.status, 409);
  });

  it('R5 & R6: Doctor writes Rx for own appointment, patient sees only own Rx', async () => {
    // Doctor writes prescription for bookedApptId
    const rxRes = await req('/prescriptions', {
      method: 'POST',
      token: doctorToken,
      body: {
        appointment_id: bookedApptId,
        notes: 'Test advice',
        items: [{ medicine_id: 1, dose: '1 tab', frequency: 'Twice daily', duration: '3 days', quantity: 2 }],
        mark_completed: true,
      },
    });
    assert.equal(rxRes.status, 201);
    const rxId = rxRes.data.prescription.id;

    // Patient 2 (Aarav) cannot view Priya's Rx -> 403
    const forbidden = await req(`/prescriptions/${rxId}`, { token: patient2Token });
    assert.equal(forbidden.status, 403);

    // R3: Cannot cancel a COMPLETED appointment -> 400
    const cancelCompleted = await req(`/appointments/${bookedApptId}/cancel`, {
      method: 'PATCH',
      token: patientToken,
    });
    assert.equal(cancelCompleted.status, 400);
  });

  it('R4 & R8: blocks out-of-stock, insufficient stock, expired medicines; decrements stock on valid order', async () => {
    // Out of stock (Azithromycin ID 3 has stock 0)
    const oos = await req('/orders', {
      method: 'POST',
      token: patientToken,
      body: { items: [{ medicine_id: 3, qty: 1 }] },
    });
    assert.equal(oos.status, 400);

    // Expired medicine (Cough Expectorant Syrup ID 16)
    const exp = await req('/orders', {
      method: 'POST',
      token: patientToken,
      body: { items: [{ medicine_id: 16, qty: 1 }] },
    });
    assert.equal(exp.status, 400);

    // Insufficient stock (Cetirizine ID 2 has stock 8; try ordering 20)
    const tooMany = await req('/orders', {
      method: 'POST',
      token: patientToken,
      body: { items: [{ medicine_id: 2, qty: 20 }] },
    });
    assert.equal(tooMany.status, 400);
    assert.match(tooMany.data.message, /Only 8 left in stock/);

    // Valid order: Paracetamol ID 1, qty 2 -> stock drops by 2
    const beforeMeds = await req('/medicines?search=Paracetamol', { token: patientToken });
    const stockBefore = beforeMeds.data.data[0].stock;

    const okOrder = await req('/orders', {
      method: 'POST',
      token: patientToken,
      body: { items: [{ medicine_id: 1, qty: 2 }], shipping_address: 'Test Address' },
    });
    assert.equal(okOrder.status, 201);

    const afterMeds = await req('/medicines?search=Paracetamol', { token: patientToken });
    assert.equal(afterMeds.data.data[0].stock, stockBefore - 2);

    // Pharmacist cancels order -> stock restores
    const cancelOrd = await req(`/orders/${okOrder.data.order.id}/status`, {
      method: 'PATCH',
      token: pharmaToken,
      body: { status: 'CANCELLED' },
    });
    assert.equal(cancelOrd.status, 200);

    const restoredMeds = await req('/medicines?search=Paracetamol', { token: patientToken });
    assert.equal(restoredMeds.data.data[0].stock, stockBefore);
  });

  it('R9: Admin deactivates doctor -> disappears from search & cannot be booked, then reactivates', async () => {
    // Get Dr. Rohit Das user_id
    const usersRes = await req('/admin/users?search=dr.das@medicare.in', { token: adminToken });
    const das = usersRes.data.data[0];

    await req(`/admin/users/${das.id}`, {
      method: 'PUT',
      token: adminToken,
      body: { is_available: false },
    });

    const searchRes = await req('/doctors?search=Rohit Das');
    assert.equal(searchRes.data.data.length, 0);

    const bookDeactivated = await req('/appointments', {
      method: 'POST',
      token: patientToken,
      body: { doctor_id: das.doctor_id, appointment_date: getNextWorkingDate(5, 3), slot_time: '11:00', reason: 'Migraine' },
    });
    assert.equal(bookDeactivated.status, 400);

    // Restore
    await req(`/admin/users/${das.id}`, {
      method: 'PUT',
      token: adminToken,
      body: { is_available: true },
    });
  });

  it('Admin Dashboard returns live KPIs and chart data', async () => {
    const dash = await req('/admin/dashboard', { token: adminToken });
    assert.equal(dash.status, 200);
    assert.ok(dash.data.kpis.total_patients >= 5);
    assert.equal(dash.data.appointmentsLast7Days.length, 7);
  });
});
