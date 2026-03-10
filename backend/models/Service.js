import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true, enum: ['plumbing', 'electrical', 'cleaning', 'carpentry', 'ac-repair', 'painting', 'moving', 'gardening'] },
  description: String,
  basePrice: { type: Number, required: true },
  image: String,
  demandMultiplier: { type: Number, default: 1.0, min: 0.5, max: 3.0 },
  isEmergency: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Service', serviceSchema);