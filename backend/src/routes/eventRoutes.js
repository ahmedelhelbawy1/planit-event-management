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
  registerForGymSession,
  cancelGymSessionRegistration,
  getMyGymRegistrations,
  getAllEvents,
  publishWorkshop,
  rejectWorkshop,
  requestWorkshopEdits,
  registerForWorkshop,
  registerForTrip,
  getMyRegistrations,
  getWorkshopParticipants,
  applyToBazaar,
  getMyBazaarApplications,
  getAllBazaarApplications,
  acceptBazaarApplication,
  rejectBazaarApplication,
  applyForPlatformBooth,
  getMyPlatformBoothApplications,
  getAllPlatformBoothApplications,
  acceptPlatformBoothApplication,
  rejectPlatformBoothApplication,
  getAcceptedPlatformBooths,
  rateEvent,
  commentOnEvent,
  deleteComment
} from '../controllers/eventController.js';
import {
  exportRegistrations,
  updateEventRestrictions,
  generateQRCode,
  getEventsForManagement
} from '../controllers/eventManagementController.js';
import { authenticate, requireEventsOffice, requireAdmin, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// Public GET routes (no authentication for most, optional auth for workshops)
router.get('/bazaars', getBazaars);
router.get('/trips', getTrips);
router.get('/workshops', optionalAuth, getWorkshops); // Optional auth to support professors and events office
router.get('/conferences', getConferences);
router.get('/gym-sessions', getGymSessions);
router.get('/all', getAllEvents);
router.get('/platform-booths/accepted', getAcceptedPlatformBooths);

// Workshop routes for professors (authentication required)
router.post('/workshops', authenticate, createWorkshop);
router.put('/workshops/:id', authenticate, updateWorkshop);
router.delete('/workshops/:id', authenticate, deleteWorkshop);

// Workshop management routes for Events Office
router.post('/workshops/:id/publish', authenticate, requireEventsOffice, publishWorkshop);
router.post('/workshops/:id/reject', authenticate, requireEventsOffice, rejectWorkshop);
router.post('/workshops/:id/request-edits', authenticate, requireEventsOffice, requestWorkshopEdits);

// Registration routes (optional authentication - users can register with just email/name/id)
router.post('/workshops/:id/register', optionalAuth, registerForWorkshop);
router.post('/trips/:id/register', optionalAuth, registerForTrip);

// My registrations route (authentication required)
router.get('/my-registrations', authenticate, getMyRegistrations);

// Workshop participants route (professors only)
router.get('/workshops/:id/participants', authenticate, getWorkshopParticipants);

// Vendor bazaar application routes
router.post('/bazaars/:id/apply', authenticate, applyToBazaar);
router.get('/my-bazaar-applications', authenticate, getMyBazaarApplications);

// Bazaar application management routes (Events Office/Admin only)
router.get('/bazaar-applications/all', authenticate, getAllBazaarApplications);
router.post('/bazaars/:bazaarId/applications/:applicationId/accept', authenticate, acceptBazaarApplication);
router.post('/bazaars/:bazaarId/applications/:applicationId/reject', authenticate, rejectBazaarApplication);

// Platform booth application routes
router.post('/platform-booths/apply', authenticate, applyForPlatformBooth);
router.get('/my-platform-booth-applications', authenticate, getMyPlatformBoothApplications);

// Platform booth application management routes (Events Office/Admin only)
router.get('/platform-booth-applications/all', authenticate, getAllPlatformBoothApplications);
router.post('/platform-booth-applications/:applicationId/accept', authenticate, acceptPlatformBoothApplication);
router.post('/platform-booth-applications/:applicationId/reject', authenticate, rejectPlatformBoothApplication);

// Rating and Comment routes (available to all authenticated users who attended)
// @route   POST /api/events/:eventType/:eventId/rate
// @desc    Rate an event (workshop, trip, conference, bazaar)
// @access  Protected (Student/Staff/TA/Professor who attended)
router.post('/:eventType/:eventId/rate', authenticate, rateEvent);

// @route   POST /api/events/:eventType/:eventId/comment
// @desc    Comment on an event
// @access  Protected (Student/Staff/TA/Professor who attended)
router.post('/:eventType/:eventId/comment', authenticate, commentOnEvent);

// @route   DELETE /api/events/:eventType/:eventId/comments/:commentId
// @desc    Delete a comment (Admin only)
// @access  Protected (Admin only)
router.delete('/:eventType/:eventId/comments/:commentId', authenticate, requireAdmin, deleteComment);

// Event Management routes (Events Office only)
router.get('/management/all', authenticate, requireEventsOffice, getEventsForManagement);
router.get('/management/:eventType/:eventId/export', authenticate, requireEventsOffice, exportRegistrations);
router.put('/management/:eventType/:eventId/restrictions', authenticate, requireEventsOffice, updateEventRestrictions);
router.get('/management/:eventType/:eventId/qr-code', authenticate, requireEventsOffice, generateQRCode);

// Gym Session registration routes (for Students/Staff/TA/Professor - MUST be before router.use middleware)
router.get('/gym-sessions/my-registrations', authenticate, getMyGymRegistrations);
router.post('/gym-sessions/:id/register', authenticate, registerForGymSession);
router.post('/gym-sessions/:id/cancel-registration', authenticate, cancelGymSessionRegistration);

// Protected mutation routes for Events Office (authentication + Events Office role)
router.use(authenticate);
router.use(requireEventsOffice);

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

// Gym Session CRUD routes (Events Office only - protected by router.use middleware above)
router.post('/gym-sessions', createGymSession);
router.put('/gym-sessions/:id', updateGymSession);
router.delete('/gym-sessions/:id', deleteGymSession);

export default router;
