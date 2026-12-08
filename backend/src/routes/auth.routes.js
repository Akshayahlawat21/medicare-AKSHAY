const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { authenticate, JWT_SECRET } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { validateEmail, validatePhone, validatePassword } = require('../utils/validators');

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/**
 * POST /api/auth/register
 * Public registration creates PATIENT accounts only (role cannot be escalated by client).
 */
router.post('/register', async (req, res, next) => {
  const client = await db.getClient();
  try {
    const { name, email, password, phone, age, gender, blood_group, address, allergies, emergency_contact } = req.body;

    if (!name || String(name).trim().length < 2) {
      throw new AppError('Full name is required (at least 2 characters).', 400);
    }

    const cleanEmail = validateEmail(email);
    const cleanPhone = validatePhone(phone);
    validatePassword(password);

    const existing = await client.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [cleanEmail]);
    if (existing.rows.length > 0) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await client.query('BEGIN');
    const userRes = await client.query(
      `INSERT INTO users (name, email, password_hash, phone, role)
       VALUES ($1, $2, $3, $4, 'PATIENT')
       RETURNING id, name, email, phone, role, is_active, created_at`,
      [String(name).trim(), cleanEmail, passwordHash, cleanPhone]
    );
    const user = userRes.rows[0];

    const patientRes = await client.query(
      `INSERT INTO patients (user_id, age, gender, blood_group, address, allergies, emergency_contact)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        user.id,
        age ? Number(age) : null,
        gender || null,
        blood_group || null,
        address || '',
        allergies || 'None',
        emergency_contact || '',
      ]
    );

    await client.query('COMMIT');

    const token = signToken(user);
    res.status(201).json({
      message: 'Registration successful.',
      token,
      user: {
        ...user,
        patient_id: patientRes.rows[0].id,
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
 * POST /api/auth/login
 * Authenticates any role (ADMIN, DOCTOR, PATIENT, PHARMACIST) and returns JWT + profile.
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const cleanEmail = validateEmail(email);
    const userRes = await db.query(
      `SELECT u.id, u.name, u.email, u.password_hash, u.phone, u.role, u.is_active,
              d.id AS doctor_id, d.specialization, d.is_available,
              p.id AS patient_id
       FROM users u
       LEFT JOIN doctors d ON d.user_id = u.id
       LEFT JOIN patients p ON p.user_id = u.id
       WHERE LOWER(u.email) = LOWER($1)`,
      [cleanEmail]
    );

    if (userRes.rows.length === 0) {
      throw new AppError('Invalid email or password.', 401);
    }

    const user = userRes.rows[0];
    if (!user.is_active) {
      throw new AppError('Your account is deactivated. Please contact the administrator.', 401);
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = signToken(user);
    delete user.password_hash;

    res.json({
      message: 'Login successful.',
      token,
      user,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me
 */
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const userRes = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active, u.created_at,
              d.id AS doctor_id, d.specialization, d.qualifications, d.experience_years,
              d.consultation_fee, d.rating, d.bio, d.timings, d.is_available,
              p.id AS patient_id, p.age, p.gender, p.blood_group, p.address, p.allergies, p.emergency_contact
       FROM users u
       LEFT JOIN doctors d ON d.user_id = u.id
       LEFT JOIN patients p ON p.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    res.json({ user: userRes.rows[0] });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/auth/profile
 * Update common profile fields + role-specific fields.
 */
router.put('/profile', authenticate, async (req, res, next) => {
  const client = await db.getClient();
  try {
    const {
      name,
      phone,
      age,
      gender,
      blood_group,
      address,
      allergies,
      emergency_contact,
      specialization,
      qualifications,
      experience_years,
      consultation_fee,
      bio,
      timings,
    } = req.body;

    if (!name || String(name).trim().length < 2) {
      throw new AppError('Name must be at least 2 characters.', 400);
    }
    const cleanPhone = validatePhone(phone);

    await client.query('BEGIN');
    await client.query(
      `UPDATE users SET name = $1, phone = $2, updated_at = NOW() WHERE id = $3`,
      [String(name).trim(), cleanPhone, req.user.id]
    );

    if (req.user.role === 'PATIENT') {
      if (age !== undefined && age !== null && (Number(age) < 0 || Number(age) > 130)) {
        throw new AppError('Age must be between 0 and 130.', 400);
      }
      await client.query(
        `UPDATE patients
         SET age = COALESCE($1, age),
             gender = COALESCE($2, gender),
             blood_group = COALESCE($3, blood_group),
             address = COALESCE($4, address),
             allergies = COALESCE($5, allergies),
             emergency_contact = COALESCE($6, emergency_contact),
             updated_at = NOW()
         WHERE user_id = $7`,
        [
          age !== undefined && age !== '' ? Number(age) : null,
          gender || null,
          blood_group || null,
          address !== undefined ? address : null,
          allergies !== undefined ? allergies : null,
          emergency_contact !== undefined ? emergency_contact : null,
          req.user.id,
        ]
      );
    }

    if (req.user.role === 'DOCTOR') {
      if (consultation_fee !== undefined && Number(consultation_fee) < 0) {
        throw new AppError('Consultation fee cannot be negative.', 400);
      }
      if (experience_years !== undefined && Number(experience_years) < 0) {
        throw new AppError('Experience years cannot be negative.', 400);
      }
      await client.query(
        `UPDATE doctors
         SET specialization = COALESCE($1, specialization),
             qualifications = COALESCE($2, qualifications),
             experience_years = COALESCE($3, experience_years),
             consultation_fee = COALESCE($4, consultation_fee),
             bio = COALESCE($5, bio),
             timings = COALESCE($6::jsonb, timings),
             updated_at = NOW()
         WHERE user_id = $7`,
        [
          specialization || null,
          qualifications || null,
          experience_years !== undefined ? Number(experience_years) : null,
          consultation_fee !== undefined ? Number(consultation_fee) : null,
          bio !== undefined ? bio : null,
          timings ? JSON.stringify(timings) : null,
          req.user.id,
        ]
      );
    }

    await client.query('COMMIT');

    const updated = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active,
              d.id AS doctor_id, d.specialization, d.qualifications, d.experience_years,
              d.consultation_fee, d.rating, d.bio, d.timings, d.is_available,
              p.id AS patient_id, p.age, p.gender, p.blood_group, p.address, p.allergies, p.emergency_contact
       FROM users u
       LEFT JOIN doctors d ON d.user_id = u.id
       LEFT JOIN patients p ON p.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    res.json({
      message: 'Profile updated successfully.',
      user: updated.rows[0],
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

/**
 * PUT /api/auth/password
 */
router.put('/password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword) {
      throw new AppError('Current password is required.', 400);
    }
    validatePassword(newPassword);

    const userRes = await db.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const isMatch = await bcrypt.compare(currentPassword, userRes.rows[0].password_hash);
    if (!isMatch) {
      throw new AppError('Current password is incorrect.', 400);
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
      newHash,
      req.user.id,
    ]);

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
