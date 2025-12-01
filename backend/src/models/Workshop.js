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
  userRestrictions: [{
    type: String,
    enum: ['Student', 'Staff', 'TeacherAssistant', 'Professor']
  }],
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
    paymentMethod: {
      type: String,
      enum: ['free', 'stripe', 'wallet'],
      default: 'free'
    },
    amountPaid: {
      type: Number,
      default: 0
    },
    stripeSessionId: {
      type: String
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
  },
  ratings: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    ratedAt: {
      type: Date,
      default: Date.now
    }
  }],
  comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },
    commentedAt: {
      type: Date,
      default: Date.now
    },
    isDeleted: {
      type: Boolean,
      default: false
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    deletedAt: {
      type: Date
    }
  }]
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

// Method to get average rating
workshopSchema.methods.getAverageRating = function() {
  if (this.ratings.length === 0) return 0;
  const sum = this.ratings.reduce((acc, r) => acc + r.rating, 0);
  return (sum / this.ratings.length).toFixed(1);
};

// Method to check if user attended the event
workshopSchema.methods.userAttended = function(userId) {
  return this.registrations.some(reg => 
    reg.userId && reg.userId.toString() === userId.toString()
  );
};

export default mongoose.model('Workshop', workshopSchema);
