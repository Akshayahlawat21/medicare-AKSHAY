const express = require('express');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const {
  parsePagination,
  formatPaginationMeta,
  generateSlotsForDate,
  normalizeTimeHHMM,
  isFutureDateTime,
  getTodayDateStr,
} = require('../utils/validators');

const router = express.Router();

/**
 * Validates doctor availability, date, slot within timings, and future datetime (R2, R9).
 */
async function validateDoctorAndSlot(client, doctorId, appointmentDate, slotTime) {
  const docRes = await client.query(
    `SELECT d.id, d.timings, d.is_available, d.consultation_fee, u.is_active, u.name AS doctor_name
     FROM doctors d
     JOIN users u ON u.id = d.user_id
     WHERE d.id = $1`,
    [doctorId]
  );

  if (docRes.rows.length === 0) {
    throw new AppError('Doctor not found.', 404);
  }
  const doctor = docRes.rows[0];
  if (!doctor.is_available || !doctor.is_active) {
    throw new AppError('Doctor is deactivated and cannot be booked.', 400);
  }

  const normalizedTime = normalizeTimeHHMM(slotTime);
  const { isWorkingDay, slots } = generateSlotsForDate(doctor.timings, appointmentDate);

  if (!isWorkingDay || !slots.includes(normalizedTime)) {
    throw new AppError('Invalid date/slot', 400);
  }

  if (!isFutureDateTime(appointmentDate, normalizedTime)) {
    throw new AppError('Invalid date/slot', 400);
  }

  return { doctor, normalizedTime };
}

/**
 * POST /api/appointments
 * Patient books own appointment (or Admin books for a patient).
 * Enforces R1 (no double-booking), R2 (valid future slot & working day), R3 (no overlapping patient booking), R9 (active doctor).
 */
router.post('/', authenticate, authorize('PATIENT', 'ADMIN'), async (req, res, next) => {
  const client = await db.getClient();
  try {
    const { doctor_id, appointment_date, slot_time, reason, patient_id } = req.body;
    const doctorId = Number(doctor_id);
    if (!Number.isInteger(doctorId) || doctorId <= 0) {
      throw new AppError('Please select a valid doctor.', 400);
    }
    if (!reason || String(reason).trim().length < 2) {
      throw new AppError('Please provide a reason or symptoms for your visit.', 400);
    }

    const targetPatientId = req.user.role === 'ADMIN' && patient_id ? Number(patient_id) : req.user.patient_id;
    if (!targetPatientId) {
      throw new AppError('Patient profile not found.', 400);
    }

    await client.query('BEGIN');

    const { doctor, normalizedTime } = await validateDoctorAndSlot(
      client,
      doctorId,
      appointment_date,
      slot_time
    );

    // R1: Check if doctor slot is already booked (non-cancelled)
    const slotCheck = await client.query(
      `SELECT id FROM appointments
       WHERE doctor_id = $1 AND appointment_date = $2::date AND slot_time = $3::time AND status <> 'CANCELLED'
       FOR UPDATE`,
      [doctorId, appointment_date, normalizedTime]
    );
    if (slotCheck.rows.length > 0) {
      throw new AppError('Slot already booked', 409);
    }

    // R3: Check if patient already has an active CONFIRMED appointment at the same date & time
    const patientOverlap = await client.query(
      `SELECT id FROM appointments
       WHERE patient_id = $1 AND appointment_date = $2::date AND slot_time = $3::time AND status = 'CONFIRMED'
       FOR UPDATE`,
      [targetPatientId, appointment_date, normalizedTime]
    );
    if (patientOverlap.rows.length > 0) {
      throw new AppError('You already have an active appointment at this date and time.', 409);
    }

    const insertRes = await client.query(
      `INSERT INTO appointments (patient_id, doctor_id, appointment_date, slot_time, reason, status)
       VALUES ($1, $2, $3::date, $4::time, $5, 'CONFIRMED')
       RETURNING id, patient_id, doctor_id,
                 TO_CHAR(appointment_date, 'YYYY-MM-DD') AS appointment_date,
                 TO_CHAR(slot_time, 'HH24:MI') AS slot_time,
                 reason, status, created_at`,
      [targetPatientId, doctorId, appointment_date, normalizedTime, String(reason).trim()]
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Appointment booked successfully.',
      appointment: {
        ...insertRes.rows[0],
        doctor_name: doctor.doctor_name,
        consultation_fee: doctor.consultation_fee,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

/**
 * GET /api/appointments/today
 * Doctor's Today's Queue in slot order (or Admin).
 */
router.get('/today', authenticate, authorize('DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const todayStr = getTodayDateStr();
    const params = [todayStr];
    let doctorFilter = '';
    if (req.user.role === 'DOCTOR') {
      params.push(req.user.doctor_id);
      doctorFilter = `AND a.doctor_id = $2`;
    }

    const result = await db.query(
      `SELECT a.id, TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
              TO_CHAR(a.slot_time, 'HH24:MI') AS slot_time,
              a.reason, a.status, a.created_at,
              p.id AS patient_id, pu.name AS patient_name, pu.phone AS patient_phone,
              p.age AS patient_age, p.gender AS patient_gender, p.blood_group, p.allergies,
              d.id AS doctor_id, du.name AS doctor_name, d.specialization,
              pr.id AS prescription_id
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN users pu ON pu.id = p.user_id
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       LEFT JOIN prescriptions pr ON pr.appointment_id = a.id
       WHERE a.appointment_date = $1::date ${doctorFilter}
       ORDER BY a.slot_time ASC`,
      params
    );

    res.json({ data: result.rows, date: todayStr });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/appointments
 * Role-scoped appointment list with filters + search + pagination (R6, R10).
 */
router.get('/', authenticate, authorize('PATIENT', 'DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const { status = '', timeframe = '', date = '', search = '' } = req.query;
    const { page, limit, offset } = parsePagination(req.query);
    const todayStr = getTodayDateStr();

    const params = [];
    const conditions = [];

    if (req.user.role === 'PATIENT') {
      params.push(req.user.patient_id);
      conditions.push(`a.patient_id = $${params.length}`);
    } else if (req.user.role === 'DOCTOR') {
      params.push(req.user.doctor_id);
      conditions.push(`a.doctor_id = $${params.length}`);
    }

    if (status && status !== 'ALL') {
      params.push(status);
      conditions.push(`a.status = $${params.length}`);
    }

    if (date) {
      params.push(date);
      conditions.push(`a.appointment_date = $${params.length}::date`);
    } else if (timeframe === 'upcoming') {
      params.push(todayStr);
      conditions.push(`a.appointment_date >= $${params.length}::date AND a.status = 'CONFIRMED'`);
    } else if (timeframe === 'past') {
      params.push(todayStr);
      conditions.push(`(a.appointment_date < $${params.length}::date OR a.status <> 'CONFIRMED')`);
    }

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(
        `(du.name ILIKE $${params.length} OR pu.name ILIKE $${params.length} OR d.specialization ILIKE $${params.length} OR a.reason ILIKE $${params.length})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN users pu ON pu.id = p.user_id
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       ${whereClause}`,
      params
    );

    params.push(limit, offset);
    const listRes = await db.query(
      `SELECT a.id, TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
              TO_CHAR(a.slot_time, 'HH24:MI') AS slot_time,
              a.reason, a.status, a.created_at,
              p.id AS patient_id, pu.name AS patient_name, pu.phone AS patient_phone, p.age AS patient_age, p.gender AS patient_gender,
              d.id AS doctor_id, du.name AS doctor_name, d.specialization, d.consultation_fee,
              pr.id AS prescription_id,
              rv.id AS review_id
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN users pu ON pu.id = p.user_id
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       LEFT JOIN prescriptions pr ON pr.appointment_id = a.id
       LEFT JOIN reviews rv ON rv.appointment_id = a.id
       ${whereClause}
       ORDER BY a.appointment_date DESC, a.slot_time DESC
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
 * GET /api/appointments/:id
 * Scoped by patient/doctor/admin (R6).
 */
router.get('/:id', authenticate, authorize('PATIENT', 'DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const apptId = Number(req.params.id);
    const apptRes = await db.query(
      `SELECT a.id, TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
              TO_CHAR(a.slot_time, 'HH24:MI') AS slot_time,
              a.reason, a.status, a.created_at,
              p.id AS patient_id, pu.name AS patient_name, pu.email AS patient_email, pu.phone AS patient_phone,
              p.age, p.gender, p.blood_group, p.allergies,
              d.id AS doctor_id, du.name AS doctor_name, d.specialization, d.qualifications, d.consultation_fee,
              pr.id AS prescription_id
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN users pu ON pu.id = p.user_id
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       LEFT JOIN prescriptions pr ON pr.appointment_id = a.id
       WHERE a.id = $1`,
      [apptId]
    );

    if (apptRes.rows.length === 0) {
      throw new AppError('Appointment not found.', 404);
    }

    const appt = apptRes.rows[0];
    if (req.user.role === 'PATIENT' && appt.patient_id !== req.user.patient_id) {
      throw new AppError('Access denied to this appointment.', 403);
    }
    if (req.user.role === 'DOCTOR' && appt.doctor_id !== req.user.doctor_id) {
      throw new AppError('Access denied to this appointment.', 403);
    }

    res.json({ appointment: appt });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/appointments/:id/cancel
 * Patient (own) or Admin can cancel CONFIRMED appointments (R3).
 */
router.patch('/:id/cancel', authenticate, authorize('PATIENT', 'ADMIN'), async (req, res, next) => {
  try {
    const apptId = Number(req.params.id);
    const apptRes = await db.query('SELECT * FROM appointments WHERE id = $1', [apptId]);
    if (apptRes.rows.length === 0) {
      throw new AppError('Appointment not found.', 404);
    }
    const appt = apptRes.rows[0];

    if (req.user.role === 'PATIENT' && appt.patient_id !== req.user.patient_id) {
      throw new AppError('You can only cancel your own appointments.', 403);
    }

    if (appt.status === 'COMPLETED') {
      throw new AppError('Cannot cancel a completed appointment.', 400);
    }
    if (appt.status === 'CANCELLED') {
      throw new AppError('Appointment is already cancelled.', 400);
    }
    if (appt.status === 'NO_SHOW') {
      throw new AppError('Cannot cancel a no-show appointment.', 400);
    }

    const updated = await db.query(
      `UPDATE appointments SET status = 'CANCELLED', updated_at = NOW()
       WHERE id = $1
       RETURNING id, TO_CHAR(appointment_date, 'YYYY-MM-DD') AS appointment_date,
                 TO_CHAR(slot_time, 'HH24:MI') AS slot_time, status`,
      [apptId]
    );

    res.json({ message: 'Appointment cancelled.', appointment: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/appointments/:id/reschedule
 * Patient (own) or Admin can reschedule CONFIRMED appointments (R1, R2, R3).
 */
router.patch('/:id/reschedule', authenticate, authorize('PATIENT', 'ADMIN'), async (req, res, next) => {
  const client = await db.getClient();
  try {
    const apptId = Number(req.params.id);
    const { appointment_date, slot_time } = req.body;

    await client.query('BEGIN');
    const apptRes = await client.query('SELECT * FROM appointments WHERE id = $1 FOR UPDATE', [apptId]);
    if (apptRes.rows.length === 0) {
      throw new AppError('Appointment not found.', 404);
    }
    const appt = apptRes.rows[0];

    if (req.user.role === 'PATIENT' && appt.patient_id !== req.user.patient_id) {
      throw new AppError('You can only reschedule your own appointments.', 403);
    }

    if (appt.status !== 'CONFIRMED') {
      throw new AppError(`Cannot reschedule a ${appt.status.toLowerCase()} appointment.`, 400);
    }

    const { normalizedTime } = await validateDoctorAndSlot(
      client,
      appt.doctor_id,
      appointment_date,
      slot_time
    );

    const slotConflict = await client.query(
      `SELECT id FROM appointments
       WHERE doctor_id = $1 AND appointment_date = $2::date AND slot_time = $3::time
         AND status <> 'CANCELLED' AND id <> $4`,
      [appt.doctor_id, appointment_date, normalizedTime, apptId]
    );
    if (slotConflict.rows.length > 0) {
      throw new AppError('Slot already booked', 409);
    }

    const patientOverlap = await client.query(
      `SELECT id FROM appointments
       WHERE patient_id = $1 AND appointment_date = $2::date AND slot_time = $3::time
         AND status = 'CONFIRMED' AND id <> $4`,
      [appt.patient_id, appointment_date, normalizedTime, apptId]
    );
    if (patientOverlap.rows.length > 0) {
      throw new AppError('You already have another confirmed appointment at that time.', 409);
    }

    const updated = await client.query(
      `UPDATE appointments
       SET appointment_date = $1::date, slot_time = $2::time, updated_at = NOW()
       WHERE id = $3
       RETURNING id, TO_CHAR(appointment_date, 'YYYY-MM-DD') AS appointment_date,
                 TO_CHAR(slot_time, 'HH24:MI') AS slot_time, status`,
      [appointment_date, normalizedTime, apptId]
    );

    await client.query('COMMIT');
    res.json({ message: 'Appointment rescheduled successfully.', appointment: updated.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

/**
 * PATCH /api/appointments/:id/status
 * Doctor (own) or Admin marks CONFIRMED -> COMPLETED or NO_SHOW.
 */
router.patch('/:id/status', authenticate, authorize('DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const apptId = Number(req.params.id);
    const { status } = req.body;
    if (!['COMPLETED', 'NO_SHOW'].includes(status)) {
      throw new AppError('Status must be COMPLETED or NO_SHOW.', 400);
    }

    const apptRes = await db.query('SELECT * FROM appointments WHERE id = $1', [apptId]);
    if (apptRes.rows.length === 0) {
      throw new AppError('Appointment not found.', 404);
    }
    const appt = apptRes.rows[0];

    if (req.user.role === 'DOCTOR' && appt.doctor_id !== req.user.doctor_id) {
      throw new AppError('Access denied: this appointment belongs to another doctor.', 403);
    }

    if (appt.status === 'CANCELLED') {
      throw new AppError('Cannot update status of a cancelled appointment.', 400);
    }

    const updated = await db.query(
      `UPDATE appointments SET status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, status`,
      [status, apptId]
    );

    res.json({ message: `Appointment marked as ${status}.`, appointment: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
