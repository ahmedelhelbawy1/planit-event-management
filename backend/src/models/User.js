import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    minlength: 3,
    maxlength: 30,
    index: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  userType: {
    type: String,
    required: true,
    enum: ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Vendor', 'Admin', 'EventsOffice', 'Pending']
  },
  
  // Common fields for GUC users (Student, Staff, TeacherAssistant, Professor, Pending)
  firstName: {
    type: String,
    required: function() {
      return ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Pending'].includes(this.userType);
    },
    trim: true
  },
  lastName: {
    type: String,
    required: function() {
      return ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Pending'].includes(this.userType);
    },
    trim: true
  },
  gucId: {
    type: String,
    required: function() {
      return ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Pending'].includes(this.userType);
    },
    trim: true
  },
  
  // Field for vendors
  companyName: {
    type: String,
    required: function() {
      return this.userType === 'Vendor';
    },
    trim: true
  },
  
  // Vendor verification documents
  taxCard: {
    data: Buffer,
    contentType: String,
    filename: String,
    uploadedAt: Date
  },
  logo: {
    data: Buffer,
    contentType: String,
    filename: String,
    uploadedAt: Date
  },
  documentsVerified: {
    type: Boolean,
    default: false
  },
  
  // Wallet for payments (for Students, Staff, TAs, Professors)
  wallet: {
    balance: {
      type: Number,
      default: 0,
      min: 0
    },
    transactions: [{
      type: {
        type: String,
        enum: ['deposit', 'payment', 'refund'],
        required: true
      },
      amount: {
        type: Number,
        required: true
      },
      description: {
        type: String,
        required: true
      },
      eventId: {
        type: mongoose.Schema.Types.ObjectId
      },
      eventType: {
        type: String,
        enum: ['workshop', 'trip']
      },
      createdAt: {
        type: Date,
        default: Date.now
      }
    }]
  },
  
  // Account status
  isActive: {
    type: Boolean,
    default: function() {
      // Vendors are active by default, GUC users need admin approval
      return this.userType === 'Vendor';
    }
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  isApprovedByAdmin: {
    type: Boolean,
    default: function() {
      // Vendors are auto-approved, GUC users need admin approval
      return this.userType === 'Vendor';
    }
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  blockedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  blockedAt: {
    type: Date
  },
  blockReason: {
    type: String,
    trim: true,
    maxlength: 500
  },
  emailVerificationToken: {
    type: String,
    default: null
  },
  emailVerificationExpires: {
    type: Date,
    default: null
  },
  
  // Favorites - for Students, Staff, TAs, Professors
  favorites: [{
    eventType: {
      type: String,
      required: true,
      enum: ['bazaar', 'trip', 'workshop', 'conference']
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    eventModel: {
      type: String,
      required: true,
      enum: ['Bazaar', 'Trip', 'Workshop', 'Conference']
    },
    savedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for better query performance
userSchema.index({ userType: 1 });
userSchema.index({ gucId: 1 });

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) return next();
  
  try {
    // Hash password with cost of 12
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Pre-save middleware to update updatedAt
userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Instance method to check password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Instance method to get public profile (without sensitive data)
userSchema.methods.getPublicProfile = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.emailVerificationToken;
  return userObject;
};

// Instance method to generate email verification token
userSchema.methods.generateEmailVerificationToken = function() {
  const token = crypto.randomBytes(32).toString('hex');
  this.emailVerificationToken = token;
  this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  return token;
};

// Instance method to check if user can login
userSchema.methods.canLogin = function() {
  return this.isActive && this.isApprovedByAdmin && this.isVerified && !this.isBlocked;
};

// Instance method to get login status message
userSchema.methods.getLoginStatusMessage = function() {
  if (this.isBlocked) {
    return `Account is blocked. ${this.blockReason ? 'Reason: ' + this.blockReason : 'Please contact support.'}`;
  }
  if (!this.isActive) {
    return 'Account is inactive. Please contact support.';
  }
  if (!this.isApprovedByAdmin) {
    return 'Account is pending admin approval.';
  }
  if (!this.isVerified) {
    return 'Please verify your email address to login.';
  }
  return 'Account is ready for login.';
};

// Static method to validate GUC email
userSchema.statics.isValidGUCEmail = function(email) {
  return email.endsWith('@guc.edu.eg') || email.endsWith('@student.guc.edu.eg');
};

// Static method to validate vendor email (not GUC email)
userSchema.statics.isValidVendorEmail = function(email) {
  return !email.endsWith('@guc.edu.eg') && !email.endsWith('@student.guc.edu.eg');
};

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  if (this.firstName && this.lastName) {
    return `${this.firstName} ${this.lastName}`;
  }
  return null;
});

// Ensure virtual fields are serialized
userSchema.set('toJSON', { virtuals: true });

const User = mongoose.model('User', userSchema);

export default User;
