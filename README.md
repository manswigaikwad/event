# EventHub - Event Management System

A full-stack event management platform built with Node.js, React, MongoDB Atlas, AWS S3, and Stripe integration.

## 🚀 Features

### Core Features
- **User Authentication**: Secure registration/login with JWT tokens
- **Event Discovery**: Advanced search and filtering system
- **Event Management**: Create, edit, and manage events with image galleries
- **Secure Payments**: Stripe integration with automatic receipt generation
- **PDF Receipts**: Automated PDF generation and AWS S3 storage
- **User Profiles**: Comprehensive user dashboard and booking history
- **Responsive Design**: Mobile-first, colorful UI with Tailwind CSS
- **Cloud Storage**: AWS S3 integration for image uploads

### Technical Features
- **Backend**: Node.js with Express.js
- **Frontend**: React.js with modern hooks and context
- **Database**: MongoDB Atlas with Mongoose ODM
- **Authentication**: JWT-based with role-based access control
- **Payment Processing**: Stripe Payment Intents API
- **File Storage**: AWS S3 with image processing
- **Email**: SMTP integration for notifications
- **Security**: Helmet, CORS, rate limiting, input validation

## 🛠️ Tech Stack

### Backend
- Node.js & Express.js
- MongoDB Atlas & Mongoose
- JWT Authentication
- Stripe Payment API
- AWS S3 SDK
- PDFKit for receipt generation
- Nodemailer for emails
- Sharp for image processing

### Frontend
- React.js with Hooks
- React Router for navigation
- React Query for data fetching
- React Hook Form for form handling
- Tailwind CSS for styling
- Framer Motion for animations
- Stripe React SDK
- React Hot Toast for notifications

## 📋 Prerequisites

- Node.js (v16 or higher)
- MongoDB Atlas account
- AWS account with S3 bucket
- Stripe account
- SMTP email service (optional)

## ⚙️ Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd suvarna
```

### 2. Install Backend Dependencies
```bash
npm install
```

### 3. Install Frontend Dependencies
```bash
cd client
npm install
cd ..
```

### 4. Environment Setup
Create a `.env` file in the root directory based on `.env.example`:

```env
# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/eventhub

# JWT
JWT_SECRET=your-super-secret-jwt-key

# AWS S3
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET_NAME=your-bucket-name

# Stripe
STRIPE_SECRET_KEY=sk_test_your-stripe-secret-key
STRIPE_PUBLISHABLE_KEY=pk_test_your-stripe-publishable-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret

# Email (Optional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Server
PORT=5000
NODE_ENV=development
```

### 4.1 Client Environment Setup
Create `client/.env` for frontend-only environment variables:

```env
# Base URL for API when not using CRA proxy (optional for production)
REACT_APP_API_BASE=/api

# Stripe publishable key for frontend
REACT_APP_STRIPE_PUBLISHABLE_KEY=pk_test_your-stripe-publishable-key
```

### 5. AWS S3 Setup
1. Create an S3 bucket in AWS Console
2. Set up proper CORS configuration:
```json
[
    {
        "AllowedHeaders": ["*"],
        "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
        "AllowedOrigins": ["*"],
        "ExposeHeaders": []
    }
]
```
3. Create IAM user with S3 permissions
4. Add credentials to `.env` file

### 6. MongoDB Atlas Setup
1. Create a MongoDB Atlas cluster
2. Create a database user
3. Whitelist your IP address
4. Get connection string and add to `.env`

### 7. Stripe Setup
1. Create Stripe account
2. Get API keys from Stripe Dashboard
3. Set up webhook endpoint for payment confirmations
4. Add keys to `.env` file

## 🚀 Running the Application

### Development Mode
```bash
# Start backend server
npm run dev

# In another terminal, start frontend
cd client
npm start
```

### Production Mode
```bash
# Build frontend
cd client
npm run build
cd ..

# Start production server
npm start
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## 📁 Project Structure

```
suvarna/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── contexts/       # React contexts
│   │   ├── pages/          # Page components
│   │   └── App.js          # Main app component
│   ├── public/
│   └── package.json
├── config/                 # Configuration files
│   └── aws.js             # AWS S3 configuration
├── middleware/            # Express middleware
│   └── auth.js            # Authentication middleware
├── models/                # MongoDB models
│   ├── User.js
│   ├── Event.js
│   └── Booking.js
├── routes/                # API routes
│   ├── auth.js
│   ├── events.js
│   └── payments.js
├── utils/                 # Utility functions
│   └── receiptGenerator.js
├── server.js              # Main server file
├── package.json
└── README.md
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Events
- `GET /api/events` - Get all events (with filtering)
- `GET /api/events/:id` - Get single event
- `POST /api/events` - Create event (auth required)
- `PUT /api/events/:id` - Update event (auth required)
- `DELETE /api/events/:id` - Delete event (auth required)

### Payments
- `POST /api/payments/create-intent` - Create payment intent
- `POST /api/payments/confirm` - Confirm payment
- `POST /api/payments/webhook` - Stripe webhook handler
- `GET /api/payments/history` - Get payment history

## 🎨 UI Components

The frontend includes several reusable components:
- **Navbar**: Responsive navigation with authentication
- **Footer**: Comprehensive footer with links and social media
- **EventCard**: Event display component with animations
- **AuthContext**: Global authentication state management
- **Forms**: Multi-step registration and login forms

## 🔒 Security Features

- JWT token authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- Input validation and sanitization
- CORS configuration
- Helmet for security headers
- Role-based access control

## 📱 Responsive Design

The application is fully responsive and works on:
- Desktop computers
- Tablets
- Mobile phones
- All modern browsers

## 🚀 Deployment

### AWS EC2 Deployment
1. Launch EC2 instance (Ubuntu 20.04 LTS recommended)
2. Install Node.js and PM2
3. Clone repository and install dependencies
4. Set up environment variables
5. Build frontend application
6. Start application with PM2
7. Configure nginx as reverse proxy
8. Set up SSL certificate with Let's Encrypt

### Environment Variables for Production
```env
NODE_ENV=production
PORT=5000
# ... other variables same as development
```

## 🧪 Testing

```bash
# Run backend tests
npm test

# Run frontend tests
cd client
npm test
```

## 📝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support, email hello@eventhub.com or create an issue in the repository.

## 🔄 Version History

- **v1.0.0** - Initial release with core features
- Full event management system
- Stripe payment integration
- AWS S3 image storage
- PDF receipt generation
- Responsive React frontend

---

**Built with ❤️ using Node.js, React, MongoDB, AWS, and Stripe**
