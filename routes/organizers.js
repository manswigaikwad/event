const express = require('express');
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const OrganizerProfile = require('../models/OrganizerProfile');

const router = express.Router();

// Create organizer profile for current user and elevate role
// POST /api/organizers
// access: Private
router.post('/', protect, async (req, res) => {
  try {
    const userId = req.user.id;

    let profile = await OrganizerProfile.findOne({ userId });
    if (profile) {
      // Ensure role is organizer
      if (req.user.role !== 'organizer' && req.user.role !== 'admin') {
        await User.findByIdAndUpdate(userId, { role: 'organizer' });
      }
      return res.status(200).json({ success: true, profile, message: 'Organizer profile already exists' });
    }

    profile = await OrganizerProfile.create({
      userId,
      displayName: req.user.firstName + ' ' + req.user.lastName,
      contact: { email: req.user.email, phone: req.user.phone },
      address: req.user.address || {}
    });

    // Set user role to organizer
    await User.findByIdAndUpdate(userId, { role: 'organizer' });

    res.status(201).json({ success: true, message: 'Organizer profile created', profile });
  } catch (err) {
    console.error('Create organizer profile error:', err);
    res.status(500).json({ message: 'Failed to create organizer profile', error: err.message });
  }
});

// Get current user's organizer profile
// GET /api/organizers/me
// access: Private
router.get('/me', protect, async (req, res) => {
  try {
    const profile = await OrganizerProfile.findOne({ userId: req.user.id });
    if (!profile) return res.status(404).json({ message: 'Organizer profile not found' });
    res.json({ success: true, profile });
  } catch (err) {
    console.error('Get organizer profile error:', err);
    res.status(500).json({ message: 'Failed to fetch organizer profile', error: err.message });
  }
});

// Update current user's organizer profile
// PUT /api/organizers/me
// access: Private
router.put('/me', protect, async (req, res) => {
  try {
    const allowed = ['displayName', 'legalName', 'businessType', 'contact', 'address', 'payout', 'documents'];
    const updates = {};
    for (const key of allowed) if (key in req.body) updates[key] = req.body[key];

    const profile = await OrganizerProfile.findOneAndUpdate(
      { userId: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!profile) return res.status(404).json({ message: 'Organizer profile not found' });
    res.json({ success: true, message: 'Organizer profile updated', profile });
  } catch (err) {
    console.error('Update organizer profile error:', err);
    res.status(500).json({ message: 'Failed to update organizer profile', error: err.message });
  }
});

module.exports = router;
