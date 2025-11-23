import mongoose from 'mongoose';

const vendorPollSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  conflictingApplications: [{
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PlatformBoothApplication',
      required: true
    },
    vendorName: {
      type: String,
      required: true
    },
    boothLocation: {
      type: String,
      required: true
    },
    boothSize: {
      type: String,
      required: true
    },
    duration: {
      type: Number,
      required: true
    },
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    }
  }],
  status: {
    type: String,
    enum: ['active', 'closed'],
    default: 'active'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  endsAt: {
    type: Date,
    required: true
  },
  votes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    selectedApplication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PlatformBoothApplication',
      required: true
    },
    votedAt: {
      type: Date,
      default: Date.now
    }
  }],
  winningApplication: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PlatformBoothApplication'
  },
  processedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Index for efficient queries
vendorPollSchema.index({ status: 1, endsAt: 1 });
vendorPollSchema.index({ 'conflictingApplications.application': 1 });
// Remove unique index on votes.user since users can vote in different polls
// vendorPollSchema.index({ 'votes.user': 1 }, { unique: true });

const VendorPoll = mongoose.model('VendorPoll', vendorPollSchema);

export default VendorPoll;
