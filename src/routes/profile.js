const express = require('express');
const { pool } = require('../config/database');
const auth = require('../middleware/auth');

const router = express.Router();

// Get user profile
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.email, u.full_name, u.phone, u.nationality, u.kyc_status, u.profile_picture,
              p.asset_types, p.asset_locations
       FROM users u
       LEFT JOIN user_profiles p ON u.id = p.user_id
       WHERE u.id = $1`,
      [req.user.user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];
    res.json({
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      phone: user.phone,
      nationality: user.nationality,
      kyc_status: user.kyc_status,
      profile_picture: user.profile_picture ? Buffer.from(user.profile_picture).toString('base64') : null,
      asset_types: user.asset_types || [],
      asset_locations: user.asset_locations || [],
    });
  } catch (err) {
    console.error('Error fetching profile:', err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Update user profile
router.put('/', auth, async (req, res) => {
  try {
    const { full_name, phone, nationality, asset_types, asset_locations, profile_picture } = req.body;

    // Update user info
    await pool.query(
      `UPDATE users SET full_name = $1, phone = $2, nationality = $3
       WHERE id = $4`,
      [full_name || '', phone || '', nationality || 'India', req.user.user_id]
    );

    // Handle profile picture if provided
    if (profile_picture) {
      const buffer = Buffer.from(profile_picture, 'base64');
      await pool.query(
        'UPDATE users SET profile_picture = $1 WHERE id = $2',
        [buffer, req.user.user_id]
      );
    }

    // Update profile preferences
    await pool.query(
      `UPDATE user_profiles SET asset_types = $1, asset_locations = $2
       WHERE user_id = $3`,
      [asset_types || [], asset_locations || [], req.user.user_id]
    );

    res.json({ message: 'Profile updated successfully' });
  } catch (err) {
    console.error('Error updating profile:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

module.exports = router;
