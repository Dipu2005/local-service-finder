import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { 
  CheckCircleIcon, 
  XCircleIcon, 
  ClockIcon,
  UserIcon,
  CurrencyRupeeIcon,
  BriefcaseIcon,
  ChatBubbleLeftIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

interface PendingService {
  _id: string;
  providerId: string;
  providerName: string;
  providerEmail: string;
  serviceName: string;
  category: string;
  basePrice: number;
  requestedPrice: number;
  experience: number;
  description: string;
  submittedAt: string;
}

const AdminApprovals: React.FC = () => {
  const [pendingServices, setPendingServices] = useState<PendingService[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0
  });
  const [selectedService, setSelectedService] = useState<PendingService | null>(null);
  const [reviewComments, setReviewComments] = useState('');
  const [showReviewModal, setShowReviewModal] = useState(false);

  useEffect(() => {
    fetchPendingServices();
    fetchStats();
  }, []);

  const fetchPendingServices = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/provider-services/admin/pending-services');
      setPendingServices(response.data);
    } catch (error) {
      console.error('Failed to fetch pending services:', error);
      toast.error('Failed to load pending services');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/provider-services/admin/approval-stats');
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const handleReview = async (status: 'approved' | 'rejected') => {
    if (!selectedService) return;

    try {
      await axios.post('http://localhost:5000/api/provider-services/admin/review-service', {
        providerId: selectedService.providerId,
        serviceId: selectedService._id,
        status,
        comments: reviewComments
      });

      toast.success(`Service ${status} successfully`);
      setShowReviewModal(false);
      setSelectedService(null);
      setReviewComments('');
      fetchPendingServices();
      fetchStats();
    } catch (error) {
      console.error('Failed to review service:', error);
      toast.error('Failed to process review');
    }
  };

  const openReviewModal = (service: PendingService) => {
    setSelectedService(service);
    setShowReviewModal(true);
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
        <h1 className="text-3xl font-bold text-gray-900">Service Approvals</h1>
        <p className="text-gray-600 mt-2">Review and approve provider services</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 rounded-full">
              <ClockIcon className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-2xl font-semibold">{stats.pending}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-full">
              <CheckCircleIcon className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Approved</p>
              <p className="text-2xl font-semibold">{stats.approved}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-red-100 rounded-full">
              <XCircleIcon className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Rejected</p>
              <p className="text-2xl font-semibold">{stats.rejected}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-full">
              <BriefcaseIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-2xl font-semibold">{stats.total}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Pending Services List */}
      {pendingServices.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <CheckCircleIcon className="h-16 w-16 mx-auto text-green-500 mb-4" />
          <h3 className="text-xl font-medium text-gray-900 mb-2">All Caught Up!</h3>
          <p className="text-gray-500">No pending services to review.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingServices.map((service) => (
            <div key={service._id} className="bg-white rounded-lg shadow p-6">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    <h3 className="text-xl font-semibold">{service.serviceName}</h3>
                    <span className="ml-3 px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                      {service.category}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
                    <div className="flex items-center text-gray-600">
                      <UserIcon className="h-5 w-5 mr-2 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium">{service.providerName}</p>
                        <p className="text-xs text-gray-500">{service.providerEmail}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center text-gray-600">
                      <CurrencyRupeeIcon className="h-5 w-5 mr-2 text-gray-400" />
                      <div>
                        <p className="text-sm">
                          <span className="font-medium">₹{service.requestedPrice}</span>
                          <span className="text-xs text-gray-500 ml-2">
                            (Base: ₹{service.basePrice})
                          </span>
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center text-gray-600">
                      <BriefcaseIcon className="h-5 w-5 mr-2 text-gray-400" />
                      <span>{service.experience} years exp.</span>
                    </div>
                    
                    <div className="flex items-center text-gray-600">
                      <ClockIcon className="h-5 w-5 mr-2 text-gray-400" />
                      <span>{new Date(service.submittedAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {service.description && (
                    <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-700">{service.description}</p>
                    </div>
                  )}
                </div>

                <div className="mt-4 lg:mt-0 lg:ml-6 flex space-x-3">
                  <button
                    onClick={() => openReviewModal(service)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
                  >
                    Review
                  </button>
                  <button
                    onClick={() => {
                      setSelectedService(service);
                      handleReview('approved');
                    }}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => {
                      setSelectedService(service);
                      handleReview('rejected');
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Modal */}
      {showReviewModal && selectedService && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold mb-4">Review Service</h2>
            
            <div className="mb-4 p-4 bg-gray-50 rounded-lg">
              <p className="font-medium">{selectedService.serviceName}</p>
              <p className="text-sm text-gray-600">Provider: {selectedService.providerName}</p>
              <p className="text-sm text-gray-600">Requested Price: ₹{selectedService.requestedPrice}</p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <ChatBubbleLeftIcon className="h-4 w-4 inline mr-1" />
                Review Comments (Optional)
              </label>
              <textarea
                value={reviewComments}
                onChange={(e) => setReviewComments(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Add comments for the provider..."
              />
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowReviewModal(false);
                  setSelectedService(null);
                  setReviewComments('');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReview('approved')}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
              >
                Approve
              </button>
              <button
                onClick={() => handleReview('rejected')}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminApprovals;