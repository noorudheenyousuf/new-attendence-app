// Admin Panel: a saved year file, opened on the device and read without touching the database.
// The sheets are the ones of Print Report (js/print.js and js/app.js), filled from the file.

let archive = null;   // what was read from the file
let archivePick = {}; // what is chosen on screen

const archiveDate = iso => printSavedDate(iso);
const archiveShort = name => String(name || '').trim().toLowerCase();

// Turns the file into the students and sessions of its year
function readArchive(data) {
  if (!data || !Array.isArray(data.students)) throw new Error('This is not a saved year file. Choose the .json file.');
  const sessions = (data.attendance || []).filter(a => !a.isPrivate && a.date);
  const byId = new Map();
  for (const a of sessions) {
    for (const r of a.records || []) {
      const id = String(r.studentId);
      if (!byId.has(id)) byId.set(id, []);
      byId.get(id).push({ date: a.date, subject: a.subject || '', class: a.class, status: r.status });
    }
  }
  const year = data.academicYear || (data.settings && data.settings.currentAcademicYear) || '';
  const start = Number(String(year).slice(0, 4)) || academicStartYear();
  const students = [...data.students, ...(data.removedStudents || [])]
    .filter(s => !s.isPrivate && s.registrationStatus !== 'pending')
    .map(s => {
      const logs = byId.get(String(s.studentId)) || [];
      const past = (s.academicHistory || []).find(h => String(h.academicYear) === year);
      // The class of that year is the one the attendance was taken in, not the one after promotion
      const counts = new Map();
      logs.forEach(l => counts.set(l.class, (counts.get(l.class) || 0) + 1));
      const className = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] || past?.className || s.class || '';
      const present = logs.filter(l => l.status === 'P').length;
      const absent = logs.filter(l => l.status === 'A').length;
      return { ...s, class: className, roll: past?.roll ?? s.roll, logs, past, attendancePercentage: attendancePercentOf(present, absent) };
    })
    // Students who joined after that year are not part of it
    .filter(s => !sessions.length || s.logs.length || s.past)
    .sort((a, b) => String(a.class).localeCompare(String(b.class), undefined, { numeric: true }) || (Number(a.roll) || 0) - (Number(b.roll) || 0));
  const dates = sessions.map(a => a.date).sort();
  const period = data.period || yearWindow(start, (data.settings && data.settings.yearEnds) || []);
  return {
    year, start, period, students, sessions,
    from: dates[0] || '', to: dates[dates.length - 1] || '',
    classes: [...new Set([...students.map(s => s.class), ...sessions.map(a => a.class)].filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    months: [...new Set(dates.map(d => Number(d.slice(5, 7))))]
  };
}

// A small sheet chooses what to see; each list or report then opens as a page of its own.
// Their ids start with "modal-", so the phone's back button closes them one at a time (js/back.js).
function closeArchiveStudent() {
  document.getElementById('modal-archive-student')?.remove();
  if (archivePick) archivePick.student = null;
}

function closeArchivePage() {
  closeArchiveStudent();
  document.getElementById('modal-archive-list')?.remove();
}

function closeArchiveViewer() {
  closeArchivePage();
  document.getElementById('modal-archive')?.remove();
  archive = null;
}

function openOfflineArchiveViewer() {
  closeArchiveViewer();
  document.body.insertAdjacentHTML('beforeend', `<div id="modal-archive" class="fixed inset-0 arc-back no-print" onclick="if (event.target === this) closeArchiveViewer()">
    <div class="arc-sheet" role="dialog" aria-modal="true" aria-label="Saved year file">
      <i class="arc-grip" aria-hidden="true"></i>
      <header><div><b id="arc-title">Open a saved file</b><small>Read only. Nothing is written to the database.</small></div>
        <button type="button" onclick="closeArchiveViewer()" aria-label="Close">✕</button></header>
      <div id="arc-body"></div>
    </div></div>`);
  archivePick = {};
  drawArchive();
}

// A full page over the sheet; its back arrow comes first so that back.js finds it
function openArchivePage(id, close, title, subtitle) {
  document.getElementById(id)?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="${id}" class="fixed inset-0 arc-full no-print" role="dialog" aria-modal="true">
    <header><button type="button" onclick="${close}()" aria-label="Back">‹</button><div><b>${escapeHtml(title)}</b><small>${escapeHtml(subtitle)}</small></div></header>
    <div class="arc-scroll"><div class="arc-inner"><div class="arc-filters"></div><div class="arc-result"></div></div></div>
  </div>`);
}

// The page on top
const archiveTop = () => document.getElementById('modal-archive-student') || document.getElementById('modal-archive-list');

function loadArchiveFile(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      archive = readArchive(JSON.parse(reader.result));
      archivePick = {};
      drawArchive();
    } catch (error) {
      showToast(error.message || 'Could not read this file', true);
    }
  };
  reader.readAsText(file);
}

const archiveFileButton = text => `<label class="arc-file"><input type="file" accept=".json" class="hidden" onchange="loadArchiveFile(this)"><span>${text}</span></label>`;

function drawArchive() {
  const body = document.getElementById('arc-body');
  if (!body) return;
  if (!archive) {
    body.innerHTML = `<div class="arc-empty"><p>Choose a <b>REGISTERLY_Archive_….json</b> file saved from this app.</p>${archiveFileButton('Choose file')}</div>`;
    return;
  }
  document.getElementById('arc-title').textContent = `Saved year ${archive.year}`;
  const button = (kind, scope, label) => `<button type="button" onclick="chooseArchive('${kind}', '${scope}')">${label}<i aria-hidden="true">›</i></button>`;
  body.innerHTML = `
    <div class="arc-range">${archive.from
      ? `<small>This file has attendance</small><b>${archiveDate(archive.from)} to ${archiveDate(archive.to)}</b>`
      : '<b>This file has no attendance</b>'}<small>${archive.students.length} students · ${archive.sessions.length} sessions</small></div>
    <div class="arc-menu"><h4>Student data</h4><div>${button('data', 'one', 'Individual')}${button('data', 'class', 'Class')}</div></div>
    <div class="arc-menu"><h4>Attendance</h4><div>${button('att', 'one', 'Individual')}${button('att', 'class', 'Class')}</div>
      <button type="button" class="arc-link" onclick="chooseArchive('days', 'class')">Day by day</button></div>
    <div class="arc-other">${archiveFileButton('Open another file')}</div>`;
}

const ARCHIVE_TITLES = { data: 'Student data', att: 'Attendance', days: 'Day by day' };

function chooseArchive(kind, scope) {
  closeArchivePage();
  archivePick = { kind, scope, className: scope === 'class' ? archive.classes[0] || '' : '', subject: 'all', month: 'all', query: '', student: null };
  if (kind === 'days') archivePick.month = String(archive.months[archive.months.length - 1] || '');
  const title = kind === 'days' ? ARCHIVE_TITLES.days : `${ARCHIVE_TITLES[kind]} · ${scope === 'one' ? 'Individual' : 'Class'}`;
  openArchivePage('modal-archive-list', 'closeArchivePage', title, `Saved year ${archive.year}`);
  drawArchiveFilters();
}

function setArchivePick(key, value) {
  archivePick[key] = value;
  drawArchiveResult();   // the controls stay as they are, so the search box keeps the keyboard
}

function pickArchiveStudent(index) {
  const student = archive.students[index];
  archivePick.student = index;
  openArchivePage('modal-archive-student', 'closeArchiveStudent', student.name,
    `${student.class} · Roll ${student.roll ?? '-'} · ${ARCHIVE_TITLES[archivePick.kind]}`);
  drawArchiveFilters();
}

const archiveSelect = (key, label, options) => `<label class="arc-field"><span>${label}</span><select onchange="setArchivePick('${key}', this.value)">${options.map(([value, text]) =>
  `<option value="${escapeHtml(value)}" ${String(archivePick[key]) === String(value) ? 'selected' : ''}>${escapeHtml(text)}</option>`).join('')}</select></label>`;

function drawArchiveFilters() {
  const { kind, scope } = archivePick;
  const onStudent = scope === 'one' && archivePick.student !== null;
  const classes = archive.classes.map(c => [c, c]);
  let html = '';
  if (!onStudent) html += archiveSelect('className', 'Class', scope === 'one' ? [['', 'All classes'], ...classes] : classes);
  if (scope === 'one' && !onStudent) html += `<label class="arc-field"><span>Student</span><input type="search" placeholder="Search name or ID" value="${escapeHtml(archivePick.query)}" oninput="setArchivePick('query', this.value)"></label>`;
  if (kind === 'att' && (scope === 'class' || onStudent)) {
    const subjects = [...new Set(archive.sessions.map(a => a.subject || '').filter(Boolean))].sort();
    html += `<div class="arc-two">${archiveSelect('subject', 'Subject', [['all', 'All subjects'], ...subjects.map(s => [s, s])])}
      ${archiveSelect('month', 'Month', [['all', 'Full year'], ...archive.months.map(m => [String(m), REPORT_MONTHS[m - 1]])])}</div>`;
  }
  if (kind === 'days') html += archiveSelect('month', 'Month', archive.months.map(m => [String(m), REPORT_MONTHS[m - 1]]));
  const filters = archiveTop().querySelector('.arc-filters');
  filters.innerHTML = html;
  filters.classList.toggle('hidden', !html);
  drawArchiveResult();
}

// The class attendance report, in the shape the app's own report sheet takes
function archiveClassReport() {
  const { className, subject, month } = archivePick;
  const sessions = archive.sessions.filter(a => isClassEqual(a.class, className)
    && (subject === 'all' || archiveShort(a.subject) === archiveShort(subject))
    && (month === 'all' || Number(a.date.slice(5, 7)) === Number(month)));
  const records = new Map();
  sessions.forEach(a => (a.records || []).forEach(r => {
    const id = String(r.studentId);
    const c = records.get(id) || { sessions: 0, present: 0, absent: 0, leave: 0 };
    c.sessions++;
    c[r.status === 'P' ? 'present' : r.status === 'A' ? 'absent' : 'leave']++;
    records.set(id, c);
  }));
  const data = archive.students.filter(s => records.has(String(s.studentId))).map(s => {
    const c = records.get(String(s.studentId));
    return { roll: escapeHtml(s.roll ?? '-'), name: s.name, parts: [], ...c, percent: attendancePercentOf(c.present, c.absent) };
  });
  const dates = sessions.map(a => a.date).sort();
  const average = averagePercent(data.map(d => d.percent).filter(p => p !== null));
  return {
    columns: [],
    data,
    period: dates.length ? `${archiveDate(dates[0])} – ${archiveDate(dates[dates.length - 1])}` : '',
    summary: { totalSessions: sessions.length, classAverage: average === null ? null : Number(average.toFixed(1)) }
  };
}

const ROSTER_FIELDS = { roll: true, photo: true, name: true, id: true, dob: true, father: true, mobile: true, place: true, attendance: true };

function archiveOneSheet(student) {
  if (archivePick.kind === 'data') return studentSheetHtml(student, archive.start);
  const { month, subject } = archivePick;
  return attendanceSheetHtml(student, student.logs, { start: archive.start, chosen: month, subject, period: archive.period });
}

function archiveDays() {
  const names = new Map(archive.students.map(s => [String(s.studentId), s.name]));
  const words = { P: 'Present', A: 'Absent', L: 'Leave' };
  return archive.sessions.filter(a => isClassEqual(a.class, archivePick.className) && Number(a.date.slice(5, 7)) === Number(archivePick.month))
    .sort((a, b) => b.date.localeCompare(a.date)).map(a => {
      const records = a.records || [];
      const count = status => records.filter(r => r.status === status).length;
      return `<details class="arc-day"><summary><span><b>${archiveDate(a.date)}</b><small>${escapeHtml(a.subject || '')}</small></span><em>P ${count('P')} · A ${count('A')} · L ${count('L')}</em></summary>
        <ul>${records.map(r => `<li class="${escapeHtml(r.status)}"><span>${escapeHtml(names.get(String(r.studentId)) || `ID ${r.studentId}`)}</span><b>${words[r.status] || escapeHtml(r.status)}</b></li>`).join('')}</ul></details>`;
    }).join('') || '<p class="arc-none">No attendance for this class in this month</p>';
}

// The page keeps the width it has on paper, so a phone slides over it instead of squeezing it
const archivePreview = (html, page = '') => `<p class="arc-hint">Swipe sideways to see the whole page</p>
  <div class="arc-preview"><div class="arc-page ${page}">${page === 'plain' ? html : `<div class="prt">${html}</div>`}</div></div>
  <button type="button" class="arc-print" onclick="printArchive()">Print</button>`;

async function drawArchiveResult() {
  const box = archiveTop()?.querySelector('.arc-result');
  if (!box) return;
  const { kind, scope, className, query } = archivePick;
  const none = text => { box.innerHTML = `<p class="arc-none">${text}</p>`; };

  if (kind === 'days') { box.innerHTML = archiveDays(); return; }

  if (scope === 'one') {
    const student = archive.students[archivePick.student];
    if (!student) {
      const q = archiveShort(query);
      const found = archive.students.map((s, i) => [s, i]).filter(([s]) => (!className || s.class === className)
        && (!q || `${s.name} ${s.studentId}`.toLowerCase().includes(q)));
      box.innerHTML = found.slice(0, 60).map(([s, i]) => `<button type="button" class="arc-who" onclick="pickArchiveStudent(${i})">
        <i aria-hidden="true">${escapeHtml(String(s.name || '?').charAt(0).toUpperCase())}</i>
        <span><b>${escapeHtml(s.name)}</b><small>${escapeHtml(s.class)} · Roll ${escapeHtml(s.roll ?? '-')} · ID ${escapeHtml(s.studentId)}</small></span>${s.removed ? '<em>Deleted</em>' : ''}</button>`).join('')
        + (found.length > 60 ? `<p class="arc-none">${found.length - 60} more. Type a name.</p>` : '') || '<p class="arc-none">No student found</p>';
      return;
    }
    const sheet = archiveOneSheet(student);
    if (!sheet) return none('No attendance for this student in this period');
    box.innerHTML = archivePreview(sheet);
    return;
  }

  if (kind === 'data') {
    const students = archive.students.filter(s => s.class === className);
    if (!students.length) return none('No students in this class');
    const { html, landscape } = rosterSheet(students, ROSTER_FIELDS, className, archive.start);
    box.innerHTML = archivePreview(html, landscape ? 'wide' : '');
    return;
  }

  const report = archiveClassReport();
  if (!report.data.length) return none('No attendance for this class in this period');
  box.innerHTML = archivePreview(await generateAndPrintAttendanceSheet({ classVal: className, subjectVal: archivePick.subject, report, preview: true }), 'plain');
}

function printArchive() {
  const { kind, scope, className, subject } = archivePick;
  if (scope === 'one') {
    const sheet = archiveOneSheet(archive.students[archivePick.student]);
    return openPrintWindow('profile-report-print-sheet', 'printing-profile-report', sheet);
  }
  if (kind === 'data') {
    const { html, landscape } = rosterSheet(archive.students.filter(s => s.class === className), ROSTER_FIELDS, className, archive.start);
    return openPrintWindow('student-roster-print-sheet', 'printing-student-roster', html, landscape);
  }
  return generateAndPrintAttendanceSheet({ classVal: className, subjectVal: subject, report: archiveClassReport() });
}
