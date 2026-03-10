import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';
import { 
  CalendarIcon, 
  MapPinIcon, 
  CurrencyRupeeIcon,
  UserIcon,
  StarIcon,
  ClockIcon,
  CheckCircleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

interface ServiceDetails {
  _id: string;
  name: string;
  description: string;
  category: string;
  basePrice: number;
  image: string;
  providers: Array<{
    _id: string;
    name: string;
    rating: number;
    price: number;
    experience: number;
    completedJobs: number;
    trustScore: number;
  }>;
}

const BookService: React.FC = () => {
  const { serviceId } = useParams<{ serviceId: string }>();
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [service, setService] = useState<ServiceDetails | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [scheduledDate, setScheduledDate] = useState<string>('');
  const [scheduledTime, setScheduledTime] = useState<string>('');
  const [address, setAddress] = useState<string>(user?.location?.address || '');
  const [description, setDescription] = useState<string>('');
  const [isEmergency, setIsEmergency] = useState<boolean>(false);

  useEffect(() => {
    fetchServiceDetails();
  }, [serviceId]);

  const fetchServiceDetails = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/services/${serviceId}`, {
        params: {
          lat: user?.location?.coordinates?.[1] || 12.9716,
          lng: user?.location?.coordinates?.[0] || 77.5946
        }
      });
      setService(response.data);
      
      // Auto-select first provider if available
      if (response.data.providers && response.data.providers.length > 0) {
        setSelectedProvider(response.data.providers[0]._id);
      }
    } catch (error) {
      console.error('Failed to fetch service details:', error);
      toast.error('Failed to load service details');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedProvider) {
      toast.error('Please select a provider');
      return;
    }
    
    if (!scheduledDate || !scheduledTime) {
      toast.error('Please select date and time');
      return;
    }
    
    if (!address.trim()) {
      toast.error('Please enter your address');
      return;
    }
    
    setSubmitting(true);
    
    try {
      const scheduledDateTime = new Date(`${scheduledDate}T${scheduledTime}`);
      
      const response = await axios.post('http://localhost:5000/api/bookings', {
        serviceId,
        providerId: selectedProvider,
        scheduledTime: scheduledDateTime.toISOString(),
        location: {
          address: address,
          coordinates: user?.location?.coordinates || [77.5946, 12.9716]
        },
        description,
        isEmergency
      });
      
      toast.success('Booking created successfully!');
      
      // Emit socket event for real-time notification
      socket?.emit('new-booking', {
        bookingId: response.data._id,
        providerId: selectedProvider
      });
      
      // Redirect to bookings page
      navigate('/bookings');
    } catch (error: any) {
      console.error('Failed to create booking:', error);
      toast.error(error.response?.data?.message || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 1);
    return maxDate.toISOString().split('T')[0];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Service Not Found</h2>
        <p className="text-gray-600 mb-6">The service you're looking for doesn't exist.</p>
        <Link
          to="/services"
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Browse Services
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Book a Service</h1>
        <p className="text-gray-600 mt-2">Complete the form below to book your service</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Booking Form - Left Column */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
            {/* Service Summary */}
            <div className="mb-6 p-4 bg-blue-50 rounded-lg">
              <h2 className="font-semibold text-blue-900 mb-2">Service: {service.name}</h2>
              <p className="text-sm text-blue-700">{service.description}</p>
            </div>

            {/* Provider Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Select Provider
              </label>
              <div className="space-y-3">
                {service.providers && service.providers.length > 0 ? (
                  service.providers.map((provider) => (
                    <label
                      key={provider._id}
                      className={`block p-4 border rounded-lg cursor-pointer transition ${
                        selectedProvider === provider._id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="provider"
                        value={provider._id}
                        checked={selectedProvider === provider._id}
                        onChange={(e) => setSelectedProvider(e.target.value)}
                        className="sr-only"
                      />
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium text-gray-900">{provider.name}</p>
                          <div className="flex items-center mt-1 space-x-4">
                            <span className="flex items-center text-sm text-gray-600">
                              <StarIcon className="h-4 w-4 text-yellow-400 mr-1" />
                              {provider.rating?.toFixed(1) || 'New'}
                            </span>
                            <span className="flex items-center text-sm text-gray-600">
                              <ClockIcon className="h-4 w-4 text-gray-400 mr-1" />
                              {provider.experience} years exp.
                            </span>
                            <span className="flex items-center text-sm text-gray-600">
                              <CheckCircleIcon className="h-4 w-4 text-green-400 mr-1" />
                              {provider.completedJobs}+ jobs
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-blue-600">₹{provider.price}</p>
                          <p className="text-xs text-gray-500">Trust Score: {provider.trustScore}%</p>
                        </div>
                      </div>
                    </label>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-4">
                    No providers available for this service
                  </p>
                )}
              </div>
            </div>

            {/* Date and Time Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <CalendarIcon className="h-4 w-4 inline mr-1" />
                  Select Date
                </label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  min={getMinDate()}
                  max={getMaxDate()}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <ClockIcon className="h-4 w-4 inline mr-1" />
                  Select Time
                </label>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Location */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MapPinIcon className="h-4 w-4 inline mr-1" />
                Service Address
              </label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter your full address"
              />
            </div>

            {/* Description */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Additional Details (Optional)
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Describe your requirements in detail..."
              />
            </div>

            {/* Emergency Option */}
            <div className="mb-6">
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={isEmergency}
                  onChange={(e) => setIsEmergency(e.target.checked)}
                  className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                />
                <span className="text-sm text-gray-700">
                  This is an emergency request (additional charges may apply)
                </span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting || !selectedProvider || !scheduledDate || !scheduledTime || !address}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {submitting ? (
                <>
                  <ArrowPathIcon className="animate-spin h-5 w-5 mr-2" />
                  Booking...
                </>
              ) : (
                'Confirm Booking'
              )}
            </button>
          </form>
        </div>

        {/* Summary - Right Column */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-6 sticky top-6">
            <h3 className="text-lg font-semibold mb-4">Booking Summary</h3>
            
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Service:</span>
                <span className="font-medium">{service.name}</span>
              </div>
              
              {selectedProvider && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Provider:</span>
                  <span className="font-medium">
                    {service.providers?.find(p => p._id === selectedProvider)?.name}
                  </span>
                </div>
              )}
              
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Base Price:</span>
                <span>₹{service.basePrice}</span>
              </div>
              
              {selectedProvider && (
                <div className="flex justify-between text-sm font-medium">
                  <span className="text-gray-600">Provider Price:</span>
                  <span className="text-blue-600">
                    ₹{service.providers?.find(p => p._id === selectedProvider)?.price}
                  </span>
                </div>
              )}
              
              {isEmergency && (
                <div className="flex justify-between text-sm text-red-600">
                  <span>Emergency Charge:</span>
                  <span>+₹{(service.basePrice * 0.5).toFixed(2)}</span>
                </div>
              )}
              
              <div className="border-t pt-4 mt-4">
                <div className="flex justify-between font-bold">
                  <span>Total:</span>
                  <span className="text-blue-600">
                    ₹{selectedProvider
                      ? (service.providers?.find(p => p._id === selectedProvider)?.price + 
                         (isEmergency ? service.basePrice * 0.5 : 0)).toFixed(2)
                      : service.basePrice.toFixed(2)
                    }
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  *Final price may vary based on actual work required
                </p>
              </div>
            </div>

            {/* Trust Badge */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2" />
                <span>Secure payment</span>
              </div>
              <div className="flex items-center text-sm text-gray-600 mt-2">
                <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2" />
                <span>Free cancellation within 24h</span>
              </div>
              <div className="flex items-center text-sm text-gray-600 mt-2">
                <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2" />
                <span>Verified providers only</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookService;