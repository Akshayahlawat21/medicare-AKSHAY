class AppError extends Error {
  constructor(message, status = 500, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    status: 404,
    timestamp: new Date().toISOString(),
  });
}

function errorHandler(err, req, res, _next) {
  // PostgreSQL constraint errors mapped cleanly
  if (err.code === '23505') {
    let message = 'Duplicate record conflict.';
    if (err.constraint && err.constraint.includes('email')) {
      message = 'An account with this email already exists.';
    } else if (err.constraint === 'idx_appointments_unique_active_slot') {
      message = 'Slot already booked';
    } else if (err.constraint === 'idx_appointments_patient_active_slot') {
      message = 'You already have an active appointment at this date and time.';
    }
    return res.status(409).json({
      message,
      status: 409,
      timestamp: new Date().toISOString(),
    });
  }

  if (err.code === '23514') {
    return res.status(400).json({
      message: 'Input violates database validation rules (e.g. negative stock or invalid rating).',
      status: 400,
      timestamp: new Date().toISOString(),
    });
  }

  if (err.code === '23503') {
    return res.status(400).json({
      message: 'Referenced record does not exist or cannot be deleted because it is in use.',
      status: 400,
      timestamp: new Date().toISOString(),
    });
  }

  const status = err.status || 500;
  if (status >= 500) {
    console.error('[ERROR]', err);
  }

  res.status(status).json({
    message: err.message || 'Internal server error',
    status,
    ...(err.details ? { details: err.details } : {}),
    timestamp: new Date().toISOString(),
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
