import express from 'express';
import { 
  uploadDocuments, 
  getDocumentsStatus, 
  getDocument,
  upload 
} from '../controllers/vendorDocumentsController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Upload vendor documents (tax card and logo)
// @route   POST /api/vendor-documents/upload
// @desc    Upload tax card and/or logo for vendor verification
// @access  Protected (Vendors only)
router.post('/upload', upload.fields([
  { name: 'taxCard', maxCount: 1 },
  { name: 'logo', maxCount: 1 }
]), uploadDocuments);

// Get vendor documents status
// @route   GET /api/vendor-documents/status
// @desc    Get upload status and verification status
// @access  Protected (Vendors only)
router.get('/status', getDocumentsStatus);

// Get specific document (tax card or logo)
// @route   GET /api/vendor-documents/:documentType
// @desc    Retrieve a specific document (taxCard or logo)
// @access  Protected (Vendors only)
router.get('/:documentType', getDocument);

export default router;

