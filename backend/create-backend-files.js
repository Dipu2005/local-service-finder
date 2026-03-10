const fs = require('fs');
const path = require('path');

// Create directories
const dirs = ['models', 'routes', 'middleware', 'utils'];
dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir);
  }
});

// package.json content
const packageJson = {
  "name": "service-finder-backend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "mongoose": "^7.5.0",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "express-validator": "^7.0.1",
    "socket.io": "^4.7.2",
    "node-cron": "^3.0.2",
    "twilio": "^4.19.3"
  },
  "devDependencies": {
    "nodemon": "^3.0.1"
  }
};

fs.writeFileSync('package.json', JSON.stringify(packageJson, null, 2));

// Create .env file
const envContent = `PORT=5000
MONGODB_URI=mongodb://localhost:27017/service-finder
JWT_SECRET=your-super-secret-jwt-key-change-this
TWILIO_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE=+1234567890
`;

fs.writeFileSync('.env', envContent);

// Create server.js
const serverJs = `import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cron from 'node-cron';

import authRoutes from './routes/auth.js';
import serviceRoutes from './routes/services.js';
import bookingRoutes from './routes/bookings.js';
import providerRoutes from './routes/providers.js';
import adminRoutes from './routes/admin.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:5173",
    credentials: true
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Make io accessible to routes
app.set('io', io);

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/service-finder', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/providers', providerRoutes);
app.use('/api/admin', adminRoutes);

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);
  
  socket.on('join-room', (userId) => {
    socket.join(userId);
  });

  socket.on('provider-status', (data) => {
    io.emit('provider-status-update', data);
  });

  socket.on('emergency-request', (data) => {
    io.emit('emergency-alert', data);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Scheduled tasks
cron.schedule('0 9 * * *', () => {
  console.log('Running daily service reminders...');
});

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});`;

fs.writeFileSync('server.js', serverJs);

// Create models
const models = {
  'User.js': `import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['customer', 'provider', 'admin'], default: 'customer' },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
    address: String
  },
  trustScore: { type: Number, min: 0, max: 100, default: 70 },
  isActive: { type: Boolean, default: true },
  activityLogs: [{
    action: String,
    timestamp: { type: Date, default: Date.now },
    ip: String
  }],
  createdAt: { type: Date, default: Date.now }
});

userSchema.index({ location: '2dsphere' });
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model('User', userSchema);`,

  'Service.js': `import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true, enum: ['plumbing', 'electrical', 'cleaning', 'carpentry', 'ac-repair', 'painting', 'moving', 'gardening'] },
  description: String,
  basePrice: { type: Number, required: true },
  image: String,
  demandMultiplier: { type: Number, default: 1.0, min: 0.5, max: 3.0 },
  isEmergency: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Service', serviceSchema);`,

  'Provider.js': `import mongoose from 'mongoose';

const providerSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  services: [{
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
    price: Number,
    experience: Number
  }],
  status: { type: String, enum: ['available', 'busy', 'offline'], default: 'offline' },
  rating: { type: Number, min: 0, max: 5, default: 0 },
  totalReviews: { type: Number, default: 0 },
  completedJobs: { type: Number, default: 0 },
  responseTime: { type: Number, default: 0 },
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
export default mongoose.model('Provider', providerSchema);`,

  'Booking.js': `import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider' },
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled', 'emergency'], default: 'pending' },
  scheduledTime: Date,
  location: {
    address: String,
    coordinates: [Number]
  },
  price: {
    base: Number,
    demandCharge: Number,
    total: Number
  },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
  isEmergency: { type: Boolean, default: false },
  description: String,
  rating: {
    score: Number,
    review: String,
    createdAt: Date
  },
  cancellationReason: String,
  cancellationCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Booking', bookingSchema);`,

  'Subscription.js': `import mongoose from 'mongoose';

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

export default mongoose.model('Subscription', subscriptionSchema);`
};

Object.entries(models).forEach(([filename, content]) => {
  fs.writeFileSync(path.join('models', filename), content);
});

// Create routes
const routes = {
  'auth.js': `import express from 'express';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import User from '../models/User.js';

const router = express.Router();

router.post('/register', [
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  body('phone').isLength({ min: 10 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, name, phone, location } = req.body;

    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: 'User already exists' });
    }

    user = new User({
      name,
      email,
      password,
      phone,
      location
    });

    await user.save();

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        trustScore: user.trustScore
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/login', [
  body('email').isEmail(),
  body('password').exists()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    user.activityLogs.push({
      action: 'login',
      ip: req.ip
    });
    await user.save();

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        trustScore: user.trustScore
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;`,

  'services.js': `import express from 'express';
import Service from '../models/Service.js';
import Provider from '../models/Provider.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    const { category, lat, lng, radius = 10 } = req.query;
    
    let query = {};
    if (category) query.category = category;
    
    const services = await Service.find(query);
    
    const servicesWithProviders = await Promise.all(
      services.map(async (service) => {
        const providers = await Provider.find({
          services: { $elemMatch: { serviceId: service._id } },
          status: 'available',
          location: {
            $near: {
              $geometry: {
                type: 'Point',
                coordinates: [parseFloat(lng), parseFloat(lat)]
              },
              $maxDistance: radius * 1000
            }
          }
        }).populate('userId', 'name rating trustScore');
        
        const demandMultiplier = service.demandMultiplier || 1.0;
        const adjustedPrice = service.basePrice * demandMultiplier;
        
        return {
          ...service.toObject(),
          price: adjustedPrice,
          availableProviders: providers.length,
          providers: providers.slice(0, 5)
        };
      })
    );
    
    res.json(servicesWithProviders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json(service);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;`,

  'bookings.js': `import express from 'express';
import Booking from '../models/Booking.js';
import Provider from '../models/Provider.js';
import Service from '../models/Service.js';
import User from '../models/User.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.post('/', auth, async (req, res) => {
  try {
    const {
      serviceId,
      providerId,
      scheduledTime,
      location,
      description,
      isEmergency
    } = req.body;

    const service = await Service.findById(serviceId);
    const demandCharge = service.basePrice * (service.demandMultiplier - 1);
    
    const booking = new Booking({
      customerId: req.user.userId,
      providerId,
      serviceId,
      scheduledTime,
      location,
      description,
      isEmergency,
      price: {
        base: service.basePrice,
        demandCharge,
        total: service.basePrice + demandCharge
      },
      status: isEmergency ? 'emergency' : 'pending'
    });

    await booking.save();

    if (providerId) {
      await Provider.findByIdAndUpdate(providerId, { status: 'busy' });
    }

    if (isEmergency) {
      const io = req.app.get('io');
      io.emit('emergency-request', {
        bookingId: booking._id,
        location,
        service: service.name
      });
    }

    res.status(201).json(booking);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/my-bookings', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ customerId: req.user.userId })
      .populate('serviceId')
      .populate('providerId')
      .sort('-createdAt');
    
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status, cancellationReason } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    booking.status = status;
    if (status === 'cancelled') {
      booking.cancellationReason = cancellationReason;
      booking.cancellationCount += 1;
      
      if (booking.providerId) {
        await Provider.findByIdAndUpdate(booking.providerId, { status: 'available' });
      }
    }

    await booking.save();

    if (status === 'cancelled' && booking.cancellationCount > 3) {
      await User.findByIdAndUpdate(booking.customerId, {
        $inc: { trustScore: -5 }
      });
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;`
};

Object.entries(routes).forEach(([filename, content]) => {
  fs.writeFileSync(path.join('routes', filename), content);
});

// Create middleware
const authMiddleware = `import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export default async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      throw new Error();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      throw new Error();
    }

    req.user = user;
    req.userId = user._id;
    req.userRole = user.role;
    
    next();
  } catch (error) {
    res.status(401).json({ message: 'Please authenticate' });
  }
};`;

fs.writeFileSync(path.join('middleware', 'auth.js'), authMiddleware);

console.log('✅ Backend files created successfully!');