import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import courtRoutes from './routes/courtRoutes.js';
import loyaltyRoutes from './routes/loyaltyRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import vendorPollRoutes from './routes/vendorPollRoutes.js';
import ratingRoutes from './routes/ratingRoutes.js';
import http from 'http';
import { Server } from 'socket.io';
import { setIO } from './utils/socket.js';

// Load environment variables
dotenv.config();

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Debug middleware to log all requests
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path} - ${new Date().toISOString()}`);
  next();
});
// Serve uploaded files
app.use('/uploads', express.static('uploads'));


// Root route
app.get('/', (req, res) => {
  res.json({ 
    message: 'Planit API Server',
    status: 'Running',
    endpoints: {
      health: '/api/health',
      auth: {
        gucSignup: '/api/auth/signup/guc',
        vendorSignup: '/api/auth/signup/vendor',
        userTypes: '/api/auth/user-types',
        userProfile: '/api/auth/profile/:userId',
        allUsers: '/api/auth/users',
        login: '/api/auth/login',
        approveUser: '/api/auth/approve/:userId',
        rejectUser: '/api/auth/reject/:userId',
        deleteUser: '/api/auth/users/:userId',
        createAdmin: '/api/auth/create-admin',
        verifyEmail: '/api/auth/verify-email/:token'
      },
      events: {
        bazaars: '/api/events/bazaars',
        trips: '/api/events/trips',
        workshops: '/api/events/workshops',
        allEvents: '/api/events/all'
      }
    }
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Planit API is running' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/courts', courtRoutes);
app.use('/api/loyalty', loyaltyRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/vendor-polls', vendorPollRoutes);
app.use('/api/ratings', ratingRoutes);

// Not found handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

const PORT = process.env.PORT || 4000;

// Create HTTP server and attach Socket.IO for real-time notifications
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Simple join-by-role handler
io.on('connection', (socket) => {
  console.log('Socket connected', socket.id);
  socket.on('join', (role) => {
    try {
      if (role) {
        socket.join(role);
        console.log(`Socket ${socket.id} joined room ${role}`);
      }
    } catch (e) {
      console.error('Error during socket join', e);
    }
  });
});

setIO(io);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
