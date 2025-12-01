import express from 'express';
import {
  getAttendeeReport,
  getSalesReport
} from '../controllers/reportsController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication and Admin/EventsOffice role
router.use(authenticate);

// @route   GET /api/reports/attendees
// @desc    Get attendee report with filtering
// @access  Protected (Admin/EventsOffice only)
router.get('/attendees', getAttendeeReport);

// @route   GET /api/reports/sales
// @desc    Get sales report with filtering and sorting
// @access  Protected (Admin/EventsOffice only)
router.get('/sales', getSalesReport);

export default router;

