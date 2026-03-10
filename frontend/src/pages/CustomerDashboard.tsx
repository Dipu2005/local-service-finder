import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { 
  ClockIcon, 
  StarIcon, 
  MapPinIcon, 
  ArrowTrendingUpIcon  // Changed from TrendingUpIcon
} from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import type { Service, Booking } from '../types';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [nearbyServices, setNearbyServices] = useState<Service[]>([]);
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [stats] = useState({
  totalBookings: 0,
  completedJobs: 0,
  averageRating: 0,
  trustScore: user?.trustScore || 70
});

  useEffect(() => {
    fetchNearbyServices();
    fetchRecentBookings();
  }, []);

  const fetchNearbyServices = async (): Promise<void> => {
    try {
      const response = await axios.get('http://localhost:5000/api/services', {
        params: {
          lat: user?.location?.coordinates?.[1] || 12.9716,
          lng: user?.location?.coordinates?.[0] || 77.5946,
          radius: 10
        }
      });
      setNearbyServices(response.data.slice(0, 3));
    } catch (error) {
      console.error('Failed to fetch services:', error);
    }
  };

  const fetchRecentBookings = async (): Promise<void> => {
    try {
      const response = await axios.get('http://localhost:5000/api/bookings/my-bookings');
      setRecentBookings(response.data.slice(0, 5));
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
    }
  };

  return (
    <div>
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Welcome back, {user?.name}!</h1>
        <p className="text-gray-600 mt-2">Here's what's happening with your services today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-full">
              <ClockIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Total Bookings</p>
              <p className="text-2xl font-semibold">{stats.totalBookings}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-full">
              <ArrowTrendingUpIcon className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Completed Jobs</p>
              <p className="text-2xl font-semibold">{stats.completedJobs}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 rounded-full">
              <StarIcon className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Average Rating</p>
              <p className="text-2xl font-semibold">{stats.averageRating.toFixed(1)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 rounded-full">
              <MapPinIcon className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Trust Score</p>
              <p className="text-2xl font-semibold">{stats.trustScore}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Nearby Services */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Nearby Services</h2>
          <Link to="/services" className="text-blue-600 hover:text-blue-700">View All</Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {nearbyServices.map((service: Service) => (
            <div key={service._id} className="bg-white rounded-lg shadow overflow-hidden">
              <img
                src={service.image || 'https://via.placeholder.com/300x200'}
                alt={service.name}
                className="w-full h-48 object-cover"
              />
              <div className="p-4">
                <h3 className="font-semibold">{service.name}</h3>
                <p className="text-sm text-gray-600 mt-1">{service.description}</p>
                <div className="flex justify-between items-center mt-4">
                  <span className="text-lg font-bold text-blue-600">
                    ₹{service.price?.toFixed(2)}
                  </span>
                  <span className="text-sm text-gray-500">
                    {service.availableProviders} available
                  </span>
                </div>
                <Link
                  to={`/services/${service._id}`}
                  className="mt-4 block text-center bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
                >
                  Book Now
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Bookings */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Recent Bookings</h2>
          <Link to="/bookings" className="text-blue-600 hover:text-blue-700">View All</Link>
        </div>
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Service
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Price
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recentBookings.map((booking: Booking) => (
                <tr key={booking._id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {booking.serviceId?.name}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">
                      {new Date(booking.scheduledTime).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full
                      ${booking.status === 'completed' ? 'bg-green-100 text-green-800' : ''}
                      ${booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : ''}
                      ${booking.status === 'cancelled' ? 'bg-red-100 text-red-800' : ''}
                      ${booking.status === 'in-progress' ? 'bg-blue-100 text-blue-800' : ''}
                      ${booking.status === 'emergency' ? 'bg-red-100 text-red-800 font-bold' : ''}
                    `}>
                      {booking.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    ₹{booking.price?.total?.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;