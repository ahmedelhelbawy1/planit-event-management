import mongoose from 'mongoose';

const conferenceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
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
  shortDescription: {
    type: String,
    required: true,
    trim: true,
    minlength: 10,
    maxlength: 500
  },
  fullAgenda: {
    type: String,
    required: true,
    trim: true,
    minlength: 10,
    maxlength: 2000
  },
  conferenceWebsiteLink: {
    type: String,
    required: true,
    trim: true,
    validate: {
      validator: function(v) {
        return /^https?:\/\/.+/.test(v);
      },
      message: 'Conference website link must be a valid URL starting with http:// or https://'
    }
  },
  requiredBudget: {
    type: Number,
    required: true,
    min: 0
  },
  fundingSource: {
    type: String,
    required: true,
    enum: ['external', 'GUC']
  },
  extraRequiredResources: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: ''
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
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
  }],
  location: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  }
}, { timestamps: true });

// Add validation to ensure end date is after start date
conferenceSchema.pre('save', function(next) {
  if (this.startDateTime && this.endDateTime && this.endDateTime <= this.startDateTime) {
    const error = new Error('End date and time must be after start date and time');
    return next(error);
  }
  next();
});

// Method to get average rating
conferenceSchema.methods.getAverageRating = function() {
  if (this.ratings.length === 0) return 0;
  const sum = this.ratings.reduce((acc, r) => acc + r.rating, 0);
  return (sum / this.ratings.length).toFixed(1);
};

// Method to check if conference has ended
conferenceSchema.methods.hasEnded = function() {
  return new Date() > this.endDateTime;
};

const Conference = mongoose.model('Conference', conferenceSchema);

export default Conference;
