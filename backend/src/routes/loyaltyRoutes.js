import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { getPartners, applyForPartner, getMyApplications, getApplications, acceptApplication, rejectApplication } from '../controllers/loyaltyController.js';

const router = express.Router();

// GET /api/loyalty/partners - list (authenticated roles)
router.get('/partners', authenticate, getPartners);

// Admin create partner route removed — partners are created by accepting vendor applications

// Vendor submit application
router.post('/apply', authenticate, applyForPartner);

// Vendor: get my applications
router.get('/my-applications', authenticate, getMyApplications);

// EventsOffice/Admin: list applications (pending by default)
router.get('/applications', authenticate, getApplications);

// EventsOffice/Admin: accept/reject application
router.post('/applications/:id/accept', authenticate, acceptApplication);
router.post('/applications/:id/reject', authenticate, rejectApplication);

// Admin direct create/update/delete removed — use accept/reject application endpoints

export default router;
