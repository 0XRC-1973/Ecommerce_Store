const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Sync / Update user profile in PostgreSQL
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
      DO UPDATE SET
        name = COALESCE(NULLIF(EXCLUDED.name, ''), users.name),
        avatar_url = COALESCE(NULLIF(EXCLUDED.avatar_url, ''), users.avatar_url)
      RETURNING *;
    `;
    const result = await pool.query(query, [firebase_uid, name || 'User', email, avatar_url || '']);
    res.status(200).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET user profile by Firebase UID
router.get('/:uid', async (req, res) => {
  try {
    const { uid } = req.params;
    const result = await pool.query('SELECT * FROM users WHERE firebase_uid = $1', [uid]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;