import express from 'express';
import {
  addToFavorites,
  removeFromFavorites,
  getFavorites,
  checkFavorite
} from '../controllers/favoritesController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   GET /api/favorites
// @desc    Get all user's favorite events
// @access  Protected (Student, Staff, TA, Professor)
router.get('/', getFavorites);

// @route   GET /api/favorites/check/:eventType/:eventId
// @desc    Check if an event is favorited
// @access  Protected (Student, Staff, TA, Professor)
router.get('/check/:eventType/:eventId', checkFavorite);

// @route   POST /api/favorites/:eventType/:eventId
// @desc    Add event to favorites
// @access  Protected (Student, Staff, TA, Professor)
router.post('/:eventType/:eventId', addToFavorites);

// @route   DELETE /api/favorites/:eventType/:eventId
// @desc    Remove event from favorites
// @access  Protected (Student, Staff, TA, Professor)
router.delete('/:eventType/:eventId', removeFromFavorites);

export default router;



