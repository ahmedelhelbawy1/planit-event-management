import express from 'express';
import {
  signupGUCUser,
  signupVendor,
  getUserTypes,
  getUserProfile,
  getAllUsers,
  login,
  approveUser,
  resendVerification,
  rejectUser,
  deleteUser,
  createAdminUser,
  verifyEmail,
  getProfessors
} from '../controllers/authController.js';
import { uploadVendorDocuments } from '../controllers/authController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import multer from 'multer';
import fs from 'fs';

// Configure multer storage for vendor uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    try {
      const userId = req.user ? req.user._id : 'anonymous';
      const dest = `uploads/vendors/${userId}`;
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

const upload = multer({ storage });

const router = express.Router();

// @route   POST /api/auth/signup/guc
// @desc    Register a new GUC user (Student, Staff, TeacherAssistant, Professor)
// @access  Public
router.post('/signup/guc', signupGUCUser);

// @route   POST /api/auth/signup/vendor
// @desc    Register a new vendor
// @access  Public
router.post('/signup/vendor', signupVendor);

// @route   GET /api/auth/user-types
// @desc    Get available user types for signup
// @access  Public
router.get('/user-types', getUserTypes);

// @route   GET /api/auth/profile/:userId
// @desc    Get user profile by ID
// @access  Public (for now, will be protected later)
router.get('/profile/:userId', getUserProfile);

// @route   GET /api/auth/users
// @desc    Get all users (for admin)
// @access  Protected (Admin only)
router.get('/users', authenticate, requireAdmin, getAllUsers);

// @route   POST /api/auth/login
// @desc    User login
// @access  Public
router.post('/login', login);

// @route   POST /api/auth/approve/:userId
// @desc    Admin approve user
// @access  Protected (Admin only)
router.post('/approve/:userId', authenticate, requireAdmin, approveUser);

// @route   POST /api/auth/reject/:userId
// @desc    Admin reject user
// @access  Protected (Admin only)
router.post('/reject/:userId', authenticate, requireAdmin, rejectUser);

// @route   DELETE /api/auth/users/:userId
// @desc    Admin delete user
// @access  Protected (Admin only)
router.delete('/users/:userId', authenticate, requireAdmin, deleteUser);

// @route   POST /api/auth/create-admin
// @desc    Admin create new admin/events office user
// @access  Protected (Admin only)
router.post('/create-admin', authenticate, requireAdmin, createAdminUser);

// @route   GET /api/auth/verify-email/:token
// @desc    Verify email with token
// @access  Public
router.get('/verify-email/:token', verifyEmail);

// Resend verification email (accepts { email })
router.post('/resend-verification', resendVerification);

// @route   GET /api/auth/professors
// @desc    Get all professor users
// @access  Protected (Events Office only)
router.get('/professors', authenticate, getProfessors);

// Vendor upload documents (logo and tax card)
router.post('/vendor/upload-docs', authenticate, upload.fields([
  { name: 'logo', maxCount: 1 },
  { name: 'taxCard', maxCount: 1 }
]), uploadVendorDocuments);

export default router;
