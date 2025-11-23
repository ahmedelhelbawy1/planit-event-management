import express from 'express';
import {
  createBazaar,
  getBazaars,
  updateBazaar,
  deleteBazaar,
  createTrip,
  getTrips,
  updateTrip,
  deleteTrip,
  createWorkshop,
  getWorkshops,
  getCertificateWorkshops,
  updateWorkshop,
  deleteWorkshop,
  createConference,
  getConferences,
  updateConference,
  deleteConference,
  createGymSession,
  getGymSessions,
  updateGymSession,
  deleteGymSession,
  cancelGymSession,
  reopenGymSession,
  getAllEvents,
  publishWorkshop,
  rejectWorkshop,
  requestWorkshopEdits,
  registerForWorkshop,
  registerForTrip,
  registerForConference,
  registerForGymSession,
  getMyRegistrations,
  applyToBazaar,
  withdrawBazaarApplication,
  getMyBazaarApplications,
  getAllBazaarApplications,
  acceptBazaarApplication,
  rejectBazaarApplication,
  applyForPlatformBooth,
  getMyPlatformBoothApplications,
  getAllPlatformBoothApplications,
  acceptPlatformBoothApplication,
  rejectPlatformBoothApplication,
  uploadBoothAttendeeIds,
  getAcceptedPlatformBooths,
  updateWorkshopAccessControl,
  updateTripAccessControl,
  updateBazaarAccessControl,
  updateConferenceAccessControl,
  updateGymSessionAccessControl,
  getWorkshopParticipants,
  sendWorkshopCertificate
} from '../controllers/eventController.js';
import { getFavoriteStatus } from '../controllers/eventController.js';
import { addFavorite, removeFavorite, getFavorites } from '../controllers/eventController.js';
import { authenticate, requireEventsOffice, optionalAuth } from '../middleware/auth.js';
import { generateEventQRCode, verifyVisitToken } from '../controllers/qrController.js';
import multer from 'multer';
import fs from 'fs';
import path from 'path';

const router = express.Router();

// Public GET routes (no authentication for most, optional auth for workshops)
router.get('/bazaars', getBazaars);
router.get('/trips', getTrips);
router.get('/workshops', optionalAuth, getWorkshops); // Optional auth to support professors and events office
router.get('/workshops/certificates', authenticate, getCertificateWorkshops); // For certificate management
router.get('/conferences', getConferences);
router.get('/gym-sessions', getGymSessions);
router.get('/all', getAllEvents);
router.get('/platform-booths/accepted', getAcceptedPlatformBooths);

// Workshop routes for professors (authentication required)
router.post('/workshops', authenticate, createWorkshop);
router.put('/workshops/:id', authenticate, updateWorkshop);
router.delete('/workshops/:id', authenticate, deleteWorkshop);
router.get('/workshops/:id/participants', authenticate, getWorkshopParticipants);
router.post('/workshops/:id/registrations/:registrationId/certificate', authenticate, sendWorkshopCertificate);

// Workshop management routes for Events Office
router.post('/workshops/:id/publish', authenticate, requireEventsOffice, publishWorkshop);
router.post('/workshops/:id/reject', authenticate, requireEventsOffice, rejectWorkshop);
router.post('/workshops/:id/request-edits', authenticate, requireEventsOffice, requestWorkshopEdits);

// Registration routes (optional authentication - users can register with just email/name/id)
router.post('/workshops/:id/register', optionalAuth, registerForWorkshop);
router.post('/trips/:id/register', optionalAuth, registerForTrip);
router.post('/conferences/:id/register', optionalAuth, registerForConference);
router.post('/gym-sessions/:id/register', optionalAuth, registerForGymSession);

// My registrations route (authentication required)
router.get('/my-registrations', authenticate, getMyRegistrations);

// Vendor bazaar application routes
router.post('/bazaars/:id/apply', authenticate, applyToBazaar);
router.delete('/bazaars/:id/withdraw', authenticate, withdrawBazaarApplication);
router.get('/my-bazaar-applications', authenticate, getMyBazaarApplications);

// Bazaar application management routes (Events Office/Admin only)
router.get('/bazaar-applications/all', authenticate, getAllBazaarApplications);
router.post('/bazaars/:bazaarId/applications/:applicationId/accept', authenticate, acceptBazaarApplication);
router.post('/bazaars/:bazaarId/applications/:applicationId/reject', authenticate, rejectBazaarApplication);

// Platform booth application routes
router.post('/platform-booths/apply', authenticate, applyForPlatformBooth);
router.get('/my-platform-booth-applications', authenticate, getMyPlatformBoothApplications);
// Multer storage for booth uploads (files will be stored under uploads/booths/:vendorId/:applicationId)
const boothStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    try {
      const vendorId = req.user ? req.user.id : 'anonymous';
      const appId = req.params.id || 'unknown';
      const dest = path.join(process.cwd(), 'uploads', 'booths', vendorId, appId);
      fs.mkdirSync(dest, { recursive: true });
      cb(null, dest);
    } catch (err) {
      cb(err);
    }
  },
  filename: function (req, file, cb) {
    const safe = file.originalname.replace(/[^a-z0-9.-]/gi, '_');
    cb(null, `${Date.now()}-${safe}`);
  }
});

const boothUpload = multer({ storage: boothStorage });

// Vendor uploads attendee ID files for their own platform booth application
router.post('/platform-booths/:id/attendees/upload', authenticate, boothUpload.any(), uploadBoothAttendeeIds);

// Favorites routes for eligible users (students/staff/ta/professors)
router.post('/favorites/:eventType/:id', authenticate, addFavorite);
router.delete('/favorites/:eventType/:id', authenticate, removeFavorite);
router.get('/favorites', authenticate, getFavorites);
// Check favorite status for a specific event
router.get('/favorites/:eventType/:id/status', authenticate, getFavoriteStatus);

// Platform booth application management routes (Events Office/Admin only)
router.get('/platform-booth-applications/all', authenticate, getAllPlatformBoothApplications);
router.post('/platform-booth-applications/:applicationId/accept', authenticate, acceptPlatformBoothApplication);
router.post('/platform-booth-applications/:applicationId/reject', authenticate, rejectPlatformBoothApplication);

// Protected mutation routes for Events Office (authentication + Events Office role)
router.use(authenticate);
router.use(requireEventsOffice);

// Endpoint to generate QR codes for events (bazaars or conferences)
router.post('/bazaars/:id/qrcode', generateEventQRCode);
router.post('/conferences/:id/qrcode', generateEventQRCode);

// Public endpoint to verify QR visit tokens
router.get('/visit/verify', verifyVisitToken);

// Bazaar routes
router.post('/bazaars', createBazaar);
router.put('/bazaars/:id', updateBazaar);
router.delete('/bazaars/:id', deleteBazaar);

// Trip routes
router.post('/trips', createTrip);
router.put('/trips/:id', updateTrip);
router.delete('/trips/:id', deleteTrip);

// Conference routes
router.post('/conferences', createConference);
router.put('/conferences/:id', updateConference);
router.delete('/conferences/:id', deleteConference);

// Gym Session routes
router.post('/gym-sessions', createGymSession);
router.put('/gym-sessions/:id', updateGymSession);
router.delete('/gym-sessions/:id', deleteGymSession);
router.post('/gym-sessions/:id/cancel', cancelGymSession);
router.post('/gym-sessions/:id/reopen', reopenGymSession);

// Access Control routes (Events Office only)
router.put('/workshops/:workshopId/access-control', authenticate, requireEventsOffice, updateWorkshopAccessControl);
router.put('/trips/:tripId/access-control', authenticate, requireEventsOffice, updateTripAccessControl);
router.put('/bazaars/:bazaarId/access-control', authenticate, requireEventsOffice, updateBazaarAccessControl);
router.put('/conferences/:conferenceId/access-control', authenticate, requireEventsOffice, updateConferenceAccessControl);
router.put('/gym-sessions/:gymSessionId/access-control', authenticate, requireEventsOffice, updateGymSessionAccessControl);

export default router;
