import mongoose from 'mongoose';

const workshopSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  location: {
    type: String,
    required: true,
    enum: ['GUC Cairo', 'GUC Berlin'],
    trim: true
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
  fullAgenda: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  facultyResponsible: {
    type: String,
    required: true,
    enum: ['MET', 'IET', 'MACT', 'BWL', 'LAW', 'PHARM', 'MED', 'DENT', 'PHYSIO', 'OTHER'],
    trim: true
  },
  professorsParticipating: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  requiredBudget: {
    type: Number,
    required: true,
    min: 0
  },
  fundingSource: {
    type: String,
    required: true,
    enum: ['external', 'GUC'],
    trim: true
  },
  extraRequiredResources: {
    type: String,
    trim: true,
    maxlength: 1000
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
  averageRating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  ratingCount: {
    type: Number,
    default: 0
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
    },
    certificateSent: {
      type: Boolean,
      default: false
    },
    certificateSentAt: {
      type: Date
    },
    certificateFilePath: {
      type: String,
      trim: true
    }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'published', 'rejected', 'needs_edits'],
    default: 'pending'
  },
  eventsOfficeFeedback: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: {
    type: Date
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for efficient queries
workshopSchema.index({ startDateTime: 1 });
workshopSchema.index({ createdBy: 1 });
workshopSchema.index({ isActive: 1 });
workshopSchema.index({ facultyResponsible: 1 });
workshopSchema.index({ status: 1 });

// Virtual for duration
workshopSchema.virtual('duration').get(function() {
  if (this.startDateTime && this.endDateTime) {
    const diff = this.endDateTime - this.startDateTime;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  }
  return null;
});

// Method to check if registration is open
workshopSchema.methods.isRegistrationOpen = function() {
  return new Date() < this.registrationDeadline;
};

// Method to check if workshop is ongoing
workshopSchema.methods.isOngoing = function() {
  const now = new Date();
  return now >= this.startDateTime && now <= this.endDateTime;
};

// Method to check if workshop has ended
workshopSchema.methods.hasEnded = function() {
  return new Date() > this.endDateTime;
};

// Method to check if a user can register for this workshop
workshopSchema.methods.canUserRegister = function(userType) {
  // If access is not restricted, all users can register
  if (!this.accessControl.isRestricted) {
    return true;
  }
  
  // If restricted, check if user type is in allowed list
  return this.accessControl.allowedUserTypes.includes(userType);
};

export default mongoose.model('Workshop', workshopSchema);
