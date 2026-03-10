import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  CalendarIcon, 
  MapPinIcon, 
  CurrencyRupeeIcon,
  XCircleIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { Booking } from '../types';
import toast from 'react-hot-toast';

const Bookings: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<string>('all');
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [cancellationReason, setCancellationReason] = useState<string>('');
  const [cancelling, setCancelling] = useState<boolean>(false);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async (): Promise<void> => {
    try {
      const response = await axios.get('http://localhost:5000/api/bookings/my-bookings');
      setBookings(response.data);
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelClick = (booking: Booking) => {
    setSelectedBooking(booking);
    setShowCancelModal(true);
  };

  const handleCancelBooking = async () => {
    if (!selectedBooking) return;
    
    if (!cancellationReason.trim()) {
      toast.error('Please provide a reason for cancellation');
      return;
    }

    setCancelling(true);
    try {
      await axios.patch(`http://localhost:5000/api/bookings/${selectedBooking._id}/status`, {
        status: 'cancelled',
        cancellationReason
      });

      toast.success('Booking cancelled successfully');
      setShowCancelModal(false);
      setCancellationReason('');
      fetchBookings(); // Refresh the list
    } catch (error: any) {
      console.error('Failed to cancel booking:', error);
      toast.error(error.response?.data?.message || 'Failed to cancel booking');
    } finally {
      setCancelling(false);
    }
  };

  const getStatusColor = (status: string): string => {
    switch(status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-blue-100 text-blue-800';
      case 'in-progress': return 'bg-purple-100 text-purple-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'emergency': return 'bg-red-100 text-red-800 font-bold';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const canCancel = (booking: Booking): boolean => {
    const allowedStatuses = ['pending', 'confirmed'];
    const bookingTime = new Date(booking.scheduledTime).getTime();
    const now = new Date().getTime();
    const hoursUntilBooking = (bookingTime - now) / (1000 * 60 * 60);
    
    return allowedStatuses.includes(booking.status) && hoursUntilBooking > 2; // Can cancel up to 2 hours before
  };

  const getCancellationMessage = (booking: Booking): string => {
    if (booking.status === 'cancelled') return 'Already cancelled';
    if (!canCancel(booking)) {
      const bookingTime = new Date(booking.scheduledTime).getTime();
      const now = new Date().getTime();
      const hoursUntilBooking = (bookingTime - now) / (1000 * 60 * 60);
      
      if (hoursUntilBooking <= 2 && hoursUntilBooking > 0) {
        return 'Cannot cancel within 2 hours of service';
      } else if (hoursUntilBooking <= 0) {
        return 'Cannot cancel past service time';
      }
    }
    return '';
  };

  const filteredBookings = bookings.filter(booking => {
    if (filter === 'all') return true;
    return booking.status === filter;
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
        <h1 className="text-3xl font-bold text-gray-900">My Bookings</h1>
        <p className="text-gray-600 mt-2">Track and manage your service bookings</p>
      </div>

      {/* Cancellation Policy Notice */}
      <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6 rounded-lg">
        <div className="flex">
          <div className="flex-shrink-0">
            <ClockIcon className="h-5 w-5 text-blue-600" />
          </div>
          <div className="ml-3">
            <p className="text-sm text-blue-700">
              <span className="font-medium">Cancellation Policy:</span> Free cancellation up to 2 hours before scheduled service. 
              Late cancellations may affect your trust score.
            </p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 border-b border-gray-200 overflow-x-auto">
        <nav className="flex -mb-px space-x-8">
          {['all', 'pending', 'confirmed', 'in-progress', 'completed', 'cancelled'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`py-2 px-1 border-b-2 font-medium text-sm capitalize whitespace-nowrap transition-colors duration-200 ${
                filter === tab
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab === 'all' ? 'All' : tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Bookings List */}
      <div className="space-y-4">
        {filteredBookings.map((booking) => (
          <div key={booking._id} className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow duration-200">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between">
              <div className="flex-1">
                <div className="flex items-center flex-wrap gap-2 mb-2">
                  <h3 className="text-lg font-semibold">{booking.serviceId?.name || 'Service'}</h3>
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(booking.status)}`}>
                    {booking.status}
                  </span>
                  {booking.isEmergency && (
                    <span className="bg-red-600 text-white text-xs px-2 py-1 rounded-full animate-pulse">
                      EMERGENCY
                    </span>
                  )}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  <div className="flex items-center text-gray-600">
                    <CalendarIcon className="h-5 w-5 mr-2 flex-shrink-0" />
                    <span>
                      {booking.scheduledTime 
                        ? new Date(booking.scheduledTime).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short'
                          })
                        : 'Date not set'}
                    </span>
                  </div>
                  <div className="flex items-center text-gray-600">
                    <MapPinIcon className="h-5 w-5 mr-2 flex-shrink-0" />
                    <span className="truncate">{booking.location?.address || 'Address not set'}</span>
                  </div>
                  <div className="flex items-center text-gray-600">
                    <CurrencyRupeeIcon className="h-5 w-5 mr-2 flex-shrink-0" />
                    <span className="font-semibold">₹{booking.price?.total?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>

                {booking.providerId && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Provider:</span> {booking.providerId.userId?.name || 'Not assigned'}
                    </p>
                  </div>
                )}

                {booking.cancellationReason && booking.status === 'cancelled' && (
                  <div className="mt-3 p-3 bg-red-50 rounded-lg">
                    <p className="text-xs font-medium text-red-800 mb-1">Cancellation Reason:</p>
                    <p className="text-xs text-red-700">{booking.cancellationReason}</p>
                  </div>
                )}
              </div>

              <div className="mt-4 md:mt-0 md:ml-6 flex flex-wrap gap-2">
                {booking.status === 'pending' && (
                  <button 
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all duration-200 text-sm hover:scale-105"
                    onClick={() => console.log('Confirm booking:', booking._id)}
                  >
                    Confirm
                  </button>
                )}
                
                {canCancel(booking) && (
                  <button 
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all duration-200 text-sm hover:scale-105 flex items-center"
                    onClick={() => handleCancelClick(booking)}
                  >
                    <XCircleIcon className="h-4 w-4 mr-1" />
                    Cancel
                  </button>
                )}
                
                {!canCancel(booking) && booking.status !== 'cancelled' && booking.status !== 'completed' && (
                  <div className="px-3 py-2 bg-gray-100 text-gray-500 rounded-lg text-xs flex items-center">
                    <ClockIcon className="h-3 w-3 mr-1" />
                    {getCancellationMessage(booking)}
                  </div>
                )}
                
                {booking.status === 'completed' && !booking.rating && (
                  <button 
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all duration-200 text-sm hover:scale-105"
                    onClick={() => console.log('Rate booking:', booking._id)}
                  >
                    Rate Service
                  </button>
                )}
                
                <button 
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all duration-200 text-sm hover:scale-105"
                  onClick={() => console.log('View details:', booking._id)}
                >
                  Details
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredBookings.length === 0 && (
          <div className="text-center py-12 bg-white rounded-lg">
            <CalendarIcon className="h-16 w-16 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 text-lg">No bookings found.</p>
            <p className="text-gray-400 text-sm mt-2">Try changing your filter or book a new service.</p>
          </div>
        )}
      </div>

      {/* Cancellation Confirmation Modal */}
      {showCancelModal && selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center mb-4">
              <div className="bg-red-100 p-2 rounded-full mr-3">
                <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Cancel Booking</h2>
            </div>
            
            <div className="mb-4 p-4 bg-gray-50 rounded-lg">
              <p className="font-medium">{selectedBooking.serviceId?.name}</p>
              <p className="text-sm text-gray-600">
                {new Date(selectedBooking.scheduledTime).toLocaleString()}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                Provider: {selectedBooking.providerId?.userId?.name || 'Not assigned'}
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for Cancellation <span className="text-red-500">*</span>
              </label>
              <select
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent mb-2"
              >
                <option value="">Select a reason</option>
                <option value="Changed my mind">Changed my mind</option>
                <option value="Found another provider">Found another provider</option>
                <option value="Schedule conflict">Schedule conflict</option>
                <option value="Emergency situation">Emergency situation</option>
                <option value="Service no longer needed">Service no longer needed</option>
                <option value="Other">Other</option>
              </select>
              
              {cancellationReason === 'Other' && (
                <textarea
                  placeholder="Please specify your reason"
                  value={cancellationReason === 'Other' ? '' : cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              )}
            </div>

            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <ClockIcon className="h-5 w-5 text-yellow-400" />
                </div>
                <div className="ml-3">
                  <p className="text-sm text-yellow-700">
                    <strong>Note:</strong> Frequent cancellations may affect your trust score. 
                    Your provider has been notified about this cancellation.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowCancelModal(false);
                  setSelectedBooking(null);
                  setCancellationReason('');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                disabled={cancelling}
              >
                Keep Booking
              </button>
              <button
                onClick={handleCancelBooking}
                disabled={!cancellationReason || cancelling}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {cancelling ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Cancelling...
                  </>
                ) : (
                  <>
                    <XCircleIcon className="h-4 w-4 mr-1" />
                    Confirm Cancellation
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Bookings;