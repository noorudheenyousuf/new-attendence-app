require('dotenv').config();
const express = require('express');
const compression = require('compression');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const connectDB = require('./config/db');
const { removeOldEvents } = require('./utils/retention');
const seedInitialData = require('./utils/seed');

const app = express();
const PORT = process.env.PORT || 5000;
const { ensureClassSubjects } = require('./utils/subjectSync');
const { isTrustedRemoteImageUrl, sanitizeImageUrl, sanitizeMongoObject } = require('./utils/caseHelper');

// Configure reverse-proxy trust safely so req.ip cannot be spoofed directly
const rawTrustProxy = process.env.TRUST_PROXY;
if (rawTrustProxy !== undefined) {
  app.set('trust proxy', rawTrustProxy === 'true' ? 1 : (rawTrustProxy === 'false' ? false : Number(rawTrustProxy) || 1));
} else if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
} else {
  app.set('trust proxy', false);
}

// Ensure public/uploads directory exists
const uploadsDir = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Security & Body Middleware
app.disable('x-powered-by');
app.use(compression());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' https://accounts.google.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com; " +
    "font-src 'self' data: https://fonts.gstatic.com; " +
    "img-src 'self' data: blob: https:; " +
    "connect-src 'self' https://accounts.google.com https://oauth2.googleapis.com https://www.googleapis.com https://fonts.googleapis.com https://fonts.gstatic.com https://res.cloudinary.com https://images.unsplash.com https://lh3.googleusercontent.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; " +
    "worker-src 'self' blob:; " +
    "frame-src 'self' https://accounts.google.com; " +
    "object-src 'none'; " +
    "base-uri 'self'; " +
    "frame-ancestors 'self'"
  );
  if (process.env.NODE_ENV === 'production' || req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

app.use(cors((req, callback) => {
  const origin = req.header('Origin');
  if (!origin) {
    return callback(null, { origin: false, credentials: true });
  }
  if (allowedOrigins.includes(origin)) {
    return callback(null, { origin: true, credentials: true });
  }
  if (allowedOrigins.length === 0) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const reqHost = String(req.headers.host || '').toLowerCase();
      const rawFwdHost = String(req.headers['x-forwarded-host'] || '');
      const fwdHost = rawFwdHost.split(',')[0].trim().toLowerCase();
      if (originHost && (originHost === reqHost || (fwdHost && originHost === fwdHost))) {
        return callback(null, { origin: true, credentials: true });
      }
    } catch (_) {}
  }
  return callback(Object.assign(new Error('Not allowed by CORS'), { statusCode: 403 }));
}));

// Use 15MB limit strictly on upload routes; 1MB everywhere else (backup routes parse their own body after the admin check)
app.use('/api/upload', express.json({ limit: '15mb' }), express.urlencoded({ limit: '15mb', extended: true }));
const jsonBody = express.json({ limit: '1mb' });
app.use((req, res, next) => (req.path.startsWith('/api/backup/') ? next() : jsonBody(req, res, next)));
app.use(express.urlencoded({ limit: '1mb', extended: true }));

// Global NoSQL operator & prototype-pollution sanitizer on all incoming request objects
app.use((req, res, next) => {
  if (req.body && typeof req.body === 'object') sanitizeMongoObject(req.body);
  if (req.query && typeof req.query === 'object') sanitizeMongoObject(req.query);
  if (req.params && typeof req.params === 'object') sanitizeMongoObject(req.params);
  next();
});

// Serve static frontend files and uploaded media
app.use('/uploads', (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; sandbox");
  next();
}, express.static(uploadsDir));

// Serve dynamic PWA and Device Icons (for mobile homescreens, desktop PWAs, and favicons)
app.get(['/manifest-icon-192.png', '/manifest-icon-512.png', '/api/app-icon', '/favicon.ico'], async (req, res) => {
  try {
    const AppSettings = require('./models/AppSettings');
    const settings = await AppSettings.findOne();
    if (settings && settings.appLogo) {
      const logo = settings.appLogo.trim();
      if (logo.startsWith('/uploads/') || logo.startsWith('/icons/')) {
        const resolvedPublic = path.resolve(path.join(__dirname, '..', 'public'));
        const localPath = path.resolve(path.join(__dirname, '..', 'public', logo));
        if (localPath.startsWith(resolvedPublic + path.sep) && fs.existsSync(localPath)) {
          res.setHeader('Cache-Control', 'public, max-age=60');
          return res.sendFile(localPath);
        }
      } else if (isTrustedRemoteImageUrl(logo)) {
        return res.redirect(logo);
      }
    }
  } catch (err) {}
  res.sendFile(path.join(__dirname, '../public/icons/mamba-logo.png'));
});

// Dynamic Web App Manifest reflecting custom App Name & App Logo for devices
app.get('/manifest.json', async (req, res) => {
  try {
    const AppSettings = require('./models/AppSettings');
    const settings = await AppSettings.findOne();
    const manifestPath = path.join(__dirname, '../public/manifest.json');
    let manifestData = {};
    if (fs.existsSync(manifestPath)) {
      manifestData = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    }
    if (settings) {
      if (settings.appName) {
        manifestData.name = settings.appName;
        manifestData.short_name = settings.appName;
      }
      const iconUrl = sanitizeImageUrl(settings.appLogo, '/icons/mamba-logo.png') || '/icons/mamba-logo.png';
      const iconExt = path.extname(iconUrl.split('?')[0]).toLowerCase();
      const mime = iconExt === '.png' ? 'image/png' : (iconExt === '.webp' ? 'image/webp' : (iconExt === '.svg' ? 'image/svg+xml' : 'image/jpeg'));
      manifestData.icons = [
        {
          src: iconUrl,
          sizes: "192x192",
          type: mime,
          purpose: "any"
        },
        {
          src: iconUrl,
          sizes: "512x512",
          type: mime,
          purpose: "any"
        },
        {
          src: iconUrl,
          sizes: "192x192",
          type: mime,
          purpose: "maskable"
        },
        {
          src: iconUrl,
          sizes: "512x512",
          type: mime,
          purpose: "maskable"
        }
      ];
    }
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    // An app installed from the student page always opens the student page
    if (req.query.portal === 'student') {
      manifestData.id = '/?portal=student';
      manifestData.start_url = '/?portal=student';
      manifestData.name = manifestData.short_name = `${manifestData.name} Student`;
    }
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.json(manifestData);
  } catch (err) {
    res.sendFile(path.join(__dirname, '../public/manifest.json'));
  }
});

// Ensure browsers never serve a stale cached Service Worker script
app.get('/sw.js', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.sendFile(path.join(__dirname, '../public/sw.js'));
});

app.use(express.static(path.join(__dirname, '../public')));

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/api/classes', require('./routes/classRoutes'));
app.use('/api/subjects', require('./routes/subjectRoutes'));
app.use('/api/students', require('./routes/studentRoutes'));
app.use('/api/teachers', require('./routes/teacherRoutes'));
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/backup', require('./routes/backupRoutes'));
app.use('/api/workspace', require('./routes/workspaceRoutes'));
app.use('/api/logs', require('./routes/logRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/timetable', require('./routes/timetableRoutes'));
app.use('/api/student-portal', require('./routes/studentPortalRoutes'));
app.use('/api/announcements', require('./routes/announcementRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/promotion', require('./routes/promotionRoutes'));
app.use('/api/push', require('./routes/pushRoutes'));

// Fallback for SPA routing
app.use((req, res, next) => {
  if (req.path && req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: 'API endpoint not found' });
  }
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Centralized Error Handler (prevents stack trace leakage from Multer, CORS, JSON parser, or unhandled errors)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err && err.name === 'MulterError') {
    const msg = err.code === 'LIMIT_FILE_SIZE'
      ? 'Uploaded file exceeds the maximum allowed size.'
      : 'Invalid file upload payload.';
    return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ success: false, message: msg });
  }

  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request payload is too large.' });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ success: false, message: 'Malformed JSON request body.' });
  }

  if (err && err.message === 'Not allowed by CORS') {
    return res.status(403).json({ success: false, message: 'Origin not permitted by CORS policy.' });
  }

  if (err && /Only image files/i.test(err.message || '')) {
    return res.status(400).json({ success: false, message: err.message });
  }

  console.error('[Unhandled Server Error]', err);
  return res.status(err.statusCode || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : (err.message || 'Internal server error')
  });
});

// Start only when run directly, so tests can load the app without touching the configured database
if (require.main === module) {
  connectDB()
    .then(seedInitialData)
    .then(ensureClassSubjects)
    .then(() => {
      const tidy = () => removeOldEvents().catch(error => console.error('[Old Events]', error.message));
      setInterval(tidy, 24 * 60 * 60 * 1000).unref();
      return tidy();
    })
    .catch(error => console.error('[Startup Error]', error));
  // Class reminders are looked for twice a minute while the server is awake
  const { tick } = require('./services/pushService');
  setInterval(() => tick().catch(error => console.error('[Push]', error.message)), 30 * 1000).unref();
  app.listen(PORT, () => {
    console.log(`[REGISTERLY] Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
