const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// POST create a new order
router.post('/', async (req, res) => {
  try {
    const { user_uid, total_amount, shipping_address, items } = req.body;
    if (!user_uid || !total_amount || !shipping_address || !items || items.length === 0) {
      return res.status(400).json({ error: 'All order fields are required' });
    }

    const query = `
      INSERT INTO orders (user_uid, total_amount, shipping_address, items)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;
    const result = await pool.query(query, [
      user_uid,
      total_amount,
      shipping_address,
      JSON.stringify(items)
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