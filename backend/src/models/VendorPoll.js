import mongoose from 'mongoose';

const vendorPollSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  duration: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    }
  },
  location: {
    type: String,
    required: true,
    enum: ['north-1', 'north-2', 'north-3', 'east-1', 'east-2', 'east-3', 
           'south-1', 'south-2', 'south-3', 'west-1', 'west-2', 'west-3']
  },
  vendors: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  votes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    votedAt: {
      type: Date,
      default: Date.now
    }
  }],
  status: {
    type: String,
    enum: ['active', 'closed'],
    default: 'active'
  },
  closedAt: {
    type: Date
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  pollDeadline: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

// Index for efficient queries
vendorPollSchema.index({ status: 1, pollDeadline: 1 });
vendorPollSchema.index({ 'votes.user': 1 });

// Virtual for vote counts per vendor
vendorPollSchema.virtual('voteResults').get(function() {
  const results = {};
  this.vendors.forEach(vendorId => {
    results[vendorId.toString()] = 0;
  });
  
  this.votes.forEach(vote => {
    const vendorId = vote.vendor.toString();
    if (results[vendorId] !== undefined) {
      results[vendorId]++;
    }
  });
  
  return results;
});

vendorPollSchema.set('toJSON', { virtuals: true });
vendorPollSchema.set('toObject', { virtuals: true });

const VendorPoll = mongoose.model('VendorPoll', vendorPollSchema);

export default VendorPoll;

