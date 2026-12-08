const { AppError } = require('../middleware/errorHandler');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[6-9]\d{9}$|^\d{10}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^\d{2}:\d{2}(:\d{2})?$/;

function validateEmail(email) {
  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  return email.trim().toLowerCase();
}

function validatePhone(phone) {
  const cleaned = String(phone || '').replace(/[\s-]/g, '').replace(/^\+91/, '');
  if (!PHONE_REGEX.test(cleaned)) {
    throw new AppError('Phone number must be a valid 10-digit number.', 400);
  }
  return cleaned;
}

function validatePassword(password) {
  if (!password || typeof password !== 'string' || password.length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }
  return password;
}

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function formatPaginationMeta(total, page, limit) {
  return {
    total: Number(total),
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(Number(total) / limit)),
  };
}

/**
 * Generates slot strings (HH:MM) from doctor timings JSON for a given YYYY-MM-DD date.
 */
function generateSlotsForDate(timings, dateStr) {
  if (!DATE_REGEX.test(dateStr)) {
    throw new AppError('Invalid date/slot', 400);
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const dateObj = new Date(year, month - 1, day);
  if (
    dateObj.getFullYear() !== year ||
    dateObj.getMonth() !== month - 1 ||
    dateObj.getDate() !== day
  ) {
    throw new AppError('Invalid date/slot', 400);
  }

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayName = dayNames[dateObj.getDay()];

  const workingDays = Array.isArray(timings?.workingDays)
    ? timings.workingDays
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklyOff = timings?.weeklyOff || 'Sun';

  if (dayName === weeklyOff || !workingDays.includes(dayName)) {
    return { isWorkingDay: false, dayName, slots: [] };
  }

  const startMin = toMinutes(timings?.startTime || '09:00');
  const endMin = toMinutes(timings?.endTime || '17:00');
  const slotMinutes = Number(timings?.slotMinutes) || 30;
  const breakStartMin = timings?.breakStart ? toMinutes(timings.breakStart) : null;
  const breakEndMin = timings?.breakEnd ? toMinutes(timings.breakEnd) : null;

  const slots = [];
  for (let m = startMin; m + slotMinutes <= endMin; m += slotMinutes) {
    if (
      breakStartMin !== null &&
      breakEndMin !== null &&
      m >= breakStartMin &&
      m < breakEndMin
    ) {
      continue;
    }
    slots.push(toTimeStr(m));
  }

  return { isWorkingDay: true, dayName, slots };
}

function toMinutes(timeStr) {
  const [h, m] = String(timeStr).split(':').map(Number);
  return h * 60 + m;
}

function toTimeStr(totalMinutes) {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const m = String(totalMinutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function normalizeTimeHHMM(timeStr) {
  if (!TIME_REGEX.test(String(timeStr || ''))) {
    throw new AppError('Invalid date/slot', 400);
  }
  return String(timeStr).slice(0, 5);
}

/**
 * Checks whether dateStr + slotHHMM is strictly in the future relative to local server time.
 */
function isFutureDateTime(dateStr, slotHHMM) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [h, mi] = slotHHMM.split(':').map(Number);
  const slotDate = new Date(y, mo - 1, d, h, mi, 0, 0);
  return slotDate.getTime() > Date.now();
}

function getTodayDateStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

module.exports = {
  DATE_REGEX,
  TIME_REGEX,
  validateEmail,
  validatePhone,
  validatePassword,
  parsePagination,
  formatPaginationMeta,
  generateSlotsForDate,
  normalizeTimeHHMM,
  isFutureDateTime,
  getTodayDateStr,
};
