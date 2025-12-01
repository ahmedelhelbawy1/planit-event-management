import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import courtRoutes from './routes/courtRoutes.js';
import vendorDocumentsRoutes from './routes/vendorDocumentsRoutes.js';
import vendorDocumentManagementRoutes from './routes/vendorDocumentManagementRoutes.js';
import vendorApplicationRoutes from './routes/vendorApplicationRoutes.js';
import favoritesRoutes from './routes/favoritesRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import reportsRoutes from './routes/reportsRoutes.js';
import loyaltyProgramRoutes from './routes/loyaltyProgramRoutes.js';
import vendorPollRoutes from './routes/vendorPollRoutes.js';
import { startReminderScheduler } from './services/reminderScheduler.js';

// Load environment variables
dotenv.config();

const app = express();

// Connect to MongoDB
connectDB();

// Start reminder scheduler for event notifications
startReminderScheduler();

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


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
app.use('/api/vendor-documents', vendorDocumentsRoutes);
app.use('/api/vendor-document-management', vendorDocumentManagementRoutes);
app.use('/api/vendor', vendorApplicationRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/loyalty-program', loyaltyProgramRoutes);
app.use('/api/vendor-polls', vendorPollRoutes);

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

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
