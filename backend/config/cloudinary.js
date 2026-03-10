import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import dotenv from 'dotenv';

dotenv.config();

// Log to confirm credentials are loaded (remove in production)
console.log('🔧 Cloudinary Config Check:');
console.log('✅ Cloud Name:', process.env.CLOUDINARY_CLOUD_NAME ? 'Set' : 'Missing');
console.log('✅ API Key:', process.env.CLOUDINARY_API_KEY ? 'Set' : 'Missing');
console.log('✅ API Secret:', process.env.CLOUDINARY_API_SECRET ? 'Set' : 'Missing');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configure storage for service proof documents
const serviceProofStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'service-finder/service-proofs',
    allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'pdf', 'mp4', 'mov'],
    resource_type: 'auto',
    public_id: (req, file) => `${Date.now()}-${file.originalname.split('.')[0]}`
  }
});

// Configure storage for identity proofs
const identityProofStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'service-finder/identity-proofs',
    allowed_formats: ['jpg', 'jpeg', 'png', 'pdf'],
    resource_type: 'auto',
    public_id: (req, file) => `${Date.now()}-${file.originalname.split('.')[0]}`
  }
});

// Create multer upload instances
export const uploadServiceProof = multer({ 
  storage: serviceProofStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'application/pdf', 'video/mp4', 'video/quicktime'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, PDFs, and videos are allowed.'));
    }
  }
});

export const uploadIdentityProof = multer({ 
  storage: identityProofStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images and PDFs are allowed.'));
    }
  }
});

export default cloudinary;