import express from 'express';
import Service from '../models/Service.js';
import Provider from '../models/Provider.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Get all services with recommendations (ONLY SHOW APPROVED SERVICES)
router.get('/', auth, async (req, res) => {
  try {
    const { category, lat, lng, radius = 10 } = req.query;
    
    let query = {};
    if (category) query.category = category;
    
    // Get all available services
    const services = await Service.find(query);
    
    // Get nearby providers with APPROVED services only
    const servicesWithProviders = await Promise.all(
      services.map(async (service) => {
        // Find providers who offer this service AND it's approved
        const providers = await Provider.find({
          services: { 
            $elemMatch: { 
              serviceId: service._id,
              approvalStatus: 'approved'  // Only show approved services
            } 
          },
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
        
        // Calculate demand-based price (using first approved provider's price as reference)
        const demandMultiplier = service.demandMultiplier || 1.0;
        const basePrice = providers.length > 0 ? providers[0].services.find(
          s => s.serviceId.toString() === service._id.toString()
        )?.price || service.basePrice : service.basePrice;
        
        const adjustedPrice = basePrice * demandMultiplier;
        
        return {
          ...service.toObject(),
          price: adjustedPrice,
          basePrice: service.basePrice,
          availableProviders: providers.length,
          providers: providers.slice(0, 5) // Top 5 nearby providers
        };
      })
    );
    
    // Filter out services with no approved providers (optional - remove if you want to show services even without providers)
    const availableServices = servicesWithProviders.filter(s => s.availableProviders > 0);
    
    res.json(availableServices);
  } catch (error) {
    console.error('Error fetching services:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single service by ID (with approved providers only)
router.get('/:id', auth, async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    // Get location from query params
    const { lat, lng } = req.query;
    
    // Find approved providers for this service
    const providers = await Provider.find({
      services: { 
        $elemMatch: { 
          serviceId: service._id,
          approvalStatus: 'approved'
        } 
      },
      status: 'available',
      ...(lat && lng ? {
        location: {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [parseFloat(lng), parseFloat(lat)]
            },
            $maxDistance: 10000 // 10km radius
          }
        }
      } : {})
    }).populate('userId', 'name email phone rating trustScore');

    // Format provider data
    const formattedProviders = providers.map(provider => {
      const serviceDetails = provider.services.find(
        s => s.serviceId.toString() === service._id.toString()
      );
      
      return {
        _id: provider._id,
        name: provider.userId?.name || 'Unknown',
        rating: provider.rating,
        totalReviews: provider.totalReviews,
        completedJobs: provider.completedJobs,
        price: serviceDetails?.price || service.basePrice,
        experience: serviceDetails?.experience || 0,
        description: serviceDetails?.description || '',
        location: provider.location,
        trustScore: provider.userId?.trustScore || 70
      };
    });

    res.json({
      ...service.toObject(),
      providers: formattedProviders,
      totalProviders: formattedProviders.length
    });
  } catch (error) {
    console.error('Error fetching service details:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update demand multiplier (admin only)
router.patch('/:id/demand', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { multiplier } = req.body;
    const service = await Service.findByIdAndUpdate(
      req.params.id,
      { demandMultiplier: multiplier },
      { new: true }
    );
    
    // Notify connected clients about price update
    req.app.get('io').emit('price-update', {
      serviceId: service._id,
      serviceName: service.name,
      newPrice: service.basePrice * multiplier
    });
    
    res.json(service);
  } catch (error) {
    console.error('Error updating demand multiplier:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get services by provider (with approval status for provider view)
router.get('/provider/:providerId', auth, async (req, res) => {
  try {
    const { providerId } = req.params;
    
    const provider = await Provider.findById(providerId)
      .populate('services.serviceId');
    
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' });
    }

    // Return all services with their approval status
    const services = await Promise.all(
      provider.services.map(async (s) => {
        const service = await Service.findById(s.serviceId);
        return {
          ...service?.toObject(),
          providerPrice: s.price,
          providerExperience: s.experience,
          providerDescription: s.description,
          approvalStatus: s.approvalStatus,
          submittedAt: s.submittedAt
        };
      })
    );

    res.json(services.filter(s => s !== null));
  } catch (error) {
    console.error('Error fetching provider services:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;