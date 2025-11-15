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
  emailVerificationToken: {
    type: String,
    default: null
  },
  emailVerificationExpires: {
    type: Date,
    default: null
  },
<<<<<<< HEAD
=======
  // Vendor verification files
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
  // Favorites: allow users to save events they like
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
>>>>>>> da1c0ed70881e2e47d9c11ab6271ab037e88d18c
  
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
  return this.isActive && this.isApprovedByAdmin && this.isVerified;
};

// Instance method to get login status message
userSchema.methods.getLoginStatusMessage = function() {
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
