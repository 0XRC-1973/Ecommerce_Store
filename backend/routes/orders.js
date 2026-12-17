const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// POST create a new order with payment details
router.post('/', async (req, res) => {
  try {
    const { user_uid, total_amount, shipping_address, items, payment_method, payment_id } = req.body;
    if (!user_uid || !total_amount || !shipping_address || !items || items.length === 0) {
      return res.status(400).json({ error: 'All order fields are required' });
    }

    const query = `
      INSERT INTO orders (user_uid, total_amount, shipping_address, items, payment_method, payment_id, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *;
    `;
    const status = payment_method === 'COD' ? 'Confirmed (COD)' : 'Paid & Confirmed';
    const result = await pool.query(query, [
      user_uid,
      total_amount,
      shipping_address,
      JSON.stringify(items),
      payment_method || 'COD',
      payment_id || `COD_${Date.now()}`,
      status
    ]);

    res.status(201).json({ message: 'Order placed successfully', order: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all orders for a specific user
router.get('/user/:uid', async (req, res) => {
  try {
    const { uid } = req.params;
    const result = await pool.query(
      'SELECT * FROM orders WHERE user_uid = $1 ORDER BY created_at DESC',
      [uid]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;