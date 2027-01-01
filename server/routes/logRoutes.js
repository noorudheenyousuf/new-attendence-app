const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const ActivityLog = require('../models/ActivityLog');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const Timetable = require('../models/Timetable');
const AppSettings = require('../models/AppSettings');
const authMiddleware = require('../middleware/auth');
const staffMiddleware = require('../middleware/staff');
const { caseInsensitiveRegex } = require('../utils/caseHelper');
const { studentIdVariants, moveStudentRecords } = require('../utils/studentId');
const { renameClassReferences, renameSubjectReferences } = require('../utils/renameHelper');

router.use(authMiddleware, staffMiddleware);

// Undoing a log without a snapshot deletes the record it points to, so that is only allowed for logs of a real creation
const CREATION_ACTION = /^((Private )?(Student Enrolled|Subject Added|Class Added|Attendance Marked)|Timetable Slot Added):/;
const isUndoable = (log) => Boolean(log.canUndo && (log.previousState || CREATION_ACTION.test(log.action || '')));

// @route   GET /api/logs
// @desc    Get activity logs
//   - Teachers: only their own non-private actions
//   - Admin: all logs, except what others did in their private workspaces
//   Snapshots hold full student details, so they never leave the server
router.get('/', authMiddleware, async (req, res) => {
  try {
    const isAdmin = req.user && req.user.role === 'admin';
    let query = {};
    const email = (req.user.email || '').toLowerCase().trim();
    if (isAdmin) {
      query = { $or: [{ isPrivate: { $ne: true } }, ...(email ? [{ ownerEmail: email }, { performedByEmail: email }] : [])] };
    } else {
      query = {
        isPrivate: { $ne: true },
        $or: [
          ...(email ? [{ performedByEmail: email }] : []),
          { performedByEmail: '', performedBy: req.user.name }
        ]
      };
    }
    // The Activity Log page asks for everything; entries older than a year are already gone
    const logs = await ActivityLog.find(query).sort({ createdAt: -1 }).limit(req.query.all === '1' ? 0 : 100).lean();
    res.json({
      success: true,
      data: logs.map(({ previousState, ...log }) => ({ ...log, canUndo: isUndoable({ ...log, previousState }) }))
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/logs/:id/undo
// @desc    Undo an activity log (Admin accounts or authorized roles)
router.post('/:id/undo', authMiddleware, async (req, res) => {
  try {
    const settings = await AppSettings.findOne();
    const isAdmin = req.user && req.user.role === 'admin';
    const allowNonAdmin = settings && settings.allowNonAdminEditDelete;
    const userEmail = (req.user && req.user.email) ? req.user.email.toLowerCase().trim() : '';

    const log = await ActivityLog.findById(req.params.id);
    if (!log) {
      return res.status(404).json({ success: false, message: 'Log entry not found' });
    }

    // Private workspace log: only its owner can undo
    if (log.isPrivate) {
      if (!userEmail || (log.ownerEmail || log.performedByEmail) !== userEmail) {
        return res.status(403).json({ success: false, message: 'Access denied: This private log does not belong to you' });
      }
    } else {
      if (!isAdmin && !allowNonAdmin) {
        return res.status(403).json({ success: false, message: 'Access denied: Admin privileges required to undo activity logs' });
      }
    }

    if (log.isUndone) {
      return res.status(400).json({ success: false, message: 'This action has already been undone' });
    }

    if (!isUndoable(log)) {
      return res.status(400).json({ success: false, message: 'This action cannot be undone' });
    }

    // Helper to clean previous state (remove _id and __v so Mongoose doesn't error on immutable _id)
    const cleanState = (state) => {
      if (!state || typeof state !== 'object') return state;
      const { _id, __v, createdAt, updatedAt, ...rest } = state;
      return rest;
    };

    const hasValidEntityId = log.entityId && mongoose.Types.ObjectId.isValid(log.entityId);

    // Revert logic based on entityType
    if (log.entityType === 'attendance') {
      if (log.previousState) {
        const cleaned = cleanState(log.previousState);
        if (hasValidEntityId) {
          const existing = await Attendance.findById(log.entityId);
          if (existing) {
            await Attendance.findByIdAndUpdate(log.entityId, { $set: cleaned });
          } else {
            await Attendance.create({ ...cleaned, _id: log.entityId });
          }
        } else if (log.previousState.date && log.previousState.class) {
          await Attendance.findOneAndUpdate(
            { date: log.previousState.date, class: log.previousState.class, subject: log.previousState.subject || 'all' },
            { $set: cleaned },
            { upsert: true }
          );
        }
      } else if (hasValidEntityId) {
        await Attendance.findByIdAndDelete(log.entityId);
      }
    } else if (log.entityType === 'student') {
      if (log.previousState) {
        const cleaned = cleanState(log.previousState);
        if (hasValidEntityId) {
          const existing = await Student.findById(log.entityId);
          const idTaken = await Student.exists({
            _id: { $ne: log.entityId },
            studentId: { $in: studentIdVariants(cleaned.studentId) },
            ...(cleaned.isPrivate ? { isPrivate: true, ownerEmail: cleaned.ownerEmail } : { isPrivate: { $ne: true } })
          });
          if (idTaken) {
            return res.status(409).json({ success: false, message: `Cannot undo: Student ID "${cleaned.studentId}" now belongs to another student` });
          }
          if (existing) {
            await Student.findByIdAndUpdate(log.entityId, { $set: cleaned });
            await moveStudentRecords(existing, existing.studentId, cleaned.studentId);
          } else {
            await Student.create({ ...cleaned, _id: log.entityId });
          }
        } else if (log.previousState.studentId) {
          await Student.findOneAndUpdate(
            { studentId: log.previousState.studentId },
            { $set: cleaned },
            { upsert: true }
          );
        }
      } else if (hasValidEntityId) {
        await Student.retireStudentId(await Student.findByIdAndDelete(log.entityId));
      }
    } else if (log.entityType === 'subject') {
      if (log.previousState) {
        const cleaned = cleanState(log.previousState);
        if (hasValidEntityId) {
          const existing = await Subject.findById(log.entityId);
          if (existing) {
            await Subject.findByIdAndUpdate(log.entityId, { $set: cleaned });
            await renameSubjectReferences(existing, existing.name, cleaned.name);
            await Class.updateMany(
              {
                name: { $in: existing.assignedClasses.map(caseInsensitiveRegex) },
                ...(existing.isPrivate ? { isPrivate: true, ownerEmail: existing.ownerEmail } : { isPrivate: { $ne: true } })
              },
              { $pull: { assignedSubjects: existing.name } }
            );
          } else {
            await Subject.create({ ...cleaned, _id: log.entityId });
          }
        } else {
          await Subject.create(cleaned);
        }
        if (Array.isArray(cleaned.assignedClasses) && cleaned.name) {
          for (const cls of cleaned.assignedClasses) {
            await Class.updateOne({ name: cls }, { $addToSet: { assignedSubjects: cleaned.name } });
          }
        }
      } else if (hasValidEntityId) {
        const sub = await Subject.findById(log.entityId);
        if (sub) {
          if (Array.isArray(sub.assignedClasses)) {
            for (const cls of sub.assignedClasses) {
              await Class.updateOne({ name: cls }, { $pull: { assignedSubjects: sub.name } });
            }
          }
          await Subject.findByIdAndDelete(log.entityId);
        }
      }
    } else if (log.entityType === 'class') {
      if (log.previousState) {
        const cleaned = cleanState(log.previousState);
        if (hasValidEntityId) {
          const existing = await Class.findById(log.entityId);
          if (existing) {
            await Class.findByIdAndUpdate(log.entityId, { $set: cleaned });
            await renameClassReferences(existing, existing.name, cleaned.name);
          } else {
            await Class.create({ ...cleaned, _id: log.entityId });
          }
        } else if (cleaned.name) {
          await Class.findOneAndUpdate(
            { name: cleaned.name },
            { $set: cleaned },
            { upsert: true }
          );
        }
      } else if (hasValidEntityId) {
        const cls = await Class.findById(log.entityId);
        if (cls && await Student.exists({
          class: caseInsensitiveRegex(cls.name),
          ...(cls.isPrivate ? { isPrivate: true, ownerEmail: cls.ownerEmail } : { isPrivate: { $ne: true } })
        })) {
          return res.status(409).json({ success: false, message: `Cannot undo: "${cls.name}" already has students` });
        }
        await Class.findByIdAndDelete(log.entityId);
      }
    } else if (log.entityType === 'timetable') {
      if (log.previousState) {
        const cleaned = cleanState(log.previousState);
        if (hasValidEntityId) {
          const existing = await Timetable.findById(log.entityId);
          if (existing) {
            await Timetable.findByIdAndUpdate(log.entityId, { $set: cleaned });
          } else {
            await Timetable.create({ ...cleaned, _id: log.entityId });
          }
        } else {
          await Timetable.create(cleaned);
        }
      } else if (hasValidEntityId) {
        await Timetable.findByIdAndDelete(log.entityId);
      }
    } else if (log.entityType === 'remark') {
      const pState = log.previousState;
      if (pState && pState.studentId) {
        const student = await Student.findById(pState.studentId);
        if (student) {
          if (pState.type === 'add' && pState.remarkId) {
            // Undo adding remark -> remove it
            student.remarks.pull({ _id: pState.remarkId });
            await student.save();
          } else if (pState.type === 'edit' && pState.remarkId) {
            // Undo edit -> revert text
            const rem = (student.remarks || []).id(pState.remarkId);
            if (rem) {
              rem.text = pState.previousText || '';
              rem.updatedAt = new Date();
              await student.save();
            }
          } else if (pState.type === 'delete' && pState.remark) {
            // Undo delete -> restore remark
            if (!Array.isArray(student.remarks)) student.remarks = [];
            student.remarks.push(pState.remark);
            await student.save();
          }
        }
      }
    }

    log.isUndone = true;
    await log.save();

    res.json({
      success: true,
      message: `Action "${log.action}" was successfully reverted`,
      data: log
    });
  } catch (error) {
    console.error('[Undo Error]:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to undo action' });
  }
});

module.exports = router;
