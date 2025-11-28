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

// Method to get average rating
tripSchema.methods.getAverageRating = function() {
  if (this.ratings.length === 0) return 0;
  const sum = this.ratings.reduce((acc, r) => acc + r.rating, 0);
  return (sum / this.ratings.length).toFixed(1);
};

// Method to check if user attended the event
tripSchema.methods.userAttended = function(userId) {
  return this.registrations.some(reg => 
    reg.userId && reg.userId.toString() === userId.toString()
  );
};

export default mongoose.model('Trip', tripSchema);
