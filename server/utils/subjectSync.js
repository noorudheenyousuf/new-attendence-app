const Class = require('../models/Class');
const Subject = require('../models/Subject');

const key = value => String(value || '').trim().toLowerCase();

// Every subject listed on a public class needs its own Subject record; creates the missing ones
async function ensureClassSubjects() {
  const [classes, subjects] = await Promise.all([
    Class.find({ isPrivate: { $ne: true } }).select('name assignedSubjects').lean(),
    Subject.find({ isPrivate: { $ne: true } }).lean()
  ]);
  const templates = new Map();
  const linked = new Set();
  for (const subject of subjects) {
    if (!templates.has(key(subject.name))) templates.set(key(subject.name), subject);
    for (const cls of subject.assignedClasses || []) linked.add(`${key(cls)}|${key(subject.name)}`);
  }
  const missing = [];
  for (const cls of classes) {
    for (const raw of cls.assignedSubjects || []) {
      const name = String(raw || '').trim();
      const link = `${key(cls.name)}|${key(name)}`;
      if (!name || linked.has(link)) continue;
      linked.add(link);
      const template = templates.get(key(name)) || {};
      missing.push({
        name,
        subjectCode: template.subjectCode || `${name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'SUB'}101`,
        teacher: template.teacher || '',
        teacherEmail: template.teacherEmail || '',
        assignedClasses: [String(cls.name).trim()],
        isPrivate: false
      });
    }
  }
  if (missing.length) await Subject.insertMany(missing);
}

module.exports = { ensureClassSubjects };
