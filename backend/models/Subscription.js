import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider' },
  frequency: { type: String, enum: ['weekly', 'biweekly', 'monthly', 'quarterly'], required: true },
  nextService: Date,
  status: { type: String, enum: ['active', 'paused', 'cancelled'], default: 'active' },
  reminders: {
    email: Boolean,
    sms: Boolean,
    push: Boolean
  },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Subscription', subscriptionSchema);