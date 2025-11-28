import express from 'express';
import {
  signupGUCUser,
  signupVendor,
  getUserTypes,
  getUserProfile,
  getAllUsers,
  login,
  approveUser,
  rejectUser,
  deleteUser,
  createAdminUser,
  verifyEmail,
  getProfessors,
  blockUser,
  unblockUser
} from '../controllers/authController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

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

// @route   GET /api/auth/professors
// @desc    Get all professor users
// @access  Protected (Events Office only)
router.get('/professors', authenticate, getProfessors);

// @route   POST /api/auth/block/:userId
// @desc    Block a user
// @access  Protected (Admin only)
router.post('/block/:userId', authenticate, requireAdmin, blockUser);

// @route   POST /api/auth/unblock/:userId
// @desc    Unblock a user
// @access  Protected (Admin only)
router.post('/unblock/:userId', authenticate, requireAdmin, unblockUser);

export default router;
