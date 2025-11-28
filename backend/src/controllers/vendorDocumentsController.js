import User from '../models/User.js';
import multer from 'multer';

// Configure multer for memory storage
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  // Accept images and PDFs
  if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only image files and PDFs are allowed'), false);
  }
};

export const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Upload vendor documents (tax card and logo)
export const uploadDocuments = async (req, res) => {
  try {
    const userId = req.user._id;

    // Check if user is a vendor
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.userType !== 'Vendor') {
      return res.status(403).json({
        success: false,
        message: 'Only vendors can upload documents'
      });
    }

    // Check if files were uploaded
    if (!req.files || Object.keys(req.files).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files were uploaded'
      });
    }

    // Process tax card if uploaded
    if (req.files.taxCard && req.files.taxCard[0]) {
      const taxCardFile = req.files.taxCard[0];
      user.taxCard = {
        data: taxCardFile.buffer,
        contentType: taxCardFile.mimetype,
        filename: taxCardFile.originalname,
        uploadedAt: new Date()
      };
    }

    // Process logo if uploaded
    if (req.files.logo && req.files.logo[0]) {
      const logoFile = req.files.logo[0];
      user.logo = {
        data: logoFile.buffer,
        contentType: logoFile.mimetype,
        filename: logoFile.originalname,
        uploadedAt: new Date()
      };
    }

    // Check if both documents are now uploaded
    if (user.taxCard && user.taxCard.data && user.logo && user.logo.data) {
      user.documentsVerified = true;
      user.isVerified = true; // Mark vendor as verified
    }

    await user.save();

    // Return response without binary data
    const responseData = {
      documentsVerified: user.documentsVerified,
      isVerified: user.isVerified,
      taxCardUploaded: !!(user.taxCard && user.taxCard.data),
      logoUploaded: !!(user.logo && user.logo.data),
      taxCardFilename: user.taxCard?.filename,
      logoFilename: user.logo?.filename,
      taxCardUploadedAt: user.taxCard?.uploadedAt,
      logoUploadedAt: user.logo?.uploadedAt
    };

    res.json({
      success: true,
      message: user.documentsVerified 
        ? 'Documents uploaded successfully. Your account is now verified!' 
        : 'Documents uploaded successfully. Please upload both tax card and logo to complete verification.',
      data: responseData
    });

  } catch (error) {
    console.error('Upload documents error:', error);
    
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'File size too large. Maximum size is 5MB per file.'
        });
      }
    }
    
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error during document upload'
    });
  }
};

// Get vendor documents status
export const getDocumentsStatus = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.userType !== 'Vendor') {
      return res.status(403).json({
        success: false,
        message: 'Only vendors can access this endpoint'
      });
    }

    const statusData = {
      documentsVerified: user.documentsVerified,
      isVerified: user.isVerified,
      taxCardUploaded: !!(user.taxCard && user.taxCard.data),
      logoUploaded: !!(user.logo && user.logo.data),
      taxCardFilename: user.taxCard?.filename,
      logoFilename: user.logo?.filename,
      taxCardUploadedAt: user.taxCard?.uploadedAt,
      logoUploadedAt: user.logo?.uploadedAt
    };

    res.json({
      success: true,
      data: statusData
    });

  } catch (error) {
    console.error('Get documents status error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get vendor document (retrieve specific document)
export const getDocument = async (req, res) => {
  try {
    const userId = req.user._id;
    const { documentType } = req.params; // 'taxCard' or 'logo'

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.userType !== 'Vendor') {
      return res.status(403).json({
        success: false,
        message: 'Only vendors can access documents'
      });
    }

    let document;
    if (documentType === 'taxCard') {
      document = user.taxCard;
    } else if (documentType === 'logo') {
      document = user.logo;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid document type'
      });
    }

    if (!document || !document.data) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }

    // Set appropriate content type and send the file
    res.set('Content-Type', document.contentType);
    res.set('Content-Disposition', `inline; filename="${document.filename}"`);
    res.send(document.data);

  } catch (error) {
    console.error('Get document error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};


