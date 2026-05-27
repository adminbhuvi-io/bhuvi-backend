const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/database');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all assets for user
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, address, main_document, link_document, created_at FROM assets WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.user_id]
    );

    res.json({
      assets: result.rows.map(row => ({
        id: row.id,
        address: row.address,
        main_document: row.main_document,
        link_document: row.link_document,
        created_at: row.created_at,
      })),
    });
  } catch (err) {
    console.error('Error fetching assets:', err);
    res.status(500).json({ error: 'Failed to fetch assets' });
  }
});

// Upload asset
router.post('/', auth, async (req, res) => {
  try {
    const {
      address, owner_name, district, state, pincode, property_area,
      property_type, document_number, registration_date, property_value,
      boundaries, extracted_data, main_document, link_document
    } = req.body;

    if (!address) {
      return res.status(400).json({ error: 'Address is required' });
    }

    const asset_id = uuidv4();
    await pool.query(
      `INSERT INTO assets (
        id, user_id, address, owner_name, district, state, pincode,
        property_area, property_type, document_number, registration_date,
        property_value, boundaries, extracted_data, main_document, link_document
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
      [
        asset_id, req.user.user_id, address, owner_name || '', district || '',
        state || '', pincode || '', property_area || '', property_type || '',
        document_number || '', registration_date || null, property_value || '',
        boundaries || '', JSON.stringify(extracted_data || {}),
        JSON.stringify(main_document || {}), JSON.stringify(link_document || {})
      ]
    );

    res.status(201).json({
      message: 'Asset uploaded successfully',
      asset_id,
    });
  } catch (err) {
    console.error('Error uploading asset:', err);
    res.status(500).json({ error: 'Failed to upload asset' });
  }
});

// Delete asset
router.delete('/:id', auth, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM assets WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.user_id]
    );

    res.json({ message: 'Asset deleted successfully' });
  } catch (err) {
    console.error('Error deleting asset:', err);
    res.status(500).json({ error: 'Failed to delete asset' });
  }
});

module.exports = router;
