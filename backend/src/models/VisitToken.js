import mongoose from 'mongoose';

const VisitTokenSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true },
  eventType: { type: String, enum: ['bazaar', 'conference'], required: true },
  event: { type: mongoose.Schema.Types.ObjectId, refPath: 'eventType', required: true },
  maxUses: { type: Number, default: 0 }, // 0 = unlimited
  uses: { type: Number, default: 0 },
  expiresAt: { type: Date, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

const VisitToken = mongoose.model('VisitToken', VisitTokenSchema);

export default VisitToken;
