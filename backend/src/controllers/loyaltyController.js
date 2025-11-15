import Joi from 'joi';
import LoyaltyPartner from '../models/LoyaltyPartner.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { getIO } from '../utils/socket.js';

// Validation schema: accept either vendorId (ObjectId) or vendorName (string)
const partnerSchema = Joi.object({
  vendorId: Joi.string().optional().pattern(/^[0-9a-fA-F]{24}$/),
  vendorName: Joi.string().optional().allow('', null),
  discountRate: Joi.number().min(0).max(100).required(),
  promoCode: Joi.string().allow('', null),
  terms: Joi.string().allow('', null),
  isActive: Joi.boolean().optional()
}).or('vendorId', 'vendorName');

// Roles allowed to view partners
const viewerRoles = ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'EventsOffice', 'Admin'];
// Roles allowed to manage partners
const managerRoles = ['EventsOffice', 'Admin'];

export const createPartner = async (req, res) => {
  try {
    if (!req.user || !managerRoles.includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Events Office or Admin access required.' });
    }

    const { error, value } = partnerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: 'Validation error', errors: error.details.map(d => d.message) });
    }

    let vendor = null;
    let vendorName = value.vendorName || '';
    if (value.vendorId) {
      vendor = await User.findById(value.vendorId);
      if (!vendor || vendor.userType !== 'Vendor') {
        return res.status(404).json({ success: false, message: 'Vendor not found' });
      }
      vendorName = vendor.companyName || vendor.username || vendorName;
    }

    const partner = new LoyaltyPartner({
      vendor: vendor ? vendor._id : undefined,
      vendorName: vendorName,
      discountRate: value.discountRate,
      promoCode: value.promoCode || '',
      terms: value.terms || '',
      isActive: typeof value.isActive === 'boolean' ? value.isActive : true,
      createdBy: req.user._id
    });

    await partner.save();

    res.status(201).json({ success: true, data: { partner } });
  } catch (err) {
    console.error('Create loyalty partner error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const getPartners = async (req, res) => {
  try {
    if (!req.user || !viewerRoles.includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    // Pagination and filtering
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '10', 10)));
    const skip = (page - 1) * limit;

    // Allow managers to include inactive partners via query param
    let includeInactive = false;
    if (req.query.includeInactive === 'true' && managerRoles.includes(req.user.userType)) {
      includeInactive = true;
    }

    const filter = includeInactive ? {} : { isActive: true };

    const [total, partners] = await Promise.all([
      LoyaltyPartner.countDocuments(filter),
      LoyaltyPartner.find(filter)
        .populate('vendor', 'username email companyName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    res.json({ success: true, data: { partners, meta: { total, page, limit, totalPages } } });
  } catch (err) {
    console.error('Get loyalty partners error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const updatePartner = async (req, res) => {
  try {
    if (!req.user || !managerRoles.includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Events Office or Admin access required.' });
    }

    const { id } = req.params;
    const { error, value } = partnerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: 'Validation error', errors: error.details.map(d => d.message) });
    }

    const partner = await LoyaltyPartner.findById(id);
    if (!partner) return res.status(404).json({ success: false, message: 'Partner not found' });

    if (value.vendorId) {
      const vendor = await User.findById(value.vendorId);
      if (!vendor || vendor.userType !== 'Vendor') {
        return res.status(404).json({ success: false, message: 'Vendor not found' });
      }
      partner.vendor = vendor._id;
      partner.vendorName = vendor.companyName || vendor.username;
    } else if (value.vendorName) {
      // detach vendor reference, update vendorName
      partner.vendor = undefined;
      partner.vendorName = value.vendorName;
    }

    partner.discountRate = value.discountRate;
    partner.promoCode = value.promoCode || '';
    partner.terms = value.terms || '';
    if (typeof value.isActive === 'boolean') partner.isActive = value.isActive;

    await partner.save();

    res.json({ success: true, data: { partner } });
  } catch (err) {
    console.error('Update loyalty partner error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const deletePartner = async (req, res) => {
  try {
    if (!req.user || !managerRoles.includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Events Office or Admin access required.' });
    }

    const { id } = req.params;
    const partner = await LoyaltyPartner.findById(id);
    if (!partner) return res.status(404).json({ success: false, message: 'Partner not found' });

    await LoyaltyPartner.findByIdAndDelete(id);
    res.json({ success: true, message: 'Partner deleted' });
  } catch (err) {
    console.error('Delete loyalty partner error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Vendor: apply for loyalty partnership (creates a pending LoyaltyPartner record)
export const applyForPartner = async (req, res) => {
  try {
    if (!req.user || req.user.userType !== 'Vendor') {
      return res.status(403).json({ success: false, message: 'Only vendors can apply for loyalty partnership.' });
    }

    const schema = Joi.object({
      discountRate: Joi.number().min(0).max(100).required(),
      promoCode: Joi.string().allow('', null),
      terms: Joi.string().allow('', null)
    });

    const { error, value } = schema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: 'Validation error', errors: error.details.map(d => d.message) });

    const vendor = await User.findById(req.user.id);
    const partner = new LoyaltyPartner({
      vendor: vendor._id,
      vendorName: vendor.companyName || vendor.username || '',
      discountRate: value.discountRate,
      promoCode: value.promoCode || '',
      terms: value.terms || '',
      status: 'pending',
      isActive: false,
      appliedAt: new Date(),
      createdBy: vendor._id
    });

    await partner.save();
    // Create notification for Events Office to review the new application
    try {
      const notif = await Notification.create({
        recipientRole: 'EventsOffice',
        type: 'loyalty-application',
        payload: {
          applicationId: partner._id,
          vendorId: partner.vendor,
          vendorName: partner.vendorName,
        }
      });
      try {
        const io = getIO();
        if (io) io.to('EventsOffice').emit('notification', notif);
      } catch (emitErr) {
        console.error('Failed to emit loyalty application notification:', emitErr);
      }
    } catch (notifErr) {
      console.error('Failed to create notification for loyalty application:', notifErr);
    }

    res.status(201).json({ success: true, data: { application: partner } });
  } catch (err) {
    console.error('Apply for loyalty partner error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Vendor: get my loyalty applications
export const getMyApplications = async (req, res) => {
  try {
    if (!req.user || req.user.userType !== 'Vendor') {
      return res.status(403).json({ success: false, message: 'Only vendors can access this endpoint.' });
    }

    const apps = await LoyaltyPartner.find({ vendor: req.user.id }).sort({ appliedAt: -1 });
    res.json({ success: true, data: { applications: apps } });
  } catch (err) {
    console.error('Get my loyalty applications error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// EventsOffice/Admin: list pending applications (or all if query param provided)
export const getApplications = async (req, res) => {
  try {
    if (!req.user || !managerRoles.includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Events Office or Admin access required.' });
    }

    const statusFilter = req.query.status || 'pending';
    const filter = statusFilter === 'all' ? {} : { status: statusFilter };

    const applications = await LoyaltyPartner.find(filter).populate('vendor', 'username email companyName').sort({ appliedAt: -1 });
    res.json({ success: true, data: { applications } });
  } catch (err) {
    console.error('Get loyalty applications error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// EventsOffice/Admin: accept an application
export const acceptApplication = async (req, res) => {
  try {
    if (!req.user || !managerRoles.includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Events Office or Admin access required.' });
    }

    const { id } = req.params;
    const app = await LoyaltyPartner.findById(id);
    if (!app) return res.status(404).json({ success: false, message: 'Application not found' });

    app.status = 'accepted';
    app.isActive = true;
    app.reviewedBy = req.user._id;
    app.reviewedAt = new Date();
    await app.save();

    // Notify vendor about acceptance
    try {
      const notif = await Notification.create({
        recipientUser: app.vendor,
        type: 'loyalty-application-accepted',
        payload: { applicationId: app._id }
      });
      const io = getIO();
      if (io) io.to('Vendor').emit('notification', notif);
    } catch (notifErr) {
      console.error('Failed to notify vendor about acceptance:', notifErr);
    }

    res.json({ success: true, data: { application: app } });
  } catch (err) {
    console.error('Accept loyalty application error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// EventsOffice/Admin: reject an application
export const rejectApplication = async (req, res) => {
  try {
    if (!req.user || !managerRoles.includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Events Office or Admin access required.' });
    }

    const { id } = req.params;
    const { reason } = req.body;
    const app = await LoyaltyPartner.findById(id);
    if (!app) return res.status(404).json({ success: false, message: 'Application not found' });

    app.status = 'rejected';
    app.isActive = false;
    app.rejectionReason = reason || '';
    app.reviewedBy = req.user._id;
    app.reviewedAt = new Date();
    await app.save();

    // Notify vendor about rejection
    try {
      const notif = await Notification.create({
        recipientUser: app.vendor,
        type: 'loyalty-application-rejected',
        payload: { applicationId: app._id, reason: app.rejectionReason }
      });
      const io = getIO();
      if (io) io.to('Vendor').emit('notification', notif);
    } catch (notifErr) {
      console.error('Failed to notify vendor about rejection:', notifErr);
    }

    res.json({ success: true, data: { application: app } });
  } catch (err) {
    console.error('Reject loyalty application error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
