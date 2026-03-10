import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { MagnifyingGlassIcon, FunnelIcon } from '@heroicons/react/24/outline';
import { Service } from '../types';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const Services: React.FC = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const { user } = useAuth();

  const categories: string[] = [
    'all',
    'plumbing',
    'electrical',
    'cleaning',
    'carpentry',
    'ac-repair',
    'painting',
    'moving',
    'gardening'
  ];

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async (): Promise<void> => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:5000/api/services', {
        params: {
          lat: user?.location?.coordinates?.[1] || 12.9716,
          lng: user?.location?.coordinates?.[0] || 77.5946,
          radius: 10
        }
      });
      setServices(response.data);
      
      if (response.data.length === 0) {
        toast.success('No services available in your area yet');
      }
    } catch (error) {
      console.error('Failed to fetch services:', error);
      toast.error('Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  const filteredServices = services.filter(service => {
    const matchesSearch = service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         service.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || service.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Available Services</h1>
        <p className="text-gray-600 mt-2">Browse services from verified providers near you</p>
      </div>

      {/* Search and Filter */}
      <div className="mb-6 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search services..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div className="relative">
          <FunnelIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
          >
            {categories.map(category => (
              <option key={category} value={category}>
                {category === 'all' ? 'All Categories' : 
                  category.charAt(0).toUpperCase() + category.slice(1).replace('-', ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results count */}
      <p className="text-sm text-gray-500 mb-4">
        Found {filteredServices.length} services
      </p>

      {/* Services Grid */}
      {filteredServices.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="text-gray-400 mb-4">
            <svg className="h-16 w-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-medium text-gray-900 mb-2">No Services Found</h3>
          <p className="text-gray-500">Try adjusting your search or filter criteria</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => (
            <div key={service._id} className="bg-white rounded-lg shadow overflow-hidden hover:shadow-lg transition">
              <img
                src={service.image || 'https://via.placeholder.com/400x300?text=Service'}
                alt={service.name}
                className="w-full h-48 object-cover"
              />
              <div className="p-6">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xl font-semibold">{service.name}</h3>
                  {service.isEmergency && (
                    <span className="bg-red-100 text-red-600 text-xs px-2 py-1 rounded-full font-semibold">
                      EMERGENCY
                    </span>
                  )}
                </div>
                <p className="text-gray-600 mb-4 line-clamp-2">{service.description}</p>
                
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <span className="text-2xl font-bold text-blue-600">₹{service.price?.toFixed(2)}</span>
                    {service.demandMultiplier > 1 && (
                      <span className="ml-2 text-xs bg-orange-100 text-orange-600 px-2 py-1 rounded">
                        +{(service.demandMultiplier - 1) * 100}% demand
                      </span>
                    )}
                  </div>
                  <span className="text-sm text-gray-500">
                    {service.availableProviders} provider{service.availableProviders !== 1 ? 's' : ''}
                  </span>
                </div>

                {service.providers && service.providers.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm font-medium text-gray-700 mb-2">Top providers:</p>
                    {service.providers.slice(0, 2).map(provider => (
                      <div key={provider._id} className="flex items-center justify-between text-sm mb-1">
                        <span>{provider.userId?.name}</span>
                        <div className="flex items-center">
                          <span className="text-yellow-400">★</span>
                          <span className="ml-1">{provider.rating?.toFixed(1)}</span>
                        </div>
                      </div>
                    ))}
                    {service.availableProviders > 2 && (
                      <p className="text-xs text-gray-400 mt-1">
                        +{service.availableProviders - 2} more providers
                      </p>
                    )}
                  </div>
                )}

                <Link
                    to={`/services/${service._id}`}
                  className="block w-full bg-blue-600 text-white text-center py-2 rounded-lg hover:bg-blue-700 transition">
                  Book Now
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Services;