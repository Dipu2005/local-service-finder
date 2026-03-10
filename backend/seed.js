// backend/seed.js
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Service from './models/Service.js';
import Provider from './models/Provider.js';
import dotenv from 'dotenv';

dotenv.config();

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/service-finder');
    
    console.log('Connected to MongoDB. Clearing existing data...');
    
    await User.deleteMany({});
    await Service.deleteMany({});
    await Provider.deleteMany({});
    
    console.log('Creating sample users...');
    
    // Create admin
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'admin123',
      phone: '1234567890',
      role: 'admin',
      location: {
        type: 'Point',
        coordinates: [77.5946, 12.9716],
        address: 'Bangalore, India'
      },
      trustScore: 100
    });
    
    // Create customers
    const customer1 = await User.create({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'password123',
      phone: '9876543210',
      role: 'customer',
      location: {
        type: 'Point',
        coordinates: [77.5946, 12.9716],
        address: 'Indiranagar, Bangalore'
      },
      trustScore: 85
    });
    
    const customer2 = await User.create({
      name: 'Jane Smith',
      email: 'jane@example.com',
      password: 'password123',
      phone: '8765432109',
      role: 'customer',
      location: {
        type: 'Point',
        coordinates: [77.6146, 12.9816],
        address: 'Koramangala, Bangalore'
      },
      trustScore: 90
    });
    
    // Create providers
    const provider1 = await User.create({
      name: 'Mike Johnson',
      email: 'mike@example.com',
      password: 'provider123',
      phone: '7654321098',
      role: 'provider',
      location: {
        type: 'Point',
        coordinates: [77.5846, 12.9616],
        address: 'Whitefield, Bangalore'
      },
      trustScore: 95
    });
    
    const provider2 = await User.create({
      name: 'Sarah Williams',
      email: 'sarah@example.com',
      password: 'provider123',
      phone: '6543210987',
      role: 'provider',
      location: {
        type: 'Point',
        coordinates: [77.6046, 12.9916],
        address: 'HSR Layout, Bangalore'
      },
      trustScore: 88
    });
    
    console.log('Creating sample services...');
    
    const services = await Service.insertMany([
      {
        name: 'Plumbing Services',
        category: 'plumbing',
        description: 'Expert plumbing solutions for leaks, installations, and repairs',
        basePrice: 500,
        image: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=500',
        isEmergency: true,
        demandMultiplier: 1.2
      },
      {
        name: 'Electrical Repairs',
        category: 'electrical',
        description: 'Licensed electricians for all electrical issues',
        basePrice: 600,
        image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=500',
        isEmergency: true,
        demandMultiplier: 1.3
      },
      {
        name: 'AC Service & Repair',
        category: 'ac-repair',
        description: 'Professional AC maintenance and repair services',
        basePrice: 800,
        image: 'https://images.unsplash.com/photo-1631526093788-63fa7c79f25d?w=500',
        isEmergency: true,
        demandMultiplier: 1.4
      },
      {
        name: 'Home Cleaning',
        category: 'cleaning',
        description: 'Deep cleaning services for your home',
        basePrice: 1200,
        image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=500',
        isEmergency: false,
        demandMultiplier: 1.0
      },
      {
        name: 'Carpentry Work',
        category: 'carpentry',
        description: 'Skilled carpenters for furniture repair and installation',
        basePrice: 700,
        image: 'https://images.unsplash.com/photo-1617529497471-9218633199c0?w=500',
        isEmergency: false,
        demandMultiplier: 1.1
      },
      {
        name: 'Painting Services',
        category: 'painting',
        description: 'Professional painting for homes and offices',
        basePrice: 2000,
        image: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=500',
        isEmergency: false,
        demandMultiplier: 1.0
      }
    ]);
    
    console.log('Creating provider profiles...');
    
    await Provider.create([
      {
        userId: provider1._id,
        services: services.slice(0, 3).map(s => ({
          serviceId: s._id,
          price: s.basePrice * 1.1,
          experience: 5
        })),
        status: 'available',
        rating: 4.8,
        totalReviews: 45,
        completedJobs: 120,
        responseTime: 15,
        location: provider1.location,
        trustMetrics: {
          cancellationRate: 2,
          responseRate: 98,
          lastActive: new Date()
        }
      },
      {
        userId: provider2._id,
        services: services.slice(3, 6).map(s => ({
          serviceId: s._id,
          price: s.basePrice * 1.15,
          experience: 3
        })),
        status: 'available',
        rating: 4.6,
        totalReviews: 32,
        completedJobs: 85,
        responseTime: 20,
        location: provider2.location,
        trustMetrics: {
          cancellationRate: 1,
          responseRate: 95,
          lastActive: new Date()
        }
      }
    ]);
    
    console.log('✅ Database seeded successfully!');
    console.log('\nTest Accounts:');
    console.log('Admin - admin@example.com / admin123');
    console.log('Customer - john@example.com / password123');
    console.log('Provider - mike@example.com / provider123');
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();