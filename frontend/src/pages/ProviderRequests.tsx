import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import axios from 'axios';
import { 
  CalendarIcon, 
  MapPinIcon, 
  UserIcon,
  CurrencyRupeeIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  EyeIcon,
  PhoneIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

interface Booking {
  _id: string;
  customerId: {
    _id: string;
    name: string;
    phone: string;
  };
  serviceId: {
    _id: string;
    name: string;
    category: string;
  };
  status: 'pending' | 'confirmed' | 'in-progress' | 'completed' | 'cancelled' | 'emergency';
  scheduledTime: string;
  location: {
    address: string;
  };
  price: {
    base: number;
    demandCharge: number;
    emergencyCharge: number;
    total: number;
  };
  isEmergency: boolean;
  description?: string;
  createdAt: string;
}

const ProviderRequests: React.FC = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  useEffect(() => {
    fetchBookings();
    
    // Listen for new bookings via socket
    if (socket) {
      socket.on('new-booking', (data) => {
        toast.success('🔔 New booking request received!');
        fetchBookings(); // Refresh the list
      });

      return () => {
        socket.off('new-booking');
      };
    }
  }, [socket]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:5000/api/bookings/provider-bookings');
      setBookings(response.data);
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptBooking = async (bookingId: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/bookings/${bookingId}/status`, {
        status: 'confirmed'
      });
      
      toast.success('Booking accepted successfully!');
      fetchBookings(); // Refresh list
    } catch (error) {
      console.error('Failed to accept booking:', error);
      toast.error('Failed to accept booking');
    }
  };

  const handleRejectBooking = async (bookingId: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/bookings/${bookingId}/status`, {
        status: 'cancelled',
        cancellationReason: 'Rejected by provider'
      });
      
      toast.success('Booking rejected');
      fetchBookings(); // Refresh list
    } catch (error) {
      console.error('Failed to reject booking:', error);
      toast.error('Failed to reject booking');
    }
  };

  const handleStartJob = async (bookingId: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/bookings/${bookingId}/status`, {
        status: 'in-progress'
      });
      
      toast.success('Job started!');
      fetchBookings();
    } catch (error) {
      console.error('Failed to start job:', error);
      toast.error('Failed to start job');
    }
  };

  const handleCompleteJob = async (bookingId: string) => {
    try {
      await axios.patch(`http://localhost:5000/api/bookings/${bookingId}/status`, {
        status: 'completed'
      });
      
      toast.success('Job completed!');
      fetchBookings();
    } catch (error) {
      console.error('Failed to complete job:', error);
      toast.error('Failed to complete job');
    }
  };

  const getStatusBadge = (status: string, isEmergency: boolean) => {
    if (isEmergency) {
      return <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full font-semibold animate-pulse">EMERGENCY</span>;
    }
    
    switch(status) {
      case 'pending':
        return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">Pending</span>;
      case 'confirmed':
        return <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">Confirmed</span>;
      case 'in-progress':
        return <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">In Progress</span>;
      case 'completed':
        return <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs rounded-full">Completed</span>;
      case 'cancelled':
        return <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">Cancelled</span>;
      default:
        return <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs rounded-full">{status}</span>;
    }
  };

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
        <h1 className="text-3xl font-bold text-gray-900">Job Requests</h1>
        <p className="text-gray-600 mt-2">Manage your incoming service requests and jobs</p>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-600">Pending</p>
          <p className="text-2xl font-semibold text-yellow-600">
            {bookings.filter(b => b.status === 'pending').length}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-600">Confirmed</p>
          <p className="text-2xl font-semibold text-green-600">
            {bookings.filter(b => b.status === 'confirmed').length}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-600">In Progress</p>
          <p className="text-2xl font-semibold text-blue-600">
            {bookings.filter(b => b.status === 'in-progress').length}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-600">Completed</p>
          <p className="text-2xl font-semibold text-gray-600">
            {bookings.filter(b => b.status === 'completed').length}
          </p>
        </div>
      </div>

      {/* Bookings List */}
      {bookings.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="text-gray-400 mb-4">
            <svg className="h-16 w-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M20 7l-8-4-8 4m16 0v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <h3 className="text-xl font-medium text-gray-900 mb-2">No Jobs Yet</h3>
          <p className="text-gray-500">When customers book your services, they'll appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <div key={booking._id} className="bg-white rounded-lg shadow p-6">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <h3 className="text-lg font-semibold">{booking.serviceId?.name}</h3>
                    {getStatusBadge(booking.status, booking.isEmergency)}
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="flex items-center text-gray-600">
                      <UserIcon className="h-5 w-5 mr-2 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium">{booking.customerId?.name}</p>
                        <p className="text-xs text-gray-500">{booking.customerId?.phone}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center text-gray-600">
                      <CalendarIcon className="h-5 w-5 mr-2 text-gray-400" />
                      <span className="text-sm">
                        {new Date(booking.scheduledTime).toLocaleDateString()} {' '}
                        {new Date(booking.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    
                    <div className="flex items-center text-gray-600">
                      <MapPinIcon className="h-5 w-5 mr-2 text-gray-400" />
                      <span className="text-sm truncate">{booking.location?.address}</span>
                    </div>
                    
                    <div className="flex items-center text-gray-600">
                      <CurrencyRupeeIcon className="h-5 w-5 mr-2 text-gray-400" />
                      <span className="text-sm font-semibold">₹{booking.price?.total}</span>
                    </div>
                  </div>

                  {booking.description && (
                    <div className="mt-3 p-2 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-600">{booking.description}</p>
                    </div>
                  )}
                </div>

                <div className="mt-4 lg:mt-0 lg:ml-6 flex flex-wrap gap-2">
                  {booking.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleAcceptBooking(booking._id)}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm flex items-center"
                      >
                        <CheckCircleIcon className="h-4 w-4 mr-1" />
                        Accept
                      </button>
                      <button
                        onClick={() => handleRejectBooking(booking._id)}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm flex items-center"
                      >
                        <XCircleIcon className="h-4 w-4 mr-1" />
                        Reject
                      </button>
                    </>
                  )}
                  
                  {booking.status === 'confirmed' && (
                    <button
                      onClick={() => handleStartJob(booking._id)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm flex items-center"
                    >
                      <ClockIcon className="h-4 w-4 mr-1" />
                      Start Job
                    </button>
                  )}
                  
                  {booking.status === 'in-progress' && (
                    <button
                      onClick={() => handleCompleteJob(booking._id)}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm flex items-center"
                    >
                      <CheckCircleIcon className="h-4 w-4 mr-1" />
                      Complete Job
                    </button>
                  )}
                  
                  <button
                    onClick={() => {
                      setSelectedBooking(booking);
                      setShowDetailsModal(true);
                    }}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition text-sm flex items-center"
                  >
                    <EyeIcon className="h-4 w-4 mr-1" />
                    Details
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6">
            <h2 className="text-2xl font-bold mb-4">Booking Details</h2>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Service</p>
                  <p className="font-medium">{selectedBooking.serviceId?.name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <div className="mt-1">
                    {getStatusBadge(selectedBooking.status, selectedBooking.isEmergency)}
                  </div>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-500">Customer</p>
                <p className="font-medium">{selectedBooking.customerId?.name}</p>
                <p className="text-sm text-gray-600 flex items-center mt-1">
                  <PhoneIcon className="h-4 w-4 mr-1" />
                  {selectedBooking.customerId?.phone}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Scheduled Time</p>
                <p className="font-medium">
                  {new Date(selectedBooking.scheduledTime).toLocaleString()}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Location</p>
                <p className="font-medium">{selectedBooking.location?.address}</p>
              </div>

              {selectedBooking.description && (
                <div>
                  <p className="text-sm text-gray-500">Additional Details</p>
                  <p className="font-medium">{selectedBooking.description}</p>
                </div>
              )}

              <div className="border-t pt-4">
                <p className="text-sm text-gray-500">Price Breakdown</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between">
                    <span>Base Price:</span>
                    <span>₹{selectedBooking.price?.base}</span>
                  </div>
                  {selectedBooking.price?.demandCharge > 0 && (
                    <div className="flex justify-between text-orange-600">
                      <span>Demand Charge:</span>
                      <span>+₹{selectedBooking.price?.demandCharge}</span>
                    </div>
                  )}
                  {selectedBooking.price?.emergencyCharge > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span>Emergency Charge:</span>
                      <span>+₹{selectedBooking.price?.emergencyCharge}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg pt-2 border-t">
                    <span>Total:</span>
                    <span>₹{selectedBooking.price?.total}</span>
                  </div>
                </div>
              </div>

              <div className="text-xs text-gray-400">
                Booking ID: {selectedBooking._id}
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedBooking(null);
                }}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProviderRequests;