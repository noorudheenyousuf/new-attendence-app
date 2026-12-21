const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const User = require('../models/User');
const AppSettings = require('../models/AppSettings');
const ActivityLog = require('../models/ActivityLog');
const authMiddleware = require('../middleware/auth');
const staffMiddleware = require('../middleware/staff');
const optionalAuth = require('../middleware/optionalAuth');
const { caseInsensitiveRegex } = require('../utils/caseHelper');
const { renameSubjectReferences } = require('../utils/renameHelper');

async function canModifyPublicResource(user) {
  if (user && user.role === 'admin') return true;
  const settings = await AppSettings.findOne().lean();
  return Boolean(settings && settings.allowNonAdminEditDelete);
}

// @route   GET /api/subjects
// @desc    Get subjects sorted by custom order (supports ?scope=private, ?scope=public, or default all accessible)
router.get('/', optionalAuth, async (req, res) => {
  try {
    const userEmail = (req.user && req.user.email) ? req.user.email.toLowerCase().trim() : '';
    const isAdmin = Boolean(req.user && req.user.role === 'admin');
    const { scope } = req.query;

    let query = {};
    if (scope === 'private') {
      if (!userEmail) return res.json({ success: true, data: [] });
      query = isAdmin ? { isPrivate: true } : { isPrivate: true, ownerEmail: userEmail };
    } else if (scope === 'public') {
      query = { isPrivate: { $ne: true } };
    } else {
      if (isAdmin) {
        query = {}; // Admins see all subjects
      } else {
        query = userEmail
          ? { $or: [{ isPrivate: { $ne: true } }, { isPrivate: true, ownerEmail: userEmail }] }
          : { isPrivate: { $ne: true } };
      }
    }

    // Auto-reconcile class-subject links ONLY for authenticated staff (never trigger DB writes on unauthenticated GETs)
    if (req.user && (req.user.role === 'admin' || req.user.role === 'teacher')) {
      try {
        const publicClasses = await Class.find({ isPrivate: { $ne: true } }).lean();
        for (const cls of publicClasses) {
          const clsName = String(cls.name || '').trim();
          if (!clsName) continue;
          const assignedSubs = Array.isArray(cls.assignedSubjects) ? cls.assignedSubjects : [];
          for (const subName of assignedSubs) {
            const cleanSub = String(subName || '').trim();
            if (!cleanSub) continue;
            const exists = await Subject.findOne({
              name: caseInsensitiveRegex(cleanSub),
              assignedClasses: caseInsensitiveRegex(clsName),
              isPrivate: { $ne: true }
            }).lean();
            if (!exists) {
              const template = await Subject.findOne({ name: caseInsensitiveRegex(cleanSub), isPrivate: { $ne: true } }).lean();
              const code = (template && template.subjectCode)
                ? template.subjectCode
                : ((cleanSub.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'SUB') + '101');
              await Subject.create({
                name: cleanSub,
                subjectCode: code,
                teacher: template ? (template.teacher || '') : '',
                teacherEmail: template ? (template.teacherEmail || '') : '',
                assignedClasses: [clsName],
                isPrivate: false
              });
            }
          }
        }
      } catch (syncErr) {
        console.warn('[Subject Reconcile Warning]', syncErr.message);
      }
    }

    // Visitors and students only need names; staff details stay with staff
    const isStaff = Boolean(req.user && ['admin', 'teacher'].includes(req.user.role));
    const subjects = await Subject.find(query)
      .select(isStaff ? '' : 'name subjectCode order assignedClasses')
      .sort({ order: 1, createdAt: 1 });
    res.json({ success: true, data: subjects });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// All write operations on subjects require authenticated Staff (Teacher or Admin)
router.use(authMiddleware, staffMiddleware);

// @route   PUT /api/subjects/reorder
// @desc    Update subjects display order via drag-and-drop (strictly isolated by private/public ownership)
router.put('/reorder', authMiddleware, async (req, res) => {
  try {
    const { orderedIds } = req.body;
    if (!Array.isArray(orderedIds)) {
      return res.status(400).json({ success: false, message: 'orderedIds array required' });
    }
    const isAdmin = Boolean(req.user && req.user.role === 'admin');
    const userEmail = (req.user && req.user.email) ? req.user.email.toLowerCase().trim() : '';
    const canModifyPublic = await canModifyPublicResource(req.user);

    const allowedUpdateFilter = isAdmin
      ? {}
      : (canModifyPublic
          ? (userEmail ? { $or: [{ isPrivate: { $ne: true } }, { isPrivate: true, ownerEmail: userEmail }] } : { isPrivate: { $ne: true } })
          : (userEmail ? { isPrivate: true, ownerEmail: userEmail } : { _id: null }));

    const updatePromises = orderedIds
      .filter(id => typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id))
      .map((id, index) => Subject.findOneAndUpdate({ _id: id, ...allowedUpdateFilter }, { order: index }));
    await Promise.all(updatePromises);

    const visibilityQuery = isAdmin
      ? {}
      : (userEmail
          ? { $or: [{ isPrivate: { $ne: true } }, { isPrivate: true, ownerEmail: userEmail }] }
          : { isPrivate: { $ne: true } });
    const subjects = await Subject.find(visibilityQuery).sort({ order: 1, createdAt: 1 });
    res.json({ success: true, data: subjects });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/subjects
// @desc    Add or reassign subject (name, subject code optional, teacher optional, teacherEmail optional, assigned classes, isPrivate)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, subjectCode, teacher, teacherEmail, assignedClasses, isPrivate } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Subject name is required' });
    }

    const cleanName = name.trim();
    const isPrivateBool = Boolean(isPrivate);
    const userEmail = (req.user && req.user.email) ? req.user.email.toLowerCase().trim() : '';
    const userName = req.user ? req.user.name : 'Teacher';
    const userRole = req.user ? req.user.role : 'teacher';

    if (!isPrivateBool && !(await canModifyPublicResource(req.user))) {
      return res.status(403).json({ success: false, message: 'Permission denied: Adding public subjects is restricted by Administrator settings' });
    }

    const finalCode = (subjectCode && subjectCode.trim())
      ? subjectCode.trim()
      : ((cleanName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'SUB') + '101');

    let resolvedTeacher = teacher ? teacher.trim() : (isPrivateBool ? userName : '');
    let resolvedTeacherEmail = (teacherEmail || '').toLowerCase().trim();

    if (!resolvedTeacherEmail && resolvedTeacher) {
      const tUser = await User.findOne({ name: caseInsensitiveRegex(resolvedTeacher) });
      if (tUser && tUser.email) resolvedTeacherEmail = tUser.email.toLowerCase().trim();
    }

    const classesArray = Array.isArray(assignedClasses)
      ? assignedClasses.map(c => String(c).trim()).filter(Boolean)
      : (assignedClasses ? assignedClasses.split(',').map(s => s.trim()).filter(Boolean) : []);
    const targetClass = classesArray[0] || '';

    // Check if subject already exists in this scope
    const queryScope = isPrivateBool
      ? { name: caseInsensitiveRegex(cleanName), isPrivate: true, ownerEmail: userEmail }
      : { name: caseInsensitiveRegex(cleanName), isPrivate: { $ne: true } };

    // 1. Check if there is an existing subject with this name and target class
    let existingSubject = targetClass
      ? await Subject.findOne({ ...queryScope, assignedClasses: caseInsensitiveRegex(targetClass) })
      : null;

    // 2. If not found, check if there is an unassigned subject with this name
    if (!existingSubject) {
      existingSubject = await Subject.findOne({ ...queryScope, $or: [{ assignedClasses: { $size: 0 } }, { assignedClasses: { $exists: false } }] });
    }

    let finalSubject;
    let isReassigned = false;
    const previousState = existingSubject ? existingSubject.toObject() : null;
    if (existingSubject) {
      isReassigned = true;
      const oldClass = (existingSubject.assignedClasses || [])[0] || '';
      if (oldClass && targetClass && oldClass.toLowerCase() !== targetClass.toLowerCase()) {
        const oldClassQ = isPrivateBool
          ? { name: oldClass, isPrivate: true, ownerEmail: userEmail }
          : { name: oldClass };
        await Class.updateOne(oldClassQ, { $pull: { assignedSubjects: existingSubject.name } });
      }

      existingSubject.name = cleanName;
      existingSubject.subjectCode = finalCode;
      existingSubject.teacher = resolvedTeacher;
      existingSubject.teacherEmail = resolvedTeacherEmail;
      existingSubject.assignedClasses = classesArray;
      finalSubject = await existingSubject.save();
    } else {
      finalSubject = await Subject.create({
        name: cleanName,
        subjectCode: finalCode,
        teacher: resolvedTeacher,
        teacherEmail: resolvedTeacherEmail,
        assignedClasses: classesArray,
        isPrivate: isPrivateBool,
        ownerEmail: isPrivateBool ? userEmail : '',
        ownerId: isPrivateBool ? req.user._id : null,
        ownerName: isPrivateBool ? userName : ''
      });
    }

    if (classesArray.length === 1) {
      const classQuery = isPrivateBool
        ? { name: caseInsensitiveRegex(classesArray[0]), isPrivate: true, ownerEmail: userEmail }
        : { name: caseInsensitiveRegex(classesArray[0]), isPrivate: { $ne: true } };
      await Class.updateOne(classQuery, { $addToSet: { assignedSubjects: cleanName } });
    }

    await ActivityLog.create({
      action: `${isPrivateBool ? 'Private Subject ' : 'Subject '}${isReassigned ? 'Reassigned' : 'Added'}: ${cleanName}`,
      details: `Teacher: ${resolvedTeacher || 'None'}${resolvedTeacherEmail ? ' (' + resolvedTeacherEmail + ')' : ''} • Code: ${finalCode}${classesArray.length ? ` • Class: ${classesArray.join(', ')}` : ''}`,
      performedBy: userName,
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: userRole,
      entityType: 'subject',
      entityId: finalSubject._id.toString(),
      canUndo: true,
      previousState,
      isPrivate: isPrivateBool,
      ownerEmail: isPrivateBool ? userEmail : ''
    });

    res.status(201).json({ success: true, data: finalSubject });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/subjects/:id
// @desc    Edit subject details — fixes all siblings (same name) atomically
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { name, subjectCode, teacher, assignedClasses } = req.body;
    const oldSubject = await Subject.findById(req.params.id);
    if (!oldSubject) {
      return res.status(404).json({ success: false, message: 'Subject not found' });
    }

    const userEmail = (req.user && req.user.email) ? req.user.email.toLowerCase().trim() : '';
    const isAdmin = req.user && req.user.role === 'admin';
    if (oldSubject.isPrivate && !isAdmin && oldSubject.ownerEmail !== userEmail) {
      return res.status(403).json({ success: false, message: 'Access denied to this private subject' });
    }
    if (!oldSubject.isPrivate && !(await canModifyPublicResource(req.user))) {
      return res.status(403).json({ success: false, message: 'Permission denied: Editing public subjects is restricted by Administrator settings' });
    }

    const updatedName    = name        ? name.trim()        : oldSubject.name;
    const updatedCode    = subjectCode ? subjectCode.trim()  : oldSubject.subjectCode;
    const updatedTeacher = teacher !== undefined ? teacher.trim() : oldSubject.teacher;
    let updatedTeacherEmail = (req.body.teacherEmail !== undefined ? req.body.teacherEmail : (oldSubject.teacherEmail || '')).toLowerCase().trim();

    if (teacher !== undefined && !req.body.teacherEmail && updatedTeacher) {
      const tUser = await User.findOne({ name: caseInsensitiveRegex(updatedTeacher) });
      if (tUser && tUser.email) updatedTeacherEmail = tUser.email.toLowerCase().trim();
    }

    // Each subject doc represents one subject-class entry independently
    // Dropdown enforces max one class — just update this single doc
    const newClasses = assignedClasses === undefined ? [...oldSubject.assignedClasses] : Array.isArray(assignedClasses)
      ? assignedClasses.map(c => String(c).trim()).filter(Boolean).slice(0, 1)
      : (assignedClasses ? [String(assignedClasses).trim()].filter(Boolean) : []);

    const oldClass = (oldSubject.assignedClasses || [])[0] || '';
    const newClass = newClasses[0] || '';

    // Update Class.assignedSubjects: pull from old class, push to new class (case-insensitive)
    if (oldClass && oldClass.toLowerCase() !== newClass.toLowerCase()) {
      const oldClassQ = oldSubject.isPrivate
        ? { name: caseInsensitiveRegex(oldClass), isPrivate: true, ownerEmail: oldSubject.ownerEmail }
        : { name: caseInsensitiveRegex(oldClass), isPrivate: { $ne: true } };
      await Class.updateOne(oldClassQ, { $pull: { assignedSubjects: oldSubject.name } });
      if (updatedName !== oldSubject.name) {
        await Class.updateOne(oldClassQ, { $pull: { assignedSubjects: updatedName } });
      }
    }
    if (newClass) {
      const newClassQ = oldSubject.isPrivate
        ? { name: caseInsensitiveRegex(newClass), isPrivate: true, ownerEmail: oldSubject.ownerEmail }
        : { name: caseInsensitiveRegex(newClass), isPrivate: { $ne: true } };
      await Class.updateOne(newClassQ, { $addToSet: { assignedSubjects: updatedName } });
    }
    // If name changed, rename in old class's assignedSubjects
    if (updatedName !== oldSubject.name && oldClass && oldClass.toLowerCase() === newClass.toLowerCase()) {
      const classQ = oldSubject.isPrivate
        ? { name: caseInsensitiveRegex(oldClass), isPrivate: true, ownerEmail: oldSubject.ownerEmail }
        : { name: caseInsensitiveRegex(oldClass), isPrivate: { $ne: true } };
      await Class.updateOne(classQ, { $pull: { assignedSubjects: oldSubject.name } });
      await Class.updateOne(classQ, { $addToSet: { assignedSubjects: updatedName } });
    }

    // Update this single subject doc
    await Subject.findByIdAndUpdate(req.params.id, {
      name: updatedName, subjectCode: updatedCode,
      teacher: updatedTeacher, teacherEmail: updatedTeacherEmail, assignedClasses: newClasses
    });

    await renameSubjectReferences(oldSubject, oldSubject.name, updatedName);

    const finalDoc = await Subject.findById(req.params.id);

    await ActivityLog.create({
      action: `${oldSubject.isPrivate ? 'Private Subject Updated' : 'Subject Updated'}: ${updatedName}`,
      details: `Code: ${updatedCode}${newClasses.length ? ` • Classes: ${newClasses.join(', ')}` : ' • Unassigned'}`,
      performedBy: req.user ? req.user.name : 'Teacher',
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: req.user ? req.user.role : 'teacher',
      entityType: 'subject',
      entityId: req.params.id,
      canUndo: true,
      previousState: oldSubject.toObject(),
      isPrivate: Boolean(oldSubject.isPrivate),
      ownerEmail: oldSubject.isPrivate ? oldSubject.ownerEmail : ''
    });

    res.json({ success: true, data: finalDoc });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/subjects/:id
// @desc    Delete subject (only deletes this specific subject record, preserving other classes)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found' });
    }

    const userEmail = (req.user && req.user.email) ? req.user.email.toLowerCase().trim() : '';
    const isAdmin = req.user && req.user.role === 'admin';
    if (subject.isPrivate && !isAdmin && subject.ownerEmail !== userEmail) {
      return res.status(403).json({ success: false, message: 'Access denied to this private subject' });
    }
    if (!subject.isPrivate && !(await canModifyPublicResource(req.user))) {
      return res.status(403).json({ success: false, message: 'Permission denied: Deleting public subjects is restricted by Administrator settings' });
    }

    await Subject.findByIdAndDelete(req.params.id);

    // If assigned to a class, remove from that class's assignedSubjects only if no duplicate remains
    if (Array.isArray(subject.assignedClasses) && subject.assignedClasses.length > 0) {
      for (const cls of subject.assignedClasses) {
        const query = subject.isPrivate
          ? { name: subject.name, assignedClasses: cls, isPrivate: true, ownerEmail: subject.ownerEmail }
          : { name: subject.name, assignedClasses: cls, isPrivate: { $ne: true } };
        const remainingForClass = await Subject.findOne(query);
        if (!remainingForClass) {
          const classQuery = subject.isPrivate
            ? { name: cls, isPrivate: true, ownerEmail: subject.ownerEmail }
            : { name: cls };
          await Class.updateOne(classQuery, { $pull: { assignedSubjects: subject.name } });
        }
      }
    }

    await ActivityLog.create({
      action: `${subject.isPrivate ? 'Private Subject Deleted' : 'Subject Deleted'}: ${subject.name}`,
      details: `Code: ${subject.subjectCode}${subject.assignedClasses?.length ? ` • Class: ${subject.assignedClasses.join(', ')}` : ''}`,
      performedBy: req.user ? req.user.name : 'Teacher',
      performedByEmail: req.user ? (req.user.email || '').toLowerCase() : '',
      role: req.user ? req.user.role : 'teacher',
      entityType: 'subject',
      entityId: req.params.id,
      canUndo: true,
      previousState: subject.toObject(),
      isPrivate: Boolean(subject.isPrivate),
      ownerEmail: subject.isPrivate ? subject.ownerEmail : ''
    });

    res.json({ success: true, message: 'Subject deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
