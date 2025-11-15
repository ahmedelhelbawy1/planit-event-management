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
  registrationDeadline: {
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
}, { timestamps: true });

// Add validation to ensure end date is after start date
conferenceSchema.pre('save', function(next) {
  if (this.startDateTime && this.endDateTime && this.endDateTime <= this.startDateTime) {
    const error = new Error('End date and time must be after start date and time');
    return next(error);
  }
  next();
});

// Method to check if user can register based on access control
conferenceSchema.methods.canUserRegister = function(userType) {
  // If access is not restricted, all users can register
  if (!this.accessControl.isRestricted) {
    return true;
  }
  
  // If restricted, check if user type is in allowed list
  return this.accessControl.allowedUserTypes.includes(userType);
};

const Conference = mongoose.model('Conference', conferenceSchema);

export default Conference;
