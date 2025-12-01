import LoyaltyProgram from '../models/LoyaltyProgram.js';
import User from '../models/User.js';
import Joi from 'joi';
import { notifyAllGUCUsers } from './notificationController.js';

// Validation schema
const loyaltyApplicationSchema = Joi.object({
  discountRate: Joi.number().min(1).max(100).required(),
  promoCode: Joi.string().trim().uppercase().max(50).required(),
  termsAndConditions: Joi.string().trim().max(2000).required()
});

// @desc    Apply to GUC Loyalty Program (Vendor)
// @route   POST /api/loyalty-program/apply
// @access  Protected (Vendor only)
export const applyToLoyaltyProgram = async (req, res) => {
  try {
    const vendorId = req.user.id;

    // Check if vendor already has an active application
    const existingApplication = await LoyaltyProgram.findOne({
      vendor: vendorId
    });

    if (existingApplication && existingApplication.status === 'active') {
      return res.status(400).json({
        success: false,
        message: 'You are already part of the loyalty program'
      });
    }

    // Validate input
    const { error, value } = loyaltyApplicationSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    // Get vendor details for notification
    const vendor = await User.findById(vendorId);

    let application;

    if (existingApplication) {
      // Update existing cancelled application
      existingApplication.discountRate = value.discountRate;
      existingApplication.promoCode = value.promoCode;
      existingApplication.termsAndConditions = value.termsAndConditions;
      existingApplication.status = 'active';
      existingApplication.activatedAt = new Date();
      existingApplication.appliedAt = new Date();
      existingApplication.cancelledAt = null;
      
      await existingApplication.save();
      application = existingApplication;
    } else {
      // Create new application - automatically active
      application = await LoyaltyProgram.create({
        vendor: vendorId,
        discountRate: value.discountRate,
        promoCode: value.promoCode,
        termsAndConditions: value.termsAndConditions,
        status: 'active',
        activatedAt: new Date()
      });
    }

    // Notify all GUC users about new/returning loyalty partner
    // Note: No relatedEvent data since loyalty partners aren't events
    await notifyAllGUCUsers(
      'loyalty_partner',
      '🎁 New Loyalty Partner!',
      `${vendor.companyName} has joined the GUC Loyalty Program! Get ${application.discountRate}% off with code: ${application.promoCode}`,
      {} // Empty object - loyalty partners don't use relatedEvent field
    );

    res.status(201).json({
      success: true,
      message: 'Successfully joined the GUC Loyalty Program!',
      data: { application }
    });

  } catch (error) {
    console.error('Apply to loyalty program error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get my loyalty program status (Vendor)
// @route   GET /api/loyalty-program/my-status
// @access  Protected (Vendor only)
export const getMyLoyaltyStatus = async (req, res) => {
  try {
    const vendorId = req.user.id;

    const application = await LoyaltyProgram.findOne({ vendor: vendorId })
      .sort({ createdAt: -1 }); // Get most recent

    if (!application) {
      return res.json({
        success: true,
        data: { status: 'none', application: null }
      });
    }

    res.json({
      success: true,
      data: { 
        status: application.status,
        application 
      }
    });

  } catch (error) {
    console.error('Get loyalty status error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Cancel loyalty program participation (Vendor)
// @route   POST /api/loyalty-program/cancel
// @access  Protected (Vendor only)
export const cancelLoyaltyProgram = async (req, res) => {
  try {
    const vendorId = req.user.id;

    const application = await LoyaltyProgram.findOne({
      vendor: vendorId,
      status: 'active'
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'No active participation found'
      });
    }

    application.status = 'cancelled';
    application.cancelledAt = new Date();
    await application.save();

    res.json({
      success: true,
      message: 'Loyalty program participation cancelled successfully'
    });

  } catch (error) {
    console.error('Cancel loyalty program error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get all active loyalty partners (All Users)
// @route   GET /api/loyalty-program/partners
// @access  Protected
export const getLoyaltyPartners = async (req, res) => {
  try {
    const partners = await LoyaltyProgram.find({ status: 'active' })
      .populate('vendor', 'companyName email')
      .sort({ activatedAt: -1 });

    res.json({
      success: true,
      data: { partners }
    });

  } catch (error) {
    console.error('Get loyalty partners error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get all loyalty applications (Admin/Events Office)
// @route   GET /api/loyalty-program/applications
// @access  Protected (Admin/Events Office)
export const getAllLoyaltyApplications = async (req, res) => {
  try {
    const { status } = req.query;
    
    const query = {};
    if (status && ['pending', 'active', 'cancelled', 'rejected'].includes(status)) {
      query.status = status;
    }

    const applications = await LoyaltyProgram.find(query)
      .populate('vendor', 'companyName email')
      .populate('reviewedBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { applications }
    });

  } catch (error) {
    console.error('Get loyalty applications error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Approve loyalty program application (Admin/Events Office)
// @route   PUT /api/loyalty-program/:id/approve
// @access  Protected (Admin/Events Office)
export const approveLoyaltyApplication = async (req, res) => {
  try {
    const { id } = req.params;

    const application = await LoyaltyProgram.findById(id).populate('vendor', 'companyName');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending applications can be approved'
      });
    }

    application.status = 'active';
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();
    application.activatedAt = new Date();
    await application.save();

    // Notify all GUC users about new loyalty partner
    // Note: No relatedEvent data since loyalty partners aren't events
    await notifyAllGUCUsers(
      'loyalty_partner',
      '🎁 New Loyalty Partner!',
      `${application.vendor.companyName} has joined the GUC Loyalty Program! Get ${application.discountRate}% off with code: ${application.promoCode}`,
      {} // Empty object - loyalty partners don't use relatedEvent field
    );

    res.json({
      success: true,
      message: 'Application approved and partner activated',
      data: { application }
    });

  } catch (error) {
    console.error('Approve loyalty application error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Reject loyalty program application (Admin/Events Office)
// @route   PUT /api/loyalty-program/:id/reject
// @access  Protected (Admin/Events Office)
export const rejectLoyaltyApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason || !rejectionReason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required'
      });
    }

    const application = await LoyaltyProgram.findById(id);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending applications can be rejected'
      });
    }

    application.status = 'rejected';
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();
    application.rejectionReason = rejectionReason;
    await application.save();

    res.json({
      success: true,
      message: 'Application rejected',
      data: { application }
    });

  } catch (error) {
    console.error('Reject loyalty application error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

