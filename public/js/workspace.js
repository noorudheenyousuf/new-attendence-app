// ============================================================
// PERSONAL WORKSPACE (Private Corner) — Full Feature Module
// ============================================================

// ---- State ----
let pwData = null;      // the whole workspace as last read, so that it can be shown at once
let pwSchool = null;    // the school's lists, put aside while inside the workspace

// ---- Lock SVG ----
function lockSVG(size = '14') {
  return `<svg class="private-lock-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-label="Private"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`;
}

// ---- Workspace mode ----
// The school's own pages are used inside the workspace too, reading only the person's private records
const PW_TABS = ['attendance', 'report', 'classes', 'subjects', 'students', 'timetable'];

// Everything printed or saved from the workspace says what it is and whose it is
const pwOwner = () => (currentUser && (currentUser.name || currentUser.email)) || '';
const pwTitle = () => `Personal Workspace — ${pwOwner()}`;
const pwCsvTitle = () => API.workspace ? [csvSafe(pwTitle()), '""'] : [];
const pwFileName = name => API.workspace ? `Personal_Workspace_${pwOwner().trim().replace(/[\\/:*?"<>|\s]+/g, '_')}_${name}` : name;

// Reads the whole workspace in one request
async function pwFetch() {
  const { data } = await API.getWorkspaceData();
  const inOrder = (a, b) => (a.order || 0) - (b.order || 0) || String(a.createdAt).localeCompare(String(b.createdAt));
  data.classes.sort(inOrder);
  data.subjects.sort(inOrder);
  pwData = data;
  return data;
}

// The pages read these lists, so swapping them needs no trip to the server
function pwUse(lists) {
  classesList = lists.classes;
  subjectsList = lists.subjects;
  cachedAllStudents = lists.students;
  populateClassDropdowns();
}

// False when the person chose to stay because marks are not saved yet
async function pwSetMode(on) {
  if (API.workspace === on) return true;
  if (attendanceDirty) {
    const leave = await showCustomConfirm({ title: 'Unsaved Attendance', badge: 'Attendance', message: 'This attendance is not saved. Leave without saving?', confirmText: 'Leave', cancelText: 'Stay', isDanger: true });
    if (!leave) return false;
  }
  if (on) pwSchool = { classes: classesList, subjects: subjectsList, students: cachedAllStudents };
  else if (pwData) Object.assign(pwData, { classes: classesList, subjects: subjectsList });
  API.workspace = on;
  document.getElementById('app-shell').classList.toggle('pw-mode', on);
  document.getElementById('pw-bar-photo').src = (currentUser && currentUser.avatarUrl) || DEFAULT_AVATAR;
  // Nothing of one side may stay on the screen of the other
  studentsList = []; listStudents = [];
  attendanceRecords = []; attendanceLoadedFor = null; attendanceDirty = false;
  attendanceReadyToLoad = false; reportReadyToLoad = false;
  currentClass = ''; currentSubject = '';
  ['class-cards-container', 'subject-cards-container', 'student-directory-cards', 'attendance-list'].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = ''; });
  ['class-search-input', 'student-search-input'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  pwUse((on ? pwData : pwSchool) || { classes: [], subjects: [], students: [] });
  if (!on && !classesList.length) { loadClasses(); loadSubjects(); }
  return true;
}

// The school's side bar always means the school's pages
document.getElementById('desktop-sidebar')?.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button && API.workspace && !['desktop-nav-attendance', 'desktop-nav-report', 'desktop-nav-workspace'].includes(button.id)) pwSetMode(false);
}, true);

// ---- Open / Close workspace ----
async function openPersonalWorkspace() {
  triggerNavHaptic('medium');
  if (currentActiveTab !== 'workspace' && !API.workspace) {
    previousAppTab = currentActiveTab;
  }
  if (!await pwSetMode(true)) return;
  currentActiveTab = 'workspace';
  // Hide all other views
  const allViews = ['home','attendance','report','settings','classes','subjects','students','teachers','admin','teacher-log','timetable','messages','announcements-board','outcomers'];
  allViews.forEach(v => {
    const el = document.getElementById(`view-${v}`);
    if (el) el.classList.add('hidden');
  });
  const wsView = document.getElementById('view-workspace');
  if (wsView) wsView.classList.remove('hidden');

  // Reset bottom nav active state
  ['home','attendance','report','settings'].forEach(t => {
    const btn = document.getElementById(`bottom-tab-${t}`);
    btn?.removeAttribute('aria-current');
    if (btn) btn.className = "flex-1 flex flex-col items-center justify-center py-1 text-[var(--text-sub)] hover:text-[#12796f] font-medium tab-transition";
  });

  const shell = document.getElementById('app-shell');
  shell.setAttribute('data-tab', 'workspace');
  shell.classList.remove('teal-page', 'chat-page');
  // Show the page at once, with what was read last time; then bring it up to date
  const shown = JSON.stringify(pwData);
  renderWorkspaceHub();
  const main = document.querySelector('main');
  if (main) main.scrollTop = 0;
  try {
    await pwFetch();
  } catch (error) {
    showToast(error.message, true);
    return;
  }
  if (!API.workspace || currentActiveTab !== 'workspace') return;
  pwUse(pwData);
  if (JSON.stringify(pwData) !== shown) renderWorkspaceHub();
}

function closePersonalWorkspace() {
  triggerNavHaptic('medium');
  if (goBackOnePage()) return;
  const wsView = document.getElementById('view-workspace');
  if (wsView) wsView.classList.add('hidden');
  selectTab(previousAppTab || 'home');
}

// ---- Render Hub (main workspace screen) ----
let pwPickedClass = '';

const pwIcon = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const PW_ICONS = {
  classes: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  subjects: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
  students: 'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M16 4.500a4 4 0 0 1 0 7.500M18 15c3 .6 4 3 4 6',
  attendance: 'M7 4H5v17h14V4h-2M9 4V3h6v3H9zM9 13l2 2 4-4',
  print: 'M7 9V3h10v6M7 17H4v-8h16v8h-3M7 14h10v7H7z',
  download: 'M12 3v13M7 11l5 5 5-5M5 21h14'
};
function pwPickClass(button) {
  pwPickedClass = button.dataset.name;
  button.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === button));
}

function renderWorkspaceHub() {
  const container = document.getElementById('view-workspace');
  if (!container) return;

  const photo = escapeHtml((currentUser && currentUser.avatarUrl) || DEFAULT_AVATAR);
  const head = `<header>
        <button type="button" onclick="closePersonalWorkspace()" aria-label="Exit Personal Workspace">‹</button>
        <div><h2>My Workspace</h2><small>${lockSVG('12')} Only you can see this</small></div>
        <img src="${photo}" alt="">
      </header>`;
  // The first time, hold the page's shape until the records arrive
  if (!pwData) {
    container.innerHTML = `<div class="pwh">${head}<div class="pwh-body" aria-busy="true"><div class="pwh-card pwh-wait"></div><div class="pwh-card pwh-wait tall"></div><div class="pwh-card pwh-wait"></div></div></div>`;
    return;
  }

  const classes = pwData.classes.length;
  const subjects = pwData.subjects.length;
  const students = pwData.students.length;
  if (!pwData.classes.some(c => c.name === pwPickedClass)) pwPickedClass = classes ? pwData.classes[0].name : '';

  // Until a class and a student exist there is nothing to mark, so show how to start
  const ready = classes && students;
  let top;
  if (ready) {
    const day = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
    top = `<div class="pwh-card pwh-go"><div><b>Take attendance</b><small>${day}</small></div>
      <div class="pwh-chips">${pwData.classes.map(c => `<button type="button" data-name="${escapeHtml(c.name)}" aria-pressed="${c.name === pwPickedClass}" onclick="pwPickClass(this)">${escapeHtml(c.name)}</button>`).join('')}</div>
      <button type="button" class="pwh-start" onclick="pwOpenAttendance()">${pwIcon(PW_ICONS.attendance)} Start</button></div>`;
  } else {
    const steps = [
      [classes, 'Add a class', 'For example: Evening Tuition', 'pwOpenClasses()'],
      [subjects, 'Add a subject', 'What you teach in it', 'pwOpenSubjects()'],
      [students, 'Add students', 'Then take attendance', 'pwOpenStudents()']
    ];
    const next = steps.findIndex(step => !step[0]);
    top = `<div class="pwh-card pwh-steps"><h3>Start in 3 steps</h3>${steps.map(([done, title, sub, action], n) => `
      <div class="pwh-step ${done || n === next ? '' : 'later'}"><span>${done ? '✓' : n + 1}</span><div><b>${title}</b><small>${sub}</small></div>
        ${n === next ? `<button type="button" onclick="${action}">Add</button>` : ''}</div>`).join('')}</div>`;
  }

  const tile = (key, label, count, action) => `<button type="button" class="pwh-tile ${key}" onclick="${action}"><i>${pwIcon(PW_ICONS[key])}</i><strong>${count}</strong><small>${label}</small></button>`;
  const short = (icon, label, action) => `<button type="button" class="pwh-card" onclick="${action}"><i>${pwIcon(PW_ICONS[icon])}</i>${label}</button>`;

  container.innerHTML = `
    <div class="pwh">
      ${head}
      <div class="pwh-body">
        <div class="pwh-card pwh-today">${pwTodayHtml()}</div>
        ${top}
        <h4>Manage</h4>
        <div class="pwh-tiles">
          ${tile('classes', 'Classes', classes, 'pwOpenClasses()')}
          ${tile('subjects', 'Subjects', subjects, 'pwOpenSubjects()')}
          ${tile('students', 'Students', students, 'pwOpenStudents()')}
        </div>
        <div class="pwh-two">
          ${short('print', 'Print report', 'pwOpenReports()')}
          ${short('download', 'Download data', 'pwDownloadMyData()')}
        </div>
        ${pwRecentHtml()}
        <button type="button" class="pwh-reset" onclick="pwResetWorkspace()">Reset my workspace</button>
      </div>
    </div>`;
}

// Today's classes of the workspace timetable, above everything else. No reminders are sent for them.
function pwTodayHtml() {
  const slots = pwData.timetable;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const today = TIMETABLE_WEEK[(now.getDay() + 1) % 7];
  const todays = slots.map(slot => ({ slot, range: _parseSlotTimeRange(slot.timeSlot) }))
    .filter(x => timetableSlotDays(x.slot).includes(today))
    .sort((a, b) => (a.range ? a.range.startMin : 9999) - (b.range ? b.range.startMin : 9999));
  const next = todays.find(x => x.range && x.range.endMin > nowMin);
  return `<div class="pwh-th"><b>Today's classes</b><button type="button" onclick="openMyTimetable()">${slots.length ? 'Timetable ›' : '+ Add timetable'}</button></div>
    ${todays.map(x => {
      const live = x === next && nowMin >= x.range.startMin;
      return `<button type="button" class="pwh-slot ${x === next ? 'on' : ''}" data-class="${escapeHtml(x.slot.class)}" data-subject="${escapeHtml(x.slot.subject)}" onclick="jumpToTakeAttendance(this.dataset.class, this.dataset.subject)">
        <time>${x.range ? timetableClock(x.range.startMin) : escapeHtml(x.slot.timeSlot)}</time>
        <span><b>${escapeHtml(x.slot.subject)}</b><small>${escapeHtml(x.slot.class)}</small></span>
        ${x === next ? `<em>${live ? 'Now' : 'Next'}</em>` : ''}</button>`;
    }).join('') || `<p>${slots.length ? 'No classes today' : 'Your own class times, seen only by you'}</p>`}`;
}

// The last few days that were marked
function pwRecentHtml() {
  const sessions = pwData.attendance;
  if (!sessions.length) return '';
  return `<h4>Recent attendance</h4><div class="pwh-card pwh-recent">${[...sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(a => {
    const records = a.records || [];
    const day = new Date(`${a.date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    return `<p><span>${day} · ${escapeHtml(a.class)}${a.subject ? ` · ${escapeHtml(a.subject)}` : ''}</span><b>${records.filter(r => r.status === 'P').length} / ${records.length}</b></p>`;
  }).join('')}</div>`;
}

// ---- Keep a copy, or start again ----
function pwDownload(text, type, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = `Personal_Workspace_${pwOwner().trim().replace(/[\\/:*?"<>|\s]+/g, '_')}_${formatLocalDate()}.${name}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// The full copy, which Admin can restore
function pwSaveFile(data) {
  pwDownload(JSON.stringify({ title: 'Personal Workspace', owner: pwOwner(), exportDate: new Date().toISOString(), ...data }), 'application/json', 'json');
}

// The same records as tables, to open in Excel
function pwSheet(data) {
  const names = new Map(data.students.map(s => [String(s.studentId), s.name]));
  const row = cells => cells.map(c => csvSafe(c ?? '')).join(',');
  const table = (title, head, rows) => ['', row([title]), row(head), ...rows.map(row)];
  return [
    row([pwTitle()]), row(['Saved on', formatLocalDate()]),
    ...table('Students', ['Student ID', 'Name', 'Class', 'Roll'], data.students.map(s => [s.studentId, s.name, s.class, s.roll])),
    ...table('Attendance', ['Date', 'Class', 'Subject', 'Student ID', 'Name', 'Status'],
      [...data.attendance].sort((a, b) => a.date.localeCompare(b.date)).flatMap(a => (a.records || []).map(r =>
        [a.date, a.class, a.subject, r.studentId, names.get(String(r.studentId)), { P: 'Present', A: 'Absent', L: 'Leave' }[r.status] || r.status]))),
    ...table('Timetable', ['Days', 'Time', 'Class', 'Subject', 'Room'], data.timetable.map(t => [t.day, t.timeSlot, t.class, t.subject, t.room]))
  ].join('\r\n');
}

function pwDownloadMyData() {
  const box = openHomeSheet('Download data');
  box.innerHTML = `<div class="pwh-save"><h3>Download data</h3>
    <button type="button" onclick="pwSaveAs('sheet')"><b>Excel file</b><small>Students, attendance and timetable as tables</small></button>
    <button type="button" onclick="pwSaveAs('copy')"><b>Backup file</b><small>A full copy that can be restored</small></button></div>`;
}

async function pwSaveAs(kind) {
  closeHomeSheet();
  try {
    const { data } = await API.getWorkspaceData();
    // The mark at the start lets Excel read Malayalam names
    if (kind === 'sheet') pwDownload('\ufeff' + pwSheet(data), 'text/csv;charset=utf-8', 'csv');
    else pwSaveFile(data);
    showToast('Your workspace was downloaded');
  } catch (error) {
    showToast(error.message, true);
  }
}

// Deletes everything in this person's workspace, after saving a copy of it to a file
async function pwResetWorkspace() {
  try {
    const { data } = await API.getWorkspaceData();
    const counts = `${data.classes.length} classes, ${data.subjects.length} subjects, ${data.students.length} students, ${data.attendance.length} attendance sessions, ${data.timetable.length} timetable classes`;
    if (!Object.values(data).some(list => list.length)) return showToast('Your workspace is already empty');
    pwSaveFile(data);
    const ok = await confirmByTyping({
      title: 'Reset Workspace', badge: 'Personal Workspace',
      message: `Your workspace has ${counts}. All of it will be deleted. School data is not touched. A copy was just downloaded; check that you have it.`,
      word: 'RESET'
    });
    if (!ok) return;
    const res = await API.resetWorkspace();
    pwUse(await pwFetch());
    renderWorkspaceHub();
    showToast(res.message);
  } catch (error) {
    showToast(error.message, true);
  }
}

// ================================================================
// ATTENDANCE & REPORTING in Workspace
// ================================================================
async function pwOpenAttendance() {
  triggerNavHaptic('light');
  if (!classesList.length) {
    showToast('Please add at least one private class first', true);
    return;
  }
  const className = pwPickedClass || classesList[0].name;
  const subs = subjectsList.filter(s =>
    (s.assignedClasses || []).some(ac => isClassEqual(ac, className)) || isClassEqual(s.class, className)
  );
  await jumpToTakeAttendance(className, subs.length > 0 ? subs[0].name : '');
}

function pwOpenReports() {
  openPrintDataChoiceModal();
}

const pwOpenClasses = () => selectTab('classes');
const pwOpenSubjects = () => selectTab('subjects');
const pwOpenStudents = () => selectTab('students');

function updateNotifBadge(count) {
  // Header badge (glowing unread count for both messages and announcements)
  const headerBadge = document.getElementById('header-unread-msg-badge');
  if (headerBadge) {
    if (count > 0) {
      headerBadge.textContent = count > 99 ? '99+' : String(count);
      headerBadge.classList.remove('hidden');
      headerBadge.classList.add('badge-glow-jump');
      headerBadge.style.display = 'flex';
    } else {
      headerBadge.classList.add('hidden');
      headerBadge.style.display = '';
    }
  }
}

console.log('[PersonalWorkspace] Module loaded');
