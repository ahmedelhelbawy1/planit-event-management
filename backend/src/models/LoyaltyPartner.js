import mongoose from 'mongoose';

const loyaltyPartnerSchema = new mongoose.Schema({
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false,
    index: true
  },
  vendorName: { type: String, trim: true },
  discountRate: { type: Number, required: true, min: 0, max: 100 },
  promoCode: { type: String, trim: true },
  terms: { type: String, default: '' },
  // status: pending | accepted | rejected
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'accepted' },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
  // application metadata
  appliedAt: { type: Date },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date },
  rejectionReason: { type: String }
});

const LoyaltyPartner = mongoose.model('LoyaltyPartner', loyaltyPartnerSchema);

export default LoyaltyPartner;
