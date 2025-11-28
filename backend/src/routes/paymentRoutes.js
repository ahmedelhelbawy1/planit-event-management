import express from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  createCheckoutSession,
  payFromWallet,
  verifyPayment,
  cancelRegistration,
  getWallet,
  addFunds
} from '../controllers/paymentController.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   POST /api/payments/create-checkout-session
// @desc    Create Stripe checkout session for workshop/trip registration
// @access  Protected (Student, Staff, TA, Professor)
router.post('/create-checkout-session', createCheckoutSession);

// @route   POST /api/payments/pay-from-wallet
// @desc    Pay from wallet for workshop/trip registration
// @access  Protected (Student, Staff, TA, Professor)
router.post('/pay-from-wallet', payFromWallet);

// @route   GET /api/payments/verify-payment/:sessionId
// @desc    Verify Stripe payment and complete registration
// @access  Protected
router.get('/verify-payment/:sessionId', verifyPayment);

// @route   POST /api/payments/cancel-registration
// @desc    Cancel registration and refund to wallet
// @access  Protected (Student, Staff, TA, Professor)
router.post('/cancel-registration', cancelRegistration);

// @route   GET /api/payments/wallet
// @desc    Get user's wallet details
// @access  Protected (Student, Staff, TA, Professor)
router.get('/wallet', getWallet);

// @route   POST /api/payments/add-funds
// @desc    Add funds to wallet (for testing/admin purposes)
// @access  Protected
router.post('/add-funds', addFunds);

export default router;



