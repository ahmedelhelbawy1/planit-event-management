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

const Conference = mongoose.model('Conference', conferenceSchema);

export default Conference;
