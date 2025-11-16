const express = require('express');
const Event = require('../models/Event');
const User = require('../models/User');
const { protect, organizer, optionalAuth } = require('../middleware/auth');
const OrganizerProfile = require('../models/OrganizerProfile');
const { uploadToS3, upload, isAwsConfigured } = require('../config/aws');

const router = express.Router();

// @desc    Get all events with filtering and pagination
// @route   GET /api/events
// @access  Public
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      category,
      city,
      search,
      startDate,
      endDate,
      priceMin,
      priceMax,
      sortBy = 'dateTime.start'
    } = req.query;

    // Build query
    let query = { status: 'published' };

    // Category filter
    if (category && category !== 'all') {
      query.category = category;
    }

    // City filter
    if (city) {
      query['venue.address.city'] = new RegExp(city, 'i');
    }

    // Date range filter
    if (startDate || endDate) {
      query['dateTime.start'] = {};
      if (startDate) query['dateTime.start'].$gte = new Date(startDate);
      if (endDate) query['dateTime.start'].$lte = new Date(endDate);
    }

    // Price range filter
    if (priceMin || priceMax) {
      query['pricing.amount'] = {};
      if (priceMin) query['pricing.amount'].$gte = parseFloat(priceMin);
      if (priceMax) query['pricing.amount'].$lte = parseFloat(priceMax);
    }

    // Search filter
    if (search) {
      query.$text = { $search: search };
    }

    // Execute query with pagination
    const events = await Event.find(query)
      .populate('organizer', 'firstName lastName profileImage')
      .sort(sortBy)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    // Get total count for pagination
    const total = await Event.countDocuments(query);

    // Add view count increment for authenticated users
    if (req.user) {
      await Event.updateMany(
        { _id: { $in: events.map(e => e._id) } },
        { $inc: { views: 1 } }
      );
    }

    res.json({
      success: true,
      events,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });

  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ 
      message: 'Error fetching events',
      error: error.message 
    });
  }
});

// @desc    Get single event
// @route   GET /api/events/:id
// @access  Public
router.get('/:id([0-9a-fA-F]{24})', optionalAuth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('organizer', 'firstName lastName email phone profileImage')
      .lean();

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Increment view count
    await Event.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });

    res.json({
      success: true,
      event
    });

  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({ 
      message: 'Error fetching event',
      error: error.message 
    });
  }
});

// @desc    Like/Unlike event
// @route   POST /api/events/:id/like
// @access  Private
router.post('/:id([0-9a-fA-F]{24})/like', protect, async (req, res) => {
  try {
    const eventId = req.params.id;
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const index = user.likedEvents.findIndex(eId => eId.toString() === eventId);
    let action;
    if (index === -1) {
      user.likedEvents.push(eventId);
      action = 'liked';
    } else {
      user.likedEvents.splice(index, 1);
      action = 'unliked';
    }

    await user.save();

    res.json({ success: true, action, likedEvents: user.likedEvents });
  } catch (error) {
    console.error('Like event error:', error);
    res.status(500).json({ message: 'Error updating like status', error: error.message });
  }
});

// @desc    Create new event
// @route   POST /api/events
// @access  Private (Auto-upgrades user to organizer if needed)
router.post('/', protect, async (req, res) => {
  try {
    // If the user is not yet an organizer or admin, auto-create an organizer profile
    if (!(req.user.role === 'organizer' || req.user.role === 'admin')) {
      let profile = await OrganizerProfile.findOne({ userId: req.user.id });
      if (!profile) {
        profile = await OrganizerProfile.create({
          userId: req.user.id,
          displayName: `${req.user.firstName} ${req.user.lastName}`.trim(),
          contact: { email: req.user.email, phone: req.user.phone },
          address: req.user.address || {}
        });
      }
      // Upgrade role on the fly
      await User.findByIdAndUpdate(req.user.id, { role: 'organizer' });
      req.user.role = 'organizer';
    }
    const eventData = {
      ...req.body,
      organizer: req.user.id
    };

    const event = await Event.create(eventData);

    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      event
    });

  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ 
      message: 'Error creating event',
      error: error.message 
    });
  }
});

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private (Organizer - own events only)
router.put('/:id([0-9a-fA-F]{24})', protect, organizer, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if user owns this event
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Event updated successfully',
      event: updatedEvent
    });

  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({ 
      message: 'Error updating event',
      error: error.message 
    });
  }
});

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private (Organizer - own events only)
router.delete('/:id([0-9a-fA-F]{24})', protect, organizer, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if user owns this event
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    await Event.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Event deleted successfully'
    });

  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({ 
      message: 'Error deleting event',
      error: error.message 
    });
  }
});

// @desc    Upload event images
// @route   POST /api/events/:id/images
// @access  Private (Organizer)
router.post('/:id([0-9a-fA-F]{24})/images', protect, organizer, upload.array('images', 10), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if user owns this event
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'Please select image files' });
    }

    // Upload images to S3 or use graceful fallback when AWS is not configured
    let imageUrls = [];
    if (isAwsConfigured()) {
      for (const file of req.files) {
        const imageUrl = await uploadToS3(file, 'events');
        imageUrls.push(imageUrl);
      }
    } else {
      // Fallback: use stable Unsplash images to avoid broken thumbnails in some networks
      const unsplash = [
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=80&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1514516759927-0f1264d1cb1b?w=1200&q=80&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&q=80&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1531058020387-3be344556be6?w=1200&q=80&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1515168833906-d2a3b82b302a?w=1200&q=80&auto=format&fit=crop'
      ];
      imageUrls = req.files.map((_, i) => unsplash[i % unsplash.length]);
    }

    // Update event with new images
    const defaultPlaceholder = '/api/placeholder/800/400';
    if ((!event.images.featured || event.images.featured === defaultPlaceholder) && imageUrls.length > 0) {
      event.images.featured = imageUrls[0];
    }
    
    event.images.gallery = [...(event.images.gallery || []), ...imageUrls];
    await event.save();

    res.json({
      success: true,
      message: 'Images uploaded successfully',
      imageUrls
    });

  } catch (error) {
    console.error('Image upload error:', error);
    res.status(500).json({ 
      message: 'Error uploading images',
      error: error.message 
    });
  }
});

// @desc    Get featured events
// @route   GET /api/events/featured
// @access  Public
router.get('/featured/list', async (req, res) => {
  try {
    const events = await Event.find({
      status: 'published',
      isPromoted: true,
      'dateTime.start': { $gte: new Date() }
    })
    .populate('organizer', 'firstName lastName profileImage')
    .sort({ views: -1, createdAt: -1 })
    .limit(6)
    .lean();

    res.json({
      success: true,
      events
    });

  } catch (error) {
    console.error('Get featured events error:', error);
    res.status(500).json({ 
      message: 'Error fetching featured events',
      error: error.message 
    });
  }
});

// @desc    Get upcoming events
// @route   GET /api/events/upcoming
// @access  Public
router.get('/upcoming/list', async (req, res) => {
  try {
    const events = await Event.find({
      status: 'published',
      'dateTime.start': { $gte: new Date() }
    })
    .populate('organizer', 'firstName lastName profileImage')
    .sort({ 'dateTime.start': 1 })
    .limit(8)
    .lean();

    res.json({
      success: true,
      events
    });

  } catch (error) {
    console.error('Get upcoming events error:', error);
    res.status(500).json({ 
      message: 'Error fetching upcoming events',
      error: error.message 
    });
  }
});

// @desc    Get events by category
// @route   GET /api/events/category/:category
// @access  Public
router.get('/category/:category', async (req, res) => {
  try {
    const { page = 1, limit = 12 } = req.query;
    
    const events = await Event.find({
      status: 'published',
      category: req.params.category,
      'dateTime.start': { $gte: new Date() }
    })
    .populate('organizer', 'firstName lastName profileImage')
    .sort({ 'dateTime.start': 1 })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .lean();

    const total = await Event.countDocuments({
      status: 'published',
      category: req.params.category,
      'dateTime.start': { $gte: new Date() }
    });

    res.json({
      success: true,
      events,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    console.error('Get events by category error:', error);
    res.status(500).json({ 
      message: 'Error fetching events by category',
      error: error.message 
    });
  }
});

// @desc    Get organizer's events
// @route   GET /api/events/my-events
// @access  Private (Organizer)
router.get('/my/events', protect, organizer, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    
    let query = { organizer: req.user.id };
    if (status) query.status = status;

    const events = await Event.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const total = await Event.countDocuments(query);

    res.json({
      success: true,
      events,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    console.error('Get my events error:', error);
    res.status(500).json({ 
      message: 'Error fetching your events',
      error: error.message 
    });
  }
});

// @desc    Get user's liked events
// @route   GET /api/events/liked
// @access  Private
router.get('/liked', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: 'likedEvents',
      select: 'title images category dateTime venue organizer pricing isPromoted',
      populate: { path: 'organizer', select: 'firstName lastName profileImage' }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ success: true, events: user.likedEvents || [] });
  } catch (error) {
    console.error('Fetch liked events error:', error);
    res.status(500).json({ message: 'Failed to fetch liked events', error: error.message });
  }
});

module.exports = router;
