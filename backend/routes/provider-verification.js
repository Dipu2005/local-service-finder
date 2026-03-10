import express from 'express';
import Provider from '../models/Provider.js';
import auth from '../middleware/auth.js';
import { uploadIdentityProof } from '../config/cloudinary.js';

const router = express.Router();

// Upload identity proof
router.post('/upload-identity', auth, uploadIdentityProof.single('identityFile'), async (req, res) => {
  try {
    console.log('='.repeat(50));
    console.log('📤 UPLOAD IDENTITY PROOF REQUEST');
    console.log('='.repeat(50));
    
    // Debug logging
    console.log('📋 Request body:', req.body);
    console.log('📎 Request file:', req.file);
    console.log('👤 User ID:', req.user?._id);
    console.log('👤 User Role:', req.user?.role);
    console.log('👤 User Email:', req.user?.email);
    
    if (req.user.role !== 'provider') {
      console.log('❌ Access denied - User is not a provider');
      return res.status(403).json({ message: 'Access denied' });
    }

    const { documentType, documentNumber } = req.body;
    console.log('📄 Document Type:', documentType);
    console.log('🔢 Document Number:', documentNumber);

    if (!documentType || !documentNumber) {
      console.log('❌ Missing required fields');
      return res.status(400).json({ message: 'Document type and number are required' });
    }

    if (!req.file) {
      console.log('❌ No file uploaded');
      return res.status(400).json({ message: 'No file uploaded' });
    }

    console.log('✅ File uploaded to Cloudinary:');
    console.log('   - Path:', req.file.path);
    console.log('   - Filename:', req.file.filename);
    console.log('   - Size:', req.file.size, 'bytes');
    console.log('   - Mimetype:', req.file.mimetype);

    let provider = await Provider.findOne({ userId: req.user._id });
    
    if (!provider) {
      console.log('🆕 Provider profile not found, creating new one...');
      provider = new Provider({
        userId: req.user._id,
        services: [],
        status: 'offline',
        location: req.user.location || {
          type: 'Point',
          coordinates: [77.5946, 12.9716]
        }
      });
    } else {
      console.log('✅ Existing provider found:', provider._id);
    }

    // Add identity proof
    provider.identityProofs.push({
      documentType,
      documentNumber,
      fileUrl: req.file.path,
      publicId: req.file.filename,
      verificationStatus: 'pending',
      uploadedAt: new Date()
    });

    console.log('💾 Saving provider with new identity proof...');
    await provider.save();
    console.log('✅ Provider saved successfully');

    const newProof = provider.identityProofs[provider.identityProofs.length - 1];
    console.log('📄 New proof ID:', newProof._id);

    res.json({
      message: 'Identity proof uploaded successfully',
      proof: newProof
    });
  } catch (error) {
    console.error('='.repeat(50));
    console.error('❌ ERROR UPLOADING IDENTITY PROOF');
    console.error('='.repeat(50));
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    
    // Check for specific Cloudinary errors
    if (error.code === 'ENOENT') {
      console.error('❌ File system error - possibly Cloudinary configuration issue');
    }
    
    res.status(500).json({ 
      message: 'Server error while uploading identity proof',
      error: error.message,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
  }
});

// Get verification status
router.get('/verification-status', auth, async (req, res) => {
  try {
    console.log('='.repeat(50));
    console.log('📊 VERIFICATION STATUS REQUEST');
    console.log('='.repeat(50));
    console.log('👤 User ID:', req.user?._id);
    console.log('👤 User Role:', req.user?.role);
    console.log('👤 User Email:', req.user?.email);
    
    if (req.user.role !== 'provider') {
      console.log('❌ Access denied - User is not a provider');
      return res.status(403).json({ message: 'Access denied' });
    }

    console.log('🔍 Finding provider...');
    const provider = await Provider.findOne({ userId: req.user._id })
      .populate('services.serviceId');

    if (!provider) {
      console.log('❌ Provider not found');
      return res.status(404).json({ message: 'Provider not found' });
    }

    console.log('✅ Provider found:', provider._id);
    console.log('📄 Identity proofs count:', provider.identityProofs?.length || 0);
    console.log('📄 Services count:', provider.services?.length || 0);

    const verificationStatus = {
      identityVerified: provider.identityVerified || false,
      identityProofs: provider.identityProofs || [],
      services: provider.services.map(s => {
        const serviceInfo = {
          serviceId: s.serviceId?._id,
          serviceName: s.serviceId?.name || 'Unknown Service',
          approvalStatus: s.approvalStatus,
          hasProofDocuments: (s.proofDocuments?.length || 0) > 0,
          proofDocuments: s.proofDocuments || [],
          proofDescription: s.proofDescription
        };
        
        if (s.serviceId) {
          console.log(`   - Service: ${s.serviceId.name}, Status: ${s.approvalStatus}`);
        }
        
        return serviceInfo;
      })
    };

    console.log('✅ Verification status prepared successfully');
    res.json(verificationStatus);
  } catch (error) {
    console.error('='.repeat(50));
    console.error('❌ ERROR FETCHING VERIFICATION STATUS');
    console.error('='.repeat(50));
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    
    res.status(500).json({ 
      message: 'Server error while fetching verification status',
      error: error.message
    });
  }
});

export default router;