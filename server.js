const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const app = express();

// Trust proxy (needed when running behind CRA dev server/any proxy) BEFORE using rate limiter
app.set('trust proxy', 1);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
app.use(helmet());
app.use(limiter);

// Explicit CORS configuration for CRA dev server
const corsOptions = {
  origin: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: false,
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Stripe webhook must be registered BEFORE JSON body parsing so we can verify the raw body signature
const { router: paymentsRouter, webhookHandler } = require('./routes/payments');
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), webhookHandler);

// Parse JSON bodies for the rest of the routes
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB Atlas connected successfully'))
.catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/events', require('./routes/events'));
app.use('/api/payments', paymentsRouter);
app.use('/api/organizers', require('./routes/organizers'));

// Simple placeholder image redirect (e.g., /api/placeholder/150/150)
app.get('/api/placeholder/:w/:h', (req, res) => {
  const { w, h } = req.params;
  const width = parseInt(w, 10) || 150;
  const height = parseInt(h, 10) || 150;
  const target = `https://via.placeholder.com/${width}x${height}?text=Image`;
  return res.redirect(302, target);
});

// Serve static files from React build
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'client/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'client/build', 'index.html'));
  });
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Config status endpoint (no secrets) for frontend setup guides
app.get('/api/config/status', (req, res) => {
  try {
    const hasMongo = mongoose.connection && mongoose.connection.readyState === 1;
    const hasStripeSecret = !!process.env.STRIPE_SECRET_KEY;
    const hasStripeWebhook = !!process.env.STRIPE_WEBHOOK_SECRET;
    const hasAWS = !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY && process.env.AWS_S3_BUCKET_NAME);
    const hasJwt = !!process.env.JWT_SECRET;
    res.json({
      ok: true,
      env: process.env.NODE_ENV || 'development',
      mongo: hasMongo,
      stripe: { secret: hasStripeSecret, webhook: hasStripeWebhook },
      aws: hasAWS,
      jwt: hasJwt
    });
  } catch (e) {
    res.status(500).json({ ok: false, message: 'Failed to read config status' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
});
