import express from 'express';
import Provider from '../models/Provider.js';
import Service from '../models/Service.js';
import User from '../models/User.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Get all services a provider offers (with approval status)
router.get('/my-services', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    let provider = await Provider.findOne({ userId: req.user._id }) // Changed from req.userId to req.user._id
      .populate('services.serviceId');
    
    if (!provider) {
      provider = new Provider({
        userId: req.user._id, // Changed from req.userId to req.user._id
        services: [],
        location: req.user.location || {
          type: 'Point',
          coordinates: [77.5946, 12.9716]
        }
      });
      await provider.save();
    }

    res.json(provider.services);
  } catch (error) {
    console.error('Error fetching provider services:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add a new service (submitted for approval)
router.post('/add-service', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { serviceId, price, experience, description } = req.body;

    // Validate inputs
    if (!serviceId) {
      return res.status(400).json({ message: 'Service ID is required' });
    }
    if (!price || price <= 0) {
      return res.status(400).json({ message: 'Valid price is required' });
    }
    if (!experience || experience < 0) {
      return res.status(400).json({ message: 'Valid experience is required' });
    }

    // Check if service exists in database
    const serviceExists = await Service.findById(serviceId);
    if (!serviceExists) {
      return res.status(404).json({ message: 'Service not found' });
    }

    let provider = await Provider.findOne({ userId: req.user._id }); // Changed from req.userId
    
    if (!provider) {
      provider = new Provider({
        userId: req.user._id, // Changed from req.userId
        services: [],
        status: 'offline',
        location: req.user.location || {
          type: 'Point',
          coordinates: [77.5946, 12.9716]
        }
      });
    }

    // Check if service already exists - FIXED with null check
    const existingService = provider.services.find(s => {
      if (!s || !s.serviceId) return false;
      return s.serviceId.toString() === serviceId.toString();
    });

    if (existingService) {
      return res.status(400).json({ message: 'Service already added' });
    }

    provider.services.push({
      serviceId,
      price: parseFloat(price),
      experience: parseInt(experience),
      description: description || '',
      approvalStatus: 'pending',
      submittedAt: new Date()
    });

    await provider.save();

    // Notify admins
    const io = req.app.get('io');
    if (io) {
      io.emit('admin-notification', {
        type: 'service-approval',
        message: 'New service pending approval',
        providerId: req.user._id,
        providerName: req.user.name
      });
    }

    // Return populated services
    const updatedProvider = await Provider.findOne({ userId: req.user._id })
      .populate('services.serviceId');
    
    res.status(201).json(updatedProvider.services);
  } catch (error) {
    console.error('Error adding service:', error);
    res.status(500).json({ 
      message: 'Server error while adding service',
      error: error.message 
    });
  }
});

// Update a service (resets approval status)
router.put('/update-service/:serviceId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { price, experience, description } = req.body;
    const { serviceId } = req.params;

    // Validate inputs
    if (!price || price <= 0) {
      return res.status(400).json({ message: 'Valid price is required' });
    }
    if (!experience || experience < 0) {
      return res.status(400).json({ message: 'Valid experience is required' });
    }

    const provider = await Provider.findOne({ userId: req.user._id }); // Changed from req.userId
    
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    // Find service index - FIXED with null check
    const serviceIndex = provider.services.findIndex(s => {
      if (!s || !s.serviceId) return false;
      return s.serviceId.toString() === serviceId.toString();
    });

    if (serviceIndex === -1) {
      return res.status(404).json({ message: 'Service not found' });
    }

    // Update service and reset approval status
    provider.services[serviceIndex] = {
      ...provider.services[serviceIndex],
      price: parseFloat(price),
      experience: parseInt(experience),
      description: description || '',
      approvalStatus: 'pending',
      submittedAt: new Date(),
      adminComments: undefined
    };

    await provider.save();

    // Notify admins
    const io = req.app.get('io');
    if (io) {
      io.emit('admin-notification', {
        type: 'service-update',
        message: 'Service updated pending approval',
        providerId: req.user._id
      });
    }

    // Return populated services
    const updatedProvider = await Provider.findOne({ userId: req.user._id })
      .populate('services.serviceId');
    
    res.json(updatedProvider.services);
  } catch (error) {
    console.error('Error updating service:', error);
    res.status(500).json({ 
      message: 'Server error while updating service',
      error: error.message 
    });
  }
});

// Remove a service
router.delete('/remove-service/:serviceId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { serviceId } = req.params;

    const provider = await Provider.findOne({ userId: req.user._id }); // Changed from req.userId
    
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    // Filter out the service - FIXED with null check
    provider.services = provider.services.filter(s => {
      if (!s || !s.serviceId) return false;
      return s.serviceId.toString() !== serviceId.toString();
    });

    await provider.save();
    res.json({ message: 'Service removed successfully' });
  } catch (error) {
    console.error('Error removing service:', error);
    res.status(500).json({ 
      message: 'Server error while removing service',
      error: error.message 
    });
  }
});

// Get all available service categories
router.get('/available-services', auth, async (req, res) => {
  try {
    const services = await Service.find({});
    res.json(services);
  } catch (error) {
    console.error('Error fetching available services:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============= ADMIN ROUTES =============

// Get all pending services for approval
router.get('/admin/pending-services', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const providers = await Provider.find({ 'services.approvalStatus': 'pending' })
      .populate('userId', 'name email phone')
      .populate('services.serviceId');

    const pendingServices = [];
    providers.forEach(provider => {
      if (!provider.services) return;
      
      provider.services.forEach(service => {
        if (service && service.approvalStatus === 'pending') {
          pendingServices.push({
            _id: service._id,
            providerId: provider._id,
            providerName: provider.userId?.name || 'Unknown Provider',
            providerEmail: provider.userId?.email || 'No email',
            serviceName: service.serviceId?.name || 'Unknown Service',
            category: service.serviceId?.category || 'Uncategorized',
            basePrice: service.serviceId?.basePrice || 0,
            requestedPrice: service.price || 0,
            experience: service.experience || 0,
            description: service.description || '',
            submittedAt: service.submittedAt || new Date(),
            serviceDetails: service
          });
        }
      });
    });

    res.json(pendingServices);
  } catch (error) {
    console.error('Error fetching pending services:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve or reject a service
router.post('/admin/review-service', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { providerId, serviceId, status, comments } = req.body;

    const provider = await Provider.findById(providerId);
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    const serviceIndex = provider.services.findIndex(s => {
      if (!s || !s._id) return false;
      return s._id.toString() === serviceId.toString();
    });

    if (serviceIndex === -1) {
      return res.status(404).json({ message: 'Service not found' });
    }

    // Update service status
    provider.services[serviceIndex].approvalStatus = status;
    provider.services[serviceIndex].adminComments = comments || '';
    provider.services[serviceIndex].reviewedAt = new Date();
    provider.services[serviceIndex].reviewedBy = req.user._id;

    await provider.save();

    // Notify provider
    const io = req.app.get('io');
    if (io && provider.userId) {
      io.emit(`provider-${provider.userId}`, {
        type: 'service-review',
        status,
        message: `Your service has been ${status}`,
        serviceName: provider.services[serviceIndex].serviceId?.name || 'Service',
        comments
      });
    }

    res.json({ message: `Service ${status} successfully` });
  } catch (error) {
    console.error('Error reviewing service:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get approval statistics
router.get('/admin/approval-stats', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const providers = await Provider.find({});

    let stats = {
      pending: 0,
      approved: 0,
      rejected: 0,
      total: 0
    };

    providers.forEach(provider => {
      if (!provider.services) return;
      
      provider.services.forEach(service => {
        if (!service) return;
        
        const status = service.approvalStatus || 'pending';
        if (stats.hasOwnProperty(status)) {
          stats[status]++;
        } else {
          stats.pending++;
        }
        stats.total++;
      });
    });

    res.json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;