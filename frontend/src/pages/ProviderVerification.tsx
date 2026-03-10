import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { 
  CloudArrowUpIcon, 
  CheckCircleIcon, 
  XCircleIcon,
  ClockIcon,
  DocumentTextIcon,
  PhotoIcon,
  IdentificationIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const ProviderVerification: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [verificationStatus, setVerificationStatus] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('identity');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchVerificationStatus();
  }, []);

  const fetchVerificationStatus = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/provider-verification/verification-status');
      setVerificationStatus(response.data);
    } catch (error) {
      console.error('Failed to fetch verification status:', error);
      toast.error('Failed to load verification status');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
    
    // Create preview URL for images
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
  };

  const handleIdentityUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedFile) {
      toast.error('Please select a file');
      return;
    }

    if (!documentType) {
      toast.error('Please select document type');
      return;
    }

    if (!documentNumber.trim()) {
      toast.error('Please enter document number');
      return;
    }

    // Validate file size (5MB max)
    if (selectedFile.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    const formData = new FormData();
    formData.append('identityFile', selectedFile);
    formData.append('documentType', documentType);
    formData.append('documentNumber', documentNumber);

    setUploading(true);
    try {
      const response = await axios.post(
        'http://localhost:5000/api/provider-verification/upload-identity', 
        formData, 
        {
          headers: { 
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      
      console.log('Upload response:', response.data);
      toast.success('Identity proof uploaded successfully');
      
      // Reset form
      setSelectedFile(null);
      setDocumentType('');
      setDocumentNumber('');
      setPreviewUrl(null);
      
      // Refresh status
      fetchVerificationStatus();
      
    } catch (error: any) {
      console.error('Upload failed:', error);
      console.error('Error response:', error.response?.data);
      toast.error(error.response?.data?.message || 'Failed to upload identity proof');
    } finally {
      setUploading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'verified':
        return <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full flex items-center">
          <CheckCircleIcon className="h-3 w-3 mr-1" /> Verified
        </span>;
      case 'pending':
        return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full flex items-center">
          <ClockIcon className="h-3 w-3 mr-1" /> Pending Review
        </span>;
      case 'rejected':
        return <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full flex items-center">
          <XCircleIcon className="h-3 w-3 mr-1" /> Rejected
        </span>;
      default:
        return null;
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
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Provider Verification</h1>
        <p className="text-gray-600 mt-2">Upload documents to verify your identity and services</p>
      </div>

      {/* Verification Status Summary */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h2 className="text-lg font-semibold mb-4">Verification Status</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="font-medium">Identity Verification</span>
              {verificationStatus?.identityVerified ? (
                <span className="text-green-600 flex items-center">
                  <CheckCircleIcon className="h-5 w-5 mr-1" /> Verified
                </span>
              ) : (
                <span className="text-yellow-600 flex items-center">
                  <ClockIcon className="h-5 w-5 mr-1" /> Pending
                </span>
              )}
            </div>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="font-medium">Documents Uploaded</span>
              <span className="text-blue-600 font-semibold">
                {verificationStatus?.identityProofs?.length || 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex -mb-px space-x-8">
          <button
            onClick={() => setActiveTab('identity')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'identity'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <IdentificationIcon className="h-5 w-5 inline mr-2" />
            Identity Proof
          </button>
          <button
            onClick={() => setActiveTab('services')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'services'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <DocumentTextIcon className="h-5 w-5 inline mr-2" />
            Service Proofs
          </button>
        </nav>
      </div>

      {/* Identity Proof Tab */}
      {activeTab === 'identity' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Upload Identity Proof</h2>
          
          <form onSubmit={handleIdentityUpload} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Document Type <span className="text-red-500">*</span>
              </label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select document type</option>
                <option value="aadhar">Aadhar Card</option>
                <option value="pan">PAN Card</option>
                <option value="driving_license">Driving License</option>
                <option value="passport">Passport</option>
                <option value="voter_id">Voter ID</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Document Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Enter document number"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload File (Image or PDF, max 5MB) <span className="text-red-500">*</span>
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-500 transition">
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept=".jpg,.jpeg,.png,.pdf"
                  className="hidden"
                  id="file-upload"
                  required
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <CloudArrowUpIcon className="h-12 w-12 mx-auto text-gray-400 mb-3" />
                  <p className="text-sm text-gray-600">
                    {selectedFile ? selectedFile.name : 'Click to upload or drag and drop'}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    PNG, JPG, PDF up to 5MB
                  </p>
                </label>
              </div>
              
              {/* Preview for images */}
              {previewUrl && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">Preview:</p>
                  <img 
                    src={previewUrl} 
                    alt="Preview" 
                    className="max-h-48 rounded-lg border border-gray-300"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center"
            >
              {uploading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Uploading...
                </>
              ) : (
                'Upload Identity Proof'
              )}
            </button>
          </form>

          {/* Existing Identity Proofs */}
          {verificationStatus?.identityProofs?.length > 0 && (
            <div className="mt-8">
              <h3 className="font-medium mb-3">Uploaded Documents</h3>
              <div className="space-y-3">
                {verificationStatus.identityProofs.map((proof: any, index: number) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium capitalize">{proof.documentType} - {proof.documentNumber}</p>
                        <p className="text-sm text-gray-500">
                          Uploaded: {new Date(proof.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                      {getStatusBadge(proof.verificationStatus)}
                    </div>
                    {proof.adminComments && (
                      <p className="mt-2 text-sm text-gray-600 bg-gray-50 p-2 rounded">
                        Admin feedback: {proof.adminComments}
                      </p>
                    )}
                    <a
                      href={proof.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center text-blue-600 hover:text-blue-700 text-sm"
                    >
                      <DocumentTextIcon className="h-4 w-4 mr-1" />
                      View Document
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Service Proofs Tab */}
      {activeTab === 'services' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Service Proofs</h2>
          
          {verificationStatus?.services?.length > 0 ? (
            verificationStatus.services.map((service: any, index: number) => (
              <div key={index} className="border rounded-lg p-4 mb-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-medium">{service.serviceName || 'Service'}</h3>
                    <p className="text-sm text-gray-500">Status: {service.approvalStatus}</p>
                  </div>
                  {service.hasProofDocuments ? (
                    <span className="text-green-600 text-sm flex items-center">
                      <CheckCircleIcon className="h-4 w-4 mr-1" /> Documents Uploaded
                    </span>
                  ) : (
                    <span className="text-yellow-600 text-sm flex items-center">
                      <ClockIcon className="h-4 w-4 mr-1" /> No Documents
                    </span>
                  )}
                </div>

                {service.proofDocuments?.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm font-medium mb-2">Uploaded Documents:</p>
                    <div className="grid grid-cols-2 gap-2">
                      {service.proofDocuments.map((doc: any, idx: number) => (
                        <a
                          key={idx}
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center p-2 bg-gray-50 rounded hover:bg-gray-100"
                        >
                          <PhotoIcon className="h-4 w-4 mr-2 text-gray-500" />
                          <span className="text-sm truncate">Document {idx + 1}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {service.proofDescription && (
                  <p className="mt-2 text-sm text-gray-600 bg-gray-50 p-2 rounded">
                    Description: {service.proofDescription}
                  </p>
                )}
              </div>
            ))
          ) : (
            <p className="text-center text-gray-500 py-8">No services added yet</p>
          )}
        </div>
      )}
    </div>
  );
};

export default ProviderVerification;