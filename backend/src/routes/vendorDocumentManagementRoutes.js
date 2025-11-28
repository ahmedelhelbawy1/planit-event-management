import express from 'express';
import { authenticate, requireEventsOfficeOrAdmin } from '../middleware/auth.js';
import {
  getVendorDocumentsList,
  downloadVendorDocument,
  getBazaarAttendeeIds,
  downloadBazaarAttendeeId,
  getBoothAttendeeIds,
  downloadBoothAttendeeId
} from '../controllers/vendorDocumentManagementController.js';

const router = express.Router();

// Vendor document routes (for Events Office/Admin to view/download vendor's tax card and logo)
router.get('/:vendorId/list', authenticate, requireEventsOfficeOrAdmin, getVendorDocumentsList);
router.get('/:vendorId/download/:documentType', authenticate, requireEventsOfficeOrAdmin, downloadVendorDocument);

// Bazaar attendee ID routes (for Events Office/Admin)
router.get('/bazaar/:bazaarId/vendor/:vendorId/attendee-ids', authenticate, requireEventsOfficeOrAdmin, getBazaarAttendeeIds);
router.get('/bazaar/:bazaarId/vendor/:vendorId/attendee/:attendeeIndex/download', authenticate, requireEventsOfficeOrAdmin, downloadBazaarAttendeeId);

// Booth attendee ID routes (for Events Office/Admin)
router.get('/booth/:boothId/attendee-ids', authenticate, requireEventsOfficeOrAdmin, getBoothAttendeeIds);
router.get('/booth/:boothId/attendee/:attendeeIndex/download', authenticate, requireEventsOfficeOrAdmin, downloadBoothAttendeeId);

export default router;

