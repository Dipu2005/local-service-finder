import mongoose from 'mongoose';
import User from './models/User.js';
import dotenv from 'dotenv';

dotenv.config();

const viewUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/service-finder');
    
    console.log('📊 All Users in Database:\n');
    
    const users = await User.find().select('-password');
    
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.name} (${user.email})`);
      console.log(`   Role: ${user.role}`);
      console.log(`   Phone: ${user.phone}`);
      console.log(`   Trust Score: ${user.trustScore}%`);
      console.log(`   Joined: ${user.createdAt.toLocaleDateString()}`);
      console.log(`   ID: ${user._id}`);
      console.log('---');
    });
    
    console.log(`\n📈 Total Users: ${users.length}`);
    
    mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error);
  }
};

viewUsers();