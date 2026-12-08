const express = require('express');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { parsePagination, formatPaginationMeta, getTodayDateStr } = require('../utils/validators');

const router = express.Router();

/**
 * GET /api/pharmacy/dashboard
 * Pharmacist & Admin KPIs.
 */
router.get('/pharmacy/dashboard', authenticate, authorize('PHARMACIST', 'ADMIN'), async (_req, res, next) => {
  try {
    const todayStr = getTodayDateStr();
    const medStats = await db.query(
      `SELECT
         COUNT(*) FILTER (WHERE is_active = TRUE)::int AS total_medicines,
         COUNT(*) FILTER (WHERE is_active = TRUE AND stock > 0 AND stock < 10)::int AS low_stock_count,
         COUNT(*) FILTER (WHERE is_active = TRUE AND stock = 0)::int AS out_of_stock_count,
         COUNT(*) FILTER (WHERE is_active = TRUE AND expiry_date < $1::date)::int AS expired_count
       FROM medicines`,
      [todayStr]
    );

    const orderStats = await db.query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending_orders,
         COUNT(*) FILTER (WHERE status = 'DELIVERED')::int AS delivered_orders,
         COALESCE(SUM(total_amount) FILTER (WHERE status <> 'CANCELLED'), 0)::numeric(10,2) AS total_pharmacy_revenue
       FROM orders`
    );

    const lowStockList = await db.query(
      `SELECT id, name, category, price, stock, TO_CHAR(expiry_date, 'YYYY-MM-DD') AS expiry_date
       FROM medicines
       WHERE is_active = TRUE AND (stock < 10 OR expiry_date < $1::date)
       ORDER BY stock ASC, expiry_date ASC
       LIMIT 10`,
      [todayStr]
    );

    res.json({
      kpis: {
        ...medStats.rows[0],
        ...orderStats.rows[0],
      },
      alerts: lowStockList.rows,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/medicines
 * Search, filter (lowStock, outOfStock, expired, category), paginate (R10).
 */
router.get('/medicines', authenticate, async (req, res, next) => {
  try {
    const { search = '', category = '', filter = '' } = req.query;
    const { page, limit, offset } = parsePagination(req.query);
    const todayStr = getTodayDateStr();

    const params = [];
    const conditions = ['m.is_active = TRUE'];

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(m.name ILIKE $${params.length} OR m.category ILIKE $${params.length} OR m.description ILIKE $${params.length})`);
    }

    if (category && category !== 'All') {
      params.push(category);
      conditions.push(`LOWER(m.category) = LOWER($${params.length})`);
    }

    if (filter === 'low_stock') {
      conditions.push(`m.stock > 0 AND m.stock < 10`);
    } else if (filter === 'out_of_stock') {
      conditions.push(`m.stock = 0`);
    } else if (filter === 'expired') {
      params.push(todayStr);
      conditions.push(`m.expiry_date < $${params.length}::date`);
    } else if (filter === 'in_stock') {
      params.push(todayStr);
      conditions.push(`m.stock > 0 AND m.expiry_date >= $${params.length}::date`);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const countRes = await db.query(`SELECT COUNT(*)::int AS total FROM medicines m ${whereClause}`, params);

    const listParams = [...params, todayStr, limit, offset];
    const todayIdx = params.length + 1;
    const limitIdx = params.length + 2;
    const offsetIdx = params.length + 3;

    const listRes = await db.query(
      `SELECT m.id, m.name, m.category, m.description, m.price, m.stock,
              TO_CHAR(m.expiry_date, 'YYYY-MM-DD') AS expiry_date,
              m.is_active,
              (m.stock > 0 AND m.stock < 10) AS is_low_stock,
              (m.stock = 0) AS is_out_of_stock,
              (m.expiry_date < $${todayIdx}::date) AS is_expired
       FROM medicines m
       ${whereClause}
       ORDER BY m.name ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      listParams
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
 * POST /api/medicines
 */
router.post('/medicines', authenticate, authorize('PHARMACIST', 'ADMIN'), async (req, res, next) => {
  try {
    const { name, category, description = '', price, stock, expiry_date } = req.body;

    if (!name || String(name).trim().length < 2) {
      throw new AppError('Medicine name is required.', 400);
    }
    if (!category || String(category).trim().length < 2) {
      throw new AppError('Category is required.', 400);
    }
    if (price === undefined || Number(price) < 0) {
      throw new AppError('Price must be 0 or greater.', 400);
    }
    if (stock === undefined || !Number.isInteger(Number(stock)) || Number(stock) < 0) {
      throw new AppError('Stock must be an integer >= 0.', 400);
    }
    if (!expiry_date) {
      throw new AppError('Expiry date is required.', 400);
    }

    const result = await db.query(
      `INSERT INTO medicines (name, category, description, price, stock, expiry_date)
       VALUES ($1, $2, $3, $4, $5, $6::date)
       RETURNING id, name, category, description, price, stock, TO_CHAR(expiry_date, 'YYYY-MM-DD') AS expiry_date, is_active`,
      [String(name).trim(), String(category).trim(), String(description).trim(), Number(price), Number(stock), expiry_date]
    );

    res.status(201).json({ message: 'Medicine added.', medicine: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/medicines/:id
 */
router.put('/medicines/:id', authenticate, authorize('PHARMACIST', 'ADMIN'), async (req, res, next) => {
  try {
    const medId = Number(req.params.id);
    const { name, category, description, price, stock, expiry_date, is_active } = req.body;

    if (price !== undefined && Number(price) < 0) {
      throw new AppError('Price cannot be negative.', 400);
    }
    if (stock !== undefined && (!Number.isInteger(Number(stock)) || Number(stock) < 0)) {
      throw new AppError('Stock must be an integer >= 0.', 400);
    }

    const result = await db.query(
      `UPDATE medicines
       SET name = COALESCE($1, name),
           category = COALESCE($2, category),
           description = COALESCE($3, description),
           price = COALESCE($4, price),
           stock = COALESCE($5, stock),
           expiry_date = COALESCE($6::date, expiry_date),
           is_active = COALESCE($7, is_active),
           updated_at = NOW()
       WHERE id = $8
       RETURNING id, name, category, description, price, stock, TO_CHAR(expiry_date, 'YYYY-MM-DD') AS expiry_date, is_active`,
      [
        name ? String(name).trim() : null,
        category ? String(category).trim() : null,
        description !== undefined ? String(description).trim() : null,
        price !== undefined ? Number(price) : null,
        stock !== undefined ? Number(stock) : null,
        expiry_date || null,
        is_active !== undefined ? Boolean(is_active) : null,
        medId,
      ]
    );

    if (result.rows.length === 0) {
      throw new AppError('Medicine not found.', 404);
    }

    res.json({ message: 'Medicine updated.', medicine: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/medicines/:id
 * Soft-deactivates medicine to preserve historical prescriptions/orders.
 */
router.delete('/medicines/:id', authenticate, authorize('PHARMACIST', 'ADMIN'), async (req, res, next) => {
  try {
    const medId = Number(req.params.id);
    const result = await db.query(
      `UPDATE medicines SET is_active = FALSE, updated_at = NOW() WHERE id = $1 RETURNING id`,
      [medId]
    );
    if (result.rows.length === 0) {
      throw new AppError('Medicine not found.', 404);
    }
    res.json({ message: 'Medicine deactivated from active catalog.' });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/orders
 * Patient (or Admin) places pharmacy order.
 * Enforces R4 (stock >= qty, atomic decrement with FOR UPDATE), R8 (expiry_date >= today).
 */
router.post('/orders', authenticate, authorize('PATIENT', 'ADMIN'), async (req, res, next) => {
  const client = await db.getClient();
  try {
    const { items = [], prescription_id = null, shipping_address = '', patient_id } = req.body;
    const targetPatientId = req.user.role === 'ADMIN' && patient_id ? Number(patient_id) : req.user.patient_id;

    if (!targetPatientId) {
      throw new AppError('Patient profile required to place an order.', 400);
    }
    if (!Array.isArray(items) || items.length === 0) {
      throw new AppError('Cart is empty. Please add at least one medicine.', 400);
    }

    // Merge duplicate medicine_ids in cart
    const merged = new Map();
    for (const item of items) {
      const medId = Number(item.medicine_id);
      const qty = Number(item.qty || item.quantity);
      if (!Number.isInteger(medId) || medId <= 0 || !Number.isInteger(qty) || qty < 1) {
        throw new AppError('Each order item must have a valid medicine_id and quantity >= 1.', 400);
      }
      merged.set(medId, (merged.get(medId) || 0) + qty);
    }

    const todayStr = getTodayDateStr();
    await client.query('BEGIN');

    let totalAmount = 0;
    const verifiedItems = [];

    for (const [medId, qty] of merged.entries()) {
      // Lock medicine row to prevent race conditions on concurrent orders
      const medRes = await client.query(
        `SELECT id, name, price, stock, TO_CHAR(expiry_date, 'YYYY-MM-DD') AS expiry_date, is_active
         FROM medicines
         WHERE id = $1
         FOR UPDATE`,
        [medId]
      );

      if (medRes.rows.length === 0 || !medRes.rows[0].is_active) {
        throw new AppError(`Medicine ID ${medId} is unavailable.`, 404);
      }

      const med = medRes.rows[0];

      // R8: Expired medicines cannot be ordered
      if (med.expiry_date < todayStr) {
        throw new AppError(`${med.name} is expired (${med.expiry_date}) and cannot be ordered.`, 400);
      }

      // R4: Insufficient stock or out-of-stock
      if (med.stock === 0) {
        throw new AppError(`${med.name} is out of stock (0 left).`, 400);
      }
      if (qty > med.stock) {
        throw new AppError(`Only ${med.stock} left in stock for ${med.name}.`, 400);
      }

      const lineTotal = Number(med.price) * qty;
      totalAmount += lineTotal;
      verifiedItems.push({ medicine_id: med.id, name: med.name, qty, price: Number(med.price) });
    }

    // Verify prescription belongs to patient if provided
    let cleanRxId = null;
    if (prescription_id) {
      const rxRes = await client.query('SELECT id, patient_id FROM prescriptions WHERE id = $1', [
        Number(prescription_id),
      ]);
      if (rxRes.rows.length === 0) {
        throw new AppError('Linked prescription not found.', 404);
      }
      if (req.user.role === 'PATIENT' && rxRes.rows[0].patient_id !== targetPatientId) {
        throw new AppError('Access denied to linked prescription.', 403);
      }
      cleanRxId = rxRes.rows[0].id;
    }

    const orderRes = await client.query(
      `INSERT INTO orders (patient_id, prescription_id, total_amount, status, shipping_address)
       VALUES ($1, $2, $3, 'PENDING', $4)
       RETURNING id, patient_id, prescription_id, total_amount, status, shipping_address, created_at`,
      [targetPatientId, cleanRxId, totalAmount.toFixed(2), String(shipping_address).trim()]
    );
    const order = orderRes.rows[0];

    for (const item of verifiedItems) {
      await client.query(
        `INSERT INTO order_items (order_id, medicine_id, qty, price)
         VALUES ($1, $2, $3, $4)`,
        [order.id, item.medicine_id, item.qty, item.price]
      );

      await client.query(
        `UPDATE medicines SET stock = stock - $1, updated_at = NOW() WHERE id = $2`,
        [item.qty, item.medicine_id]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Medicine order placed successfully. Pharmacy stock updated.',
      order: {
        ...order,
        items: verifiedItems,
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
 * GET /api/orders
 * Patient sees own orders; Pharmacist & Admin see all (R6, R10).
 */
router.get('/orders', authenticate, authorize('PATIENT', 'PHARMACIST', 'ADMIN'), async (req, res, next) => {
  try {
    const { status = '', search = '' } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const params = [];
    const conditions = [];

    if (req.user.role === 'PATIENT') {
      params.push(req.user.patient_id);
      conditions.push(`o.patient_id = $${params.length}`);
    }

    if (status && status !== 'ALL') {
      params.push(status);
      conditions.push(`o.status = $${params.length}`);
    }

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(pu.name ILIKE $${params.length} OR o.id::text ILIKE $${params.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total
       FROM orders o
       JOIN patients p ON p.id = o.patient_id
       JOIN users pu ON pu.id = p.user_id
       ${whereClause}`,
      params
    );

    params.push(limit, offset);
    const ordersRes = await db.query(
      `SELECT o.id, o.patient_id, o.prescription_id, o.total_amount, o.status, o.shipping_address, o.created_at,
              pu.name AS patient_name, pu.phone AS patient_phone
       FROM orders o
       JOIN patients p ON p.id = o.patient_id
       JOIN users pu ON pu.id = p.user_id
       ${whereClause}
       ORDER BY o.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    // Attach order items
    const orderIds = ordersRes.rows.map((o) => o.id);
    let itemsByOrder = new Map();
    if (orderIds.length > 0) {
      const itemsRes = await db.query(
        `SELECT oi.order_id, oi.medicine_id, oi.qty, oi.price, m.name AS medicine_name
         FROM order_items oi
         JOIN medicines m ON m.id = oi.medicine_id
         WHERE oi.order_id = ANY($1::int[])`,
        [orderIds]
      );
      for (const row of itemsRes.rows) {
        if (!itemsByOrder.has(row.order_id)) itemsByOrder.set(row.order_id, []);
        itemsByOrder.get(row.order_id).push(row);
      }
    }

    const data = ordersRes.rows.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) || [],
    }));

    res.json({
      data,
      pagination: formatPaginationMeta(countRes.rows[0].total, page, limit),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/orders/:id/status
 * Pharmacist or Admin updates order status (PENDING -> DELIVERED or CANCELLED).
 * Cancelling restores stock atomically.
 */
router.patch('/orders/:id/status', authenticate, authorize('PHARMACIST', 'ADMIN'), async (req, res, next) => {
  const client = await db.getClient();
  try {
    const orderId = Number(req.params.id);
    const { status } = req.body;
    if (!['DELIVERED', 'CANCELLED'].includes(status)) {
      throw new AppError('Status must be DELIVERED or CANCELLED.', 400);
    }

    await client.query('BEGIN');
    const orderRes = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [orderId]);
    if (orderRes.rows.length === 0) {
      throw new AppError('Order not found.', 404);
    }

    const order = orderRes.rows[0];
    if (order.status !== 'PENDING') {
      throw new AppError(`Cannot change status of a ${order.status.toLowerCase()} order.`, 400);
    }

    if (status === 'CANCELLED') {
      const itemsRes = await client.query('SELECT medicine_id, qty FROM order_items WHERE order_id = $1', [orderId]);
      for (const item of itemsRes.rows) {
        await client.query(`UPDATE medicines SET stock = stock + $1, updated_at = NOW() WHERE id = $2`, [
          item.qty,
          item.medicine_id,
        ]);
      }
    }

    const updated = await client.query(
      `UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, status`,
      [status, orderId]
    );

    await client.query('COMMIT');
    res.json({ message: `Order marked as ${status}.`, order: updated.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

module.exports = router;
