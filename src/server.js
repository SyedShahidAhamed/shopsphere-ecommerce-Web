
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import connectDB from './config/db.js';
import { connectRedis } from './config/redis.js';

import authRoutes from './routes/auth.js';
import catalogRoutes from './routes/catalog.js';
import shopRoutes from './routes/shop.js';
import chatRoutes from './routes/chat.js';
import supportRoutes from './routes/supportRoutes.js';

// Load the root backend .env file
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, '../.env')
});

console.log(
  'Gemini API configured:',
  Boolean(process.env.GEMINI_API_KEY)
);

const app = express();

app.set('trust proxy', 1);

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: (origin, cb) => {
      const allowed = [
        'http://localhost:5173',
        'https://shopsphere-frontend-smoky.vercel.app',
        ...(process.env.CLIENT_URL || '')
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean),
        ...(process.env.VERCEL_URL
          ? [`https://${process.env.VERCEL_URL}`]
          : [])
      ];

      if (!origin || allowed.includes(origin)) {
        return cb(null, true);
      }

      cb(new Error('Origin not allowed by CORS'));
    },
    credentials: false,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Authorization',
      'Content-Type',
      'Accept'
    ]
  })
);

// Request parsing
app.use(express.json({ limit: '7mb' }));
app.use(morgan('dev'));

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'ShopSphere MERN API',
    status: 'UP'
  });
});

// Connect MongoDB and Redis before API requests
app.use(async (req, res, next) => {
  try {
    // MongoDB is required
    await connectDB();

    // Redis is optional; continue without caching if unavailable
    await connectRedis();

    next();
  } catch (error) {
    console.error('Database connection failed:', error);

    res.status(503).json({
      success: false,
      message: 'Database temporarily unavailable'
    });
  }
});

// Authentication routes
app.use(
  '/api/auth',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false
  }),
  authRoutes
);

// Catalog and shop routes
app.use('/api', catalogRoutes);
app.use('/api', shopRoutes);

// Support routes
app.use('/api/support', supportRoutes);

// Chat routes
app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false
  }),
  chatRoutes
);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);

  if (err.code === 11000) {
    return res.status(409).json({
      message: 'A record with these details already exists'
    });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: Object.values(err.errors)
        .map((e) => e.message)
        .join(', ')
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      message: 'Invalid resource identifier'
    });
  }

  res.status(err.status || 500).json({
    message: err.message || 'Internal server error'
  });
});

// Local Docker development startup
const isVercel = Boolean(process.env.VERCEL);

if (!isVercel) {
  const port = Number(process.env.PORT || 5000);

  connectDB()
    .then(connectRedis)
    .then(() => {
      app.listen(port, () => {
        console.log(`ShopSphere API listening on ${port}`);
      });
    })
    .catch((err) => {
      console.error('Startup failed:', err);
      process.exit(1);
    });
}

export default app;
