import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  customerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  providerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Provider' 
  },
  serviceId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Service', 
    required: true 
  },
  status: { 
    type: String, 
    enum: ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled', 'emergency'], 
    default: 'pending' 
  },
  scheduledTime: { 
    type: Date, 
    required: true 
  },
  location: {
    address: { type: String, required: true },
    coordinates: { type: [Number], default: [77.5946, 12.9716] }
  },
  price: {
    base: { type: Number, required: true },
    demandCharge: { type: Number, default: 0 },
    emergencyCharge: { type: Number, default: 0 },
    total: { type: Number, required: true }
  },
  paymentStatus: { 
    type: String, 
    enum: ['pending', 'paid', 'refunded'], 
    default: 'pending' 
  },
  isEmergency: { 
    type: Boolean, 
    default: false 
  },
  description: String,
  rating: {
    score: Number,
    review: String,
    createdAt: Date
  },
  cancellationReason: String,
  cancellationCount: { 
    type: Number, 
    default: 0 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

export default mongoose.model('Booking', bookingSchema);