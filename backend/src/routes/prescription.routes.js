const express = require('express');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { parsePagination, formatPaginationMeta, getTodayDateStr } = require('../utils/validators');

const router = express.Router();

/**
 * POST /api/prescriptions
 * Doctor (own appointment) or Admin creates/updates prescription for an appointment (R5).
 * Optionally marks appointment COMPLETED and orders lab tests in one atomic transaction.
 */
router.post('/', authenticate, authorize('DOCTOR', 'ADMIN'), async (req, res, next) => {
  const client = await db.getClient();
  try {
    const { appointment_id, notes = '', items = [], lab_test_ids = [], mark_completed = true } = req.body;

    const apptId = Number(appointment_id);
    if (!Number.isInteger(apptId) || apptId <= 0) {
      throw new AppError('Valid appointment_id is required.', 400);
    }
    if (!Array.isArray(items) || items.length === 0) {
      throw new AppError('At least one medicine item is required in the prescription.', 400);
    }

    await client.query('BEGIN');

    const apptRes = await client.query('SELECT * FROM appointments WHERE id = $1 FOR UPDATE', [apptId]);
    if (apptRes.rows.length === 0) {
      throw new AppError('Appointment not found.', 404);
    }
    const appt = apptRes.rows[0];

    // R5: Ownership check
    if (req.user.role === 'DOCTOR' && appt.doctor_id !== req.user.doctor_id) {
      throw new AppError('Access denied: you can only prescribe for your own appointments.', 403);
    }
    if (appt.status === 'CANCELLED') {
      throw new AppError('Cannot create prescription for a cancelled appointment.', 400);
    }

    // Validate items
    for (const item of items) {
      if (!item.medicine_id || !item.dose || !item.frequency || !item.duration) {
        throw new AppError('Each medicine requires medicine_id, dose, frequency, and duration.', 400);
      }
      if (item.quantity !== undefined && Number(item.quantity) < 1) {
        throw new AppError('Medicine quantity must be at least 1.', 400);
      }
    }

    // Upsert prescription (1 appointment = max 1 prescription)
    const existingRx = await client.query('SELECT id FROM prescriptions WHERE appointment_id = $1', [apptId]);
    let rxId;
    if (existingRx.rows.length > 0) {
      rxId = existingRx.rows[0].id;
      await client.query(
        `UPDATE prescriptions SET notes = $1, updated_at = NOW() WHERE id = $2`,
        [String(notes).trim(), rxId]
      );
      await client.query(`UPDATE prescription_items SET is_deleted = TRUE WHERE prescription_id = $1`, [rxId]);
    } else {
      const rxInsert = await client.query(
        `INSERT INTO prescriptions (appointment_id, doctor_id, patient_id, notes)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [apptId, appt.doctor_id, appt.patient_id, String(notes).trim()]
      );
      rxId = rxInsert.rows[0].id;
    }

    for (const item of items) {
      const medCheck = await client.query('SELECT id FROM medicines WHERE id = $1 AND is_active = TRUE', [
        Number(item.medicine_id),
      ]);
      if (medCheck.rows.length === 0) {
        throw new AppError(`Medicine ID ${item.medicine_id} not found.`, 404);
      }

      await client.query(
        `INSERT INTO prescription_items (prescription_id, medicine_id, dose, frequency, duration, quantity)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          rxId,
          Number(item.medicine_id),
          String(item.dose).trim(),
          String(item.frequency).trim(),
          String(item.duration).trim(),
          Number(item.quantity) || 1,
        ]
      );
    }

    if (mark_completed && appt.status === 'CONFIRMED') {
      await client.query(`UPDATE appointments SET status = 'COMPLETED', updated_at = NOW() WHERE id = $1`, [apptId]);
    }

    // Optional lab test ordering from prescription screen (M6)
    if (Array.isArray(lab_test_ids) && lab_test_ids.length > 0) {
      const todayStr = getTodayDateStr();
      for (const testId of lab_test_ids) {
        const testRes = await client.query('SELECT id FROM lab_tests WHERE id = $1 AND is_active = TRUE', [
          Number(testId),
        ]);
        if (testRes.rows.length > 0) {
          await client.query(
            `INSERT INTO lab_bookings (patient_id, lab_test_id, doctor_id, prescription_id, booking_date, status, notes)
             VALUES ($1, $2, $3, $4, $5::date, 'BOOKED', 'Ordered by doctor during consultation')`,
            [appt.patient_id, Number(testId), appt.doctor_id, rxId, todayStr]
          );
        }
      }
    }

    await client.query('COMMIT');

    const fullRx = await fetchPrescriptionById(rxId);
    res.status(201).json({
      message: 'Prescription saved successfully.',
      prescription: fullRx,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

async function fetchPrescriptionById(rxId) {
  const rxRes = await db.query(
    `SELECT pr.id, pr.appointment_id, pr.doctor_id, pr.patient_id, pr.notes, pr.created_at,
            TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
            TO_CHAR(a.slot_time, 'HH24:MI') AS slot_time,
            a.reason,
            du.name AS doctor_name, d.specialization, d.qualifications,
            pu.name AS patient_name, pu.phone AS patient_phone, p.age AS patient_age, p.gender AS patient_gender, p.blood_group
     FROM prescriptions pr
     JOIN appointments a ON a.id = pr.appointment_id
     JOIN doctors d ON d.id = pr.doctor_id
     JOIN users du ON du.id = d.user_id
     JOIN patients p ON p.id = pr.patient_id
     JOIN users pu ON pu.id = p.user_id
     WHERE pr.id = $1`,
    [rxId]
  );

  if (rxRes.rows.length === 0) return null;

  const itemsRes = await db.query(
    `SELECT pi.id, pi.medicine_id, pi.dose, pi.frequency, pi.duration, pi.quantity,
            m.name AS medicine_name, m.category, m.price, m.stock, m.expiry_date
     FROM prescription_items pi
     JOIN medicines m ON m.id = pi.medicine_id
     WHERE pi.prescription_id = $1 AND pi.is_deleted = FALSE
     ORDER BY pi.id ASC`,
    [rxId]
  );

  const labsRes = await db.query(
    `SELECT lb.id, lb.lab_test_id, lt.name AS test_name, lb.status, TO_CHAR(lb.booking_date, 'YYYY-MM-DD') AS booking_date
     FROM lab_bookings lb
     JOIN lab_tests lt ON lt.id = lb.lab_test_id
     WHERE lb.prescription_id = $1`,
    [rxId]
  );

  return {
    ...rxRes.rows[0],
    items: itemsRes.rows,
    lab_tests: labsRes.rows,
  };
}

/**
 * GET /api/prescriptions
 * Role-scoped: Patient sees own, Doctor sees own, Pharmacist & Admin see all (R6, R10).
 */
router.get('/', authenticate, authorize('PATIENT', 'DOCTOR', 'PHARMACIST', 'ADMIN'), async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const { page, limit, offset } = parsePagination(req.query);
    const params = [];
    const conditions = [];

    if (req.user.role === 'PATIENT') {
      params.push(req.user.patient_id);
      conditions.push(`pr.patient_id = $${params.length}`);
    } else if (req.user.role === 'DOCTOR') {
      params.push(req.user.doctor_id);
      conditions.push(`pr.doctor_id = $${params.length}`);
    }

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(
        `(pu.name ILIKE $${params.length} OR du.name ILIKE $${params.length} OR d.specialization ILIKE $${params.length} OR pr.notes ILIKE $${params.length})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total
       FROM prescriptions pr
       JOIN doctors d ON d.id = pr.doctor_id
       JOIN users du ON du.id = d.user_id
       JOIN patients p ON p.id = pr.patient_id
       JOIN users pu ON pu.id = p.user_id
       ${whereClause}`,
      params
    );

    params.push(limit, offset);
    const listRes = await db.query(
      `SELECT pr.id, pr.appointment_id, pr.doctor_id, pr.patient_id, pr.notes, pr.created_at,
              TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
              TO_CHAR(a.slot_time, 'HH24:MI') AS slot_time,
              a.reason,
              du.name AS doctor_name, d.specialization, d.qualifications,
              pu.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender,
              (SELECT COUNT(*)::int FROM prescription_items pi WHERE pi.prescription_id = pr.id AND pi.is_deleted = FALSE) AS item_count
       FROM prescriptions pr
       JOIN appointments a ON a.id = pr.appointment_id
       JOIN doctors d ON d.id = pr.doctor_id
       JOIN users du ON du.id = d.user_id
       JOIN patients p ON p.id = pr.patient_id
       JOIN users pu ON pu.id = p.user_id
       ${whereClause}
       ORDER BY pr.created_at DESC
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
 * GET /api/prescriptions/:id
 */
router.get('/:id', authenticate, authorize('PATIENT', 'DOCTOR', 'PHARMACIST', 'ADMIN'), async (req, res, next) => {
  try {
    const rxId = Number(req.params.id);
    const rx = await fetchPrescriptionById(rxId);
    if (!rx) {
      throw new AppError('Prescription not found.', 404);
    }

    if (req.user.role === 'PATIENT' && rx.patient_id !== req.user.patient_id) {
      throw new AppError('Access denied: you can only view your own prescriptions.', 403);
    }
    if (req.user.role === 'DOCTOR' && rx.doctor_id !== req.user.doctor_id) {
      throw new AppError('Access denied: you can only view prescriptions you wrote.', 403);
    }

    res.json({ prescription: rx });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/prescriptions/:id/items/:itemId/delete
 * Soft-deletes a medicine from a prescription (Edge case from Section 8).
 */
router.patch('/:id/items/:itemId/delete', authenticate, authorize('DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const rxId = Number(req.params.id);
    const itemId = Number(req.params.itemId);

    const rxRes = await db.query('SELECT * FROM prescriptions WHERE id = $1', [rxId]);
    if (rxRes.rows.length === 0) {
      throw new AppError('Prescription not found.', 404);
    }

    if (req.user.role === 'DOCTOR' && rxRes.rows[0].doctor_id !== req.user.doctor_id) {
      throw new AppError('Access denied.', 403);
    }

    const upd = await db.query(
      `UPDATE prescription_items SET is_deleted = TRUE WHERE id = $1 AND prescription_id = $2 RETURNING id`,
      [itemId, rxId]
    );
    if (upd.rows.length === 0) {
      throw new AppError('Prescription item not found.', 404);
    }

    res.json({ message: 'Medicine removed from prescription.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
