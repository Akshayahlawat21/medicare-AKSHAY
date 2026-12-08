const express = require('express');
const db = require('../config/db');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const {
  parsePagination,
  formatPaginationMeta,
  generateSlotsForDate,
  isFutureDateTime,
  getTodayDateStr,
} = require('../utils/validators');

const router = express.Router();

// Symptom -> specialization keyword mapping for intelligent doctor search
const SYMPTOM_MAP = {
  fever: 'General Physician',
  cold: 'General Physician',
  cough: 'General Physician',
  flu: 'General Physician',
  chest: 'Cardiologist',
  heart: 'Cardiologist',
  bp: 'Cardiologist',
  hypertension: 'Cardiologist',
  skin: 'Dermatologist',
  rash: 'Dermatologist',
  acne: 'Dermatologist',
  child: 'Pediatrician',
  baby: 'Pediatrician',
  vaccine: 'Pediatrician',
  bone: 'Orthopedic',
  joint: 'Orthopedic',
  knee: 'Orthopedic',
  fracture: 'Orthopedic',
  back: 'Orthopedic',
  headache: 'Neurologist',
  migraine: 'Neurologist',
  nerve: 'Neurologist',
  seizure: 'Neurologist',
};

/**
 * Helper to find the next available slot (today or next 7 days) for a doctor.
 */
async function getNextAvailableSlot(doctor) {
  if (!doctor.is_available) return null;

  const today = new Date();
  const dateStrings = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    dateStrings.push(`${y}-${m}-${day}`);
  }

  const bookedRes = await db.query(
    `SELECT TO_CHAR(appointment_date, 'YYYY-MM-DD') AS appointment_date,
            TO_CHAR(slot_time, 'HH24:MI') AS slot_time
     FROM appointments
     WHERE doctor_id = $1
       AND appointment_date BETWEEN $2::date AND $3::date
       AND status <> 'CANCELLED'`,
    [doctor.id, dateStrings[0], dateStrings[dateStrings.length - 1]]
  );

  const bookedSet = new Set(bookedRes.rows.map((r) => `${r.appointment_date}|${r.slot_time}`));
  const todayStr = getTodayDateStr();

  for (const dStr of dateStrings) {
    const { isWorkingDay, slots } = generateSlotsForDate(doctor.timings, dStr);
    if (!isWorkingDay) continue;

    for (const s of slots) {
      if (!isFutureDateTime(dStr, s)) continue;
      if (!bookedSet.has(`${dStr}|${s}`)) {
        let label = dStr;
        if (dStr === todayStr) label = 'Today';
        else if (dStr === dateStrings[1]) label = 'Tomorrow';
        return { date: dStr, time: s, label: `${label} ${formatTime12h(s)}` };
      }
    }
  }
  return null;
}

function formatTime12h(hhmm) {
  const [hStr, mStr] = hhmm.split(':');
  let h = parseInt(hStr, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${mStr} ${ampm}`;
}

/**
 * GET /api/doctors/specializations
 */
router.get('/specializations', async (_req, res, next) => {
  try {
    const result = await db.query(
      `SELECT d.specialization, COUNT(*)::int AS count
       FROM doctors d
       JOIN users u ON u.id = d.user_id
       WHERE d.is_available = TRUE AND u.is_active = TRUE
       GROUP BY d.specialization
       ORDER BY d.specialization ASC`
    );
    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/doctors/me/dashboard
 * Doctor's dashboard KPIs & Today's Queue summary.
 */
router.get('/me/dashboard', authenticate, authorize('DOCTOR'), async (req, res, next) => {
  try {
    const doctorId = req.user.doctor_id;
    const todayStr = getTodayDateStr();

    const kpiRes = await db.query(
      `SELECT
         COUNT(*) FILTER (WHERE appointment_date = $2::date AND status <> 'CANCELLED')::int AS today_total,
         COUNT(*) FILTER (WHERE appointment_date = $2::date AND status = 'CONFIRMED')::int AS today_pending,
         COUNT(*) FILTER (WHERE appointment_date = $2::date AND status = 'COMPLETED')::int AS today_completed,
         COUNT(DISTINCT patient_id)::int AS total_patients,
         COUNT(*) FILTER (WHERE status = 'COMPLETED')::int AS total_completed
       FROM appointments
       WHERE doctor_id = $1`,
      [doctorId, todayStr]
    );

    const rxCountRes = await db.query(
      `SELECT COUNT(*)::int AS total_prescriptions FROM prescriptions WHERE doctor_id = $1`,
      [doctorId]
    );

    const queueRes = await db.query(
      `SELECT a.id, TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
              TO_CHAR(a.slot_time, 'HH24:MI') AS slot_time,
              a.reason, a.status,
              p.id AS patient_id, u.name AS patient_name, u.phone AS patient_phone,
              p.age AS patient_age, p.gender AS patient_gender, p.blood_group, p.allergies,
              pr.id AS prescription_id
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN users u ON u.id = p.user_id
       LEFT JOIN prescriptions pr ON pr.appointment_id = a.id
       WHERE a.doctor_id = $1 AND a.appointment_date = $2::date
       ORDER BY a.slot_time ASC`,
      [doctorId, todayStr]
    );

    res.json({
      kpis: {
        ...kpiRes.rows[0],
        total_prescriptions: rxCountRes.rows[0].total_prescriptions,
      },
      todayQueue: queueRes.rows,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/doctors
 * Search, filter, sort, paginate doctors (R9, R10).
 */
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      search = '',
      specialization = '',
      minExperience,
      minRating,
      maxFee,
      minFee,
      availability = '',
      sort = 'rating',
      includeUnavailable = 'false',
    } = req.query;

    const { page, limit, offset } = parsePagination(req.query);
    const params = [];
    const conditions = [];

    const isAdmin = req.user && req.user.role === 'ADMIN';
    if (!(isAdmin && includeUnavailable === 'true')) {
      conditions.push(`d.is_available = TRUE AND u.is_active = TRUE`);
    }

    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      const mappedSpec = Object.entries(SYMPTOM_MAP).find(([key]) => term.includes(key))?.[1];
      if (mappedSpec) {
        params.push(`%${search.trim()}%`, mappedSpec);
        conditions.push(
          `(u.name ILIKE $${params.length - 1} OR d.specialization ILIKE $${params.length - 1} OR d.bio ILIKE $${params.length - 1} OR d.specialization = $${params.length})`
        );
      } else {
        params.push(`%${search.trim()}%`);
        conditions.push(
          `(u.name ILIKE $${params.length} OR d.specialization ILIKE $${params.length} OR d.bio ILIKE $${params.length} OR d.qualifications ILIKE $${params.length})`
        );
      }
    }

    if (specialization && specialization !== 'All') {
      params.push(specialization);
      conditions.push(`LOWER(d.specialization) = LOWER($${params.length})`);
    }

    if (minExperience !== undefined && minExperience !== '') {
      params.push(Number(minExperience));
      conditions.push(`d.experience_years >= $${params.length}`);
    }

    if (minRating !== undefined && minRating !== '') {
      params.push(Number(minRating));
      conditions.push(`d.rating >= $${params.length}`);
    }

    if (minFee !== undefined && minFee !== '') {
      params.push(Number(minFee));
      conditions.push(`d.consultation_fee >= $${params.length}`);
    }

    if (maxFee !== undefined && maxFee !== '') {
      params.push(Number(maxFee));
      conditions.push(`d.consultation_fee <= $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'd.rating DESC, d.experience_years DESC';
    if (sort === 'fee_asc') orderBy = 'd.consultation_fee ASC, d.rating DESC';
    else if (sort === 'fee_desc') orderBy = 'd.consultation_fee DESC, d.rating DESC';
    else if (sort === 'experience') orderBy = 'd.experience_years DESC, d.rating DESC';

    const listQuery = `
      SELECT d.id, d.user_id, u.name, u.email, u.phone, u.is_active,
             d.specialization, d.qualifications, d.experience_years,
             d.consultation_fee, d.rating, d.bio, d.timings, d.is_available,
             (SELECT COUNT(*)::int FROM reviews r WHERE r.doctor_id = d.id) AS review_count
      FROM doctors d
      JOIN users u ON u.id = d.user_id
      ${whereClause}
      ORDER BY ${orderBy}
    `;

    const allRes = await db.query(listQuery, params);
    let rows = allRes.rows;

    // Attach nextAvailableSlot and filter by availability=today|tomorrow if requested
    const enriched = await Promise.all(
      rows.map(async (doc) => {
        const nextSlot = await getNextAvailableSlot(doc);
        return { ...doc, next_slot: nextSlot };
      })
    );

    let filtered = enriched;
    if (availability === 'today' || availability === 'tomorrow') {
      const targetDate = new Date();
      if (availability === 'tomorrow') targetDate.setDate(targetDate.getDate() + 1);
      const y = targetDate.getFullYear();
      const m = String(targetDate.getMonth() + 1).padStart(2, '0');
      const d = String(targetDate.getDate()).padStart(2, '0');
      const targetStr = `${y}-${m}-${d}`;

      filtered = enriched.filter((doc) => doc.next_slot && doc.next_slot.date === targetStr);
    }

    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + limit);

    res.json({
      data: paginated,
      pagination: formatPaginationMeta(total, page, limit),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/doctors/:id
 * Full profile, reviews, and next available slot.
 */
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const doctorId = Number(req.params.id);
    if (!Number.isInteger(doctorId) || doctorId <= 0) {
      throw new AppError('Invalid doctor ID.', 400);
    }

    const docRes = await db.query(
      `SELECT d.id, d.user_id, u.name, u.email, u.phone, u.is_active,
              d.specialization, d.qualifications, d.experience_years,
              d.consultation_fee, d.rating, d.bio, d.timings, d.is_available
       FROM doctors d
       JOIN users u ON u.id = d.user_id
       WHERE d.id = $1`,
      [doctorId]
    );

    if (docRes.rows.length === 0) {
      throw new AppError('Doctor not found.', 404);
    }

    const doctor = docRes.rows[0];
    const isAdmin = req.user && req.user.role === 'ADMIN';
    if (!isAdmin && (!doctor.is_available || !doctor.is_active)) {
      throw new AppError('Doctor is currently unavailable.', 404);
    }

    const reviewsRes = await db.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS patient_name
       FROM reviews r
       JOIN patients p ON p.id = r.patient_id
       JOIN users u ON u.id = p.user_id
       WHERE r.doctor_id = $1
       ORDER BY r.created_at DESC`,
      [doctorId]
    );

    const nextSlot = await getNextAvailableSlot(doctor);

    res.json({
      doctor: {
        ...doctor,
        next_slot: nextSlot,
        reviews: reviewsRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/doctors/:id/slots?date=YYYY-MM-DD
 * Returns live slot availability from DB.
 */
router.get('/:id/slots', async (req, res, next) => {
  try {
    const doctorId = Number(req.params.id);
    const dateStr = req.query.date || getTodayDateStr();

    if (!Number.isInteger(doctorId) || doctorId <= 0) {
      throw new AppError('Invalid doctor ID.', 400);
    }

    const docRes = await db.query(
      `SELECT d.id, d.timings, d.is_available, u.is_active
       FROM doctors d
       JOIN users u ON u.id = d.user_id
       WHERE d.id = $1`,
      [doctorId]
    );

    if (docRes.rows.length === 0 || !docRes.rows[0].is_available || !docRes.rows[0].is_active) {
      throw new AppError('Doctor not found or currently unavailable.', 404);
    }

    const doctor = docRes.rows[0];
    const { isWorkingDay, dayName, slots } = generateSlotsForDate(doctor.timings, dateStr);

    const todayStr = getTodayDateStr();
    const isPastDate = dateStr < todayStr;

    if (!isWorkingDay || isPastDate) {
      return res.json({
        date: dateStr,
        dayName,
        isWorkingDay,
        isPastDate,
        weeklyOff: doctor.timings?.weeklyOff || 'Sun',
        slots: [],
      });
    }

    const bookedRes = await db.query(
      `SELECT TO_CHAR(slot_time, 'HH24:MI') AS slot_time, status
       FROM appointments
       WHERE doctor_id = $1 AND appointment_date = $2::date AND status <> 'CANCELLED'`,
      [doctorId, dateStr]
    );

    const bookedMap = new Map(bookedRes.rows.map((r) => [r.slot_time, r.status]));

    const slotDetails = slots.map((time) => {
      const isBooked = bookedMap.has(time);
      const isFuture = isFutureDateTime(dateStr, time);
      return {
        time,
        label: formatTime12h(time),
        available: !isBooked && isFuture,
        reason: isBooked ? 'Booked' : !isFuture ? 'Past' : 'Available',
      };
    });

    res.json({
      date: dateStr,
      dayName,
      isWorkingDay: true,
      isPastDate: false,
      weeklyOff: doctor.timings?.weeklyOff || 'Sun',
      slots: slotDetails,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/doctors/:id/reviews
 * Patient who completed a visit can leave a 1-5 rating & review.
 */
router.post('/:id/reviews', authenticate, authorize('PATIENT'), async (req, res, next) => {
  const client = await db.getClient();
  try {
    const doctorId = Number(req.params.id);
    const { appointment_id, rating, comment = '' } = req.body;
    const numericRating = Number(rating);

    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      throw new AppError('Rating must be an integer between 1 and 5.', 400);
    }

    const apptRes = await client.query(
      `SELECT id, status FROM appointments
       WHERE id = $1 AND doctor_id = $2 AND patient_id = $3`,
      [appointment_id, doctorId, req.user.patient_id]
    );

    if (apptRes.rows.length === 0) {
      throw new AppError('Completed appointment not found for this doctor.', 404);
    }

    if (apptRes.rows[0].status !== 'COMPLETED') {
      throw new AppError('You can only review a doctor after completing your appointment.', 400);
    }

    await client.query('BEGIN');
    const revRes = await client.query(
      `INSERT INTO reviews (doctor_id, patient_id, appointment_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [doctorId, req.user.patient_id, appointment_id, numericRating, String(comment).trim()]
    );

    // Recalculate doctor's average rating
    await client.query(
      `UPDATE doctors
       SET rating = (SELECT ROUND(AVG(rating)::numeric, 2) FROM reviews WHERE doctor_id = $1),
           updated_at = NOW()
       WHERE id = $1`,
      [doctorId]
    );
    await client.query('COMMIT');

    res.status(201).json({
      message: 'Thank you for your review!',
      review: revRes.rows[0],
    });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return next(new AppError('You have already reviewed this appointment.', 409));
    }
    next(err);
  } finally {
    client.release();
  }
});

module.exports = router;
