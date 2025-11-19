import mongoose from 'mongoose';

const bazaarSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  startDateTime: {
    type: Date,
    required: true
  },
  endDateTime: {
    type: Date,
    required: true
  },
  location: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  shortDescription: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  registrationDeadline: {
    type: Date,
    required: true
  },
  accessControl: {
    isRestricted: {
      type: Boolean,
      default: false
    },
    allowedUserTypes: [{
      type: String,
      enum: ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Vendor']
    }]
  },
  vendorApplications: [{
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    attendees: [{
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
      }
    }],
    boothSize: {
      type: String,
      enum: ['2x2', '4x4'],
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending'
    },
    appliedAt: {
      type: Date,
      default: Date.now
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewedAt: {
      type: Date
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid'],
      default: 'pending'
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
  }
}, {
  timestamps: true
});

// Index for efficient queries
bazaarSchema.index({ startDateTime: 1 });
bazaarSchema.index({ createdBy: 1 });
bazaarSchema.index({ isActive: 1 });

// Virtual for duration
bazaarSchema.virtual('duration').get(function() {
  if (this.startDateTime && this.endDateTime) {
    const diff = this.endDateTime - this.startDateTime;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  }
  return null;
});

// Method to check if registration is open
bazaarSchema.methods.isRegistrationOpen = function() {
  return new Date() < this.registrationDeadline;
};

// Method to check if event is ongoing
bazaarSchema.methods.isOngoing = function() {
  const now = new Date();
  return now >= this.startDateTime && now <= this.endDateTime;
};

// Method to check if event has ended
bazaarSchema.methods.hasEnded = function() {
  return new Date() > this.endDateTime;
};

// Method to check if a user can register for this bazaar
bazaarSchema.methods.canUserRegister = function(userType) {
  // If access is not restricted, all users can register
  if (!this.accessControl.isRestricted) {
    return true;
  }
  
  // If restricted, check if user type is in allowed list
  return this.accessControl.allowedUserTypes.includes(userType);
};

export default mongoose.model('Bazaar', bazaarSchema);
