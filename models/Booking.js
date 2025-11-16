const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  bookingId: {
    type: String,
    unique: true,
    required: true
  },
  attendees: [{
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true },
    phone: String,
    dietaryRestrictions: String,
    specialRequests: String
  }],
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'USD'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded', 'cancelled'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['stripe', 'paypal', 'bank_transfer', 'cash', 'free'],
    required: function() {
      return this.paymentStatus !== 'pending';
    }
  },
  paymentId: String,
  transactionId: String,
  bookingStatus: {
    type: String,
    enum: ['confirmed', 'pending', 'cancelled', 'attended', 'no_show'],
    default: 'pending'
  },
  bookingDate: {
    type: Date,
    default: Date.now
  },
  confirmationDate: Date,
  cancellationDate: Date,
  cancellationReason: String,
  refundAmount: {
    type: Number,
    default: 0
  },
  refundDate: Date,
  checkInTime: Date,
  checkOutTime: Date,
  qrCode: String,
  receiptUrl: String,
  notes: String,
  discountCode: String,
  discountAmount: {
    type: Number,
    default: 0
  },
  metadata: {
    source: String,
    userAgent: String,
    ipAddress: String
  }
}, {
  timestamps: true
});

// Index for efficient queries
bookingSchema.index({ user: 1, event: 1 });
bookingSchema.index({ bookingId: 1 });
bookingSchema.index({ paymentStatus: 1 });
bookingSchema.index({ bookingStatus: 1 });
bookingSchema.index({ 'event': 1, 'bookingStatus': 1 });

// Generate unique booking ID
bookingSchema.pre('save', async function(next) {
  if (!this.bookingId) {
    const timestamp = Date.now().toString(36);
    const randomStr = Math.random().toString(36).substr(2, 5);
    this.bookingId = `BK-${timestamp}-${randomStr}`.toUpperCase();
  }
  next();
});

// Virtual for total attendees
bookingSchema.virtual('totalAttendees').get(function() {
  return this.attendees.length;
});

// Virtual for booking age
bookingSchema.virtual('bookingAge').get(function() {
  return Math.floor((Date.now() - this.bookingDate) / (1000 * 60 * 60 * 24)); // Days
});

// Method to check if booking can be cancelled
bookingSchema.methods.canBeCancelled = function() {
  const now = new Date();
  const eventStart = new Date(this.event.dateTime.start);
  const hoursUntilEvent = (eventStart - now) / (1000 * 60 * 60);
  
  return this.bookingStatus === 'confirmed' && 
         this.paymentStatus === 'completed' && 
         hoursUntilEvent > 24; // Can cancel up to 24 hours before event
};

// Method to calculate refund amount
bookingSchema.methods.calculateRefund = function() {
  if (!this.canBeCancelled()) return 0;
  
  const now = new Date();
  const eventStart = new Date(this.event.dateTime.start);
  const daysUntilEvent = (eventStart - now) / (1000 * 60 * 60 * 24);
  
  if (daysUntilEvent > 7) {
    return this.totalAmount * 0.9; // 90% refund if cancelled more than 7 days before
  } else if (daysUntilEvent > 3) {
    return this.totalAmount * 0.5; // 50% refund if cancelled 3-7 days before
  } else {
    return 0; // No refund if cancelled less than 3 days before
  }
};

// Ensure virtual fields are serialized
bookingSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Booking', bookingSchema);
