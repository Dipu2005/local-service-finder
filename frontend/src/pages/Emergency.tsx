import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { ExclamationTriangleIcon, MapPinIcon, PhoneIcon, ClockIcon } from '@heroicons/react/24/outline';

const Emergency: React.FC = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedService, setSelectedService] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [location, setLocation] = useState<string>(user?.location?.address || '');

  const emergencyServices = [
    { id: 'plumbing', name: 'Plumbing Emergency', icon: '🔧', description: 'Burst pipes, severe leaks, flooding' },
    { id: 'electrical', name: 'Electrical Emergency', icon: '⚡', description: 'Power outage, sparking, short circuit' },
    { id: 'gas', name: 'Gas Leak', icon: '🔥', description: 'Gas smell, suspected leak' },
    { id: 'lock', name: 'Locked Out', icon: '🔒', description: 'Emergency locksmith' },
    { id: 'ac-repair', name: 'AC Failure', icon: '❄️', description: 'AC not working in extreme weather' },
    { id: 'other', name: 'Other Emergency', icon: '🚨', description: 'Other urgent issues' }
  ];

  const handleEmergencyRequest = async (): Promise<void> => {
    if (!selectedService) {
      toast.error('Please select an emergency type');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('http://localhost:5000/api/bookings', {
        serviceId: selectedService,
        description,
        location: {
          address: location,
          coordinates: user?.location?.coordinates || [77.5946, 12.9716]
        },
        isEmergency: true
      });

      socket?.emit('emergency-request', {
        bookingId: response.data._id,
        service: emergencyServices.find(s => s.id === selectedService)?.name,
        location,
        userId: user?.id
      });

      toast.success('🚨 Emergency request sent! Help is on the way.', {
        duration: 10000,
        icon: '🚨'
      });

      setSelectedService('');
      setDescription('');
    } catch (error) {
      toast.error('Failed to send emergency request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-red-600 rounded-lg p-6 mb-8 text-white">
        <div className="flex items-center">
          <ExclamationTriangleIcon className="h-12 w-12 mr-4" />
          <div>
            <h1 className="text-3xl font-bold">Emergency Service</h1>
            <p className="text-red-100 mt-2">
              One-tap urgent assistance. Priority response guaranteed within 15 minutes.
            </p>
          </div>
        </div>
      </div>

      {/* Emergency Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {emergencyServices.map((service) => (
          <button
            key={service.id}
            onClick={() => setSelectedService(service.id)}
            className={`p-6 rounded-lg border-2 text-left transition ${
              selectedService === service.id
                ? 'border-red-500 bg-red-50'
                : 'border-gray-200 hover:border-red-300 hover:bg-gray-50'
            }`}
          >
            <span className="text-4xl mb-3 block">{service.icon}</span>
            <h3 className="font-semibold text-lg">{service.name}</h3>
            <p className="text-sm text-gray-600 mt-2">{service.description}</p>
          </button>
        ))}
      </div>

      {/* Request Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Emergency Details</h2>
        
        <div className="space-y-4">
          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <MapPinIcon className="inline h-5 w-5 mr-1" />
              Your Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Enter your current address"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description of Emergency
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Please describe the emergency situation in detail..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>

          {/* Priority Notice */}
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
            <div className="flex">
              <ClockIcon className="h-5 w-5 text-yellow-400" />
              <div className="ml-3">
                <p className="text-sm text-yellow-700">
                  <strong>Priority Response:</strong> Emergency requests are prioritized and typically receive a response within 15 minutes.
                </p>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            onClick={handleEmergencyRequest}
            disabled={loading || !selectedService}
            className="w-full bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                Sending Emergency Request...
              </>
            ) : (
              <>
                <ExclamationTriangleIcon className="h-5 w-5 mr-2" />
                Send Emergency Request
              </>
            )}
          </button>

          {/* Emergency Contact */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-center text-gray-600">
              <PhoneIcon className="h-5 w-5 mr-2" />
              <span>Emergency Hotline: 1-800-EMERGENCY</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Emergency;