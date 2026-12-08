const express = require('express');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { parsePagination, formatPaginationMeta, getTodayDateStr } = require('../utils/validators');

const router = express.Router();

/**
 * GET /api/lab-tests
 * Master list of lab tests with search & pagination.
 */
router.get('/lab-tests', authenticate, async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const params = [];
    const conditions = ['is_active = TRUE'];

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(name ILIKE $${params.length} OR description ILIKE $${params.length})`);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;
    const countRes = await db.query(`SELECT COUNT(*)::int AS total FROM lab_tests ${whereClause}`, params);

    params.push(limit, offset);
    const listRes = await db.query(
      `SELECT id, name, description, price, turnaround_hours
       FROM lab_tests
       ${whereClause}
       ORDER BY name ASC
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
 * POST /api/lab-tests (Admin)
 */
router.post('/lab-tests', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { name, description = '', price, turnaround_hours = 24 } = req.body;
    if (!name || Number(price) < 0 || Number(turnaround_hours) < 1) {
      throw new AppError('Valid name, price >= 0, and turnaround_hours >= 1 are required.', 400);
    }

    const result = await db.query(
      `INSERT INTO lab_tests (name, description, price, turnaround_hours)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [String(name).trim(), String(description).trim(), Number(price), Number(turnaround_hours)]
    );

    res.status(201).json({ message: 'Lab test added.', labTest: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/lab-bookings
 * Role-scoped lab bookings (Patient sees own, Doctor sees ordered/own patients, Admin sees all).
 */
router.get('/lab-bookings', authenticate, authorize('PATIENT', 'DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const { status = '', search = '' } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const params = [];
    const conditions = [];

    if (req.user.role === 'PATIENT') {
      params.push(req.user.patient_id);
      conditions.push(`lb.patient_id = $${params.length}`);
    } else if (req.user.role === 'DOCTOR') {
      params.push(req.user.doctor_id);
      conditions.push(
        `(lb.doctor_id = $${params.length} OR lb.patient_id IN (SELECT DISTINCT patient_id FROM appointments WHERE doctor_id = $${params.length}))`
      );
    }

    if (status && status !== 'ALL') {
      params.push(status);
      conditions.push(`lb.status = $${params.length}`);
    }

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(lt.name ILIKE $${params.length} OR pu.name ILIKE $${params.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total
       FROM lab_bookings lb
       JOIN lab_tests lt ON lt.id = lb.lab_test_id
       JOIN patients p ON p.id = lb.patient_id
       JOIN users pu ON pu.id = p.user_id
       ${whereClause}`,
      params
    );

    params.push(limit, offset);
    const listRes = await db.query(
      `SELECT lb.id, lb.patient_id, lb.lab_test_id, lb.doctor_id, lb.prescription_id,
              TO_CHAR(lb.booking_date, 'YYYY-MM-DD') AS booking_date,
              lb.status, lb.report_url, lb.notes, lb.created_at,
              lt.name AS test_name, lt.price, lt.turnaround_hours,
              pu.name AS patient_name,
              du.name AS doctor_name
       FROM lab_bookings lb
       JOIN lab_tests lt ON lt.id = lb.lab_test_id
       JOIN patients p ON p.id = lb.patient_id
       JOIN users pu ON pu.id = p.user_id
       LEFT JOIN doctors d ON d.id = lb.doctor_id
       LEFT JOIN users du ON du.id = d.user_id
       ${whereClause}
       ORDER BY lb.created_at DESC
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
 * POST /api/lab-bookings
 * Patient books test, or Doctor orders test for a patient, or Admin books.
 */
router.post('/lab-bookings', authenticate, authorize('PATIENT', 'DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const { lab_test_id, booking_date, patient_id, prescription_id = null, notes = '' } = req.body;
    const testId = Number(lab_test_id);
    if (!Number.isInteger(testId) || testId <= 0) {
      throw new AppError('Valid lab_test_id is required.', 400);
    }

    const testRes = await db.query('SELECT * FROM lab_tests WHERE id = $1 AND is_active = TRUE', [testId]);
    if (testRes.rows.length === 0) {
      throw new AppError('Lab test not found.', 404);
    }

    const targetDate = booking_date || getTodayDateStr();
    const todayStr = getTodayDateStr();
    if (targetDate < todayStr) {
      throw new AppError('Booking date cannot be in the past.', 400);
    }

    let targetPatientId;
    let doctorId = null;

    if (req.user.role === 'PATIENT') {
      targetPatientId = req.user.patient_id;
    } else if (req.user.role === 'DOCTOR') {
      if (!patient_id) {
        throw new AppError('patient_id is required when a doctor orders a lab test.', 400);
      }
      targetPatientId = Number(patient_id);
      doctorId = req.user.doctor_id;
    } else {
      if (!patient_id) {
        throw new AppError('patient_id is required.', 400);
      }
      targetPatientId = Number(patient_id);
    }

    const bookingRes = await db.query(
      `INSERT INTO lab_bookings (patient_id, lab_test_id, doctor_id, prescription_id, booking_date, status, notes)
       VALUES ($1, $2, $3, $4, $5::date, 'BOOKED', $6)
       RETURNING id, patient_id, lab_test_id, doctor_id, prescription_id,
                 TO_CHAR(booking_date, 'YYYY-MM-DD') AS booking_date, status, notes, created_at`,
      [targetPatientId, testId, doctorId, prescription_id ? Number(prescription_id) : null, targetDate, String(notes).trim()]
    );

    res.status(201).json({
      message: 'Lab test booked successfully.',
      booking: {
        ...bookingRes.rows[0],
        test_name: testRes.rows[0].name,
        price: testRes.rows[0].price,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/lab-bookings/:id/status
 * Admin or Doctor advances status: BOOKED -> SAMPLE_COLLECTED -> REPORT_READY.
 */
router.patch('/lab-bookings/:id/status', authenticate, authorize('ADMIN', 'DOCTOR'), async (req, res, next) => {
  try {
    const bookingId = Number(req.params.id);
    const { status, report_url, notes } = req.body;

    if (!['BOOKED', 'SAMPLE_COLLECTED', 'REPORT_READY'].includes(status)) {
      throw new AppError('Invalid lab booking status.', 400);
    }

    const existing = await db.query('SELECT * FROM lab_bookings WHERE id = $1', [bookingId]);
    if (existing.rows.length === 0) {
      throw new AppError('Lab booking not found.', 404);
    }

    const finalReportUrl =
      status === 'REPORT_READY'
        ? report_url || `/api/lab-bookings/${bookingId}/report`
        : existing.rows[0].report_url;

    const updated = await db.query(
      `UPDATE lab_bookings
       SET status = $1,
           report_url = $2,
           notes = COALESCE($3, notes),
           updated_at = NOW()
       WHERE id = $4
       RETURNING id, status, report_url, notes`,
      [status, finalReportUrl, notes !== undefined ? String(notes).trim() : null, bookingId]
    );

    res.json({ message: `Lab status updated to ${status}.`, booking: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/lab-bookings/:id/report
 * Returns structured printable report details (or downloadable text/HTML) when REPORT_READY.
 */
router.get('/lab-bookings/:id/report', authenticate, authorize('PATIENT', 'DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const bookingId = Number(req.params.id);
    const result = await db.query(
      `SELECT lb.id, lb.patient_id, lb.doctor_id, lb.status,
              TO_CHAR(lb.booking_date, 'YYYY-MM-DD') AS booking_date, lb.notes, lb.updated_at,
              lt.name AS test_name, lt.description AS test_description, lt.turnaround_hours,
              pu.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender, p.blood_group,
              du.name AS doctor_name
       FROM lab_bookings lb
       JOIN lab_tests lt ON lt.id = lb.lab_test_id
       JOIN patients p ON p.id = lb.patient_id
       JOIN users pu ON pu.id = p.user_id
       LEFT JOIN doctors d ON d.id = lb.doctor_id
       LEFT JOIN users du ON du.id = d.user_id
       WHERE lb.id = $1`,
      [bookingId]
    );

    if (result.rows.length === 0) {
      throw new AppError('Lab booking not found.', 404);
    }

    const row = result.rows[0];
    if (req.user.role === 'PATIENT' && row.patient_id !== req.user.patient_id) {
      throw new AppError('Access denied to this lab report.', 403);
    }

    if (row.status !== 'REPORT_READY') {
      throw new AppError('Report is not ready yet.', 400);
    }

    res.json({
      report: {
        report_id: `LAB-${String(row.id).padStart(5, '0')}`,
        test_name: row.test_name,
        patient_name: row.patient_name,
        patient_age: row.patient_age,
        patient_gender: row.patient_gender,
        blood_group: row.blood_group,
        referred_by: row.doctor_name || 'Self / Outpatient',
        booking_date: row.booking_date,
        completed_at: row.updated_at,
        findings: row.notes || 'All primary biomarkers within normal reference range. Clinical correlation advised.',
        verified_by: 'MediCare Central Diagnostics Lab',
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
