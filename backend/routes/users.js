const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Sync Firebase user with PostgreSQL
router.post('/sync', async (req, res) => {
  try {
    const { firebase_uid, name, email, avatar_url } = req.body;
    if (!firebase_uid || !email) {
      return res.status(400).json({ error: 'firebase_uid and email are required' });
    }

    const query = `
      INSERT INTO users (firebase_uid, name, email, avatar_url)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (firebase_uid)
      DO UPDATE SET name = EXCLUDED.name, avatar_url = EXCLUDED.avatar_url
      RETURNING *;
    `;
    const result = await pool.query(query, [firebase_uid, name || 'User', email, avatar_url || '']);
    res.status(200).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;