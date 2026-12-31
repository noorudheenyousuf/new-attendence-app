const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Timetable = require('../models/Timetable');
const ActivityLog = require('../models/ActivityLog');
const AppSettings = require('../models/AppSettings');
const Student = require('../models/Student');
const authMiddleware = require('../middleware/auth');
const { createRateLimiter, accountKey } = require('../middleware/rateLimit');
const { signSession, renewStudentSession, setAuthCookie, clearAuthCookie } = require('../config/jwt');
const { caseInsensitiveRegex, sanitizeImageUrl } = require('../utils/caseHelper');
const { generateOtp, hashOtp, verifyOtpHash, maskPhone, maskAccountHint, sendOtpSms } = require('../services/otpService');

// Only stops automated floods. A whole school can share one address; wrong passwords are counted per account instead.
const authRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: 'Too many authentication attempts. Please wait 15 minutes and try again.'
});
const passwordChangeRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many password change attempts. Please wait 15 minutes and try again.',
  keyOf: accountKey
});
const otpRequestRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many OTP requests. Please wait 15 minutes before requesting another code.'
});
const otpResetRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many password reset attempts. Please wait 15 minutes and try again.'
});

const getGoogleClientId = () => {
  try {
    require('dotenv').config();
  } catch (e) {}
  return (process.env.GOOGLE_CLIENT_ID || '').trim();
};

const LOGIN_TRIES = 10;
const LOGIN_WAIT_MS = 15 * 60 * 1000;

// Counts a try before the password is compared, so many tries at once cannot slip past the limit.
// Returns false after 10 wrong passwords in a row; the account opens again 15 minutes after the last one.
async function claimLoginTry(userId) {
  const cutoff = new Date(Date.now() - LOGIN_WAIT_MS);
  const now = new Date();
  const addTry = async () => (await User.updateOne(
    { _id: userId, loginAttemptAt: { $gt: cutoff }, loginAttempts: { $lt: LOGIN_TRIES } },
    { $inc: { loginAttempts: 1 }, $set: { loginAttemptAt: now } }
  )).modifiedCount > 0;
  if (await addTry()) return true;
  const fresh = await User.updateOne(
    { _id: userId, $or: [{ loginAttemptAt: null }, { loginAttemptAt: { $lte: cutoff } }] },
    { $set: { loginAttempts: 1, loginAttemptAt: now } }
  );
  // Another request may have just started the count
  return fresh.modifiedCount > 0 || addTry();
}

// Students sign in on the student page and staff on the teacher page. Returns the refusal, or null.
function wrongPortal(portal, role) {
  const wantsStudent = portal === 'student';
  if (!portal || wantsStudent === (role === 'student')) return null;
  return {
    success: false,
    code: 'WRONG_PORTAL',
    message: wantsStudent
      ? 'This is a teacher account. Please sign in on the teacher page.'
      : 'This is a student account. Please sign in on the student page.'
  };
}

// @route   POST /api/auth/logout
// @desc    Clear HttpOnly session cookie
router.post('/logout', (req, res) => {
  clearAuthCookie(res, req);
  res.json({ success: true, message: 'Logged out successfully' });
});

// @route   GET /api/auth/google-client-id
// @desc    Returns configured Google Client ID to frontend for Google Identity Services initialization
router.get('/google-client-id', (req, res) => {
  res.json({
    clientId: getGoogleClientId()
  });
});

// @route   POST /api/auth/register
// @desc    Register a new user (Supports admin, teacher, and student registration via email or username)
router.post('/register', authRateLimit, async (req, res) => {
  try {
    const { name, email, username, phone, password, role: requestedRole, portal } = req.body;
    const isStudentPortal = portal === 'student' || requestedRole === 'student';

    const rawIdentifier = typeof (email || username) === 'string' ? String(email || username).trim() : '';
    if (!name || typeof name !== 'string' || !rawIdentifier || !password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: isStudentPortal
          ? 'Please provide full name, username or email, and password'
          : 'Please provide full name, email, and password'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
    }

    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawIdentifier);
    let normalizedEmail = undefined;
    let normalizedUsername = undefined;

    if (looksLikeEmail) {
      normalizedEmail = rawIdentifier.toLowerCase();
    } else if (isStudentPortal || username) {
      normalizedUsername = rawIdentifier.toLowerCase().replace(/\s+/g, '');
      if (normalizedUsername.length < 3) {
        return res.status(400).json({ success: false, message: 'Username must be at least 3 characters long' });
      }
    } else {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
    }

    // Check if email or username already exists
    const dupQuery = [];
    if (normalizedEmail) dupQuery.push({ email: normalizedEmail });
    if (normalizedUsername) dupQuery.push({ username: normalizedUsername });
    if (dupQuery.length > 0) {
      const existingUser = await User.findOne({ $or: dupQuery });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: normalizedEmail ? 'An account with this email already exists' : 'This username is already taken. Please choose another.'
        });
      }
    }

    // A matching student profile only decides the role. The email is unverified here, so the profile is linked
    // later by Google sign-in, a Connect Code, or DOB/phone verification.
    const existingStudent = normalizedEmail
      ? await Student.exists({ 'personalDetails.studentEmail': normalizedEmail, isPrivate: { $ne: true } })
      : null;

    let role;
    if (isStudentPortal || existingStudent) {
      role = 'student';
      const refusal = wrongPortal(portal, role);
      if (refusal) return res.status(403).json(refusal);
    } else {
      const userCount = await User.countDocuments();
      const isFirstAccount = userCount === 0;
      if (isFirstAccount) {
        role = 'admin';
      } else if (process.env.ALLOW_OPEN_TEACHER_SIGNUP === 'true') {
        role = 'teacher';
      } else {
        return res.status(403).json({
          success: false,
          message: 'Teacher accounts must be added by your school administrator first. Ask your Admin to add your email in the Teachers directory, or switch to the Student Portal to register as a student.'
        });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const userPayload = {
      name: name.trim(),
      password: hashedPassword,
      role,
      isFirstAccount: role === 'admin',
      phone: phone ? String(phone).replace(/\D/g, '').slice(-10) : ''
    };
    if (normalizedEmail) userPayload.email = normalizedEmail;
    if (normalizedUsername) userPayload.username = normalizedUsername;

    const user = await User.create(userPayload);

    const token = signSession(user);
    setAuthCookie(res, req, token, user);

    res.status(201).json({
      success: true,
      message: role === 'admin' ? 'Admin account created successfully!' : (role === 'student' ? 'Student account registered successfully!' : 'Teacher account registered successfully!'),
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email || '',
        username: user.username || '',
        phone: user.phone || '',
        role: user.role,
        avatarUrl: user.avatarUrl,
        isFirstAccount: user.isFirstAccount,
        studentRef: user.studentRef
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/auth/login
// @desc    Login with Email / Username & Password
router.post('/login', authRateLimit, async (req, res) => {
  try {
    const { email, password, portal } = req.body;
    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'Please enter your username/email and password' });
    }

    const trimmedInput = email.trim();
    const lowerInput = trimmedInput.toLowerCase();
    // Search by email or username (allow 'admin' alias only for default seeded admin@school.internal)
    const query = [
      { email: lowerInput },
      { username: lowerInput }
    ];
    if (lowerInput === 'admin') {
      query.push({ role: 'admin', email: 'admin@school.internal' });
    }
    let user = await User.findOne({ $or: query }).select('+password');
    if (!user) {
      // A display name is accepted only when exactly one account has it
      const sameName = await User.find({ name: caseInsensitiveRegex(trimmedInput) }).limit(2).select('+password');
      if (sameName.length === 1) user = sameName[0];
    }

    if (!user || !user.password) {
      return res.status(401).json({ success: false, message: 'Invalid username/email or password' });
    }

    if (!await claimLoginTry(user._id)) {
      return res.status(429).json({ success: false, message: 'Wrong password entered 10 times. Please wait 15 minutes, or ask your school for a new password.' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid username/email or password' });
    }

    await User.updateOne({ _id: user._id }, { $set: { loginAttempts: 0, loginAttemptAt: null } });

    const refusal = wrongPortal(portal, user.role);
    if (refusal) return res.status(403).json(refusal);

    const token = signSession(user);
    setAuthCookie(res, req, token, user);

    res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      portal: portal || (user.role === 'student' ? 'student' : 'teacher'),
      user: {
        id: user._id,
        name: user.name,
        email: user.email || '',
        username: user.username || '',
        phone: user.phone || '',
        role: user.role,
        avatarUrl: user.avatarUrl,
        isFirstAccount: user.isFirstAccount,
        studentRef: user.studentRef
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/auth/google
// @desc    Cryptographically verify Google ID Token or Access Token & Authenticate User
router.post('/google', authRateLimit, async (req, res) => {
  try {
    const { credential, access_token, portal, role: requestedRole } = req.body;

    if (!credential && !access_token) {
      return res.status(400).json({
        success: false,
        message: 'Google authentication credential or access token is required.'
      });
    }

    const clientId = getGoogleClientId();
    if (!clientId) {
      return res.status(400).json({
        success: false,
        message: 'GOOGLE_CLIENT_ID is not configured on the server. Please configure it in .env.'
      });
    }

    let email = null;
    let name = null;
    let picture = null;
    let sub = null;
    let emailVerified = false;

    if (credential && typeof credential === 'string') {
      try {
        const client = new OAuth2Client(clientId);
        const ticket = await client.verifyIdToken({
          idToken: credential,
          audience: clientId
        });
        const payload = ticket.getPayload();
        email = payload.email;
        name = payload.name;
        picture = payload.picture;
        sub = payload.sub;
        emailVerified = payload.email_verified === true;
      } catch (err) {
        console.error('[Google Verification Failed]', err.message);
        return res.status(401).json({
          success: false,
          message: 'Google authentication verification failed.'
        });
      }
    } else if (access_token && typeof access_token === 'string') {
      // 1. Cryptographically verify access_token audience (aud/azp) against GOOGLE_CLIENT_ID to prevent Confused Deputy replay
      try {
        const tokenInfoRes = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(access_token)}`
        );
        if (!tokenInfoRes.ok) {
          return res.status(401).json({
            success: false,
            message: 'Failed to verify Google access token with Google identity server.'
          });
        }
        const tokenInfo = await tokenInfoRes.json();
        const audMatches = tokenInfo.aud === clientId || tokenInfo.azp === clientId;
        if (!audMatches) {
          return res.status(401).json({
            success: false,
            message: 'Google access token audience mismatch.'
          });
        }
        emailVerified = tokenInfo.email_verified === true || tokenInfo.email_verified === 'true';

        // 2. Fetch profile metadata from UserInfo endpoint
        const googleRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${access_token}` }
        });
        if (!googleRes.ok) {
          return res.status(401).json({
            success: false,
            message: 'Failed to fetch Google user profile.'
          });
        }
        const data = await googleRes.json();
        email = data.email || tokenInfo.email;
        name = data.name;
        picture = data.picture;
        sub = data.sub || tokenInfo.sub;
        if (data.email_verified === false) emailVerified = false;
      } catch (err) {
        return res.status(401).json({
          success: false,
          message: 'Error communicating with Google OAuth verification service.'
        });
      }
    }

    if (!email || !emailVerified) {
      return res.status(401).json({
        success: false,
        message: 'A verified Google email address is required to sign in.'
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check if user exists in database
    let user = await User.findOne({
      $or: [
        { email: normalizedEmail },
        ...(sub ? [{ googleId: sub }] : [])
      ]
    });

    if (!user) {
      const isStudentPortal = portal === 'student' || requestedRole === 'student';
      const existingStudent = await Student.findOne({
        'personalDetails.studentEmail': normalizedEmail,
        isPrivate: { $ne: true },
        $or: [{ userId: null }, { userId: { $exists: false } }]
      });

      let role;
      if (isStudentPortal || existingStudent) {
        role = 'student';
        const refusal = wrongPortal(portal, role);
        if (refusal) return res.status(403).json(refusal);
      } else {
        const userCount = await User.countDocuments();
        const isFirstAccount = userCount === 0;
        if (isFirstAccount) {
          role = 'admin';
        } else if (process.env.ALLOW_OPEN_TEACHER_SIGNUP === 'true') {
          role = 'teacher';
        } else {
          return res.status(403).json({
            success: false,
            message: 'Your Google email is not registered in the faculty directory yet. Please ask your school administrator to add your email under Teachers first.'
          });
        }
      }

      user = await User.create({
        name: name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        password: '',
        role,
        isFirstAccount: role === 'admin',
        googleId: sub,
        avatarUrl: sanitizeImageUrl(picture),
        studentRef: existingStudent ? existingStudent._id : null
      });

      if (existingStudent) {
        existingStudent.userId = user._id;
        await existingStudent.save();
      }
    } else {
      // Prevent Google account takeover if already bound to a different Google subject ID
      if (sub && user.googleId && user.googleId !== sub) {
        return res.status(403).json({
          success: false,
          message: 'This account is already linked to a different Google identity.'
        });
      }
      const refusal = wrongPortal(portal, user.role);
      if (refusal) return res.status(403).json(refusal);

      // Connect existing profile with Google authentication
      let modified = false;
      if (sub && !user.googleId) {
        user.googleId = sub;
        modified = true;
      }
      const safePic = sanitizeImageUrl(picture);
      if (safePic && user.avatarUrl !== safePic) {
        user.avatarUrl = safePic;
        modified = true;
      }
      if (name && (!user.name || user.name.toLowerCase() === 'teacher' || (user.email && user.name === user.email.split('@')[0]))) {
        user.name = name;
        modified = true;
      }
      if (!user.studentRef && user.role === 'student') {
        const existingStudent = await Student.findOne({
          'personalDetails.studentEmail': normalizedEmail,
          isPrivate: { $ne: true },
          $or: [{ userId: null }, { userId: { $exists: false } }]
        });
        if (existingStudent) {
          user.studentRef = existingStudent._id;
          existingStudent.userId = user._id;
          await existingStudent.save();
          // Whoever set this password never proved they own the email, so it must not open the linked profile
          user.password = '';
          user.passwordChangedAt = new Date();
          modified = true;
        }
      }
      if (modified) await user.save();
    }

    const token = signSession(user);
    setAuthCookie(res, req, token, user);

    res.json({
      success: true,
      message: `Authenticated with Google as ${user.name}`,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        classTeacherOf: user.classTeacherOf || '',
        assignedClasses: user.assignedClasses || [],
        assignedSubjects: user.assignedSubjects || [],
        googleConnected: Boolean(user.googleId),
        isFirstAccount: user.isFirstAccount,
        studentRef: user.studentRef
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    renewStudentSession(res, req, user);
    const allSubjects = await Subject.find({}).lean();
    const allClasses = await Class.find({}).lean();
    const normName = (user.name || '').trim().toLowerCase();
    const normEmail = (user.email || '').trim().toLowerCase();
    const tSubs = allSubjects.filter(s => {
      const sTeacher = (s.teacher || '').trim().toLowerCase();
      const sOwner = (s.ownerEmail || '').trim().toLowerCase();
      return (normName && sTeacher === normName) || (normEmail && sOwner === normEmail);
    });
    const assignedSubjects = Array.from(new Set(tSubs.map(s => s.name.trim()).filter(Boolean)));
    const classesFromSubs = tSubs.flatMap(s => s.assignedClasses || []);
    const classesAsClassTeacher = allClasses.filter(c => (c.classTeacher || '').trim().toLowerCase() === normName).map(c => c.name);
    const assignedClasses = Array.from(new Set([...classesFromSubs, ...classesAsClassTeacher].map(c => String(c).trim()).filter(Boolean)));
    const classTeacherOf = user.classTeacherOf || classesAsClassTeacher[0] || '';
    res.json({
      success: true,
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        role: user.role,
        avatarUrl: user.avatarUrl,
        classTeacherOf,
        assignedClasses,
        assignedSubjects,
        createdAt: user.createdAt,
        googleConnected: Boolean(user.googleId),
        isFirstAccount: user.isFirstAccount,
        studentRef: user.studentRef
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/auth/profile
// @desc    USER DIRECTIVE: Consolidated Profile Editing for all accounts
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, email, avatarUrl, phone, assignedSubjects, classTeacherOf } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const oldName = user.name;
    const isAdmin = user.role === 'admin';
    const isStaff = user.role === 'admin' || user.role === 'teacher';
    const settings = await AppSettings.findOne().lean();
    const canManageSchool = isAdmin || Boolean(settings && settings.allowNonAdminEditDelete);

    if (name && typeof name === 'string' && name.trim()) {
      const cleanNewName = name.trim();
      if (cleanNewName.toLowerCase() !== (oldName || '').trim().toLowerCase()) {
        // Prevent spoofing another staff member's display name (used in legacy name-based lookups)
        const staffNameCollision = await User.findOne({
          _id: { $ne: user._id },
          role: { $in: ['admin', 'teacher'] },
          name: caseInsensitiveRegex(cleanNewName)
        }).select('_id').lean();
        if (staffNameCollision) {
          return res.status(400).json({
            success: false,
            message: `Display name "${cleanNewName}" is already in use by another staff member.`
          });
        }
      }
      user.name = cleanNewName;
    }
    const nameChanged = Boolean(user.name && user.name !== oldName);

    if (typeof avatarUrl !== 'undefined') {
      user.avatarUrl = sanitizeImageUrl(avatarUrl);
    }
    if (typeof phone !== 'undefined') {
      user.phone = String(phone).trim();
    }

    // Class Teacher & Subject Assignments: strictly forbidden for students; requires Admin or allowNonAdminEditDelete (and non-admins cannot hijack another teacher's class)
    if (typeof classTeacherOf !== 'undefined') {
      if (!isStaff) {
        return res.status(403).json({ success: false, message: 'Students cannot modify class teacher assignments' });
      }
      const newCT = String(classTeacherOf).trim();
      const oldCT = (user.classTeacherOf || '').trim();
      if (newCT.toLowerCase() !== oldCT.toLowerCase()) {
        if (!canManageSchool) {
          return res.status(403).json({ success: false, message: 'Only administrators can change Class Teacher assignments' });
        }
        if (newCT && !isAdmin) {
          const targetCls = await Class.findOne({ name: caseInsensitiveRegex(newCT), isPrivate: { $ne: true } }).lean();
          const currentHolder = (targetCls && targetCls.classTeacher) ? targetCls.classTeacher.trim() : '';
          if (currentHolder && currentHolder !== 'Not Assigned' && currentHolder.toLowerCase() !== oldName.toLowerCase()) {
            return res.status(403).json({
              success: false,
              message: `Class "${newCT}" is already assigned to ${currentHolder}. Only an Admin can reassign it.`
            });
          }
        }
        user.classTeacherOf = newCT;

        try {
          if (newCT) {
            await User.updateMany({ _id: { $ne: user._id }, classTeacherOf: caseInsensitiveRegex(newCT) }, { $set: { classTeacherOf: '' } });
            if (oldCT && oldCT.toLowerCase() !== newCT.toLowerCase()) {
              await Class.updateMany({ name: caseInsensitiveRegex(oldCT), classTeacher: oldName, isPrivate: { $ne: true } }, { $set: { classTeacher: 'Not Assigned', classTeacherEmail: '' } });
            }
            await Class.updateMany({ name: caseInsensitiveRegex(newCT), isPrivate: { $ne: true } }, { $set: { classTeacher: user.name, classTeacherEmail: (user.email || '').toLowerCase().trim() } });
          } else if (oldCT) {
            await Class.updateMany({ name: caseInsensitiveRegex(oldCT), classTeacher: oldName, isPrivate: { $ne: true } }, { $set: { classTeacher: 'Not Assigned', classTeacherEmail: '' } });
          }
        } catch (ctErr) {
          console.error('[Class Teacher Sync Error]', ctErr);
        }
      }
    }

    // Email edit: Admin can edit email; check uniqueness
    if (typeof email !== 'undefined' && typeof email === 'string' && email.trim()) {
      const normalizedEmail = email.toLowerCase().trim();
      if (normalizedEmail !== (user.email || '').toLowerCase().trim()) {
        if (user.role !== 'admin') {
          return res.status(403).json({ success: false, message: 'Only administrators can change email addresses' });
        }
        const existing = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
        if (existing) {
          return res.status(400).json({ success: false, message: `Email "${normalizedEmail}" is already in use by another account.` });
        }
        user.email = normalizedEmail;
      }
    }

    // Assigned Subjects edit (Staff only, requires Admin or allowNonAdminEditDelete)
    if (typeof assignedSubjects !== 'undefined') {
      if (!isStaff) {
        return res.status(403).json({ success: false, message: 'Students cannot modify subject assignments' });
      }
      if (canManageSchool) {
        user.assignedSubjects = Array.isArray(assignedSubjects)
          ? assignedSubjects.map(s => String(s).trim()).filter(Boolean)
          : (typeof assignedSubjects === 'string' && assignedSubjects.trim() ? assignedSubjects.split(',').map(s => s.trim()).filter(Boolean) : []);
      }
    }

    await user.save();

    if (nameChanged && isStaff) {
      try {
        const userEmailLower = (user.email || '').toLowerCase().trim();
        const attFilter = userEmailLower ? { markedBy: oldName, markedByEmail: { $in: ['', userEmailLower] } } : { markedBy: oldName };
        const subFilter = userEmailLower ? { teacher: oldName, teacherEmail: { $in: ['', userEmailLower] } } : { teacher: oldName };
        const clsFilter = userEmailLower ? { classTeacher: oldName, classTeacherEmail: { $in: ['', userEmailLower] } } : { classTeacher: oldName };
        await Attendance.updateMany(attFilter, { markedBy: user.name });
        await Subject.updateMany(subFilter, { teacher: user.name });
        await Class.updateMany(clsFilter, { classTeacher: user.name });
        if (userEmailLower) {
          await Timetable.updateMany({ teacherEmail: userEmailLower }, { teacher: user.name });
        }
      } catch (cascadeErr) {
        console.error('[Profile Cascade Error]', cascadeErr);
      }
    }

    try {
      await ActivityLog.create({
        action: `Profile Updated: ${user.name}`,
        details: `Updated personal details`,
        performedBy: user.name,
        performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
        role: user.role,
        entityType: 'settings',
        canUndo: false
      });
    } catch (_) {}

    res.json({
      success: true,
      message: 'Profile updated successfully!',
      user: {
        id: user._id,
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        role: user.role,
        avatarUrl: user.avatarUrl,
        classTeacherOf: user.classTeacherOf || '',
        assignedClasses: user.assignedClasses || [],
        assignedSubjects: user.assignedSubjects || [],
        createdAt: user.createdAt,
        googleConnected: Boolean(user.googleId),
        isFirstAccount: user.isFirstAccount,
        studentRef: user.studentRef
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/auth/change-password
// @desc    Change logged-in user password
router.put('/change-password', authMiddleware, passwordChangeRateLimit, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long' });
    }

    const user = await User.findById(req.user._id).select('+password +passwordChangedAt');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Strictly enforce currentPassword verification whenever the user has an existing local password
    if (user.password) {
      if (!currentPassword || typeof currentPassword !== 'string') {
        return res.status(400).json({ success: false, message: 'Current password is required' });
      }
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.passwordChangedAt = new Date();
    await user.save();

    const freshToken = signSession(user);
    setAuthCookie(res, req, freshToken, user);

    res.json({ success: true, message: 'Password changed successfully', token: freshToken });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

const OTP_LOOKUP_SELECT = '+password +resetOtpHash +resetOtpExpires +resetOtpAttempts +passwordChangedAt';
const GENERIC_OTP_LOOKUP_ERROR = 'No matching account found for the provided details. Please verify your registered phone number and username/email.';

// Helper: Locate user by 10-digit phone number (parent mobile, student phone, or user phone) and optional identifier
async function findUserForOtpReset(phone, identifier) {
  const digits = String(phone || '').replace(/\D/g, '').slice(-10);
  if (!/^\d{10}$/.test(digits)) {
    return { error: 'Please enter a valid 10-digit phone number' };
  }

  let targetUser = null;
  const trimmedId = String(identifier || '').trim().toLowerCase();

  if (trimmedId) {
    targetUser = await User.findOne({
      $or: [{ email: trimmedId }, { username: trimmedId }]
    }).select(OTP_LOOKUP_SELECT);
    if (!targetUser) {
      return { error: GENERIC_OTP_LOOKUP_ERROR };
    }
    // Verify phone belongs to this user or their linked student profile
    const userPhoneDigits = String(targetUser.phone || '').replace(/\D/g, '').slice(-10);
    let phoneMatches = userPhoneDigits === digits;
    if (!phoneMatches) {
      const student = targetUser.studentRef
        ? await Student.findById(targetUser.studentRef).lean()
        : await Student.findOne({ userId: targetUser._id }).lean();
      if (student) {
        const candidatePhones = [
          student.familyDetails?.fatherMobile,
          student.personalDetails?.studentPhone,
          student.familyDetails?.motherNumber,
          student.familyDetails?.guardianNumber
        ].map(p => String(p || '').replace(/\D/g, '').slice(-10));
        phoneMatches = candidatePhones.includes(digits);
      }
    }
    if (!phoneMatches) {
      return { error: GENERIC_OTP_LOOKUP_ERROR };
    }
    return { user: targetUser, digits };
  }

  // Lookup by phone number across Student records (parent/student phone) or User.phone
  const matchingStudent = await Student.findOne({
    isPrivate: { $ne: true },
    $or: [
      { 'familyDetails.fatherMobile': digits },
      { 'personalDetails.studentPhone': digits },
      { 'familyDetails.motherNumber': digits },
      { 'familyDetails.guardianNumber': digits }
    ]
  }).sort({ createdAt: -1 }).lean();

  if (matchingStudent) {
    if (matchingStudent.userId) {
      targetUser = await User.findById(matchingStudent.userId).select(OTP_LOOKUP_SELECT);
    }
    if (!targetUser && matchingStudent.personalDetails?.studentEmail) {
      targetUser = await User.findOne({ email: matchingStudent.personalDetails.studentEmail.toLowerCase() }).select(OTP_LOOKUP_SELECT);
    }
    if (!targetUser) {
      targetUser = await User.findOne({ studentRef: matchingStudent._id }).select(OTP_LOOKUP_SELECT);
    }
  }

  if (!targetUser) {
    targetUser = await User.findOne({ phone: digits }).select(OTP_LOOKUP_SELECT);
  }

  if (!targetUser) {
    return { error: GENERIC_OTP_LOOKUP_ERROR };
  }

  return { user: targetUser, digits };
}

// @route   POST /api/auth/forgot-password/request-otp
// @desc    Send a 6-digit OTP to registered parent/student phone number
router.post('/forgot-password/request-otp', otpRequestRateLimit, async (req, res) => {
  try {
    const { phone, identifier } = req.body;
    const lookup = await findUserForOtpReset(phone, identifier);
    if (lookup.error) {
      return res.status(404).json({ success: false, message: lookup.error });
    }

    const { user, digits } = lookup;
    const otp = generateOtp();
    user.resetOtpHash = hashOtp(otp);
    user.resetOtpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
    user.resetOtpAttempts = 0;
    await user.save();

    const smsResult = await sendOtpSms(digits, otp, 'Password Reset');
    const isDevConsole = process.env.NODE_ENV === 'development' && smsResult.provider === 'console-dev';

    if (!smsResult.delivered && !isDevConsole) {
      return res.status(503).json({
        success: false,
        message: 'SMS OTP service is not configured on the server. Please contact your school administrator to reset your password.'
      });
    }

    res.json({
      success: true,
      maskedPhone: smsResult.maskedPhone || maskPhone(digits),
      accountHint: maskAccountHint(user.username || user.email || user.name),
      delivered: smsResult.delivered,
      message: smsResult.delivered
        ? `A 6-digit OTP has been sent to ${smsResult.maskedPhone}.`
        : `OTP generated for ${smsResult.maskedPhone} (check local server console in development mode).`
    });
  } catch (error) {
    console.error('[Forgot Password Request OTP Error]', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/auth/forgot-password/reset-password
// @desc    Verify OTP and reset user password
router.post('/forgot-password/reset-password', otpResetRateLimit, async (req, res) => {
  try {
    const { phone, identifier, otp, newPassword } = req.body;
    if (!otp || !/^\d{6}$/.test(String(otp).trim())) {
      return res.status(400).json({ success: false, message: 'Please enter the 6-digit OTP' });
    }
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long' });
    }

    const lookup = await findUserForOtpReset(phone, identifier);
    if (lookup.error) {
      return res.status(404).json({ success: false, message: lookup.error });
    }

    const { user } = lookup;
    if (!user.resetOtpHash || !user.resetOtpExpires) {
      return res.status(400).json({ success: false, message: 'No active OTP found. Please request a new OTP.' });
    }
    if (new Date() > new Date(user.resetOtpExpires)) {
      await User.updateOne(
        { _id: user._id },
        { $set: { resetOtpHash: '', resetOtpExpires: null, resetOtpAttempts: 0 } }
      );
      return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new OTP.' });
    }

    // Atomically claim an attempt slot BEFORE comparing OTP to block parallel race-condition brute-force
    const claimedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        resetOtpExpires: { $gt: new Date() },
        resetOtpAttempts: { $lt: 5 }
      },
      { $inc: { resetOtpAttempts: 1 } },
      { returnDocument: 'after' }
    ).select(OTP_LOOKUP_SELECT);

    if (!claimedUser || !claimedUser.resetOtpHash) {
      await User.updateOne(
        { _id: user._id },
        { $set: { resetOtpHash: '', resetOtpExpires: null } }
      );
      return res.status(429).json({ success: false, message: 'Too many failed OTP attempts. Please request a new OTP.' });
    }

    const isOtpValid = await verifyOtpHash(String(otp).trim(), claimedUser.resetOtpHash);
    if (!isOtpValid) {
      if ((claimedUser.resetOtpAttempts || 0) >= 5) {
        await User.updateOne(
          { _id: user._id },
          { $set: { resetOtpHash: '', resetOtpExpires: null } }
        );
      }
      return res.status(400).json({ success: false, message: 'Invalid OTP. Please check and try again.' });
    }

    const salt = await bcrypt.genSalt(10);
    const newHashedPassword = await bcrypt.hash(newPassword, salt);
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          password: newHashedPassword,
          loginAttempts: 0,
          loginAttemptAt: null,
          passwordChangedAt: new Date(),
          resetOtpHash: '',
          resetOtpExpires: null,
          resetOtpAttempts: 0
        }
      }
    );

    res.json({
      success: true,
      message: 'Password reset successfully! You can now sign in with your new password.'
    });
  } catch (error) {
    console.error('[Forgot Password Reset Error]', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
