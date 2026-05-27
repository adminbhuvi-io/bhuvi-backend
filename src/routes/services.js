const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/database');
const auth = require('../middleware/auth');

const router = express.Router();

// Submit service request
router.post('/', auth, async (req, res) => {
  try {
    const { property_ids, service_ids, custom_request } = req.body;

    if (!property_ids || property_ids.length === 0) {
      return res.status(400).json({ error: 'At least one property is required' });
    }

    if (!service_ids || service_ids.length === 0) {
      if (!custom_request || custom_request.trim().length === 0) {
        return res.status(400).json({ error: 'Please select a service or enter a custom request' });
      }
    }

    const request_id = uuidv4();
    await pool.query(
      `INSERT INTO service_requests (id, user_id, property_ids, service_ids, custom_request)
       VALUES ($1, $2, $3, $4, $5)`,
      [request_id, req.user.user_id, property_ids, service_ids || [], custom_request || '']
    );

    res.status(201).json({
      message: 'Service request submitted successfully',
      request_id,
    });
  } catch (err) {
    console.error('Error submitting service request:', err);
    res.status(500).json({ error: 'Failed to submit service request' });
  }
});

// Get user's service requests
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, property_ids, service_ids, custom_request, status, requested_at
       FROM service_requests WHERE user_id = $1 ORDER BY requested_at DESC`,
      [req.user.user_id]
    );

    res.json({ service_requests: result.rows });
  } catch (err) {
    console.error('Error fetching service requests:', err);
    res.status(500).json({ error: 'Failed to fetch service requests' });
  }
});

module.exports = router;
