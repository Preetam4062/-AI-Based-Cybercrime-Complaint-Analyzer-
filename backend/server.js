require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

const app = express();

// Database Connection
connectDB();

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api', limiter);

// Route files
const auth = require('./routes/authRoutes');
const complaints = require('./routes/complaintRoutes');
const reports = require('./routes/reportRoutes');
const chat = require('./routes/chatRoutes');
const threats = require('./routes/threatRoutes');
const ml = require('./routes/mlRoutes');
const admin = require('./routes/adminRoutes');

// Mount routers
app.use('/api/auth', auth);
app.use('/api/complaints', complaints);
app.use('/api/reports', reports);
app.use('/api/chat', chat);
app.use('/api/threats', threats);
app.use('/api/ml', ml);
app.use('/api/admin', admin);

// Health Route
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'CyberSense Core Online',
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'API route not found',
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);

  res.status(err.statusCode || 500).json({
    success: false,
    error:
      process.env.NODE_ENV === 'production'
        ? 'Internal Server Error'
        : err.message || 'Internal Server Error',
  });
});

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`[SERVER] CyberSense API running on port ${PORT}`);
  });
}

// Export for Vercel Serverless
module.exports = app;