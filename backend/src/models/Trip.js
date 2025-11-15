import mongoose from 'mongoose';

const tripSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  location: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  startDateTime: {
    type: Date,
    required: true
  },
  endDateTime: {
    type: Date,
    required: true
  },
  shortDescription: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  capacity: {
    type: Number,
    required: true,
    min: 1
  },
  registrationDeadline: {
    type: Date,
    required: true
  },
  registrations: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    studentStaffId: {
      type: String,
      required: true,
      trim: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    registeredAt: {
      type: Date,
      default: Date.now
    }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  // Access control for event registration
  accessControl: {
    allowedUserTypes: [{
      type: String,
      enum: ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Vendor']
    }],
    isRestricted: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Index for efficient queries
tripSchema.index({ startDateTime: 1 });
tripSchema.index({ createdBy: 1 });
tripSchema.index({ isActive: 1 });

// Virtual for duration
tripSchema.virtual('duration').get(function() {
  if (this.startDateTime && this.endDateTime) {
    const diff = this.endDateTime - this.startDateTime;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    return `${days}d ${hours}h`;
  }
  return null;
});

// Method to check if registration is open
tripSchema.methods.isRegistrationOpen = function() {
  return new Date() < this.registrationDeadline;
};

// Method to check if trip is ongoing
tripSchema.methods.isOngoing = function() {
  const now = new Date();
  return now >= this.startDateTime && now <= this.endDateTime;
};

// Method to check if trip has ended
tripSchema.methods.hasEnded = function() {
  return new Date() > this.endDateTime;
};

// Method to check if user can register based on access control
tripSchema.methods.canUserRegister = function(userType) {
  // If access is not restricted, all users can register
  if (!this.accessControl.isRestricted) {
    return true;
  }
  
  // If restricted, check if user type is in allowed list
  return this.accessControl.allowedUserTypes.includes(userType);
};

export default mongoose.model('Trip', tripSchema);
