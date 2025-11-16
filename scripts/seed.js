/*
  Seed script for EventHub
  - Creates a demo organizer user (if not exists)
  - Inserts a few published events in the future

  Usage:
    1) Ensure root .env is configured (MONGODB_URI, JWT_SECRET, etc.)
    2) Run: npm run seed
*/

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Event = require('../models/Event');

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set in .env');
  }
  await mongoose.connect(uri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
  console.log('Connected to MongoDB');
}

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

async function ensureDemoOrganizer() {
  const email = 'demo.organizer@eventhub.io';
  let user = await User.findOne({ email });
  if (user) {
    // Ensure required fields exist and reset password to a known value (pre-save will hash it)
    if (!user.phone) user.phone = '+1-555-0100';
    if (!user.dateOfBirth) user.dateOfBirth = new Date('1990-01-15');
    user.password = 'Password123!';
    user.role = 'organizer';
    if (!user.profileImage) {
      user.profileImage = 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=800&q=80&auto=format&fit=crop';
    }
    await user.save();
    return user;
  }

  user = await User.create({
    firstName: 'Demo',
    lastName: 'Organizer',
    email,
    password: 'Password123!',
    phone: '+1-555-0100',
    dateOfBirth: new Date('1990-01-15'),
    role: 'organizer',
    profileImage: 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=800&q=80&auto=format&fit=crop'
  });
  console.log('Created demo organizer:', email);
  return user;
}

function sampleEvents(organizerId) {
  const start1 = daysFromNow(7);
  const end1 = new Date(start1.getTime() + 2 * 60 * 60 * 1000);

  const start2 = daysFromNow(14);
  const end2 = new Date(start2.getTime() + 3 * 60 * 60 * 1000);

  const start3 = daysFromNow(30);
  const end3 = new Date(start3.getTime() + 4 * 60 * 60 * 1000);

  const start4 = daysFromNow(10);
  const end4 = new Date(start4.getTime() + 2 * 60 * 60 * 1000);

  const start5 = daysFromNow(21);
  const end5 = new Date(start5.getTime() + 3 * 60 * 60 * 1000);

  const start6 = daysFromNow(45);
  const end6 = new Date(start6.getTime() + 5 * 60 * 60 * 1000);

  return [
    {
      title: 'Tech Innovators Meetup',
      description: 'Join industry leaders to discuss the latest in AI, cloud, and DevOps. Networking and lightning talks included.',
      shortDescription: 'AI, Cloud & DevOps meetup',
      category: 'networking',
      organizer: organizerId,
      venue: {
        name: 'Innovation Hub',
        address: { street: '123 Main St', city: 'Bengaluru', state: 'KA', zipCode: '560001', country: 'IN' },
        capacity: 150,
      },
      dateTime: { start: start1, end: end1 },
      pricing: { type: 'free', amount: 0, currency: 'INR' },
      images: {
        featured: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=1200&q=80&auto=format&fit=crop',
        gallery: [
          'https://images.unsplash.com/photo-1515165562835-c3b8c7a0f6d4?w=1200&q=80&auto=format&fit=crop'
        ],
      },
      tags: ['tech', 'networking', 'ai'],
      features: ['Snacks', 'Talks', 'Networking'],
      status: 'published',
      isPromoted: true,
    },
    {
      title: 'Frontend Workshop: React in Practice',
      description: 'Hands-on workshop covering React hooks, state management, and performance tips. Bring your laptop.',
      shortDescription: 'Hands-on React workshop',
      category: 'workshop',
      organizer: organizerId,
      venue: {
        name: 'Code Lab',
        address: { street: '45 MG Road', city: 'Bengaluru', state: 'KA', zipCode: '560001', country: 'IN' },
        capacity: 80,
      },
      dateTime: { start: start2, end: end2 },
      pricing: { type: 'paid', amount: 999, currency: 'INR' },
      images: {
        featured: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=1200&q=80&auto=format&fit=crop',
        gallery: [
          'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1200&q=80&auto=format&fit=crop'
        ],
      },
      tags: ['react', 'frontend'],
      features: ['Certificate', 'Hands-on'],
      status: 'published',
      isPromoted: true,
    },
    {
      title: 'Music Under the Stars',
      description: 'An evening of live indie music, food trucks, and good vibes. Outdoors—bring a blanket!',
      shortDescription: 'Live indie music night',
      category: 'concert',
      organizer: organizerId,
      venue: {
        name: 'Central Park Grounds',
        address: { street: '22 Park Ave', city: 'Bengaluru', state: 'KA', zipCode: '560001', country: 'IN' },
        capacity: 500,
      },
      dateTime: { start: start3, end: end3 },
      pricing: { type: 'paid', amount: 499, currency: 'INR' },
      images: {
        featured: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=1200&q=80&auto=format&fit=crop',
        gallery: [
          'https://images.unsplash.com/photo-1507874457470-272b3c8d8ee2?w=1200&q=80&auto=format&fit=crop'
        ],
      },
      tags: ['music', 'concert'],
      features: ['Food trucks', 'Live bands'],
      status: 'published',
      isPromoted: false,
    },
    {
      title: 'Startup Pitch Night',
      description: 'Early-stage startups pitch to investors and mentors. Network with founders and VCs.',
      shortDescription: 'Pitch night and networking',
      category: 'conference',
      organizer: organizerId,
      venue: {
        name: 'Founders Garage',
        address: { street: '12 Residency Rd', city: 'Bengaluru', state: 'KA', zipCode: '560025', country: 'IN' },
        capacity: 120,
      },
      dateTime: { start: start4, end: end4 },
      pricing: { type: 'free', amount: 0, currency: 'INR' },
      images: {
        featured: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=1200&q=80&auto=format&fit=crop',
        gallery: [
          'https://images.unsplash.com/photo-1515603403036-6defb67639e0?w=1200&q=80&auto=format&fit=crop'
        ],
      },
      tags: ['startup', 'pitch'],
      features: ['Snacks', 'Q&A'],
      status: 'published',
      isPromoted: false,
    },
    {
      title: 'City Marathon 10K',
      description: 'Join thousands of runners for a 10K marathon through the city. Timing chips and medals.',
      shortDescription: '10K community run',
      category: 'sports',
      organizer: organizerId,
      venue: {
        name: 'City Stadium',
        address: { street: '88 Racecourse Rd', city: 'Bengaluru', state: 'KA', zipCode: '560009', country: 'IN' },
        capacity: 2000,
      },
      dateTime: { start: start5, end: end5 },
      pricing: { type: 'paid', amount: 299, currency: 'INR' },
      images: {
        featured: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=1200&q=80&auto=format&fit=crop',
        gallery: [
          'https://images.unsplash.com/photo-1520975922326-27cbefdc907f?w=1200&q=80&auto=format&fit=crop'
        ],
      },
      tags: ['run', 'fitness'],
      features: ['Timing', 'Medals'],
      status: 'published',
      isPromoted: true,
    },
    {
      title: 'Food Truck Festival',
      description: 'Taste dishes from the best food trucks in the city. Live music and family activities.',
      shortDescription: 'Street food and music',
      category: 'festival',
      organizer: organizerId,
      venue: {
        name: 'Riverside Grounds',
        address: { street: '3 River Walk', city: 'Bengaluru', state: 'KA', zipCode: '560020', country: 'IN' },
        capacity: 1500,
      },
      dateTime: { start: start6, end: end6 },
      pricing: { type: 'free', amount: 0, currency: 'INR' },
      images: {
        featured: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&q=80&auto=format&fit=crop',
        gallery: [
          'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=1200&q=80&auto=format&fit=crop'
        ],
      },
      tags: ['food', 'family'],
      features: ['Live music', 'Kids area'],
      status: 'published',
      isPromoted: false,
    },
  ];
}

async function run() {
  try {
    await connectDB();
    const organizer = await ensureDemoOrganizer();

    const toInsert = sampleEvents(organizer._id);

    // Avoid duplicates based on title
    const titles = toInsert.map(e => e.title);
    const existing = await Event.find({ title: { $in: titles } }).select('title');
    const existingTitles = new Set(existing.map(e => e.title));

    const finalDocs = toInsert.filter(e => !existingTitles.has(e.title));
    if (finalDocs.length) {
      await Event.insertMany(finalDocs);
      console.log(`Inserted ${finalDocs.length} events.`);
    } else {
      console.log('Seed events already exist. Nothing to insert.');
    }

    console.log('Seeding complete.');
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

run();
