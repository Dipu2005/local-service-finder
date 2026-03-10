import mongoose from 'mongoose';
import User from './models/User.js';
import Provider from './models/Provider.js';
import dotenv from 'dotenv';

dotenv.config();

const fixProviderProfiles = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/service-finder');
    
    console.log('🔍 Fixing provider profiles...\n');

    // Find all users with role 'provider'
    const providers = await User.find({ role: 'provider' });
    console.log(`Found ${providers.length} provider users`);

    for (const user of providers) {
      // Check if provider profile exists
      const existingProfile = await Provider.findOne({ userId: user._id });
      
      if (!existingProfile) {
        console.log(`Creating profile for provider: ${user.name} (${user.email})`);
        
        const newProfile = new Provider({
          userId: user._id,
          services: [],
          status: 'offline',
          rating: 0,
          totalReviews: 0,
          completedJobs: 0,
          responseTime: 0,
          location: user.location || {
            type: 'Point',
            coordinates: [77.5946, 12.9716]
          },
          trustMetrics: {
            cancellationRate: 0,
            responseRate: 100,
            lastActive: new Date()
          }
        });
        
        await newProfile.save();
        console.log('✅ Profile created\n');
      } else {
        console.log(`✅ Profile exists for: ${user.name}`);
      }
    }

    console.log('\n✨ Fix completed!');
    mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error);
  }
};

fixProviderProfiles();