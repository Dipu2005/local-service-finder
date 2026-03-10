import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  CheckCircleIcon, 
  XCircleIcon,
  ClockIcon,
  IdentificationIcon,
  DocumentTextIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const AdminVerifications: React.FC = () => {
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [comments, setComments] = useState('');

  useEffect(() => {
    fetchPendingVerifications();
  }, []);

  const fetchPendingVerifications = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/provider-verification/admin/pending-verifications');
      setPendingVerifications(response.data);
    } catch (error) {
      console.error('Failed to fetch verifications:', error);
      toast.error('Failed to load pending verifications');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (item: any, status: 'verified' | 'rejected') => {
    try {
      if (item.type === 'identity') {
        await axios.post('http://localhost:5000/api/provider-verification/admin/verify-identity', {
          providerId: item.providerId,
          proofId: item._id,
          status,
          comments
        });
      }
      
      toast.success(`Identity ${status} successfully`);
      setShowModal(false);
      setSelectedItem(null);
      setComments('');
      fetchPendingVerifications();
    } catch (error) {
      console.error('Verification failed:', error);
      toast.error('Failed to process verification');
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
        <h1 className="text-3xl font-bold text-gray-900">Pending Verifications</h1>
        <p className="text-gray-600 mt-2">Review and verify provider documents</p>
      </div>

      {pendingVerifications.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <CheckCircleIcon className="h-16 w-16 mx-auto text-green-500 mb-4" />
          <h3 className="text-xl font-medium text-gray-900 mb-2">All Caught Up!</h3>
          <p className="text-gray-500">No pending verifications to review.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingVerifications.map((item: any) => (
            <div key={item._id} className="bg-white rounded-lg shadow p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    {item.type === 'identity' ? (
                      <IdentificationIcon className="h-5 w-5 text-blue-500 mr-2" />
                    ) : (
                      <DocumentTextIcon className="h-5 w-5 text-green-500 mr-2" />
                    )}
                    <h3 className="text-lg font-semibold">
                      {item.type === 'identity' ? 'Identity Verification' : 'Service Proof'}
                    </h3>
                    <span className="ml-3 px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                      Pending
                    </span>
                  </div>

                  <p className="text-sm text-gray-600">
                    Provider: {item.providerName} ({item.providerEmail})
                  </p>

                  {item.type === 'identity' ? (
                    <>
                      <p className="text-sm text-gray-600 mt-1">
                        Document: {item.documentType} - {item.documentNumber}
                      </p>
                      <a
                        href={item.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center text-blue-600 hover:text-blue-700 text-sm"
                      >
                        <EyeIcon className="h-4 w-4 mr-1" />
                        View Document
                      </a>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-gray-600 mt-1">
                        Service: {item.serviceName}
                      </p>
                      {item.proofDescription && (
                        <p className="text-sm text-gray-500 mt-1">{item.proofDescription}</p>
                      )}
                      <div className="mt-2 flex space-x-2">
                        {item.proofDocuments?.map((doc: any, idx: number) => (
                          <a
                            key={idx}
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center px-3 py-1 bg-gray-100 rounded-lg text-sm hover:bg-gray-200"
                          >
                            <DocumentTextIcon className="h-4 w-4 mr-1" />
                            Document {idx + 1}
                          </a>
                        ))}
                      </div>
                    </>
                  )}

                  <p className="text-xs text-gray-400 mt-2">
                    Submitted: {new Date(item.uploadedAt).toLocaleString()}
                  </p>
                </div>

                <div className="ml-4 flex space-x-2">
                  <button
                    onClick={() => {
                      setSelectedItem(item);
                      setShowModal(true);
                    }}
                    className="px-3 py-1 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                  >
                    Review
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Modal */}
      {showModal && selectedItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold mb-4">Review Verification</h2>
            
            <div className="mb-4">
              <p className="font-medium">Provider: {selectedItem.providerName}</p>
              <p className="text-sm text-gray-600">Type: {selectedItem.type}</p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Comments (Optional)
              </label>
              <textarea
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Add feedback for the provider..."
              />
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowModal(false);
                  setSelectedItem(null);
                  setComments('');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleVerify(selectedItem, 'rejected')}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Reject
              </button>
              <button
                onClick={() => handleVerify(selectedItem, 'verified')}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Verify
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminVerifications;