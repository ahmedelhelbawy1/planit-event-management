import express from 'express';
import { submitRating, getEventRatings, getUserRating } from '../controllers/ratingController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// 1️⃣ Get user's rating (more specific route MUST come first)
router.get('/user-rating/:eventType/:eventId', authenticate, getUserRating);

// 2️⃣ Submit rating
router.post('/:eventType/:eventId', authenticate, submitRating);

// 3️⃣ Get all ratings
router.get('/:eventType/:eventId', getEventRatings);

export default router;
