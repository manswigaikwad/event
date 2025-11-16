const express = require('express');
// Initialize Stripe only if the secret key is configured to avoid crashing the app
const stripeKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeKey ? require('stripe')(stripeKey) : null;
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { generateReceipt } = require('../utils/receiptGenerator');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// @desc    Create payment intent
// @route   POST /api/payments/create-intent
// @access  Private
router.post('/create-intent', protect, async (req, res) => {
  try {
    const { eventId, attendees, discountCode } = req.body;

    // Validate input
    if (!eventId || !attendees || attendees.length === 0) {
      return res.status(400).json({ message: 'Event ID and attendees are required' });
    }

    // Get event details
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if event is available for booking
    if (event.status !== 'published') {
      return res.status(400).json({ message: 'Event is not available for booking' });
    }

    // Check capacity (handle older events that may lack registrationSettings)
    const currentAttendees = (event.registrationSettings && typeof event.registrationSettings.currentAttendees === 'number')
      ? event.registrationSettings.currentAttendees
      : 0;
    const capacity = (event.venue && typeof event.venue.capacity === 'number')
      ? event.venue.capacity
      : Infinity;
    if (currentAttendees + attendees.length > capacity) {
      return res.status(400).json({ message: 'Not enough spots available' });
    }

    // Calculate total amount
    let totalAmount = 0;
    let discountAmount = 0;

    if (event.pricing.type === 'paid') {
      let pricePerTicket = event.pricing.amount;

      // Apply early bird discount if applicable
      if (event.pricing.earlyBird.enabled && 
          new Date() <= new Date(event.pricing.earlyBird.deadline)) {
        pricePerTicket = pricePerTicket * (1 - event.pricing.earlyBird.discount / 100);
      }

      totalAmount = pricePerTicket * attendees.length;

      // Apply discount code if provided
      if (discountCode) {
        // Simple discount logic - in production, you'd have a discount codes table
        if (discountCode === 'SAVE10') {
          discountAmount = totalAmount * 0.1;
          totalAmount -= discountAmount;
        }
      }
    }

    // Create booking record
    const booking = new Booking({
      user: req.user.id,
      event: eventId,
      attendees: attendees.map(attendee => ({
        firstName: attendee.firstName,
        lastName: attendee.lastName,
        email: attendee.email,
        phone: attendee.phone,
        dietaryRestrictions: attendee.dietaryRestrictions,
        specialRequests: attendee.specialRequests
      })),
      totalAmount,
      discountAmount,
      currency: (event.pricing && event.pricing.currency) ? event.pricing.currency.toUpperCase() : 'INR',
      discountCode,
      metadata: {
        source: 'web',
        userAgent: req.get('User-Agent'),
        ipAddress: req.ip
      }
    });

    await booking.save();

    // If free event, confirm booking immediately
    if (event.pricing.type === 'free') {
      booking.paymentStatus = 'completed';
      booking.bookingStatus = 'confirmed';
      booking.confirmationDate = new Date();
      booking.paymentMethod = 'free';
      
      // Update event attendee count (ensure registrationSettings exists)
      if (!event.registrationSettings) {
        event.registrationSettings = { currentAttendees: 0 };
      }
      if (typeof event.registrationSettings.currentAttendees !== 'number') {
        event.registrationSettings.currentAttendees = Number(event.registrationSettings.currentAttendees) || 0;
      }
      event.registrationSettings.currentAttendees += attendees.length;
      await event.save();
      await booking.save();

      // Generate receipt for free event
      const user = await User.findById(req.user.id);
      const receiptUrl = await generateReceipt(booking, event, user);
      booking.receiptUrl = receiptUrl;
      await booking.save();

      return res.json({
        success: true,
        message: 'Free event booking confirmed',
        booking: {
          id: booking._id,
          bookingId: booking.bookingId,
          status: booking.bookingStatus,
          receiptUrl
        }
      });
    }

    // Create Stripe payment intent for paid events
    if (!stripe) {
      return res.status(500).json({ message: 'Payments are not configured. Please set STRIPE_SECRET_KEY.' });
    }
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(totalAmount * 100), // smallest unit (paise)
      currency: 'inr',
      metadata: {
        bookingId: booking._id.toString(),
        eventId: eventId,
        userId: req.user.id.toString()
      },
      description: `Booking for ${event.title}`,
      receipt_email: req.user.email
    });

    // Update booking with payment intent ID
    booking.paymentId = paymentIntent.id;
    await booking.save();

    res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      booking: {
        id: booking._id,
        bookingId: booking.bookingId,
        totalAmount,
        currency: 'INR'
      }
    });

  } catch (error) {
    console.error('Payment intent creation error:', error);
    res.status(500).json({ 
      message: 'Error creating payment intent',
      error: error.message 
    });
  }
});

// @desc    Confirm payment
// @route   POST /api/payments/confirm
// @access  Private
router.post('/confirm', protect, async (req, res) => {
  try {
    const { paymentIntentId } = req.body;

    if (!paymentIntentId) {
      return res.status(400).json({ message: 'Payment intent ID is required' });
    }

    // Retrieve payment intent from Stripe
    if (!stripe) {
      return res.status(500).json({ message: 'Payments are not configured. Please set STRIPE_SECRET_KEY.' });
    }
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ message: 'Payment not completed' });
    }

    // Find booking
    const booking = await Booking.findById(paymentIntent.metadata.bookingId)
      .populate('event')
      .populate('user');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Update booking status
    booking.paymentStatus = 'completed';
    booking.bookingStatus = 'confirmed';
    booking.confirmationDate = new Date();
    booking.paymentMethod = 'stripe';
    booking.transactionId = paymentIntent.id;

    // Generate QR code for check-in
    booking.qrCode = `QR-${booking.bookingId}-${uuidv4()}`;

    await booking.save();

    // Update event attendee count
    const event = await Event.findById(booking.event._id);
    if (!event.registrationSettings) {
      event.registrationSettings = { currentAttendees: 0 };
    }
    if (typeof event.registrationSettings.currentAttendees !== 'number') {
      event.registrationSettings.currentAttendees = Number(event.registrationSettings.currentAttendees) || 0;
    }
    event.registrationSettings.currentAttendees += booking.attendees.length;
    await event.save();

    // Generate receipt
    const receiptUrl = await generateReceipt(booking, event, booking.user);
    booking.receiptUrl = receiptUrl;
    await booking.save();

    res.json({
      success: true,
      message: 'Payment confirmed successfully',
      booking: {
        id: booking._id,
        bookingId: booking.bookingId,
        status: booking.bookingStatus,
        receiptUrl,
        qrCode: booking.qrCode
      }
    });

  } catch (error) {
    console.error('Payment confirmation error:', error);
    res.status(500).json({ 
      message: 'Error confirming payment',
      error: error.message 
    });
  }
});

// Webhook handler extracted for server-level registration with express.raw
const webhookHandler = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  switch (event.type) {
    case 'payment_intent.succeeded': {
      const paymentIntent = event.data.object;
      console.log('Payment succeeded:', paymentIntent.id);
      
      // Update booking status
      try {
        const booking = await Booking.findById(paymentIntent.metadata.bookingId);
        if (booking && booking.paymentStatus === 'pending') {
          booking.paymentStatus = 'completed';
          booking.bookingStatus = 'confirmed';
          booking.confirmationDate = new Date();
          await booking.save();
        }
      } catch (error) {
        console.error('Error updating booking from webhook:', error);
      }
      break;
    }

    case 'payment_intent.payment_failed': {
      const failedPayment = event.data.object;
      console.log('Payment failed:', failedPayment.id);
      
      try {
        const booking = await Booking.findById(failedPayment.metadata.bookingId);
        if (booking) {
          booking.paymentStatus = 'failed';
          await booking.save();
        }
      } catch (error) {
        console.error('Error updating failed booking from webhook:', error);
      }
      break;
    }

    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  res.json({ received: true });
};

// @desc    Get payment history
// @route   GET /api/payments/history
// @access  Private
router.get('/history', protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user.id })
      .populate('event', 'title dateTime venue images')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      bookings
    });

  } catch (error) {
    console.error('Payment history error:', error);
    res.status(500).json({ 
      message: 'Error fetching payment history',
      error: error.message 
    });
  }
});

// @desc    Refund payment
// @route   POST /api/payments/refund/:bookingId
// @access  Private
router.post('/refund/:bookingId', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId)
      .populate('event');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user owns this booking
    if (booking.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if refund is allowed
    if (!booking.canBeCancelled()) {
      return res.status(400).json({ message: 'Booking cannot be cancelled at this time' });
    }

    const refundAmount = booking.calculateRefund();
    if (refundAmount <= 0) {
      return res.status(400).json({ message: 'No refund available for this booking' });
    }

    // Process refund through Stripe
    if (booking.paymentMethod === 'stripe' && booking.transactionId) {
      if (!stripe) {
        return res.status(500).json({ message: 'Payments are not configured. Please set STRIPE_SECRET_KEY.' });
      }
      const refund = await stripe.refunds.create({
        payment_intent: booking.transactionId,
        amount: Math.round(refundAmount * 100) // Convert to cents
      });

      booking.paymentStatus = 'refunded';
      booking.bookingStatus = 'cancelled';
      booking.refundAmount = refundAmount;
      booking.refundDate = new Date();
      booking.cancellationDate = new Date();
      booking.cancellationReason = req.body.reason || 'User requested cancellation';

      await booking.save();

      // Update event attendee count
      const event = await Event.findById(booking.event._id);
      if (!event.registrationSettings) {
        event.registrationSettings = { currentAttendees: 0 };
      }
      if (typeof event.registrationSettings.currentAttendees !== 'number') {
        event.registrationSettings.currentAttendees = Number(event.registrationSettings.currentAttendees) || 0;
      }
      event.registrationSettings.currentAttendees = Math.max(0, event.registrationSettings.currentAttendees - booking.attendees.length);
      await event.save();
    }

    res.json({
      success: true,
      message: 'Refund processed successfully',
      refundAmount
    });

  } catch (error) {
    console.error('Refund error:', error);
    res.status(500).json({ 
      message: 'Error processing refund',
      error: error.message 
    });
  }
});

module.exports = { router, webhookHandler };
