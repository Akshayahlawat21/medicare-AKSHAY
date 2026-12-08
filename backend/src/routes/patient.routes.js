const express = require('express');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { getTodayDateStr } = require('../utils/validators');

const router = express.Router();

/**
 * GET /api/patients/me/dashboard
 * Live KPIs, next appointment, recent visits for logged-in patient (R6).
 */
router.get('/me/dashboard', authenticate, authorize('PATIENT'), async (req, res, next) => {
  try {
    const patientId = req.user.patient_id;
    const todayStr = getTodayDateStr();

    const upcomingRes = await db.query(
      `SELECT COUNT(*)::int AS count
       FROM appointments
       WHERE patient_id = $1 AND appointment_date >= $2::date AND status = 'CONFIRMED'`,
      [patientId, todayStr]
    );

    const rxRes = await db.query(
      `SELECT COUNT(*)::int AS count FROM prescriptions WHERE patient_id = $1`,
      [patientId]
    );

    const labReadyRes = await db.query(
      `SELECT COUNT(*)::int AS count FROM lab_bookings WHERE patient_id = $1 AND status = 'REPORT_READY'`,
      [patientId]
    );

    const spendRes = await db.query(
      `SELECT COALESCE(SUM(total_amount), 0)::numeric(10,2) AS total
       FROM orders
       WHERE patient_id = $1
         AND status <> 'CANCELLED'
         AND DATE_TRUNC('month', created_at) = DATE_TRUNC('month', CURRENT_DATE)`,
      [patientId]
    );

    const nextApptRes = await db.query(
      `SELECT a.id, TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
              TO_CHAR(a.slot_time, 'HH24:MI') AS slot_time, a.reason, a.status,
              d.id AS doctor_id, du.name AS doctor_name, d.specialization, d.consultation_fee
       FROM appointments a
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       WHERE a.patient_id = $1 AND a.appointment_date >= $2::date AND a.status = 'CONFIRMED'
       ORDER BY a.appointment_date ASC, a.slot_time ASC
       LIMIT 1`,
      [patientId, todayStr]
    );

    const recentVisitsRes = await db.query(
      `SELECT a.id, TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
              TO_CHAR(a.slot_time, 'HH24:MI') AS slot_time,
              a.reason, a.status,
              du.name AS doctor_name, d.specialization,
              pr.id AS prescription_id
       FROM appointments a
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       LEFT JOIN prescriptions pr ON pr.appointment_id = a.id
       WHERE a.patient_id = $1
       ORDER BY a.appointment_date DESC, a.slot_time DESC
       LIMIT 6`,
      [patientId]
    );

    const notificationCount =
      Number(upcomingRes.rows[0].count) + Number(labReadyRes.rows[0].count);

    res.json({
      kpis: {
        upcoming_appointments: upcomingRes.rows[0].count,
        active_prescriptions: rxRes.rows[0].count,
        lab_reports_ready: labReadyRes.rows[0].count,
        medicine_spend_month: spendRes.rows[0].total,
        notifications: notificationCount,
      },
      nextAppointment: nextApptRes.rows[0] || null,
      recentVisits: recentVisitsRes.rows,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
