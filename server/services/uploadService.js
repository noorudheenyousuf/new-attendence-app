const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloudinary = require('cloudinary').v2;

// Check if external cloud storage is configured
function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

// Initialize Cloudinary if credentials are present
if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
  console.log('[Storage Service] Cloudinary External Storage initialized.');
} else {
  console.log('[Storage Service] Cloudinary keys not found in .env. Using Local Uploads Fallback (/uploads).');
}

/**
 * Verify binary image magic bytes (JPEG, PNG, WEBP) to block MIME-type spoofing.
 * Returns normalized extension ('.jpg' | '.png' | '.webp') or null if invalid.
 */
function detectVerifiedImageExt(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return '.jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return '.png';
  }
  // WEBP: RIFF....WEBP
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    return '.webp';
  }
  return null;
}

/**
 * Upload a verified image Buffer to external Cloudinary or local disk
 * @param {Buffer} fileBuffer - Verified image Buffer
 * @param {string} folder - 'students' | 'avatars' | 'logos' | 'branding' | 'general'
 * @param {string} originalExt - '.jpg' | '.png' | '.webp'
 * @returns {Promise<string>} Public HTTPS or local URL to save in MongoDB
 */
async function uploadImage(fileBuffer, folder = 'students', originalExt = '.jpg') {
  const sanitizedFolder = String(folder || 'general').replace(/[^a-zA-Z0-9_-]/g, '') || 'general';

  let buf = fileBuffer;
  if (typeof buf === 'string') {
    const matches = buf.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i);
    if (!matches || !matches[2]) {
      throw new Error('Invalid image data format. Only JPEG, PNG, and WEBP images are allowed.');
    }
    buf = Buffer.from(matches[2], 'base64');
  }

  const verifiedExt = detectVerifiedImageExt(buf);
  if (!verifiedExt) {
    throw new Error('Invalid or corrupted image file. Only genuine JPEG, PNG, and WEBP images are allowed.');
  }

  // 1. CLOUDINARY EXTERNAL CLOUD STORAGE (strictly upload_stream from Buffer — never file path or remote URL strings)
  if (isCloudinaryConfigured()) {
    try {
      return await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: `registerly/${sanitizedFolder}`,
            resource_type: 'image',
            transformation: [
              { quality: 'auto:good' },
              { fetch_format: 'auto' }
            ]
          },
          (error, result) => {
            if (error) return reject(error);
            resolve(result.secure_url);
          }
        );
        uploadStream.end(buf);
      });
    } catch (err) {
      // Not kept on the server's own disk instead: that is wiped at every restart, and the photo would vanish later
      console.error('[Cloudinary Upload Error]', err);
      throw new Error('The photo could not be saved. Please try again in a moment.');
    }
  }

  // 2. LOCAL DISK STORAGE FALLBACK (offline / local development)
  const uploadsDir = path.join(__dirname, '../../public/uploads', sanitizedFolder);
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const randSuffix = crypto.randomBytes(6).toString('hex');
  const filename = `${sanitizedFolder}_${Date.now()}_${randSuffix}${verifiedExt}`;
  const targetPath = path.join(uploadsDir, filename);

  await fs.promises.writeFile(targetPath, buf);

  // Returns relative URL accessible through express.static('/uploads')
  return `/uploads/${sanitizedFolder}/${filename}`;
}

// What the photo store (Cloudinary) is using now
function photoUsage() {
  return cloudinary.api.usage({ timeout: 10000 });
}

module.exports = {
  photoUsage,
  isCloudinaryConfigured,
  detectVerifiedImageExt,
  uploadImage
};
