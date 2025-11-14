import express from 'express';
import { getNotifications, markAsRead } from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get notifications for current user/role
router.get('/', authenticate, getNotifications);

// Mark as read
router.post('/:id/read', authenticate, markAsRead);

export default router;
