import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { 
  ClockIcon, 
  StarIcon, 
  CurrencyRupeeIcon,
  CheckCircleIcon,
  XCircleIcon,
  WrenchScrewdriverIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const ProviderDashboard: React.FC = () => {
  const { user } = useAuth();
  const [providerStats, setProviderStats] = useState({
    totalJobs: 0,
    completedJobs: 0,
    pendingJobs: 0,
    totalEarnings: 0,
    thisMonthEarnings: 0,
    averageRating: 0,
    responseTime: 0
  });
  const [upcomingJobs, setUpcomingJobs] = useState<any[]>([]);
  const [recentBookings, setRecentBookings] = useState<any[]>([]);
  const [availability, setAvailability] = useState<'available' | 'busy' | 'offline'>('offline');
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);

  useEffect(() => {
    fetchProviderData();
  }, []);

  const fetchProviderData = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:5000/api/provider/dashboard');
      
      setProviderStats(response.data.stats);
      setUpcomingJobs(response.data.upcomingJobs || []);
      setRecentBookings(response.data.recentBookings || []);
      setAvailability(response.data.provider?.status || 'offline');
      setProfileError(false);
      
    } catch (error: any) {
      console.error('Failed to fetch provider data:', error);
      
      if (error.response?.status === 404) {
        setProfileError(true);
        toast.error('Provider profile not found. Please contact support.');
      } else if (error.response?.status === 403) {
        toast.error('You are not authorized as a provider.');
      } else {
        toast.error('Failed to load dashboard data');
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleAvailability = async (status: 'available' | 'busy' | 'offline') => {
    try {
      await axios.post('http://localhost:5000/api/provider/status', { status });
      setAvailability(status);
      toast.success(`Status updated to ${status}`);
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Failed to update status');
    }
  };

  const handleAcceptJob = async (bookingId: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/bookings/${bookingId}/status`, {
        status: 'confirmed'
      });
      toast.success('Job accepted successfully!');
      fetchProviderData(); // Refresh data
    } catch (error) {
      toast.error('Failed to accept job');
    }
  };

  const handleDeclineJob = async (bookingId: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/bookings/${bookingId}/status`, {
        status: 'cancelled',
        cancellationReason: 'Declined by provider'
      });
      toast.success('Job declined');
      fetchProviderData(); // Refresh data
    } catch (error) {
      toast.error('Failed to decline job');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (profileError) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-lg">
          <div className="flex">
            <div className="flex-shrink-0">
              <ExclamationTriangleIcon className="h-8 w-8 text-red-500" />
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-medium text-red-800">Provider Profile Not Found</h3>
              <p className="text-sm text-red-700 mt-2">
                Your provider profile hasn't been set up correctly. This can happen with new accounts.
                Please try logging out and back in, or contact support if the issue persists.
              </p>
              <div className="mt-4 flex space-x-3">
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Retry
                </button>
                <button
                  onClick={() => {
                    localStorage.removeItem('token');
                    window.location.href = '/login';
                  }}
                  className="px-4 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50"
                >
                  Logout & Try Again
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Provider Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome back, {user?.name}! Manage your services here.</p>
      </div>

      {/* Availability Toggle */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold">Your Status</h3>
            <p className="text-sm text-gray-500">Set your availability to receive job requests</p>
          </div>
          <div className="flex space-x-2 mt-3 md:mt-0">
            <button
              onClick={() => toggleAvailability('available')}
              className={`px-4 py-2 rounded-lg transition ${
                availability === 'available'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-green-100'
              }`}
            >
              Available
            </button>
            <button
              onClick={() => toggleAvailability('busy')}
              className={`px-4 py-2 rounded-lg transition ${
                availability === 'busy'
                  ? 'bg-yellow-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-yellow-100'
              }`}
            >
              Busy
            </button>
            <button
              onClick={() => toggleAvailability('offline')}
              className={`px-4 py-2 rounded-lg transition ${
                availability === 'offline'
                  ? 'bg-gray-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Offline
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-full">
              <ClockIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Total Jobs</p>
              <p className="text-2xl font-semibold">{providerStats.totalJobs}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-full">
              <CheckCircleIcon className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Completed</p>
              <p className="text-2xl font-semibold">{providerStats.completedJobs}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 rounded-full">
              <StarIcon className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Rating</p>
              <p className="text-2xl font-semibold">{providerStats.averageRating.toFixed(1)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 rounded-full">
              <CurrencyRupeeIcon className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Earnings</p>
              <p className="text-2xl font-semibold">₹{providerStats.totalEarnings}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Upcoming Jobs */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h3 className="text-lg font-semibold mb-4">Upcoming Jobs</h3>
        {upcomingJobs.length > 0 ? (
          <div className="space-y-4">
            {upcomingJobs.map((job: any) => (
              <div key={job._id} className="border rounded-lg p-4 hover:shadow-md transition">
                <div className="flex flex-col md:flex-row md:justify-between md:items-start">
                  <div>
                    <h4 className="font-semibold">{job.serviceId?.name || 'Service'}</h4>
                    <p className="text-sm text-gray-600">Customer: {job.customerId?.name || 'Unknown'}</p>
                    <p className="text-sm text-gray-500">
                      {job.scheduledTime ? new Date(job.scheduledTime).toLocaleString() : 'Date not set'}
                    </p>
                    {job.isEmergency && (
                      <span className="inline-block mt-1 px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">
                        EMERGENCY
                      </span>
                    )}
                  </div>
                  <div className="mt-3 md:mt-0 text-right">
                    <span className="text-lg font-bold text-blue-600">₹{job.price?.total || 0}</span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => handleAcceptJob(job._id)}
                    className="px-3 py-1 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => handleDeclineJob(job._id)}
                    className="px-3 py-1 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 transition"
                  >
                    Decline
                  </button>
                  <Link
                    to={`/provider/bookings/${job._id}`}
                    className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition"
                  >
                    Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No upcoming jobs</p>
        )}
      </div>

      {/* Recent Activity */}
      {recentBookings.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
          <div className="space-y-3">
            {recentBookings.slice(0, 5).map((booking: any) => (
              <div key={booking._id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">{booking.serviceId?.name}</p>
                  <p className="text-sm text-gray-500">{booking.customerId?.name}</p>
                </div>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  booking.status === 'completed' ? 'bg-green-100 text-green-800' :
                  booking.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {booking.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link to="/provider/services" className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <WrenchScrewdriverIcon className="h-8 w-8 text-blue-600 mb-3" />
          <h3 className="font-semibold">Manage Services</h3>
          <p className="text-sm text-gray-500">Update your service offerings and prices</p>
        </Link>
        <Link to="/provider/requests" className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <ClockIcon className="h-8 w-8 text-yellow-600 mb-3" />
          <h3 className="font-semibold">Job Requests</h3>
          <p className="text-sm text-gray-500">View and manage incoming requests</p>
        </Link>
        <Link to="/provider/earnings" className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <CurrencyRupeeIcon className="h-8 w-8 text-green-600 mb-3" />
          <h3 className="font-semibold">Earnings Report</h3>
          <p className="text-sm text-gray-500">View your earnings and payment history</p>
        </Link>
      </div>
    </div>
  );
};

export default ProviderDashboard;