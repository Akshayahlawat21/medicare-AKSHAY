const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const {
  validateEmail,
  validatePhone,
  validatePassword,
  parsePagination,
  formatPaginationMeta,
  getTodayDateStr,
} = require('../utils/validators');

const router = express.Router();

// All routes here require ADMIN role
router.use(authenticate, authorize('ADMIN'));

/**
 * GET /api/admin/dashboard
 * Live KPIs, 7-day chart, department distribution donut, revenue trend, tables.
 */
router.get('/dashboard', async (_req, res, next) => {
  try {
    const todayStr = getTodayDateStr();

    const kpiRes = await db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM patients) AS total_patients,
         (SELECT COUNT(*)::int FROM doctors d JOIN users u ON u.id = d.user_id WHERE d.is_available = TRUE AND u.is_active = TRUE) AS active_doctors,
         (SELECT COUNT(*)::int FROM doctors) AS total_doctors,
         (SELECT COUNT(*)::int FROM appointments WHERE appointment_date = $1::date AND status <> 'CANCELLED') AS today_appointments,
         (SELECT COUNT(*)::int FROM appointments) AS total_appointments,
         (
           COALESCE((SELECT SUM(d.consultation_fee) FROM appointments a JOIN doctors d ON d.id = a.doctor_id WHERE a.status = 'COMPLETED'), 0)
           + COALESCE((SELECT SUM(total_amount) FROM orders WHERE status <> 'CANCELLED'), 0)
         )::numeric(12,2) AS total_revenue`,
      [todayStr]
    );

    // Appointments last 7 days (including today)
    const chart7DaysRes = await db.query(
      `WITH days AS (
         SELECT generate_series($1::date - INTERVAL '6 days', $1::date, '1 day')::date AS day
       )
       SELECT TO_CHAR(days.day, 'Dy') AS label,
              TO_CHAR(days.day, 'YYYY-MM-DD') AS date,
              COUNT(a.id)::int AS count,
              COALESCE(SUM(d.consultation_fee) FILTER (WHERE a.status = 'COMPLETED'), 0)::numeric(10,2) AS consultation_revenue
       FROM days
       LEFT JOIN appointments a ON a.appointment_date = days.day AND a.status <> 'CANCELLED'
       LEFT JOIN doctors d ON d.id = a.doctor_id
       GROUP BY days.day
       ORDER BY days.day ASC`,
      [todayStr]
    );

    // Patients / appointments by department
    const deptRes = await db.query(
      `SELECT d.specialization AS name, COUNT(a.id)::int AS value
       FROM doctors d
       LEFT JOIN appointments a ON a.doctor_id = d.id AND a.status <> 'CANCELLED'
       GROUP BY d.specialization
       ORDER BY value DESC`
    );

    // Latest appointments
    const latestApptsRes = await db.query(
      `SELECT a.id, TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
              TO_CHAR(a.slot_time, 'HH24:MI') AS slot_time, a.status, a.reason,
              pu.name AS patient_name, du.name AS doctor_name, d.specialization
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN users pu ON pu.id = p.user_id
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       ORDER BY a.created_at DESC
       LIMIT 8`
    );

    // Low stock & expired medicines
    const lowStockRes = await db.query(
      `SELECT id, name, category, stock, price, TO_CHAR(expiry_date, 'YYYY-MM-DD') AS expiry_date,
              (expiry_date < $1::date) AS is_expired
       FROM medicines
       WHERE is_active = TRUE AND (stock < 10 OR expiry_date < $1::date)
       ORDER BY stock ASC, expiry_date ASC
       LIMIT 8`,
      [todayStr]
    );

    // Recent user registrations
    const recentUsersRes = await db.query(
      `SELECT id, name, email, role, is_active, created_at
       FROM users
       ORDER BY created_at DESC
       LIMIT 6`
    );

    res.json({
      kpis: kpiRes.rows[0],
      appointmentsLast7Days: chart7DaysRes.rows,
      departmentStats: deptRes.rows,
      latestAppointments: latestApptsRes.rows,
      lowStockMedicines: lowStockRes.rows,
      recentRegistrations: recentUsersRes.rows,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/admin/users
 * List users (optionally filtered by role, status, search) with pagination.
 */
router.get('/users', async (req, res, next) => {
  try {
    const { role = '', search = '', is_active = '' } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const params = [];
    const conditions = [];

    if (role && role !== 'ALL') {
      params.push(role);
      conditions.push(`u.role = $${params.length}`);
    }

    if (is_active === 'true' || is_active === 'false') {
      params.push(is_active === 'true');
      conditions.push(`u.is_active = $${params.length}`);
    }

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(
        `(u.name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR u.phone ILIKE $${params.length} OR COALESCE(d.specialization, '') ILIKE $${params.length})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total
       FROM users u
       LEFT JOIN doctors d ON d.user_id = u.id
       ${whereClause}`,
      params
    );

    params.push(limit, offset);
    const listRes = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active, u.created_at,
              d.id AS doctor_id, d.specialization, d.qualifications, d.experience_years,
              d.consultation_fee, d.rating, d.bio, d.timings, d.is_available,
              p.id AS patient_id, p.age, p.gender, p.blood_group, p.address, p.allergies
       FROM users u
       LEFT JOIN doctors d ON d.user_id = u.id
       LEFT JOIN patients p ON p.user_id = u.id
       ${whereClause}
       ORDER BY u.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      data: listRes.rows,
      pagination: formatPaginationMeta(countRes.rows[0].total, page, limit),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/users
 * Admin creates Doctor, Pharmacist, Patient, or Admin account.
 */
router.post('/users', async (req, res, next) => {
  const client = await db.getClient();
  try {
    const {
      name,
      email,
      password,
      phone,
      role,
      specialization,
      qualifications,
      experience_years,
      consultation_fee,
      bio,
      timings,
      age,
      gender,
      blood_group,
      address,
      allergies,
    } = req.body;

    if (!name || String(name).trim().length < 2) {
      throw new AppError('Name is required.', 400);
    }
    if (!['ADMIN', 'DOCTOR', 'PATIENT', 'PHARMACIST'].includes(role)) {
      throw new AppError('Invalid role.', 400);
    }

    const cleanEmail = validateEmail(email);
    const cleanPhone = validatePhone(phone);
    validatePassword(password);

    const passwordHash = await bcrypt.hash(password, 10);

    await client.query('BEGIN');
    const userRes = await client.query(
      `INSERT INTO users (name, email, password_hash, phone, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, phone, role, is_active, created_at`,
      [String(name).trim(), cleanEmail, passwordHash, cleanPhone, role]
    );
    const user = userRes.rows[0];

    if (role === 'DOCTOR') {
      if (!specialization || !qualifications) {
        throw new AppError('Specialization and qualifications are required for doctors.', 400);
      }
      await client.query(
        `INSERT INTO doctors (user_id, specialization, qualifications, experience_years, consultation_fee, bio, timings)
         VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7::jsonb, '{
           "workingDays": ["Mon","Tue","Wed","Thu","Fri","Sat"],
           "weeklyOff": "Sun",
           "startTime": "09:00",
           "endTime": "17:00",
           "slotMinutes": 30,
           "breakStart": "13:00",
           "breakEnd": "14:00"
         }'::jsonb))`,
        [
          user.id,
          String(specialization).trim(),
          String(qualifications).trim(),
          Number(experience_years) || 1,
          Number(consultation_fee) || 500,
          bio || '',
          timings ? JSON.stringify(timings) : null,
        ]
      );
    } else if (role === 'PATIENT') {
      await client.query(
        `INSERT INTO patients (user_id, age, gender, blood_group, address, allergies)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          user.id,
          age ? Number(age) : null,
          gender || null,
          blood_group || null,
          address || '',
          allergies || 'None',
        ]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ message: `${role} account created successfully.`, user });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

/**
 * PUT /api/admin/users/:id
 * Admin edits user, activates/deactivates account or doctor availability (R9).
 */
router.put('/users/:id', async (req, res, next) => {
  const client = await db.getClient();
  try {
    const userId = Number(req.params.id);
    const {
      name,
      phone,
      is_active,
      specialization,
      qualifications,
      experience_years,
      consultation_fee,
      bio,
      is_available,
      age,
      gender,
      blood_group,
      address,
      allergies,
    } = req.body;

    const existingRes = await client.query('SELECT * FROM users WHERE id = $1', [userId]);
    if (existingRes.rows.length === 0) {
      throw new AppError('User not found.', 404);
    }
    const existing = existingRes.rows[0];

    await client.query('BEGIN');

    const cleanPhone = phone !== undefined ? validatePhone(phone) : null;

    await client.query(
      `UPDATE users
       SET name = COALESCE($1, name),
           phone = COALESCE($2, phone),
           is_active = COALESCE($3, is_active),
           updated_at = NOW()
       WHERE id = $4`,
      [name ? String(name).trim() : null, cleanPhone, is_active !== undefined ? Boolean(is_active) : null, userId]
    );

    if (existing.role === 'DOCTOR') {
      await client.query(
        `UPDATE doctors
         SET specialization = COALESCE($1, specialization),
             qualifications = COALESCE($2, qualifications),
             experience_years = COALESCE($3, experience_years),
             consultation_fee = COALESCE($4, consultation_fee),
             bio = COALESCE($5, bio),
             is_available = COALESCE($6, is_available),
             updated_at = NOW()
         WHERE user_id = $7`,
        [
          specialization || null,
          qualifications || null,
          experience_years !== undefined ? Number(experience_years) : null,
          consultation_fee !== undefined ? Number(consultation_fee) : null,
          bio !== undefined ? bio : null,
          is_available !== undefined ? Boolean(is_available) : null,
          userId,
        ]
      );
    } else if (existing.role === 'PATIENT') {
      await client.query(
        `UPDATE patients
         SET age = COALESCE($1, age),
             gender = COALESCE($2, gender),
             blood_group = COALESCE($3, blood_group),
             address = COALESCE($4, address),
             allergies = COALESCE($5, allergies),
             updated_at = NOW()
         WHERE user_id = $6`,
        [
          age !== undefined && age !== '' ? Number(age) : null,
          gender || null,
          blood_group || null,
          address !== undefined ? address : null,
          allergies !== undefined ? allergies : null,
          userId,
        ]
      );
    }

    await client.query('COMMIT');
    res.json({ message: 'User updated successfully.' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

/**
 * GET /api/admin/export?type=appointments|patients|medicines
 * Exports hospital data as downloadable CSV.
 */
router.get('/export', async (req, res, next) => {
  try {
    const type = req.query.type || 'appointments';
    let rows = [];
    let headers = [];

    if (type === 'medicines') {
      const result = await db.query(
        `SELECT id, name, category, price, stock, TO_CHAR(expiry_date, 'YYYY-MM-DD') AS expiry_date, is_active
         FROM medicines ORDER BY id ASC`
      );
      headers = ['ID', 'Name', 'Category', 'Price', 'Stock', 'Expiry Date', 'Active'];
      rows = result.rows.map((r) => [r.id, r.name, r.category, r.price, r.stock, r.expiry_date, r.is_active]);
    } else if (type === 'patients') {
      const result = await db.query(
        `SELECT p.id, u.name, u.email, u.phone, p.age, p.gender, p.blood_group, u.is_active
         FROM patients p JOIN users u ON u.id = p.user_id ORDER BY p.id ASC`
      );
      headers = ['Patient ID', 'Name', 'Email', 'Phone', 'Age', 'Gender', 'Blood Group', 'Active'];
      rows = result.rows.map((r) => [r.id, r.name, r.email, r.phone, r.age || '', r.gender || '', r.blood_group || '', r.is_active]);
    } else {
      const result = await db.query(
        `SELECT a.id, TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS date, TO_CHAR(a.slot_time, 'HH24:MI') AS slot,
                pu.name AS patient, du.name AS doctor, d.specialization, d.consultation_fee, a.status, a.reason
         FROM appointments a
         JOIN patients p ON p.id = a.patient_id
         JOIN users pu ON pu.id = p.user_id
         JOIN doctors d ON d.id = a.doctor_id
         JOIN users du ON du.id = d.user_id
         ORDER BY a.appointment_date DESC, a.slot_time DESC`
      );
      headers = ['ID', 'Date', 'Slot', 'Patient', 'Doctor', 'Department', 'Fee', 'Status', 'Reason'];
      rows = result.rows.map((r) => [
        r.id,
        r.date,
        r.slot,
        r.patient,
        r.doctor,
        r.specialization,
        r.consultation_fee,
        r.status,
        r.reason,
      ]);
    }

    const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(csvEscape).join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="medicare_${type}_export.csv"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
