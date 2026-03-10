import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { 
  UsersIcon, 
  BriefcaseIcon, 
  CurrencyRupeeIcon, 
  StarIcon,
  ChartBarIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';

const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalProviders: 0,
    totalBookings: 0,
    totalRevenue: 0,
    pendingBookings: 0,
    completedBookings: 0
  });
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      // Fetch admin stats
      const statsResponse = await axios.get('http://localhost:5000/api/admin/stats');
      setStats(statsResponse.data);

      // Fetch recent users
      const usersResponse = await axios.get('http://localhost:5000/api/admin/users?limit=5');
      setRecentUsers(usersResponse.data);

      // Fetch recent bookings
      const bookingsResponse = await axios.get('http://localhost:5000/api/admin/bookings?limit=5');
      setRecentBookings(bookingsResponse.data);
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome back, {user?.name}! Manage your platform here.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-full">
              <UsersIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Total Users</p>
              <p className="text-2xl font-semibold">{stats.totalUsers}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-full">
              <BriefcaseIcon className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Total Providers</p>
              <p className="text-2xl font-semibold">{stats.totalProviders}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 rounded-full">
              <ChartBarIcon className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Total Bookings</p>
              <p className="text-2xl font-semibold">{stats.totalBookings}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 rounded-full">
              <CurrencyRupeeIcon className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Total Revenue</p>
              <p className="text-2xl font-semibold">₹{stats.totalRevenue}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <button className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <Cog6ToothIcon className="h-8 w-8 text-gray-600 mb-3" />
          <h3 className="font-semibold">Manage Users</h3>
          <p className="text-sm text-gray-500">View and manage all users</p>
        </button>
        <button className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <BriefcaseIcon className="h-8 w-8 text-gray-600 mb-3" />
          <h3 className="font-semibold">Verify Providers</h3>
          <p className="text-sm text-gray-500">Approve new service providers</p>
        </button>
        <button className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <ChartBarIcon className="h-8 w-8 text-gray-600 mb-3" />
          <h3 className="font-semibold">View Reports</h3>
          <p className="text-sm text-gray-500">Analytics and platform stats</p>
        </button>
      </div>

      {/* Recent Users and Bookings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Recent Users</h3>
          <div className="space-y-3">
            {recentUsers.map((user: any) => (
              <div key={user._id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">{user.name}</p>
                  <p className="text-sm text-gray-500">{user.email}</p>
                </div>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                  user.role === 'provider' ? 'bg-green-100 text-green-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {user.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Recent Bookings</h3>
          <div className="space-y-3">
            {recentBookings.map((booking: any) => (
              <div key={booking._id} className="p-3 bg-gray-50 rounded-lg">
                <div className="flex justify-between">
                  <p className="font-medium">{booking.serviceId?.name}</p>
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    booking.status === 'completed' ? 'bg-green-100 text-green-800' :
                    booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {booking.status}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Customer: {booking.customerId?.name} | ₹{booking.price?.total}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;