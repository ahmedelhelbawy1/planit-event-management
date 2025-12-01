import express from 'express';
import { authenticate, requireEventsOffice, requireGUCUser } from '../middleware/auth.js';
import {
  getVendorPolls,
  getVendorPoll,
  voteOnPoll,
  closePoll,
  deletePoll
} from '../controllers/vendorPollController.js';

const router = express.Router();

// Events Office only routes (specific routes first)
// Note: Poll creation is disabled - polls are only created automatically when conflicts occur
router.post('/:id/close', authenticate, requireEventsOffice, closePoll);
router.delete('/:id', authenticate, requireEventsOffice, deletePoll);

// Public routes (authenticated users)
router.get('/', authenticate, getVendorPolls);
router.get('/:id', authenticate, getVendorPoll);

// Voting route (Student/Staff/TA/Professor only)
router.post('/:id/vote', authenticate, requireGUCUser, voteOnPoll);

export default router;

