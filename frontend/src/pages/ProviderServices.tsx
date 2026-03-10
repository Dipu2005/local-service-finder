import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { 
  PlusIcon, 
  PencilIcon, 
  TrashIcon,
  CurrencyRupeeIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

interface Service {
  _id: string;
  name: string;
  category: string;
  basePrice: number;
  description: string;
}

interface ProviderService {
  serviceId: Service;
  price: number;
  experience: number;
  description?: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  adminComments?: string;
  submittedAt: string;
}

const ProviderServices: React.FC = () => {
  const { user } = useAuth();
  const [myServices, setMyServices] = useState<ProviderService[]>([]);
  const [availableServices, setAvailableServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingService, setEditingService] = useState<ProviderService | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    serviceId: '',
    price: '',
    experience: '',
    description: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [servicesRes, availableRes] = await Promise.all([
        axios.get('http://localhost:5000/api/provider-services/my-services'),
        axios.get('http://localhost:5000/api/provider-services/available-services')
      ]);
      setMyServices(servicesRes.data || []);
      setAvailableServices(availableRes.data || []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.serviceId || !formData.price || !formData.experience) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      await axios.post('http://localhost:5000/api/provider-services/add-service', {
        serviceId: formData.serviceId,
        price: parseFloat(formData.price),
        experience: parseInt(formData.experience),
        description: formData.description
      });
      
      setShowAddModal(false);
      setFormData({ serviceId: '', price: '', experience: '', description: '' });
      toast.success('Service added successfully! Pending approval.');
      fetchData(); // Refresh list
    } catch (error: any) {
      console.error('Failed to add service:', error);
      toast.error(error.response?.data?.message || 'Failed to add service');
    }
  };

  const handleUpdateService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    
    try {
      await axios.put(
        `http://localhost:5000/api/provider-services/update-service/${editingService.serviceId._id}`,
        {
          price: parseFloat(formData.price),
          experience: parseInt(formData.experience),
          description: formData.description
        }
      );
      
      setEditingService(null);
      setFormData({ serviceId: '', price: '', experience: '', description: '' });
      toast.success('Service updated successfully! Pending re-approval.');
      fetchData();
    } catch (error: any) {
      console.error('Failed to update service:', error);
      toast.error(error.response?.data?.message || 'Failed to update service');
    }
  };

  const handleRemoveService = async (serviceId: string) => {
    if (!serviceId) {
      toast.error('Invalid service ID');
      return;
    }
    
    if (!window.confirm('Are you sure you want to remove this service?')) return;
    
    try {
      await axios.delete(`http://localhost:5000/api/provider-services/remove-service/${serviceId}`);
      toast.success('Service removed successfully');
      fetchData();
    } catch (error: any) {
      console.error('Failed to remove service:', error);
      toast.error(error.response?.data?.message || 'Failed to remove service');
    }
  };

  const openEditModal = (service: ProviderService) => {
    if (!service || !service.serviceId) {
      toast.error('Invalid service data');
      return;
    }
    
    setEditingService(service);
    setFormData({
      serviceId: service.serviceId._id,
      price: service.price?.toString() || '',
      experience: service.experience?.toString() || '',
      description: service.description || ''
    });
  };

  // Function to display status badge
  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'approved':
        return (
          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full flex items-center">
            <CheckCircleIcon className="h-3 w-3 mr-1" /> Approved
          </span>
        );
      case 'pending':
        return (
          <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full flex items-center">
            <ClockIcon className="h-3 w-3 mr-1" /> Pending Approval
          </span>
        );
      case 'rejected':
        return (
          <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full flex items-center">
            <XCircleIcon className="h-3 w-3 mr-1" /> Rejected
          </span>
        );
      default:
        return (
          <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs rounded-full">
            Unknown
          </span>
        );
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
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Services</h1>
          <p className="text-gray-600 mt-2">Manage the services you offer to customers</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Add New Service
        </button>
      </div>

      {/* Services Grid */}
      {!myServices || myServices.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="text-gray-400 mb-4">
            <svg className="h-16 w-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <h3 className="text-xl font-medium text-gray-900 mb-2">No Services Added Yet</h3>
          <p className="text-gray-500 mb-6">Start offering your services to customers by adding your first service.</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            Add Your First Service
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {myServices.map((service, index) => {
            // Add null check for service and serviceId
            if (!service || !service.serviceId) {
              console.warn('Invalid service data at index', index, service);
              return null;
            }
            
            return (
              <div key={service.serviceId._id || index} className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-semibold">{service.serviceId?.name || 'Unknown Service'}</h3>
                    <p className="text-sm text-gray-500 capitalize">{service.serviceId?.category || 'Uncategorized'}</p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => openEditModal(service)}
                      className="p-2 text-gray-600 hover:text-blue-600 transition"
                      disabled={service.approvalStatus === 'pending'}
                      title={service.approvalStatus === 'pending' ? 'Cannot edit while pending' : 'Edit service'}
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => handleRemoveService(service.serviceId?._id)}
                      className="p-2 text-gray-600 hover:text-red-600 transition"
                      title="Remove service"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <p className="text-gray-600 mb-4">
                  {service.description || service.serviceId?.description || 'No description provided'}
                </p>

                <div className="space-y-2">
                  <div className="flex items-center text-gray-700">
                    <CurrencyRupeeIcon className="h-5 w-5 mr-2 text-gray-400" />
                    <span className="font-semibold">₹{service.price || 0}</span>
                    <span className="text-sm text-gray-500 ml-2">
                      (Base: ₹{service.serviceId?.basePrice || 'N/A'})
                    </span>
                  </div>
                  <div className="flex items-center text-gray-700">
                    <ClockIcon className="h-5 w-5 mr-2 text-gray-400" />
                    <span>{service.experience || 0} years experience</span>
                  </div>
                </div>

                {/* Approval Status Display */}
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    {getStatusBadge(service.approvalStatus)}
                    <span className="text-xs text-gray-400">
                      Submitted: {service.submittedAt ? new Date(service.submittedAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                  
                  {/* Admin Feedback for Rejected Services */}
                  {service.adminComments && service.approvalStatus === 'rejected' && (
                    <div className="mt-3 p-3 bg-red-50 rounded-lg">
                      <p className="text-xs font-medium text-red-800 mb-1">Admin Feedback:</p>
                      <p className="text-xs text-red-700">{service.adminComments}</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Service Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold mb-4">Add New Service</h2>
            <form onSubmit={handleAddService}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Service Type
                  </label>
                  <select
                    name="serviceId"
                    value={formData.serviceId}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select a service</option>
                    {availableServices && availableServices.map(service => (
                      <option key={service._id} value={service._id}>
                        {service.name} (Base: ₹{service.basePrice})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Your Price (₹)
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    required
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter your price"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Years of Experience
                  </label>
                  <input
                    type="number"
                    name="experience"
                    value={formData.experience}
                    onChange={handleInputChange}
                    required
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., 5"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description (Optional)
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Describe your expertise in this service..."
                  />
                </div>

                <div className="bg-yellow-50 p-3 rounded-lg">
                  <p className="text-xs text-yellow-700">
                    <ClockIcon className="h-4 w-4 inline mr-1" />
                    New services will be pending approval before they go live.
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  Add Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Service Modal */}
      {editingService && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold mb-4">Edit Service</h2>
            <form onSubmit={handleUpdateService}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Service
                  </label>
                  <input
                    type="text"
                    value={editingService.serviceId?.name || 'Unknown Service'}
                    disabled
                    className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Your Price (₹)
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    required
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Years of Experience
                  </label>
                  <input
                    type="number"
                    name="experience"
                    value={formData.experience}
                    onChange={handleInputChange}
                    required
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description (Optional)
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="bg-yellow-50 p-3 rounded-lg">
                  <p className="text-xs text-yellow-700">
                    <ClockIcon className="h-4 w-4 inline mr-1" />
                    Updated services will need to be re-approved.
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  Update Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProviderServices;