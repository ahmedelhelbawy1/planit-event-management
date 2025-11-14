import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto'; // <-- NEW: Required for token generation

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  userType: {
    type: String,
    required: true,
    enum: ['student', 'staff', 'ta', 'professor', 'vendor', 'admin', 'events_office'] // Added admin/events_office
  },
  firstName: {
    type: String,
    trim: true
  },
  lastName: {
    type: String,
    trim: true
  },
  studentId: {
    type: String,
    trim: true
  },
  companyName: {
    type: String,
    trim: true
  },
  verified: {
    type: Boolean,
    default: false
  },
  roleApproved: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['active', 'blocked'],
    default: 'active'
  },
  // NEW: Fields for Email Verification
  verificationToken: String, 
  verificationTokenExpires: Date, 
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving (NFR3)
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Method to compare password for Login
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// NEW: Method to generate the verification token
userSchema.methods.getVerificationToken = function () {
    const verificationToken = crypto.randomBytes(20).toString('hex');

    // Hash the token and set to verificationToken field
    this.verificationToken = crypto
        .createHash('sha256')
        .update(verificationToken)
        .digest('hex');

    // Set expiration
    this.verificationTokenExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    // Return the *un-hashed* token
    return verificationToken;
};


const User = mongoose.model('User', userSchema);

export default User;