import express from 'express';
import {
  createVendorPoll,
  getActivePolls,
  getPollById,
  voteInPoll,
  getPollResults,
  closePoll,
  getAllPolls
} from '../controllers/vendorPollController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Public routes (authenticated users)
router.get('/active', authenticate, getActivePolls);
router.get('/:id', authenticate, getPollById);
router.post('/:id/vote', authenticate, voteInPoll);

// Events Office only routes
router.post('/', authenticate, createVendorPoll);
router.get('/:id/results', authenticate, getPollResults);
router.post('/:id/close', authenticate, closePoll);
router.get('/all/admin', authenticate, getAllPolls);

export default router;
