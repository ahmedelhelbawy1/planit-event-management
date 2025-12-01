import mongoose from 'mongoose';

const loyaltyProgramSchema = new mongoose.Schema({
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  discountRate: {
    type: Number,
    required: true,
    min: 1,
    max: 100
  },
  promoCode: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
    maxlength: 50
  },
  termsAndConditions: {
    type: String,
    required: true,
    maxlength: 2000
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'cancelled', 'rejected'],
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
  activatedAt: {
    type: Date
  },
  cancelledAt: {
    type: Date
  },
  rejectionReason: {
    type: String,
    maxlength: 500
  }
}, {
  timestamps: true
});

// Index for efficient queries
loyaltyProgramSchema.index({ vendor: 1, status: 1 });
loyaltyProgramSchema.index({ status: 1, activatedAt: -1 });

// Virtual to populate vendor details
loyaltyProgramSchema.virtual('vendorDetails', {
  ref: 'User',
  localField: 'vendor',
  foreignField: '_id',
  justOne: true
});

const LoyaltyProgram = mongoose.model('LoyaltyProgram', loyaltyProgramSchema);

export default LoyaltyProgram;

