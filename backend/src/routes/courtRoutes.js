import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { 
  getCourts, 
  getCourtById, 
  reserveCourt, 
  getMyReservations, 
  cancelReservation 
} from '../controllers/courtController.js';

const router = express.Router();

// Public routes - anyone can view courts
router.get('/', getCourts);
router.get('/:id', getCourtById);

// Student-only routes - require authentication
router.post('/reserve', authenticate, reserveCourt);
router.get('/reservations/my', authenticate, getMyReservations);
router.post('/reservations/:reservationId/cancel', authenticate, cancelReservation);

export default router;


