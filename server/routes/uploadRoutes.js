const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const authMiddleware = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const uploadService = require('../services/uploadService');

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_FOLDERS = new Set(['students', 'avatars', 'logos', 'branding', 'general']);
const ALLOWED_REMOTE_IMAGE_HOSTS = new Set([
  'res.cloudinary.com',
  'images.unsplash.com',
  'lh3.googleusercontent.com'
]);

const publicPhotoRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many photo uploads from this device. Please wait a few minutes and try again.'
});
const authPhotoRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: 'Too many upload requests. Please wait a few minutes and try again.'
});
const MAX_PROXY_BYTES = 15 * 1024 * 1024; // 15MB hard cap for download-proxy

// In-memory Multer storage for streaming to Cloudinary or writing to local disk
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024 // 15MB limit
  },
  fileFilter: (req, file, cb) => {
    // Only accept image files with allowed mime types
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, WEBP) are allowed'), false);
    }
  }
});

/**
 * GET /api/upload/status
 * Check which storage provider is currently active
 */
router.get('/status', (req, res) => {
  const isCloud = uploadService.isCloudinaryConfigured();
  res.json({
    success: true,
    provider: isCloud ? 'cloudinary' : 'local',
    message: isCloud
      ? 'Cloudinary external cloud storage active'
      : 'Local disk storage fallback active (/uploads)'
  });
});

/**
 * POST /api/upload/photo
 * Upload a photo file (multipart/form-data) OR base64 data string (Authenticated users only)
 */
router.post('/photo', authMiddleware, authPhotoRateLimit, upload.single('photo'), async (req, res) => {
  try {
    const rawFolder = String(req.body.folder || 'students').trim().toLowerCase();
    let folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'students';
    // Restrict branding/logos folders strictly to Administrators
    if ((folder === 'logos' || folder === 'branding') && (!req.user || req.user.role !== 'admin')) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can upload branding or logo assets.'
      });
    }
    // Restrict students from uploading into institutional staff folders other than avatars/students
    if (req.user && req.user.role === 'student' && folder !== 'students' && folder !== 'avatars') {
      folder = 'students';
    }

    let fileBuffer = null;
    let ext = '.jpg';

    // 1. Multipart form upload via Multer
    if (req.file) {
      fileBuffer = req.file.buffer;
      const rawExt = (path.extname(req.file.originalname) || '').toLowerCase();
      ext = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : '.jpg';
    }
    // 2. Base64 data-URI payload in JSON body (strictly decoded & size-checked before passing to service)
    else if (req.body.data && typeof req.body.data === 'string') {
      const matches = req.body.data.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i);
      if (!matches || !matches[2]) {
        return res.status(400).json({
          success: false,
          message: 'Invalid image data format. Send a valid base64 JPEG, PNG, or WEBP data URI.'
        });
      }
      fileBuffer = Buffer.from(matches[2], 'base64');
      if (fileBuffer.length > 15 * 1024 * 1024) {
        return res.status(413).json({
          success: false,
          message: 'Uploaded image exceeds 15MB maximum limit.'
        });
      }
      const fmt = matches[1].toLowerCase();
      ext = fmt === 'png' ? '.png' : (fmt === 'webp' ? '.webp' : '.jpg');
    } else {
      return res.status(400).json({
        success: false,
        message: 'No photo provided. Send a file with field "photo" or base64 "data".'
      });
    }

    const verifiedExt = uploadService.detectVerifiedImageExt(fileBuffer);
    if (!verifiedExt) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image file signature. Only genuine JPEG, PNG, and WEBP images are allowed.'
      });
    }

    const url = await uploadService.uploadImage(fileBuffer, folder, verifiedExt || ext);
    const isCloud = uploadService.isCloudinaryConfigured();

    res.json({
      success: true,
      url,
      provider: isCloud ? 'cloudinary' : 'local',
      message: 'Photo uploaded successfully'
    });
  } catch (error) {
    console.error('[Upload Route Error]', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to upload photo'
    });
  }
});

/**
 * GET /api/upload/download-proxy?url=...&name=...
 * Streams local or remote image files as an attachment with high clarity
 * Avoids browser CORS / cross-origin blocking when saving to device gallery/downloads
 */
router.get('/download-proxy', authMiddleware, async (req, res) => {
  try {
    const rawUrl = req.query.url;
    let fileName = req.query.name || 'student_photo.jpg';

    if (!rawUrl || typeof rawUrl !== 'string') {
      return res.status(400).send('Missing url parameter');
    }

    // Sanitize filename to prevent header injection or directory traversal
    fileName = String(fileName).replace(/[\r\n/\\?%*:|"<>]/g, '_').trim() || 'student_photo.jpg';
    if (!/\.(jpe?g|png|webp|svg)$/i.test(fileName)) {
      fileName += '.jpg';
    }

    // 1. Handle local file paths (/uploads/...)
    if (rawUrl.startsWith('/uploads/')) {
      const sanitizedRelative = path.normalize(rawUrl).replace(/^(\.\.[\/\\])+/, '');
      const localFilePath = path.join(__dirname, '../../public', sanitizedRelative);

      const uploadsDir = path.resolve(__dirname, '../../public/uploads');
      const resolvedPath = path.resolve(localFilePath);
      if (!resolvedPath.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolvedPath)) {
        return res.status(404).send('Photo file not found');
      }

      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      return res.sendFile(resolvedPath);
    }

    // 2. Handle trusted remote HTTPS image URLs only (prevents SSRF)
    if (/^https:\/\//i.test(rawUrl)) {
      let parsedUrl;
      try {
        parsedUrl = new URL(rawUrl);
      } catch (_) {
        return res.status(400).send('Invalid url format');
      }

      const host = parsedUrl.hostname.toLowerCase();
      const configuredCloud = (process.env.CLOUDINARY_CLOUD_NAME || '').trim().toLowerCase();
      const isAllowedCloudinary = host === 'res.cloudinary.com' && (
        !configuredCloud || parsedUrl.pathname.toLowerCase().startsWith(`/${configuredCloud}/`)
      );
      const isAllowedHost = isAllowedCloudinary || host === 'images.unsplash.com' || host === 'lh3.googleusercontent.com';
      if (!isAllowedHost || parsedUrl.protocol !== 'https:') {
        return res.status(403).send('Remote image host is not permitted');
      }

      let fetchUrl = parsedUrl.toString();
      // Strip Cloudinary transformations to get original camera-quality master image
      if (host === 'res.cloudinary.com' && fetchUrl.includes('/image/upload/')) {
        fetchUrl = fetchUrl.replace(/\/image\/upload\/(?:c_[^/]+,)*w_\d+[^/]*\//i, '/image/upload/');
      } else if (host === 'images.unsplash.com') {
        parsedUrl.searchParams.set('w', '1600');
        parsedUrl.searchParams.set('q', '95');
        fetchUrl = parsedUrl.toString();
      }

      const remoteRes = await fetch(fetchUrl, { signal: AbortSignal.timeout(10000) });
      if (!remoteRes.ok) {
        return res.status(remoteRes.status).send('Failed to fetch remote image');
      }

      const contentType = (remoteRes.headers.get('content-type') || '').toLowerCase().split(';')[0].trim();
      const allowedProxyMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
      if (!allowedProxyMimes.has(contentType)) {
        return res.status(400).send('Remote resource is not a permitted raster image');
      }

      const declaredLen = Number(remoteRes.headers.get('content-length') || 0);
      if (declaredLen > MAX_PROXY_BYTES) {
        return res.status(413).send('Remote image exceeds maximum allowed size');
      }

      const reader = remoteRes.body && typeof remoteRes.body.getReader === 'function'
        ? remoteRes.body.getReader()
        : null;
      let buffer;
      if (reader) {
        const chunks = [];
        let totalBytes = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          totalBytes += value.byteLength;
          if (totalBytes > MAX_PROXY_BYTES) {
            await reader.cancel().catch(() => {});
            return res.status(413).send('Remote image exceeds maximum allowed size');
          }
          chunks.push(Buffer.from(value));
        }
        buffer = Buffer.concat(chunks);
      } else {
        const arrayBuffer = await remoteRes.arrayBuffer();
        if (arrayBuffer.byteLength > MAX_PROXY_BYTES) {
          return res.status(413).send('Remote image exceeds maximum allowed size');
        }
        buffer = Buffer.from(arrayBuffer);
      }

      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      return res.send(buffer);
    }

    return res.status(400).send('Invalid url format');
  } catch (error) {
    console.error('[Download Proxy Error]', error);
    res.status(500).send('Error streaming photo download');
  }
});

/**
 * POST /api/upload/public-student-photo
 * Public photo upload for standalone student self-submission page (images only, max 5MB, students folder)
 */
const publicPhotoUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedMimes.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only image files (JPEG, PNG, WEBP) are allowed'), false);
  }
});

router.post('/public-student-photo', publicPhotoRateLimit, publicPhotoUpload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No photo file provided.' });
    }
    const verifiedExt = uploadService.detectVerifiedImageExt(req.file.buffer);
    if (!verifiedExt) {
      return res.status(400).json({ success: false, message: 'Invalid image file signature. Only JPEG, PNG, and WEBP images are allowed.' });
    }
    const url = await uploadService.uploadImage(req.file.buffer, 'students', verifiedExt);
    const provider = uploadService.isCloudinaryConfigured() ? 'cloudinary' : 'local';
    res.json({
      success: true,
      url,
      provider
    });
  } catch (error) {
    console.error('[Public Photo Upload Error]', error);
    res.status(400).json({ success: false, message: error.message || 'Photo upload failed' });
  }
});

module.exports = router;
