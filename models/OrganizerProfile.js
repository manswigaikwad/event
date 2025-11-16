const mongoose = require('mongoose');

const organizerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  displayName: { type: String, trim: true },
  legalName: { type: String, trim: true },
  businessType: { type: String, enum: ['individual', 'company', 'nonprofit', 'other'], default: 'individual' },
  contact: {
    email: { type: String, trim: true },
    phone: { type: String, trim: true },
    supportEmail: { type: String, trim: true }
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  stripe: {
    accountId: { type: String, index: true, sparse: true },
    chargesEnabled: { type: Boolean, default: false },
    payoutsEnabled: { type: Boolean, default: false }
  },
  payout: {
    preferredCurrency: { type: String, default: 'INR' },
    bankLinked: { type: Boolean, default: false }
  },
  documents: {
    taxId: String,
    gstNumber: String,
    verificationStatus: { type: String, enum: ['unverified', 'pending', 'verified'], default: 'unverified' }
  },
  stats: {
    eventsCount: { type: Number, default: 0 },
    totalSales: { type: Number, default: 0 }
  },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' }
}, { timestamps: true });

organizerProfileSchema.index({ userId: 1 }, { unique: true });

module.exports = mongoose.model('OrganizerProfile', organizerProfileSchema);
