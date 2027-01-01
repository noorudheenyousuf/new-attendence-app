// ================= PRINTED SHEETS =================
// One student's attendance report, one student's profile record and the class roster.
// Uses the globals of app.js (students, settings, toasts) and report.js (counting).

// The first and last day of a school year: June to May, unless the Admin chose other dates
function yearWindow(start, ends = (appSettings && appSettings.yearEnds) || []) {
  const end = year => (ends.find(e => e.start === year) || {}).end || `${year + 1}-05-31`;
  return { from: new Date(Date.parse(`${end(start - 1)}T00:00:00Z`) + 86400000).toISOString().slice(0, 10), to: end(start) };
}

// Every month a year touches, in order
function monthsBetween({ from, to }) {
  const months = [];
  for (let y = Number(from.slice(0, 4)), m = Number(from.slice(5, 7)); `${y}-${String(m).padStart(2, '0')}` <= to.slice(0, 7); m === 12 ? (y++, m = 1) : m++) {
    months.push({ key: `${y}-${String(m).padStart(2, '0')}`, month: m, name: REPORT_MONTHS[m - 1] });
  }
  return months;
}

const printDate = (date = new Date()) => date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

// Saved dates are YYYY-MM-DD; anything else is printed as it was typed
function printSavedDate(value) {
  const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? printDate(new Date(+m[1], +m[2] - 1, +m[3])) : String(value || '');
}

// The year the running academic year began, e.g. 2026 for "2026-27"
function academicStartYear() {
  const saved = String((appSettings && appSettings.currentAcademicYear) || '').match(/^\d{4}/);
  if (saved) return Number(saved[0]);
  const now = new Date();
  return now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1;
}

const academicYearLabel = start => `${start}–${String(start + 1).slice(2)}`;

function printHeader(title, lines) {
  const school = API.workspace ? pwTitle() : (appSettings && (appSettings.schoolName || appSettings.appName)) || 'REGISTERLY';
  const logo = (appSettings && appSettings.appLogo) || '/icons/mamba-logo.png';
  return `<div class="prt-head"><img src="${escapeHtml(logo)}" alt="">
    <div><h1>${escapeHtml(school)}</h1><p>${escapeHtml(title)}</p></div>
    <div class="prt-head-end">${lines.map(escapeHtml).join('<br>')}</div></div>`;
}

function printGuardian(student) {
  const f = student.familyDetails || {};
  if (f.guardian === 'Other') return { name: f.guardianName, relation: f.guardianRelation, phone: f.guardianNumber };
  if (f.guardian === 'Mother') return { name: f.motherName, relation: 'Mother', phone: f.motherNumber };
  return { name: f.fatherName || f.motherName, relation: f.fatherName ? 'Father' : 'Mother', phone: f.fatherMobile || f.motherNumber };
}

function printStudentCard(student, endHtml) {
  const guardian = printGuardian(student);
  const facts = [`Class ${String(student.class || '').replace(/^class\s*/i, '')}`, student.roll || student.roll === 0 ? `Roll ${student.roll}` : '', `ID ${student.studentId}`].filter(Boolean);
  const contact = [guardian.name && `Guardian: ${guardian.name}`, guardian.phone].filter(Boolean);
  const photo = isCustomPhoto(student.photoUrl)
    ? `<img class="prt-photo" src="${escapeHtml(student.photoUrl)}" alt="">`
    : `<span class="prt-photo">${escapeHtml(String(student.name || 'S').trim().charAt(0).toUpperCase())}</span>`;
  return `<div class="prt-who">${photo}<div><h2>${escapeHtml(student.name)}</h2>
    <small>${facts.map(escapeHtml).join(' &nbsp;•&nbsp; ')}</small>
    ${contact.length ? `<small>${contact.map(escapeHtml).join(' &nbsp;•&nbsp; ')}</small>` : ''}</div>${endHtml || ''}</div>`;
}

function printSignatures(names) {
  return `<div class="prt-sign">${names.map(n => `<div>${n}</div>`).join('')}</div><div class="prt-foot">Printed ${printDate()}</div>`;
}

const printRemarks = count => `<h3>Remarks</h3><div class="prt-lines">${'<div></div>'.repeat(count)}</div>`;

// Puts the page in its print container and opens the print window once the pictures have loaded
async function openPrintWindow(sheetId, bodyClass, html, landscape = false) {
  const sheet = document.getElementById(sheetId);
  if (!sheet) return;
  sheet.innerHTML = `<style>@media print { @page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 8mm 10mm; } }</style><div class="prt">${html}</div>`;
  const pictures = Promise.all([...sheet.querySelectorAll('img')].map(img => img.decode().catch(() => img.remove())));
  await Promise.race([pictures, new Promise(done => setTimeout(done, 3000))]);
  document.body.classList.add(bodyClass);
  window.addEventListener('afterprint', () => {
    document.body.classList.remove(bodyClass);
    sheet.innerHTML = '';
  }, { once: true });
  setTimeout(() => window.print(), 100);
}

// The student chosen in one of the two single-student windows
async function findPrintStudent(value) {
  if (!value) {
    showToast('Please select a student', true);
    return null;
  }
  let student = (cachedAllStudents || []).find(s => String(s._id) === value || String(s.studentId) === value);
  if (!student) {
    try {
      const res = await API.getStudentById(value);
      if (res && res.success) student = res.data;
    } catch (_) {}
  }
  if (!student) showToast('Student information not found', true);
  return student || null;
}

// ---------------- One student's attendance ----------------

function fillPrintYearSelect() {
  const select = document.getElementById('att-indiv-year-select');
  if (!select) return;
  const start = academicStartYear();
  select.innerHTML = [start, start - 1, start - 2].map(y => `<option value="${y}">${academicYearLabel(y)}</option>`).join('');
}

async function executeIndividualAttendancePrint() {
  const student = await findPrintStudent(document.getElementById('att-indiv-student-select')?.value);
  if (!student) return;
  const subject = document.getElementById('att-indiv-subject-select')?.value || 'all';
  const start = Number(document.getElementById('att-indiv-year-select')?.value) || academicStartYear();
  const chosen = document.getElementById('att-indiv-month-select')?.value || 'all';

  showToast('Preparing Individual Attendance Report...');
  let logs;
  try {
    ({ logs = [] } = await API.getStudentLogs(student.studentId, Boolean(student.isPrivate)));
  } catch (error) {
    showToast('Failed to load attendance: ' + error.message, true);
    return;
  }

  const html = attendanceSheetHtml(student, logs, { start, chosen, subject });
  if (!html) {
    showToast('There is no attendance to print for this period.', true);
    return;
  }

  closeIndividualAttendanceReportModal();
  await openPrintWindow('profile-report-print-sheet', 'printing-profile-report', html);
}

// The sheet of one student's attendance, or null when the period has none
function attendanceSheetHtml(student, logs, { start, chosen = 'all', subject = 'all', period: span = yearWindow(start) }) {
  const months = monthsBetween(span).filter(m => chosen === 'all' || m.month === Number(chosen));
  const keys = new Set(months.map(m => m.key));
  const wanted = subject.trim().toLowerCase();
  const sessions = logs.filter(l => l.date >= span.from && l.date <= span.to && keys.has(String(l.date).slice(0, 7)) && (subject === 'all' || String(l.subject).trim().toLowerCase() === wanted));
  if (!sessions.length) return null;

  const count = list => {
    const sum = { present: 0, absent: 0, leave: 0 };
    list.forEach(l => { sum[l.status === 'P' ? 'present' : l.status === 'A' ? 'absent' : 'leave']++; });
    return { ...sum, sessions: list.length, percent: attendancePercentOf(sum.present, sum.absent) };
  };
  const show = percent => (percent === null ? '–' : `${Math.round(percent)}%`);
  const total = count(sessions);
  const status = reportStatusOf(total.percent);

  const monthRows = months.map(m => ({ ...m, ...count(sessions.filter(l => l.date.startsWith(m.key))) }))
    .filter(m => m.sessions)
    .map(m => `<tr><td class="l"><b>${m.name}</b></td><td>${m.sessions}</td><td>${m.present}</td><td class="bad">${m.absent}</td><td class="warn">${m.leave}</td><td><b>${show(m.percent)}</b></td><td><div class="prt-bar"><i style="width:${m.percent || 0}%"></i></div></td></tr>`).join('');

  const subjects = subject === 'all' ? [...new Set(sessions.map(l => l.subject))].sort() : [];
  const subjectBlock = subjects.length > 1 ? `<h3>Subject by subject</h3><table><thead><tr><th class="l">Subject</th><th>Sessions</th><th>Absent</th><th>Percent</th></tr></thead><tbody>${subjects.map(name => {
    const c = count(sessions.filter(l => l.subject === name));
    return `<tr><td class="l">${escapeHtml(name)}</td><td>${c.sessions}</td><td>${c.absent}</td><td><b>${show(c.percent)}</b></td></tr>`;
  }).join('')}</tbody></table>` : '';

  const period = chosen === 'all' ? 'Full year' : `${months[0].name} ${months[0].key.slice(0, 4)}`;
  return printHeader('Student attendance report', [`Academic year ${academicYearLabel(start)}`, `${subject === 'all' ? 'All subjects' : subject} • ${period}`])
    + printStudentCard(student, `<div class="prt-big"><b>${show(total.percent)}</b><br><span class="prt-chip ${status.toLowerCase().replace(' ', '-')}">${status}</span></div>`)
    + `<div class="prt-boxes"><div><b>${total.sessions}</b>Total sessions</div><div><b class="good">${total.present}</b>Present</div><div><b class="bad">${total.absent}</b>Absent</div><div><b class="warn">${total.leave}</b>Leave</div></div>
    <h3>Month by month</h3><table><thead><tr><th class="l">Month</th><th>Sessions</th><th>Present</th><th>Absent</th><th>Leave</th><th>Percent</th><th>Attendance</th></tr></thead><tbody>${monthRows}</tbody></table>
    ${subjectBlock}${printRemarks(3)}`
    + printSignatures(['Class teacher', 'Parent / Guardian', 'Principal']);
}

// ---------------- One student's record ----------------

// Rows with nothing saved are left out, and so is a section without any row
function printSection(title, rows) {
  const filled = rows.filter(([, value]) => String(value ?? '').trim() && String(value).trim() !== '-');
  return filled.length ? `<h3>${title}</h3><div class="prt-kv">${filled.map(([label, value, wide]) =>
    `<div class="${wide ? 'wide' : ''}"><span>${label}</span><b>${escapeHtml(value)}</b></div>`).join('')}</div>` : '';
}

async function executeIndividualStudentDataPrint() {
  const student = await findPrintStudent(document.getElementById('stu-indiv-student-select')?.value);
  if (!student) return;
  showToast('Preparing Student Information Record...');

  const html = studentSheetHtml(student, academicStartYear());
  closeIndividualStudentDataModal();
  await openPrintWindow('profile-report-print-sheet', 'printing-profile-report', html);
}

function studentSheetHtml(student, start) {
  const personal = student.personalDetails || {};
  const address = student.address && typeof student.address === 'object' ? student.address : { fullAddress: student.address };
  const family = student.familyDetails || {};
  const academic = student.academicStatus || {};
  const guardian = printGuardian(student);
  const category = getClassCategory(student.class);
  const percent = student.attendancePercentage;

  return printHeader('Student profile record', [`Academic year ${academicYearLabel(start)}`, academic.admissionNo ? `Admission No. ${academic.admissionNo}` : ''].filter(Boolean))
    + printStudentCard(student, percent === undefined || percent === null ? '' : `<div class="prt-big"><b>${Math.round(percent)}%</b><br><small>attendance</small></div>`)
    + printSection('Personal', [['Date of birth', printSavedDate(personal.dob)], ['Age', calculateAgeFromDob(personal.dob)], ['Gender', personal.gender], ['Blood group', personal.bloodGroup], ['Student phone', personal.studentPhone], ['Email', personal.studentEmail]])
    + printSection('Family', [['Father', family.fatherName], ['Father’s mobile', family.fatherMobile], ['Mother', family.motherName], ['Mother’s mobile', family.motherNumber],
      ['Guardian', guardian.name ? `${guardian.name}${guardian.relation ? ` (${guardian.relation})` : ''}` : ''], ['Guardian’s mobile', family.guardian === 'Other' ? family.guardianNumber : ''], ['Guardian’s occupation', family.guardianOccupation]])
    + printSection('Address', [['House / street', address.fullAddress, true], ['Place', address.place], ['District', address.district], ['State', address.state], ['PIN code', address.pinCode]])
    + printSection('Academic', [['Class', student.class], category === 'plus_two' ? ['Stream', academic.stream || student.stream] : category === 'degree' ? ['Year', academic.degreeYear || student.degreeYear] : ['', ''],
      ['Admission date', printSavedDate(academic.admissionDate)], ['Year joined', academic.yearJoined], ['Previous college', academic.previousCollege], ['Rank', academic.rank]])
    + printRemarks(4)
    + printSignatures(['Class teacher', 'Parent / Guardian', 'Principal']);
}

// ---------------- Class roster ----------------

async function executeStudentRosterPrintA4() {
  const classFilter = document.getElementById('export-student-class')?.value || 'all';
  const fields = _getSelectedExportFields();
  if (!_hasAnySelectedExportField(fields)) {
    showToast('Please select at least one field to include in the roster', true);
    return;
  }

  try {
    showToast('Generating Printable Student Roster...');
    const res = await API.getStudents(classFilter);
    const students = (res && res.data) || [];
    if (!students.length) {
      showToast('No students found for selected class', true);
      return;
    }

    const { html, landscape } = rosterSheet(students, fields, classFilter, academicStartYear());
    closeStudentExportModal();
    await openPrintWindow('student-roster-print-sheet', 'printing-student-roster', html, landscape);
  } catch (error) {
    showToast('Failed to prepare student roster: ' + (error.message || 'Error'), true);
  }
}

function rosterSheet(students, fields, classFilter, start) {
  const columns = [];
  const add = (on, label, value, options = {}) => { if (on) columns.push({ label, value, ...options }); };
  const text = (group, key) => st => escapeHtml((st[group] && st[group][key]) || '-');
  add(!fields.roll, '#', (st, i) => i + 1);
  add(fields.roll, 'Roll', st => `<b>${escapeHtml(st.roll ?? '-')}</b>`);
  add(fields.photo, 'Photo', st => `<img class="prt-face" src="${escapeHtml(isCustomPhoto(st.photoUrl) ? st.photoUrl : getInitialsAvatar(st.name, '12796f'))}" alt="">`);
  // The id sits beside the name; alone it gets its own column
  add(fields.name, 'Student', st => `<b>${escapeHtml(st.name || '-')}</b>${fields.id ? ` <span class="prt-id">#${escapeHtml(st.studentId ?? '')}</span>` : ''}`, { left: true });
  add(fields.id && !fields.name, 'ID', st => escapeHtml(st.studentId ?? '-'));
  add(fields.class, 'Class', st => escapeHtml(st.class || '-'));
  add(fields.stream, 'Stream / Year', st => escapeHtml(st.academicStatus?.stream || st.academicStatus?.degreeYear || '-'));
  add(fields.dob, 'DOB', st => escapeHtml(printSavedDate(st.personalDetails?.dob) || '-'), { nowrap: true });
  add(fields.age, 'Age', st => escapeHtml(parseInt(calculateAgeFromDob(st.personalDetails?.dob), 10) || '-'));
  add(fields.gender, 'Gender', text('personalDetails', 'gender'));
  add(fields.bloodGroup, 'Blood', text('personalDetails', 'bloodGroup'));
  add(fields.email, 'Email', text('personalDetails', 'studentEmail'), { left: true });
  add(fields.father, 'Father', text('familyDetails', 'fatherName'), { left: true });
  add(fields.mobile, 'Father’s mobile', text('familyDetails', 'fatherMobile'), { left: true, nowrap: true });
  add(fields.mother, 'Mother', text('familyDetails', 'motherName'), { left: true });
  add(fields.motherNumber, 'Mother’s mobile', text('familyDetails', 'motherNumber'), { left: true, nowrap: true });
  add(fields.guardian, 'Guardian', st => escapeHtml(printGuardian(st).name || '-'), { left: true });
  add(fields.guardianOcc, 'Guardian’s job', text('familyDetails', 'guardianOccupation'), { left: true });
  add(fields.address, 'Address', text('address', 'fullAddress'), { left: true });
  add(fields.place, 'Place', text('address', 'place'), { left: true });
  add(fields.district, 'District', text('address', 'district'), { left: true });
  add(fields.state, 'State', text('address', 'state'), { left: true });
  add(fields.pinCode, 'PIN', text('address', 'pinCode'));
  add(fields.admNo, 'Adm. No.', text('academicStatus', 'admissionNo'));
  add(fields.admDate, 'Adm. date', st => escapeHtml(printSavedDate(st.academicStatus?.admissionDate) || '-'));
  add(fields.year, 'Year joined', text('academicStatus', 'yearJoined'));
  add(fields.rank, 'Rank', text('academicStatus', 'rank'));
  add(fields.college, 'Previous college', text('academicStatus', 'previousCollege'), { left: true });
  add(fields.attendance, 'Attendance', st => {
    const p = st.attendancePercentage;
    return p === undefined || p === null ? '-' : `<b class="${Math.round(p) < 75 ? 'bad' : ''}">${Math.round(p)}%</b>`;
  });
  // A detail nobody in the list has saved would only squeeze the other columns
  for (let i = columns.length - 1; i >= 0; i--) {
    if (students.every((st, n) => columns[i].value(st, n) === '-')) columns.splice(i, 1);
  }
  add(true, 'Remarks / Sign', () => '', { sign: true });

  const title = classFilter === 'all' ? 'All classes' : classFilter;
  const cls = c => (c.sign ? 'prt-signcell' : [c.left && 'l', c.nowrap && 'nw'].filter(Boolean).join(' '));
  const html = printHeader(`Class roster — ${title}`, [`${students.length} student${students.length > 1 ? 's' : ''}`, `Academic year ${academicYearLabel(start)}`])
    + `<table class="prt-roster${columns.length > 12 ? ' dense' : ''}"><thead><tr>${columns.map(c => `<th class="${cls(c)}">${c.label}</th>`).join('')}</tr></thead>
      <tbody>${students.map((st, i) => `<tr>${columns.map(c => `<td class="${cls(c)}">${c.value(st, i)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
    + printSignatures(['Class teacher', 'Principal']);
  return { html, landscape: columns.length > 7 };
}
