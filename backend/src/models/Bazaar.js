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
  userRestrictions: [{
    type: String,
    enum: ['Student', 'Staff', 'TeacherAssistant', 'Professor']
  }],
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
      },
      idDocument: {
        type: String, // filename for uploaded ID
        default: null
      }
    }],
    boothSize: {
      type: String,
      enum: ['2x2', '4x4'],
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'cancelled'],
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
    // Payment tracking
    participationFee: {
      type: Number,
      default: 0
    },
    paymentStatus: {
      type: String,
      enum: ['not_required', 'pending', 'paid', 'overdue'],
      default: 'not_required'
    },
    paymentDeadline: {
      type: Date
    },
    paidAt: {
      type: Date
    },
    stripePaymentIntentId: {
      type: String
    },
    cancelledAt: {
      type: Date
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

// Method to get average rating
bazaarSchema.methods.getAverageRating = function() {
  if (this.ratings.length === 0) return 0;
  const sum = this.ratings.reduce((acc, r) => acc + r.rating, 0);
  return (sum / this.ratings.length).toFixed(1);
};

export default mongoose.model('Bazaar', bazaarSchema);
