const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Event title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Event description is required'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  shortDescription: {
    type: String,
    required: [true, 'Short description is required'],
    maxlength: [200, 'Short description cannot exceed 200 characters']
  },
  category: {
    type: String,
    required: [true, 'Event category is required'],
    enum: ['conference', 'workshop', 'seminar', 'concert', 'festival', 'sports', 'networking', 'exhibition', 'party', 'other']
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  venue: {
    name: {
      type: String,
      required: [true, 'Venue name is required']
    },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      zipCode: { type: String, required: true },
      country: { type: String, required: true }
    },
    coordinates: {
      latitude: Number,
      longitude: Number
    },
    capacity: {
      type: Number,
      required: [true, 'Venue capacity is required'],
      min: [1, 'Capacity must be at least 1']
    }
  },
  dateTime: {
    start: {
      type: Date,
      required: [true, 'Start date and time is required']
    },
    end: {
      type: Date,
      required: [true, 'End date and time is required']
    }
  },
  pricing: {
    type: {
      type: String,
      enum: ['free', 'paid', 'donation'],
      required: true
    },
    amount: {
      type: Number,
      min: [0, 'Price cannot be negative'],
      required: function() {
        // In a subdocument, `this` refers to the pricing subdoc
        return this.type === 'paid';
      }
    },
    currency: {
      type: String,
      default: 'USD',
      enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']
    },
    earlyBird: {
      enabled: { type: Boolean, default: false },
      discount: { type: Number, min: 0, max: 100 },
      deadline: Date
    }
  },
  images: {
    featured: {
      type: String,
      default: '/api/placeholder/800/400'
    },
    gallery: [String]
  },
  tags: [String],
  features: [String],
  requirements: [String],
  agenda: [{
    time: String,
    title: String,
    description: String,
    speaker: String
  }],
  speakers: [{
    name: String,
    bio: String,
    image: String,
    social: {
      linkedin: String,
      twitter: String,
      website: String
    }
  }],
  status: {
    type: String,
    enum: ['draft', 'published', 'cancelled', 'completed'],
    default: 'draft'
  },
  registrationSettings: {
    isOpen: { type: Boolean, default: true },
    deadline: Date,
    maxAttendees: Number,
    currentAttendees: { type: Number, default: 0 },
    requiresApproval: { type: Boolean, default: false }
  },
  socialMedia: {
    facebook: String,
    twitter: String,
    instagram: String,
    website: String
  },
  contactInfo: {
    email: String,
    phone: String
  },
  ratings: {
    average: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0 }
  },
  views: { type: Number, default: 0 },
  isPromoted: { type: Boolean, default: false },
  promotionExpiry: Date
}, {
  timestamps: true
});

// Index for search and filtering
eventSchema.index({ title: 'text', description: 'text', tags: 'text' });
eventSchema.index({ category: 1, 'dateTime.start': 1 });
eventSchema.index({ 'venue.address.city': 1 });
eventSchema.index({ status: 1, 'dateTime.start': 1 });

// Virtual for available spots
eventSchema.virtual('availableSpots').get(function() {
  return this.venue.capacity - this.registrationSettings.currentAttendees;
});

// Virtual for event duration
eventSchema.virtual('duration').get(function() {
  const start = new Date(this.dateTime.start);
  const end = new Date(this.dateTime.end);
  return Math.round((end - start) / (1000 * 60 * 60)); // Duration in hours
});

// Virtual for full address
eventSchema.virtual('fullAddress').get(function() {
  const addr = this.venue.address;
  return `${addr.street}, ${addr.city}, ${addr.state} ${addr.zipCode}, ${addr.country}`;
});

// Pre-save middleware to validate dates
eventSchema.pre('save', function(next) {
  if (this.dateTime.start >= this.dateTime.end) {
    return next(new Error('End date must be after start date'));
  }
  
  if (this.dateTime.start < new Date()) {
    return next(new Error('Event start date cannot be in the past'));
  }
  
  next();
});

// Ensure virtual fields are serialized
eventSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Event', eventSchema);
