import Bazaar from '../models/Bazaar.js';
import PlatformBoothApplication from '../models/PlatformBoothApplication.js';
import User from '../models/User.js';
import Stripe from 'stripe';
import path from 'path';
import { fileURLToPath } from 'url';
import { sendVendorPaymentReceiptEmail, sendVendorQRCodeEmail } from '../services/emailService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Lazy initialization of Stripe
let stripe = null;
const getStripe = () => {
  if (!stripe && process.env.STRIPE_SECRET_KEY) {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return stripe;
};

// Fee calculation constants
const BAZAAR_FEES = {
  '2x2': {
    'indoor': 500,    // EGP
    'outdoor': 300
  },
  '4x4': {
    'indoor': 1000,
    'outdoor': 600
  }
};

const BOOTH_FEES = {
  baseWeekly: {
    '2x2': 200,  // EGP per week
    '4x4': 400
  },
  locationMultiplier: {
    'north-1': 1.2,
    'north-2': 1.2,
    'north-3': 1.2,
    'east-1': 1.0,
    'east-2': 1.0,
    'east-3': 1.0,
    'south-1': 1.3,
    'south-2': 1.3,
    'south-3': 1.3,
    'west-1': 1.0,
    'west-2': 1.0,
    'west-3': 1.0
  }
};

// Helper function to calculate bazaar participation fee
const calculateBazaarFee = (boothSize, location) => {
  // Determine if location is indoor or outdoor based on name
  const locationType = location.toLowerCase().includes('indoor') ? 'indoor' : 'outdoor';
  return BAZAAR_FEES[boothSize][locationType];
};

// Helper function to calculate platform booth fee
const calculateBoothFee = (duration, boothSize, boothLocation) => {
  const baseWeekly = BOOTH_FEES.baseWeekly[boothSize];
  const multiplier = BOOTH_FEES.locationMultiplier[boothLocation];
  return baseWeekly * duration * multiplier;
};

// @desc    Upload attendee ID for bazaar application
// @route   POST /api/vendor/bazaar/:bazaarId/attendee-id
// @access  Protected (Vendor only)
export const uploadBazaarAttendeeId = async (req, res) => {
  try {
    const { bazaarId } = req.params;
    const { attendeeIndex } = req.body;
    const vendorId = req.user.id;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const bazaar = await Bazaar.findById(bazaarId);
    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    // Find vendor's application
    const application = bazaar.vendorApplications.find(
      app => app.vendor.toString() === vendorId && app.status !== 'cancelled'
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    // Check if attendee index is valid
    if (attendeeIndex < 0 || attendeeIndex >= application.attendees.length) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attendee index'
      });
    }

    // Update attendee ID document
    application.attendees[attendeeIndex].idDocument = req.file.filename;
    await bazaar.save();

    res.json({
      success: true,
      message: 'Attendee ID uploaded successfully',
      data: {
        filename: req.file.filename,
        attendeeIndex
      }
    });

  } catch (error) {
    console.error('Upload bazaar attendee ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Upload attendee ID for platform booth application
// @route   POST /api/vendor/booth/:boothId/attendee-id
// @access  Protected (Vendor only)
export const uploadBoothAttendeeId = async (req, res) => {
  try {
    const { boothId } = req.params;
    const { attendeeIndex } = req.body;
    const vendorId = req.user.id;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const booth = await PlatformBoothApplication.findById(boothId);
    if (!booth) {
      return res.status(404).json({
        success: false,
        message: 'Booth application not found'
      });
    }

    // Verify ownership
    if (booth.vendor.toString() !== vendorId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this application'
      });
    }

    // Check if booth is cancelled
    if (booth.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot upload ID for cancelled application'
      });
    }

    // Check if attendee index is valid
    if (attendeeIndex < 0 || attendeeIndex >= booth.attendees.length) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attendee index'
      });
    }

    // Update attendee ID document
    booth.attendees[attendeeIndex].idDocument = req.file.filename;
    await booth.save();

    res.json({
      success: true,
      message: 'Attendee ID uploaded successfully',
      data: {
        filename: req.file.filename,
        attendeeIndex
      }
    });

  } catch (error) {
    console.error('Upload booth attendee ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Pay participation fee for bazaar application
// @route   POST /api/vendor/bazaar/:bazaarId/pay
// @access  Protected (Vendor only)
export const payBazaarFee = async (req, res) => {
  try {
    const { bazaarId } = req.params;
    const vendorId = req.user.id;

    const bazaar = await Bazaar.findById(bazaarId);
    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    // Find vendor's application
    const applicationIndex = bazaar.vendorApplications.findIndex(
      app => app.vendor.toString() === vendorId && app.status === 'accepted'
    );

    if (applicationIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'No accepted application found'
      });
    }

    const application = bazaar.vendorApplications[applicationIndex];

    // Check if already paid
    if (application.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Fee already paid'
      });
    }

    // Check payment deadline
    if (new Date() > application.paymentDeadline) {
      application.paymentStatus = 'overdue';
      await bazaar.save();
      return res.status(400).json({
        success: false,
        message: 'Payment deadline has passed'
      });
    }

    const amount = application.participationFee;

    const stripeInstance = getStripe();
    if (!stripeInstance) {
      return res.status(500).json({
        success: false,
        message: 'Payment system not configured'
      });
    }

    // Create Stripe Checkout Session
    const session = await stripeInstance.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'egp',
            product_data: {
              name: `Bazaar Participation Fee - ${bazaar.name}`,
              description: `Booth Size: ${application.boothSize}`,
            },
            unit_amount: Math.round(amount * 100), // Convert to cents
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment-success?session_id={CHECKOUT_SESSION_ID}&type=vendor_bazaar&id=${bazaarId}`,
      cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment-cancel`,
      metadata: {
        type: 'bazaar_participation',
        bazaarId: bazaarId,
        vendorId: vendorId,
        applicationIndex: applicationIndex.toString()
      }
    });

    res.json({
      success: true,
      message: 'Checkout session created',
      data: {
        url: session.url,
        sessionId: session.id,
        amount: amount
      }
    });

  } catch (error) {
    console.error('Pay bazaar fee error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Verify payment for bazaar application
// @route   GET /api/vendor/bazaar/verify-payment/:sessionId
// @access  Protected (Vendor only)
export const verifyBazaarPayment = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const vendorId = req.user.id;

    const stripeInstance = getStripe();
    if (!stripeInstance) {
      return res.status(500).json({
        success: false,
        message: 'Payment system not configured'
      });
    }

    // Retrieve the session from Stripe
    const session = await stripeInstance.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Payment not completed'
      });
    }

    const bazaarId = session.metadata.bazaarId;
    const applicationIndex = parseInt(session.metadata.applicationIndex);

    const bazaar = await Bazaar.findById(bazaarId);
    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    // Update application payment status
    const application = bazaar.vendorApplications[applicationIndex];
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    // Verify vendor ownership
    if (application.vendor.toString() !== vendorId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    // Check if payment was just processed (to avoid sending duplicate emails)
    const wasJustPaid = application.paymentStatus !== 'paid';
    
    // Update payment status if not already marked as paid
    if (wasJustPaid) {
      application.paymentStatus = 'paid';
      application.paidAt = new Date();
      application.stripePaymentIntentId = session.payment_intent;
      await bazaar.save();
    }

    // Send emails only if payment was just processed
    if (wasJustPaid) {
      const vendor = await User.findById(vendorId);
      if (vendor) {
        // Send payment receipt email
        try {
          await sendVendorPaymentReceiptEmail(
            vendor,
            bazaar.name,
            'Bazaar',
            application.participationFee,
            session.payment_intent
          );
        } catch (emailError) {
          console.error('Failed to send vendor payment receipt email:', emailError);
        }

        // Send QR codes for all registered attendees
        if (application.attendees && application.attendees.length > 0) {
          try {
            await sendVendorQRCodeEmail(
              vendor,
              bazaar.name,
              'Bazaar',
              application.attendees.map(a => ({ name: a.name, email: a.email }))
            );
          } catch (emailError) {
            console.error('Failed to send vendor QR code email:', emailError);
          }
        }
      }
    }

    res.json({
      success: true,
      message: 'Payment verified successfully',
      data: { application }
    });

  } catch (error) {
    console.error('Verify bazaar payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Pay participation fee for platform booth application
// @route   POST /api/vendor/booth/:boothId/pay
// @access  Protected (Vendor only)
export const payBoothFee = async (req, res) => {
  try {
    const { boothId } = req.params;
    const vendorId = req.user.id;

    const booth = await PlatformBoothApplication.findById(boothId);
    if (!booth) {
      return res.status(404).json({
        success: false,
        message: 'Booth application not found'
      });
    }

    // Verify ownership
    if (booth.vendor.toString() !== vendorId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    if (booth.status !== 'accepted') {
      return res.status(400).json({
        success: false,
        message: 'Application must be accepted before payment'
      });
    }

    // Check if already paid
    if (booth.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Fee already paid'
      });
    }

    // Check payment deadline
    if (new Date() > booth.paymentDeadline) {
      booth.paymentStatus = 'overdue';
      await booth.save();
      return res.status(400).json({
        success: false,
        message: 'Payment deadline has passed'
      });
    }

    const amount = booth.participationFee;

    const stripeInstance = getStripe();
    if (!stripeInstance) {
      return res.status(500).json({
        success: false,
        message: 'Payment system not configured'
      });
    }

    // Create Stripe Checkout Session
    const session = await stripeInstance.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'egp',
            product_data: {
              name: `Platform Booth Participation Fee`,
              description: `Location: ${booth.boothLocation}, Size: ${booth.boothSize}, Duration: ${booth.duration} weeks`,
            },
            unit_amount: Math.round(amount * 100),
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment-success?session_id={CHECKOUT_SESSION_ID}&type=vendor_booth&id=${boothId}`,
      cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment-cancel`,
      metadata: {
        type: 'booth_participation',
        boothId: boothId,
        vendorId: vendorId
      }
    });

    res.json({
      success: true,
      message: 'Checkout session created',
      data: {
        url: session.url,
        sessionId: session.id,
        amount: amount
      }
    });

  } catch (error) {
    console.error('Pay booth fee error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Verify payment for booth application
// @route   GET /api/vendor/booth/verify-payment/:sessionId
// @access  Protected (Vendor only)
export const verifyBoothPayment = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const vendorId = req.user.id;

    const stripeInstance = getStripe();
    if (!stripeInstance) {
      return res.status(500).json({
        success: false,
        message: 'Payment system not configured'
      });
    }

    // Retrieve the session from Stripe
    const session = await stripeInstance.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Payment not completed'
      });
    }

    const boothId = session.metadata.boothId;

    const booth = await PlatformBoothApplication.findById(boothId);
    if (!booth) {
      return res.status(404).json({
        success: false,
        message: 'Booth application not found'
      });
    }

    // Verify ownership
    if (booth.vendor.toString() !== vendorId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    // Check if payment was just processed (to avoid sending duplicate emails)
    const wasJustPaid = booth.paymentStatus !== 'paid';
    
    // Update payment status if not already marked as paid
    if (wasJustPaid) {
      booth.paymentStatus = 'paid';
      booth.paidAt = new Date();
      booth.stripePaymentIntentId = session.payment_intent;
      await booth.save();
    }

    // Send emails only if payment was just processed
    if (wasJustPaid) {
      const vendor = await User.findById(vendorId);
      if (vendor) {
        // Send payment receipt email
        try {
          await sendVendorPaymentReceiptEmail(
            vendor,
            'Platform Booth',
            'Booth',
            booth.participationFee,
            session.payment_intent
          );
        } catch (emailError) {
          console.error('Failed to send vendor payment receipt email:', emailError);
        }

        // Send QR codes for all registered attendees
        if (booth.attendees && booth.attendees.length > 0) {
          try {
            await sendVendorQRCodeEmail(
              vendor,
              'Platform Booth',
              'Booth',
              booth.attendees.map(a => ({ name: a.name, email: a.email }))
            );
          } catch (emailError) {
            console.error('Failed to send vendor QR code email:', emailError);
          }
        }
      }
    }

    res.json({
      success: true,
      message: 'Payment verified successfully',
      data: { booth }
    });

  } catch (error) {
    console.error('Verify booth payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Cancel bazaar application
// @route   POST /api/vendor/bazaar/:bazaarId/cancel
// @access  Protected (Vendor only)
export const cancelBazaarApplication = async (req, res) => {
  try {
    const { bazaarId } = req.params;
    const vendorId = req.user.id;

    const bazaar = await Bazaar.findById(bazaarId);
    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    // Find vendor's application
    const application = bazaar.vendorApplications.find(
      app => app.vendor.toString() === vendorId && app.status !== 'cancelled'
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found or already cancelled'
      });
    }

    // Check if payment was made
    if (application.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel application after payment. Please contact support for refund.'
      });
    }

    application.status = 'cancelled';
    application.cancelledAt = new Date();
    await bazaar.save();

    res.json({
      success: true,
      message: 'Application cancelled successfully'
    });

  } catch (error) {
    console.error('Cancel bazaar application error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Cancel platform booth application
// @route   POST /api/vendor/booth/:boothId/cancel
// @access  Protected (Vendor only)
export const cancelBoothApplication = async (req, res) => {
  try {
    const { boothId } = req.params;
    const vendorId = req.user.id;

    const booth = await PlatformBoothApplication.findById(boothId);
    if (!booth) {
      return res.status(404).json({
        success: false,
        message: 'Booth application not found'
      });
    }

    // Verify ownership
    if (booth.vendor.toString() !== vendorId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    if (booth.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Application already cancelled'
      });
    }

    // Check if payment was made
    if (booth.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel application after payment. Please contact support for refund.'
      });
    }

    booth.status = 'cancelled';
    booth.cancelledAt = new Date();
    await booth.save();

    res.json({
      success: true,
      message: 'Application cancelled successfully'
    });

  } catch (error) {
    console.error('Cancel booth application error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Export fee calculation functions for use in other controllers
export { calculateBazaarFee, calculateBoothFee };

