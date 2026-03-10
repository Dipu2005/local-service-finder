import express from 'express';
import Booking from '../models/Booking.js';
import Provider from '../models/Provider.js';
import Service from '../models/Service.js';
import User from '../models/User.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Create booking
router.post('/', auth, async (req, res) => {
  try {
    console.log('Creating booking with data:', req.body); // Debug log

    const {
      serviceId,
      providerId,
      scheduledTime,
      location,
      description,
      isEmergency
    } = req.body;

    // Validate required fields
    if (!serviceId) {
      return res.status(400).json({ message: 'Service ID is required' });
    }
    
    if (!providerId) {
      return res.status(400).json({ message: 'Provider ID is required' });
    }
    
    if (!scheduledTime) {
      return res.status(400).json({ message: 'Scheduled time is required' });
    }
    
    if (!location || !location.address) {
      return res.status(400).json({ message: 'Location address is required' });
    }

    // Check if service exists
    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    // Check if provider exists and has this service approved
    const provider = await Provider.findById(providerId).populate('userId');
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    // Check if provider offers this service and it's approved
    const providerService = provider.services.find(
      s => s.serviceId.toString() === serviceId && s.approvalStatus === 'approved'
    );
    
    if (!providerService) {
      return res.status(400).json({ 
        message: 'Provider does not offer this service or service not approved' 
      });
    }

    // Calculate price
    const demandCharge = service.basePrice * (service.demandMultiplier - 1);
    const emergencyCharge = isEmergency ? service.basePrice * 0.5 : 0;
    const totalPrice = providerService.price + demandCharge + emergencyCharge;
    
    const booking = new Booking({
      customerId: req.user._id,
      providerId,
      serviceId,
      scheduledTime: new Date(scheduledTime),
      location: {
        address: location.address,
        coordinates: location.coordinates || [77.5946, 12.9716]
      },
      description: description || '',
      isEmergency: isEmergency || false,
      price: {
        base: providerService.price,
        demandCharge,
        emergencyCharge,
        total: totalPrice
      },
      status: isEmergency ? 'emergency' : 'pending',
      paymentStatus: 'pending'
    });

    await booking.save();
    console.log('Booking created:', booking._id); // Debug log

    // Update provider status to busy
    await Provider.findByIdAndUpdate(providerId, { status: 'busy' });

    // Notify provider via socket
    const io = req.app.get('io');
    io.to(provider.userId._id.toString()).emit('new-booking', {
      bookingId: booking._id,
      customerName: req.user.name,
      serviceName: service.name,
      scheduledTime: booking.scheduledTime
    });

    // For emergency, notify all available providers
    if (isEmergency) {
      io.emit('emergency-request', {
        bookingId: booking._id,
        location: location.address,
        service: service.name
      });
    }

    res.status(201).json(booking);
  } catch (error) {
    console.error('Booking creation error:', error);
    res.status(500).json({ 
      message: 'Server error during booking',
      error: error.message 
    });
  }
});

// Get user bookings
router.get('/my-bookings', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ customerId: req.user._id })
      .populate('serviceId')
      .populate({
        path: 'providerId',
        populate: { path: 'userId', select: 'name phone' }
      })
      .sort('-createdAt');
    
    res.json(bookings);
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get provider bookings
router.get('/provider-bookings', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const provider = await Provider.findOne({ userId: req.user._id });
    if (!provider) {
      return res.status(404).json({ message: 'Provider profile not found' });
    }

    const bookings = await Booking.find({ providerId: provider._id })
      .populate('serviceId')
      .populate('customerId', 'name phone')
      .sort('-createdAt');
    
    res.json(bookings);
  } catch (error) {
    console.error('Error fetching provider bookings:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update booking status
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status, cancellationReason } = req.body;
    const booking = await Booking.findById(req.params.id)
      .populate('serviceId')
      .populate('providerId');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check authorization
    const isCustomer = booking.customerId.toString() === req.user._id.toString();
    const isProvider = booking.providerId?.userId?.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isProvider && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Update booking
    booking.status = status;
    
    if (status === 'cancelled') {
      booking.cancellationReason = cancellationReason;
      booking.cancellationCount = (booking.cancellationCount || 0) + 1;
      
      // Free up provider
      if (booking.providerId) {
        await Provider.findByIdAndUpdate(booking.providerId._id, { status: 'available' });
      }

      // Update customer trust score if they cancel too often
      if (booking.cancellationCount > 3) {
        await User.findByIdAndUpdate(booking.customerId, {
          $inc: { trustScore: -5 }
        });
      }
    }

    if (status === 'completed') {
      // Free up provider
      if (booking.providerId) {
        await Provider.findByIdAndUpdate(booking.providerId._id, { 
          status: 'available',
          $inc: { completedJobs: 1 }
        });
      }
    }

    await booking.save();

    // Notify relevant parties
    const io = req.app.get('io');
    io.to(booking.customerId.toString()).emit('booking-update', {
      bookingId: booking._id,
      status
    });
    
    if (booking.providerId?.userId) {
      io.to(booking.providerId.userId.toString()).emit('booking-update', {
        bookingId: booking._id,
        status
      });
    }

    res.json(booking);
  } catch (error) {
    console.error('Error updating booking:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Rate booking
router.post('/:id/rate', auth, async (req, res) => {
  try {
    const { rating, review } = req.body;
    const booking = await Booking.findById(req.params.id).populate('providerId');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.customerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (booking.status !== 'completed') {
      return res.status(400).json({ message: 'Can only rate completed bookings' });
    }

    booking.rating = { 
      score: rating, 
      review, 
      createdAt: new Date() 
    };
    
    await booking.save();

    // Update provider rating
    if (booking.providerId) {
      const provider = await Provider.findById(booking.providerId._id);
      const newRating = ((provider.rating * provider.totalReviews) + rating) / (provider.totalReviews + 1);
      
      provider.rating = newRating;
      provider.totalReviews += 1;
      await provider.save();
    }

    // Update customer trust score for giving rating
    await User.findByIdAndUpdate(booking.customerId, {
      $inc: { trustScore: 1 }
    });

    res.json({ message: 'Rating submitted successfully' });
  } catch (error) {
    console.error('Error rating booking:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;