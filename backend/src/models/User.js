// backend/src/models/User.js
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
  
  // Common fields for GUC users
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
  
  // Vendor-specific fields
  companyName: {
    type: String,
    required: function() {
      return this.userType === 'Vendor';
    },
    trim: true
  },
  
  // Account status
  isActive: {
    type: Boolean,
    default: function() {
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
      return this.userType === 'Vendor';
    }
  },
  emailVerificationToken: {
    type: String,
    default: null
  },
  emailVerificationExpires: {
    type: Date,
    default: null
  },
  taxCardUrl: {
    type: String,
    default: null
  },
  logoUrl: {
    type: String,
    default: null
  },
  isCompanyVerified: {
    type: Boolean,
    default: false
  },
  
  // Favorites
  favorites: [
    {
      eventType: {
        type: String,
        enum: ['bazaar', 'trip', 'workshop', 'conference', 'gymSession']
      },
      event: {
        type: mongoose.Schema.Types.ObjectId,
        refPath: 'favorites.eventModel'
      },
      eventModel: {
        type: String,
        enum: ['Bazaar', 'Trip', 'Workshop', 'Conference', 'GymSession']
      },
      addedAt: {
        type: Date,
        default: Date.now
      }
    }
  ],
  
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

// Indexes
userSchema.index({ userType: 1 });
userSchema.index({ gucId: 1 });

// Pre-save middleware: hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Pre-save middleware: update updatedAt
userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Instance methods
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.getPublicProfile = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.emailVerificationToken;
  return userObject;
};

userSchema.methods.generateEmailVerificationToken = function() {
  const token = crypto.randomBytes(32).toString('hex');
  this.emailVerificationToken = token;
  this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24h
  return token;
};

userSchema.methods.canLogin = function() {
  return this.isActive && this.isApprovedByAdmin && this.isVerified;
};

userSchema.methods.getLoginStatusMessage = function() {
  if (!this.isActive) return 'Account is inactive. Please contact support.';
  if (!this.isApprovedByAdmin) return 'Account is pending admin approval.';
  if (!this.isVerified) return 'Please verify your email address to login.';
  return 'Account is ready for login.';
};

// ✅ New helper to display name for emails or notifications
userSchema.methods.getDisplayName = function() {
  return this.userType === 'Vendor' ? this.companyName : `${this.firstName} ${this.lastName}`;
};

// Static methods
userSchema.statics.isValidGUCEmail = function(email) {
  return email.endsWith('@guc.edu.eg') || email.endsWith('@student.guc.edu.eg');
};

userSchema.statics.isValidVendorEmail = function(email) {
  return !email.endsWith('@guc.edu.eg') && !email.endsWith('@student.guc.edu.eg');
};

// Virtuals
userSchema.virtual('fullName').get(function() {
  if (this.firstName && this.lastName) return `${this.firstName} ${this.lastName}`;
  return null;
});

userSchema.set('toJSON', { virtuals: true });

const User = mongoose.model('User', userSchema);

export default User;
