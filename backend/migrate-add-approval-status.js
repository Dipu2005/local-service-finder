import mongoose from 'mongoose';
import Provider from './models/Provider.js';
import dotenv from 'dotenv';

dotenv.config();

const migrateApprovalStatus = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/service-finder');
    
    console.log('Connected to MongoDB. Adding approvalStatus to services...');
    
    const providers = await Provider.find({});
    let updatedCount = 0;
    
    for (const provider of providers) {
      let modified = false;
      
      provider.services.forEach(service => {
        if (!service.approvalStatus) {
          service.approvalStatus = 'pending';
          service.submittedAt = service.submittedAt || new Date();
          modified = true;
        }
      });
      
      if (modified) {
        await provider.save();
        updatedCount++;
        console.log(`Updated provider: ${provider.userId}`);
      }
    }
    
    console.log(`✅ Migration complete! Updated ${updatedCount} providers.`);
    mongoose.disconnect();
  } catch (error) {
    console.error('Migration error:', error);
  }
};

migrateApprovalStatus();