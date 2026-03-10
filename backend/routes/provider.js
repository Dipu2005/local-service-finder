import express from 'express';
import Provider from '../models/Provider.js';
import Booking from '../models/Booking.js';
import User from '../models/User.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Get provider dashboard data
router.get('/dashboard', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Find provider profile
    let provider = await Provider.findOne({ userId: req.user._id });
    
    if (!provider) {
      // Create provider profile if it doesn't exist
      provider = new Provider({
        userId: req.user._id,
        services: [],
        status: 'offline',
        location: req.user.location || {
          type: 'Point',
          coordinates: [77.5946, 12.9716]
        }
      });
      await provider.save();
    }

    // Get provider's bookings
    const bookings = await Booking.find({ providerId: provider._id })
      .populate('customerId', 'name phone')
      .populate('serviceId', 'name')
      .sort('-createdAt')
      .limit(10);

    // Calculate stats
    const totalJobs = await Booking.countDocuments({ providerId: provider._id });
    const completedJobs = await Booking.countDocuments({ 
      providerId: provider._id, 
      status: 'completed' 
    });
    const pendingJobs = await Booking.countDocuments({ 
      providerId: provider._id, 
      status: 'pending' 
    });
    
    // Calculate earnings
    const completedBookings = await Booking.find({ 
      providerId: provider._id, 
      status: 'completed' 
    });
    const totalEarnings = completedBookings.reduce((sum, booking) => 
      sum + (booking.price?.total || 0), 0
    );

    // Get this month's earnings
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    
    const thisMonthBookings = completedBookings.filter(b => 
      new Date(b.createdAt) >= startOfMonth
    );
    const thisMonthEarnings = thisMonthBookings.reduce((sum, booking) => 
      sum + (booking.price?.total || 0), 0
    );

    res.json({
      provider,
      stats: {
        totalJobs,
        completedJobs,
        pendingJobs,
        totalEarnings,
        thisMonthEarnings,
        averageRating: provider.rating || 0,
        responseTime: provider.responseTime || 0
      },
      recentBookings: bookings,
      upcomingJobs: bookings.filter(b => 
        ['pending', 'confirmed'].includes(b.status)
      )
    });
  } catch (error) {
    console.error('Error fetching provider dashboard:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update provider status
router.post('/status', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { status } = req.body;
    
    if (!['available', 'busy', 'offline'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const provider = await Provider.findOneAndUpdate(
      { userId: req.user._id },
      { 
        status,
        'trustMetrics.lastActive': new Date()
      },
      { new: true }
    );

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    res.json({ message: 'Status updated', status: provider.status });
  } catch (error) {
    console.error('Error updating status:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get provider earnings
router.get('/earnings', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const provider = await Provider.findOne({ userId: req.user._id });
    
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    // Get all completed bookings
    const completedBookings = await Booking.find({ 
      providerId: provider._id, 
      status: 'completed' 
    })
      .populate('customerId', 'name')
      .populate('serviceId', 'name')
      .sort('-createdAt');

    // Calculate earnings by month
    const earningsByMonth = {};
    const transactions = [];

    completedBookings.forEach(booking => {
      const date = new Date(booking.createdAt);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!earningsByMonth[monthKey]) {
        earningsByMonth[monthKey] = 0;
      }
      earningsByMonth[monthKey] += booking.price?.total || 0;

      transactions.push({
        _id: booking._id,
        date: booking.createdAt,
        customerName: booking.customerId?.name || 'Unknown',
        serviceName: booking.serviceId?.name || 'Unknown',
        amount: booking.price?.total || 0,
        status: 'completed'
      });
    });

    // Calculate totals
    const totalEarnings = completedBookings.reduce((sum, b) => sum + (b.price?.total || 0), 0);
    
    // This month's earnings
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const thisMonthEarnings = earningsByMonth[thisMonth] || 0;

    // Pending earnings (from confirmed/in-progress bookings)
    const pendingBookings = await Booking.find({ 
      providerId: provider._id, 
      status: { $in: ['confirmed', 'in-progress'] } 
    });
    const pendingEarnings = pendingBookings.reduce((sum, b) => sum + (b.price?.total || 0), 0);

    res.json({
      stats: {
        total: totalEarnings,
        thisMonth: thisMonthEarnings,
        pending: pendingEarnings,
        completed: completedBookings.length
      },
      earningsByMonth: Object.entries(earningsByMonth).map(([month, amount]) => ({
        month,
        amount
      })),
      transactions: transactions.slice(0, 20) // Last 20 transactions
    });
  } catch (error) {
    console.error('Error fetching earnings:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get provider profile
router.get('/profile', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    let provider = await Provider.findOne({ userId: req.user._id })
      .populate('services.serviceId');

    if (!provider) {
      provider = new Provider({
        userId: req.user._id,
        services: [],
        status: 'offline',
        location: req.user.location || {
          type: 'Point',
          coordinates: [77.5946, 12.9716]
        }
      });
      await provider.save();
    }

    res.json(provider);
  } catch (error) {
    console.error('Error fetching provider profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update provider profile
router.put('/profile', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { availability, location } = req.body;

    const provider = await Provider.findOneAndUpdate(
      { userId: req.user._id },
      {
        availability,
        location,
        'trustMetrics.lastActive': new Date()
      },
      { new: true }
    );

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    res.json(provider);
  } catch (error) {
    console.error('Error updating provider profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============= NEW ROUTES =============

// Get provider bookings (for requests page)
router.get('/bookings', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const provider = await Provider.findOne({ userId: req.user._id });
    if (!provider) {
      return res.status(404).json({ message: 'Provider profile not found' });
    }

    const bookings = await Booking.find({ providerId: provider._id })
      .populate('customerId', 'name phone')
      .populate('serviceId', 'name category')
      .sort('-createdAt');

    res.json(bookings);
  } catch (error) {
    console.error('Error fetching provider bookings:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single booking details
router.get('/bookings/:bookingId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const provider = await Provider.findOne({ userId: req.user._id });
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    const booking = await Booking.findOne({ 
      _id: req.params.bookingId,
      providerId: provider._id 
    })
      .populate('customerId', 'name phone email')
      .populate('serviceId');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.json(booking);
  } catch (error) {
    console.error('Error fetching booking details:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get provider statistics
router.get('/stats', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const provider = await Provider.findOne({ userId: req.user._id });
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const stats = {
      totalBookings: await Booking.countDocuments({ providerId: provider._id }),
      completedBookings: await Booking.countDocuments({ 
        providerId: provider._id, 
        status: 'completed' 
      }),
      cancelledBookings: await Booking.countDocuments({ 
        providerId: provider._id, 
        status: 'cancelled' 
      }),
      pendingBookings: await Booking.countDocuments({ 
        providerId: provider._id, 
        status: 'pending' 
      }),
      last30Days: await Booking.countDocuments({ 
        providerId: provider._id, 
        createdAt: { $gte: thirtyDaysAgo } 
      })
    };

    res.json(stats);
  } catch (error) {
    console.error('Error fetching provider stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;