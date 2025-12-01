import User from '../models/User.js';
import Bazaar from '../models/Bazaar.js';
import PlatformBoothApplication from '../models/PlatformBoothApplication.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// @desc    Get vendor documents list (Admin/Events Office)
// @route   GET /api/vendor-documents/:vendorId/list
// @access  Protected (Admin/Events Office)
export const getVendorDocumentsList = async (req, res) => {
  try {
    const { vendorId } = req.params;

    const vendor = await User.findById(vendorId);
    if (!vendor || vendor.userType !== 'Vendor') {
      return res.status(404).json({
        success: false,
        message: 'Vendor not found'
      });
    }

    res.json({
      success: true,
      data: {
        companyName: vendor.companyName,
        email: vendor.email,
        taxCard: vendor.taxCard ? {
          filename: vendor.taxCard.filename,
          uploaded: true
        } : { uploaded: false },
        logo: vendor.logo ? {
          filename: vendor.logo.filename,
          uploaded: true
        } : { uploaded: false },
        documentsVerified: vendor.documentsVerified
      }
    });

  } catch (error) {
    console.error('Get vendor documents list error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Download vendor document (Admin/Events Office)
// @route   GET /api/vendor-documents/:vendorId/download/:documentType
// @access  Protected (Admin/Events Office)
export const downloadVendorDocument = async (req, res) => {
  try {
    const { vendorId, documentType } = req.params;

    const vendor = await User.findById(vendorId);
    if (!vendor || vendor.userType !== 'Vendor') {
      return res.status(404).json({
        success: false,
        message: 'Vendor not found'
      });
    }

    let document;
    if (documentType === 'taxCard') {
      document = vendor.taxCard;
    } else if (documentType === 'logo') {
      document = vendor.logo;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid document type. Use "taxCard" or "logo"'
      });
    }

    if (!document || !document.data) {
      return res.status(404).json({
        success: false,
        message: `${documentType} document not found`
      });
    }

    // Set appropriate content type and send the file
    res.set('Content-Type', document.contentType);
    res.set('Content-Disposition', `attachment; filename="${document.filename}"`);
    res.send(document.data);

  } catch (error) {
    console.error('Download vendor document error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get attendee ID documents for a bazaar application (Admin/Events Office)
// @route   GET /api/vendor-documents/bazaar/:bazaarId/vendor/:vendorId/attendee-ids
// @access  Protected (Admin/Events Office)
export const getBazaarAttendeeIds = async (req, res) => {
  try {
    const { bazaarId, vendorId } = req.params;

    const bazaar = await Bazaar.findById(bazaarId).populate('vendorApplications.vendor', 'companyName email');
    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    const application = bazaar.vendorApplications.find(
      app => app.vendor._id.toString() === vendorId
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Vendor application not found'
      });
    }

    const attendeesWithIds = application.attendees.map((attendee, index) => ({
      index,
      name: attendee.name,
      email: attendee.email,
      phone: attendee.phone,
      idDocument: attendee.idDocument,
      idUploaded: !!attendee.idDocument
    }));

    res.json({
      success: true,
      data: {
        bazaarName: bazaar.name,
        vendorName: application.vendor.companyName,
        attendees: attendeesWithIds
      }
    });

  } catch (error) {
    console.error('Get bazaar attendee IDs error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Download attendee ID document for bazaar (Admin/Events Office)
// @route   GET /api/vendor-documents/bazaar/:bazaarId/vendor/:vendorId/attendee/:attendeeIndex/download
// @access  Protected (Admin/Events Office)
export const downloadBazaarAttendeeId = async (req, res) => {
  try {
    const { bazaarId, vendorId, attendeeIndex } = req.params;

    const bazaar = await Bazaar.findById(bazaarId);
    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    const application = bazaar.vendorApplications.find(
      app => app.vendor.toString() === vendorId
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Vendor application not found'
      });
    }

    const idx = parseInt(attendeeIndex);
    if (idx < 0 || idx >= application.attendees.length) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attendee index'
      });
    }

    const attendee = application.attendees[idx];
    if (!attendee.idDocument) {
      return res.status(404).json({
        success: false,
        message: 'ID document not uploaded for this attendee'
      });
    }

    const filePath = path.join(__dirname, '../../uploads/attendee-ids', attendee.idDocument);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'ID document file not found on server'
      });
    }

    res.download(filePath, attendee.idDocument);

  } catch (error) {
    console.error('Download bazaar attendee ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get attendee ID documents for a booth application (Admin/Events Office)
// @route   GET /api/vendor-documents/booth/:boothId/attendee-ids
// @access  Protected (Admin/Events Office)
export const getBoothAttendeeIds = async (req, res) => {
  try {
    const { boothId } = req.params;

    const booth = await PlatformBoothApplication.findById(boothId).populate('vendor', 'companyName email');
    if (!booth) {
      return res.status(404).json({
        success: false,
        message: 'Booth application not found'
      });
    }

    const attendeesWithIds = booth.attendees.map((attendee, index) => ({
      index,
      name: attendee.name,
      email: attendee.email,
      phone: attendee.phone,
      idDocument: attendee.idDocument,
      idUploaded: !!attendee.idDocument
    }));

    res.json({
      success: true,
      data: {
        boothLocation: booth.boothLocation,
        vendorName: booth.vendor.companyName,
        attendees: attendeesWithIds
      }
    });

  } catch (error) {
    console.error('Get booth attendee IDs error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Download attendee ID document for booth (Admin/Events Office)
// @route   GET /api/vendor-documents/booth/:boothId/attendee/:attendeeIndex/download
// @access  Protected (Admin/Events Office)
export const downloadBoothAttendeeId = async (req, res) => {
  try {
    const { boothId, attendeeIndex } = req.params;

    const booth = await PlatformBoothApplication.findById(boothId);
    if (!booth) {
      return res.status(404).json({
        success: false,
        message: 'Booth application not found'
      });
    }

    const idx = parseInt(attendeeIndex);
    if (idx < 0 || idx >= booth.attendees.length) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attendee index'
      });
    }

    const attendee = booth.attendees[idx];
    if (!attendee.idDocument) {
      return res.status(404).json({
        success: false,
        message: 'ID document not uploaded for this attendee'
      });
    }

    const filePath = path.join(__dirname, '../../uploads/attendee-ids', attendee.idDocument);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'ID document file not found on server'
      });
    }

    res.download(filePath, attendee.idDocument);

  } catch (error) {
    console.error('Download booth attendee ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

