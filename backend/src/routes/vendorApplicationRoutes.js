import express from 'express';
import { authenticate, requireVendor } from '../middleware/auth.js';
import uploadAttendeeId from '../config/multerAttendeeIds.js';
import {
  uploadBazaarAttendeeId,
  uploadBoothAttendeeId,
  payBazaarFee,
  verifyBazaarPayment,
  payBoothFee,
  verifyBoothPayment,
  cancelBazaarApplication,
  cancelBoothApplication
} from '../controllers/vendorApplicationController.js';

const router = express.Router();

// All routes require authentication and vendor role
router.use(authenticate);
router.use(requireVendor);

// Bazaar application routes
router.post('/bazaar/:bazaarId/attendee-id', uploadAttendeeId.single('idDocument'), uploadBazaarAttendeeId);
router.post('/bazaar/:bazaarId/pay', payBazaarFee);
router.get('/bazaar/verify-payment/:sessionId', verifyBazaarPayment);
router.post('/bazaar/:bazaarId/cancel', cancelBazaarApplication);

// Platform booth application routes
router.post('/booth/:boothId/attendee-id', uploadAttendeeId.single('idDocument'), uploadBoothAttendeeId);
router.post('/booth/:boothId/pay', payBoothFee);
router.get('/booth/verify-payment/:sessionId', verifyBoothPayment);
router.post('/booth/:boothId/cancel', cancelBoothApplication);

export default router;

