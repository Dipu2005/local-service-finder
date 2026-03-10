import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const testRoute = async () => {
  console.log('Testing provider-verification route...');
  console.log('Cloudinary credentials check:');
  console.log('CLOUDINARY_CLOUD_NAME:', process.env.CLOUDINARY_CLOUD_NAME ? '✅ Set' : '❌ Missing');
  console.log('CLOUDINARY_API_KEY:', process.env.CLOUDINARY_API_KEY ? '✅ Set' : '❌ Missing');
  console.log('CLOUDINARY_API_SECRET:', process.env.CLOUDINARY_API_SECRET ? '✅ Set' : '❌ Missing');
  
  process.exit(0);
};

testRoute();