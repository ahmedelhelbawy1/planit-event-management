import User from '../models/User.js';
import Joi from 'joi';
import { sendVerificationEmail } from '../services/emailService.js';
import { generateToken } from '../middleware/auth.js';

// Validation schemas
const gucUserSignupSchema = Joi.object({
  username: Joi.string().min(3).max(30).required().messages({
    'string.min': 'Username must be at least 3 characters long',
    'string.max': 'Username must not exceed 30 characters'
  }),
  email: Joi.string().email().required(),
  // Temporarily commented out - allow any email format
  // .custom((value, helpers) => {
  //   if (!value.endsWith('@guc.edu.eg') && !value.endsWith('@student.guc.edu.eg')) {
  //     return helpers.error('any.invalid');
  //   }
  //   return value;
  // }).messages({
  //   'any.invalid': 'Email must be a valid GUC email (@guc.edu.eg or @student.guc.edu.eg)'
  // }),
  password: Joi.string().min(6).required().messages({
    'string.min': 'Password must be at least 6 characters long'
  }),
  firstName: Joi.string().min(2).max(50).required().messages({
    'string.min': 'First name must be at least 2 characters long',
    'string.max': 'First name must not exceed 50 characters'
  }),
  lastName: Joi.string().min(2).max(50).required().messages({
    'string.min': 'Last name must be at least 2 characters long',
    'string.max': 'Last name must not exceed 50 characters'
  }),
  gucId: Joi.string().min(3).max(20).required().messages({
    'string.min': 'GUC ID must be at least 3 characters long',
    'string.max': 'GUC ID must not exceed 20 characters'
  })
});

const vendorSignupSchema = Joi.object({
  username: Joi.string().min(3).max(30).required().messages({
    'string.min': 'Username must be at least 3 characters long',
    'string.max': 'Username must not exceed 30 characters'
  }),
  email: Joi.string().email().required(),
  // Temporarily commented out - allow any email format
  // .custom((value, helpers) => {
  //   if (value.endsWith('@guc.edu.eg') || value.endsWith('@student.guc.edu.eg')) {
  //     return helpers.error('any.invalid');
  //   }
  //   return value;
  // }).messages({
  //   'any.invalid': 'Vendor email cannot be a GUC email'
  // }),
  password: Joi.string().min(6).required().messages({
    'string.min': 'Password must be at least 6 characters long'
  }),
  companyName: Joi.string().min(2).max(100).required().messages({
    'string.min': 'Company name must be at least 2 characters long',
    'string.max': 'Company name must not exceed 100 characters'
  })
});

// GUC User Signup (Admin assigns role)
export const signupGUCUser = async (req, res) => {
  try {
    // Validate request body
    const { error, value } = gucUserSignupSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const { username, email, password, firstName, lastName, gucId } = value;

    // Check if user already exists
    const existingUser = await User.findOne({ 
      $or: [
        { username: username.toLowerCase() },
        { email: email.toLowerCase() },
        { gucId: gucId }
      ]
    });

    if (existingUser) {
      if (existingUser.username === username.toLowerCase()) {
        return res.status(409).json({
          success: false,
          message: 'Username already taken'
        });
      } else if (existingUser.email === email.toLowerCase()) {
        return res.status(409).json({
          success: false,
          message: 'User with this email already exists'
        });
      } else {
        return res.status(409).json({
          success: false,
          message: 'User with this GUC ID already exists'
        });
      }
    }

    // Create new user with pending role assignment
    const user = new User({
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      password,
      firstName,
      lastName,
      gucId,
      userType: 'Pending', // Admin will assign the correct role
      isActive: false, // Not active until admin approves
      isApprovedByAdmin: false,
      isVerified: false
    });

    // Generate email verification token
    const verificationToken = user.generateEmailVerificationToken();
    await user.save();

    // Send verification email immediately after signup
    try {
      console.log('📧 Sending verification email to new user:', user.email);
      const emailResult = await sendVerificationEmail(user, verificationToken);
      if (emailResult.success) {
        console.log('✅ Verification email sent successfully to:', user.email);
      } else {
        console.error('❌ Failed to send verification email:', emailResult.error);
        // Continue with signup even if email fails
      }
    } catch (emailError) {
      console.error('❌ Exception sending verification email:', emailError);
      // Continue with signup even if email fails
    }

    // Return user data without password
    const userResponse = user.getPublicProfile();

    res.status(201).json({
      success: true,
      message: 'Registration successful! Please check your email to verify your account. Your account is also pending admin approval and role assignment.',
      data: {
        user: userResponse
      }
    });

  } catch (error) {
    console.error('GUC User signup error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during signup'
    });
  }
};

// Vendor Signup
export const signupVendor = async (req, res) => {
  try {
    // Validate request body
    const { error, value } = vendorSignupSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const { username, email, password, companyName } = value;

    // Check if vendor already exists
    const existingVendor = await User.findOne({ 
      $or: [
        { username: username.toLowerCase() },
        { email: email.toLowerCase() }
      ]
    });

    if (existingVendor) {
      if (existingVendor.username === username.toLowerCase()) {
        return res.status(409).json({
          success: false,
          message: 'Username already taken'
        });
      } else {
        return res.status(409).json({
          success: false,
          message: 'Vendor with this email already exists'
        });
      }
    }

    // Create new vendor (active but not verified until documents uploaded)
    const vendor = new User({
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      password,
      companyName,
      userType: 'Vendor',
      isActive: true, // Vendors are active immediately
      isApprovedByAdmin: true, // Vendors don't need admin approval
      isVerified: false, // Vendors need to verify email and upload documents
      documentsVerified: false // Documents not uploaded yet
    });

    // Generate email verification token
    const verificationToken = vendor.generateEmailVerificationToken();
    await vendor.save();

    // Send verification email immediately after signup
    try {
      console.log('📧 Sending verification email to new vendor:', vendor.email);
      const emailResult = await sendVerificationEmail(vendor, verificationToken);
      if (emailResult.success) {
        console.log('✅ Verification email sent successfully to:', vendor.email);
      } else {
        console.error('❌ Failed to send verification email:', emailResult.error);
        // Continue with signup even if email fails
      }
    } catch (emailError) {
      console.error('❌ Exception sending verification email:', emailError);
      // Continue with signup even if email fails
    }

    // Return vendor data without password
    const vendorResponse = vendor.getPublicProfile();

    res.status(201).json({
      success: true,
      message: 'Vendor account created successfully! Please check your email to verify your account, then upload your tax card and company logo to complete verification.',
      data: {
        user: vendorResponse
      }
    });

  } catch (error) {
    console.error('Vendor signup error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during signup'
    });
  }
};

// Get all user types (for frontend dropdown)
export const getUserTypes = (req, res) => {
  const userTypes = [
    { value: 'Student', label: 'Student' },
    { value: 'Staff', label: 'Staff' },
    { value: 'TeacherAssistant', label: 'Teaching Assistant' },
    { value: 'Professor', label: 'Professor' },
    { value: 'Vendor', label: 'Vendor' }
  ];

  res.json({
    success: true,
    data: {
      userTypes
    }
  });
};

// Get user profile (for authenticated users)
export const getUserProfile = async (req, res) => {
  try {
    const userId = req.params.userId;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const userResponse = user.getPublicProfile();

    res.json({
      success: true,
      data: {
        user: userResponse
      }
    });

  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get all users (for admin)
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({})
      .select('-password') // Exclude password field
      .sort({ createdAt: -1 }); // Sort by newest first

    const usersWithFullName = users.map(user => {
      const userObj = user.toObject();
      if (userObj.firstName && userObj.lastName) {
        userObj.fullName = `${userObj.firstName} ${userObj.lastName}`;
      }
      return userObj;
    });

    res.json({
      success: true,
      data: {
        users: usersWithFullName,
        total: usersWithFullName.length
      }
    });

  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Login validation schema
const loginSchema = Joi.object({
  usernameOrEmail: Joi.string().required().messages({
    'any.required': 'Username or email is required'
  }),
  username: Joi.string().optional(), // Allow old field name for backward compatibility
  password: Joi.string().required().messages({
    'any.required': 'Password is required'
  })
}).custom((value, helpers) => {
  // If username is provided instead of usernameOrEmail, use it
  if (value.username && !value.usernameOrEmail) {
    value.usernameOrEmail = value.username;
  }
  return value;
});

// User login
export const login = async (req, res) => {
  try {
    console.log('Login request body:', req.body); // Debug log
    // Validate request body
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      console.log('Validation error:', error.details); // Debug log
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const { usernameOrEmail, password } = value;

    // Find user by username or email
    const user = await User.findOne({ 
      $or: [
        { username: usernameOrEmail.toLowerCase() },
        { email: usernameOrEmail.toLowerCase() }
      ]
    });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username/email or password'
      });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username/email or password'
      });
    }

    // Check if user can login
    // if (!user.canLogin()) {
    //   return res.status(403).json({
    //     success: false,
    //     message: user.getLoginStatusMessage()
    //   });
    // }

    // Generate JWT token
    const token = generateToken(user._id);

    // Return user data and token
    const userResponse = user.getPublicProfile();

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: userResponse,
        token
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during login'
    });
  }
};

// Admin approve user
export const approveUser = async (req, res) => {
  try {
    console.log('🔧 Admin approval request received');
    const { userId } = req.params;
    const { userType } = req.body;
    console.log('   User ID:', userId);
    console.log('   New User Type:', userType);

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    console.log('📋 User found:', {
      username: user.username,
      email: user.email,
      currentType: user.userType,
      isActive: user.isActive,
      isApprovedByAdmin: user.isApprovedByAdmin,
      isVerified: user.isVerified
    });

    // Update user status
    user.isApprovedByAdmin = true;
    user.isActive = true;
    if (userType && ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Admin', 'EventsOffice'].includes(userType)) {
      user.userType = userType;
    }
    
    console.log('🔄 Updating user status...');

    // Generate verification token and send email
    const verificationToken = user.generateEmailVerificationToken();
    console.log('🔑 Generated verification token:', verificationToken);
    console.log('⏰ Token expires at:', new Date(user.emailVerificationExpires));
    console.log('⏰ Current time:', new Date());
    await user.save();

    // Send verification email
    try {
      console.log('📧 Attempting to send verification email to:', user.email);
      console.log('📧 Email configuration check:');
      console.log('   EMAIL_USER:', process.env.EMAIL_USER ? 'Set' : 'Not set (using default)');
      console.log('   EMAIL_PASS:', process.env.EMAIL_PASS ? 'Set' : 'Not set (using default)');
      console.log('   FRONTEND_URL:', process.env.FRONTEND_URL || 'http://localhost:3000');
      
      const emailResult = await sendVerificationEmail(user, verificationToken);
      if (emailResult.success) {
        console.log('✅ Verification email sent successfully!');
        console.log('   Message ID:', emailResult.messageId);
        console.log('   Recipient:', user.email);
      } else {
        console.error('❌ Email sending failed!');
        console.error('   Error:', emailResult.error);
        if (emailResult.details) {
          console.error('   Details:', emailResult.details);
        }
        console.error('\n💡 Troubleshooting tips:');
        console.error('   1. Check if EMAIL_USER and EMAIL_PASS are set correctly in .env');
        console.error('   2. For Gmail, make sure you\'re using an App Password (not your regular password)');
        console.error('   3. Enable "Less secure app access" or use OAuth2 for Gmail');
        console.error('   4. Check if your email provider is blocking the connection');
      }
    } catch (emailError) {
      console.error('❌ Failed to send verification email (exception):', emailError);
      console.error('   Stack:', emailError.stack);
      // Don't fail the approval if email fails
    }

    const userResponse = user.getPublicProfile();

    res.json({
      success: true,
      message: 'User approved successfully',
      data: {
        user: userResponse
      }
    });

  } catch (error) {
    console.error('Approve user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Admin reject user
export const rejectUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Delete the user
    await User.findByIdAndDelete(userId);

    res.json({
      success: true,
      message: 'User rejected and deleted successfully'
    });

  } catch (error) {
    console.error('Reject user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Admin delete user
export const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent admin from deleting themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account'
      });
    }

    await User.findByIdAndDelete(userId);

    res.json({
      success: true,
      message: 'User deleted successfully'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Admin create user (Admin/EventsOffice)
const adminCreateUserSchema = Joi.object({
  username: Joi.string().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  userType: Joi.string().valid('Admin', 'EventsOffice').required()
});

export const createAdminUser = async (req, res) => {
  try {
    // Validate request body
    const { error, value } = adminCreateUserSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const { username, email, password, userType } = value;

    // Check if user already exists
    const existingUser = await User.findOne({ 
      $or: [
        { username: username.toLowerCase() },
        { email: email.toLowerCase() }
      ]
    });

    if (existingUser) {
      if (existingUser.username === username.toLowerCase()) {
        return res.status(409).json({
          success: false,
          message: 'Username already taken'
        });
      } else {
        return res.status(409).json({
          success: false,
          message: 'User with this email already exists'
        });
      }
    }

    // Create new admin/events office user
    const user = new User({
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      password,
      userType,
      isActive: true,
      isApprovedByAdmin: true,
      isVerified: true
    });

    await user.save();

    const userResponse = user.getPublicProfile();

    res.status(201).json({
      success: true,
      message: `${userType} account created successfully`,
      data: {
        user: userResponse
      }
    });

  } catch (error) {
    console.error('Create admin user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Email verification
export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    console.log('🔍 Email verification attempt with token:', token);
    console.log('⏰ Current time:', new Date());

    // Check for any user with this token (regardless of verification status)
    const user = await User.findOne({
      emailVerificationToken: token
    });

    if (!user) {
      console.log('❌ Token not found in database');
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification token'
      });
    }

    // Check if user is already verified (idempotent)
    if (user.isVerified) {
      console.log('✅ User already verified:', user.email);
      return res.json({
        success: true,
        message: 'Email verified successfully'
      });
    }

    // Check if token is expired
    if (user.emailVerificationExpires < Date.now()) {
      console.log('⏰ Token expired. Expires at:', new Date(user.emailVerificationExpires));
      console.log('⏰ Current time:', new Date());
      return res.status(400).json({
        success: false,
        message: 'Verification token has expired'
      });
    }
    
    console.log('✅ Token verification successful for user:', user.email);

    // Mark user as verified (keep token for idempotent requests)
    user.isVerified = true;
    await user.save();

    res.json({
      success: true,
      message: 'Email verified successfully'
    });

  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get all professor users for workshop creation
export const getProfessors = async (req, res) => {
  try {
    const professors = await User.find({ 
      userType: 'Professor',
      isActive: true,
      isApprovedByAdmin: true,
      isVerified: true
    }).select('username firstName lastName email').sort({ firstName: 1, lastName: 1 });

    res.json({
      success: true,
      data: { professors }
    });

  } catch (error) {
    console.error('Get professors error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Block user (Admin only)
export const blockUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent admin from blocking themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot block your own account'
      });
    }

    // Prevent blocking other admins
    if (user.userType === 'Admin') {
      return res.status(400).json({
        success: false,
        message: 'Cannot block admin accounts'
      });
    }

    user.isBlocked = true;
    user.blockedBy = req.user._id;
    user.blockedAt = new Date();
    user.blockReason = reason || 'Inappropriate behavior';

    await user.save();

    const userResponse = user.getPublicProfile();

    res.json({
      success: true,
      message: 'User blocked successfully',
      data: {
        user: userResponse
      }
    });

  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Unblock user (Admin only)
export const unblockUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!user.isBlocked) {
      return res.status(400).json({
        success: false,
        message: 'User is not blocked'
      });
    }

    user.isBlocked = false;
    user.blockedBy = undefined;
    user.blockedAt = undefined;
    user.blockReason = undefined;

    await user.save();

    const userResponse = user.getPublicProfile();

    res.json({
      success: true,
      message: 'User unblocked successfully',
      data: {
        user: userResponse
      }
    });

  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};
