import mongoose from 'mongoose';
import User from './models/User.js';
import Provider from './models/Provider.js';
import dotenv from 'dotenv';

dotenv.config();

const fixNewProviders = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/service-finder');
    
    console.log('🔍 Checking for providers without profiles...\n');

    // Find all users with role 'provider'
    const providers = await User.find({ role: 'provider' });
    console.log(`Found ${providers.length} provider users`);

    let fixedCount = 0;
    let skippedCount = 0;

    for (const user of providers) {
      // Check if provider profile exists
      const existingProfile = await Provider.findOne({ userId: user._id });
      
      if (!existingProfile) {
        console.log(`\n❌ Missing profile for: ${user.name} (${user.email})`);
        console.log('Creating profile...');
        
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
            coordinates: [77.5946, 12.9716],
            address: 'Bangalore, India'
          },
          trustMetrics: {
            cancellationRate: 0,
            responseRate: 100,
            lastActive: new Date()
          }
        });
        
        await newProfile.save();
        console.log(`✅ Profile created successfully`);
        fixedCount++;
      } else {
        console.log(`✅ Profile exists for: ${user.name}`);
        skippedCount++;
      }
    }

    console.log('\n📊 Summary:');
    console.log(`   - Fixed: ${fixedCount} providers`);
    console.log(`   - Skipped: ${skippedCount} providers`);
    console.log(`   - Total: ${providers.length} providers`);

    mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error);
  }
};

fixNewProviders();