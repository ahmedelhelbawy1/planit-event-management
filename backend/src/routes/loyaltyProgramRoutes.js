import express from 'express';
import { authenticate, requireVendor, requireEventsOfficeOrAdmin } from '../middleware/auth.js';
import {
  applyToLoyaltyProgram,
  getMyLoyaltyStatus,
  cancelLoyaltyProgram,
  getLoyaltyPartners,
  getAllLoyaltyApplications,
  approveLoyaltyApplication,
  rejectLoyaltyApplication
} from '../controllers/loyaltyProgramController.js';

const router = express.Router();

// Public routes (all authenticated users can view partners)
router.get('/partners', authenticate, getLoyaltyPartners);

// Vendor routes
router.post('/apply', authenticate, requireVendor, applyToLoyaltyProgram);
router.get('/my-status', authenticate, requireVendor, getMyLoyaltyStatus);
router.post('/cancel', authenticate, requireVendor, cancelLoyaltyProgram);

// Admin/Events Office routes
router.get('/applications', authenticate, requireEventsOfficeOrAdmin, getAllLoyaltyApplications);
router.put('/:id/approve', authenticate, requireEventsOfficeOrAdmin, approveLoyaltyApplication);
router.put('/:id/reject', authenticate, requireEventsOfficeOrAdmin, rejectLoyaltyApplication);

export default router;

