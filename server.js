const express = require('express');
const { Pool } = require('pg');
const rateLimit = require('express-rate-limit'); // Added for Requirement 13
require('dotenv').config();
const authRoutes = require('./routes/authRoutes');

const app = express();
const port = process.env.API_PORT || 8080;

// Body Parser Middleware
app.use(express.json());

// --- Requirement 13: Rate Limiting ---
const loginLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute window
    max: 5, // Limit each IP to 5 failed attempts per window
    skipSuccessfulRequests: true, // Successful logins do not count towards the limit
    handler: (req, res) => {
        // Requirement 13: Return 429 status and Retry-After header
        res.status(429).json({
            error: "too_many_requests",
            message: "Too many failed login attempts. Please try again later."
        });
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Apply rate limiter specifically to the login route
app.post('/auth/login', loginLimiter);

// --- Apply Routes ---
// Mount routes for both prefixes to satisfy /auth/login and /api/profile
app.use('/auth', authRoutes);
app.use('/api', authRoutes);

// Database Connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const connectWithRetry = () => {
  pool.connect((err, client, release) => {
    if (err) {
      console.error('Database connection failed, retrying in 5 seconds...', err.stack);
      setTimeout(connectWithRetry, 5000);
    } else {
      console.log('Successfully connected to PostgreSQL database');
      release();
    }
  });
};

connectWithRetry();

// Health Check for Docker
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy' });
});

app.listen(port, () => {
  console.log(`Authentication service running on port ${port}`);
});