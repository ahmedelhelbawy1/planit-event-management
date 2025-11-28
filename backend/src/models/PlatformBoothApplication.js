import mongoose from 'mongoose';

const platformBoothApplicationSchema = new mongoose.Schema({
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
  duration: {
    type: Number, // in weeks
    required: true,
    min: 1,
    max: 4
  },
  boothLocation: {
    type: String,
    required: true,
    enum: [
      'north-1', 'north-2', 'north-3',
      'east-1', 'east-2', 'east-3',
      'south-1', 'south-2', 'south-3',
      'west-1', 'west-2', 'west-3'
    ]
  },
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
  startDate: {
    type: Date
  },
  endDate: {
    type: Date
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
  rejectionReason: {
    type: String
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
}, {
  timestamps: true
});

// Index for efficient queries
platformBoothApplicationSchema.index({ vendor: 1, status: 1 });
platformBoothApplicationSchema.index({ boothLocation: 1, status: 1 });

const PlatformBoothApplication = mongoose.model('PlatformBoothApplication', platformBoothApplicationSchema);

export default PlatformBoothApplication;


