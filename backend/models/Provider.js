import mongoose from 'mongoose';

const providerSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  services: [{
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
    price: Number,
    experience: Number,
    description: String,
    approvalStatus: { 
      type: String, 
      enum: ['pending', 'approved', 'rejected'], 
      default: 'pending' 
    },
    adminComments: String,
    submittedAt: { type: Date, default: Date.now },
    reviewedAt: Date,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // New fields for service proof
    proofDocuments: [{
      url: String,
      publicId: String,
      fileType: String,
      uploadedAt: { type: Date, default: Date.now }
    }],
    proofDescription: String
  }],
  status: { type: String, enum: ['available', 'busy', 'offline'], default: 'offline' },
  rating: { type: Number, min: 0, max: 5, default: 0 },
  totalReviews: { type: Number, default: 0 },
  completedJobs: { type: Number, default: 0 },
  responseTime: { type: Number, default: 0 },
  
  // New fields for identity verification
  identityProofs: [{
    documentType: { 
      type: String, 
      enum: ['aadhar', 'pan', 'driving_license', 'passport', 'voter_id'] 
    },
    documentNumber: String,
    fileUrl: String,
    publicId: String,
    verificationStatus: { 
      type: String, 
      enum: ['pending', 'verified', 'rejected'], 
      default: 'pending' 
    },
    adminComments: String,
    uploadedAt: { type: Date, default: Date.now },
    verifiedAt: Date,
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }],
  identityVerified: { type: Boolean, default: false },
  
  verificationDocs: [{
    type: String,
    url: String,
    verified: { type: Boolean, default: false }
  }],
  availability: [{
    day: String,
    slots: [{ start: String, end: String }]
  }],
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: [Number]
  },
  trustMetrics: {
    cancellationRate: { type: Number, default: 0 },
    responseRate: { type: Number, default: 100 },
    lastActive: Date
  },
  createdAt: { type: Date, default: Date.now }
});

providerSchema.index({ location: '2dsphere' });
export default mongoose.model('Provider', providerSchema);