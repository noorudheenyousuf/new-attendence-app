// ============================================================
// PERSONAL WORKSPACE (Private Corner) — Full Feature Module
// ============================================================

// ---- State ----
let pwClassesList = [];
let pwSubjectsList = [];
let pwStudentsList = [];
let pwCurrentSubView = 'hub'; // 'hub' | 'classes' | 'subjects' | 'students'
let pwEditClassId = null;
let pwEditSubjectId = null;
let pwEditStudentObjId = null;

// ---- Lock SVG ----
function lockSVG(size = '14') {
  return `<svg class="private-lock-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-label="Private"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`;
}

// ---- Open / Close workspace ----
async function openPersonalWorkspace() {
  triggerNavHaptic('medium');
  if (currentActiveTab !== 'workspace') {
    previousAppTab = currentActiveTab;
  }
  currentActiveTab = 'workspace';
  // Hide all other views
  const allViews = ['home','attendance','report','settings','classes','subjects','students','teachers','admin','teacher-log','timetable','messages'];
  allViews.forEach(v => {
    const el = document.getElementById(`view-${v}`);
    if (el) el.classList.add('hidden');
  });
  const wsView = document.getElementById('view-workspace');
  if (wsView) wsView.classList.remove('hidden');

  // Reset bottom nav active state
  ['home','attendance','report','settings'].forEach(t => {
    const btn = document.getElementById(`bottom-tab-${t}`);
    if (btn) btn.className = "flex-1 flex flex-col items-center justify-center py-1 text-[var(--text-sub)] hover:text-[#12796f] font-medium tab-transition";
  });

  pwCurrentSubView = 'hub';
  await loadPrivateData();
  renderWorkspaceHub();
  const main = document.querySelector('main');
  if (main) main.scrollTop = 0;
}

function closePersonalWorkspace() {
  triggerNavHaptic('medium');
  if (goBackOnePage()) return;
  const wsView = document.getElementById('view-workspace');
  if (wsView) wsView.classList.add('hidden');
  selectTab(previousAppTab || 'home');
}

// ---- Load all private data ----
async function loadPrivateData() {
  try {
    const [clRes, subRes, stRes] = await Promise.all([
      API.getPrivateClasses(),
      API.getPrivateSubjects(),
      API.getPrivateStudents()
    ]);
    pwClassesList = (clRes && clRes.success) ? clRes.data : [];
    pwSubjectsList = (subRes && subRes.success) ? subRes.data : [];
    pwStudentsList = (stRes && stRes.success) ? stRes.data : [];
  } catch (e) {
    pwClassesList = [];
    pwSubjectsList = [];
    pwStudentsList = [];
  }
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
  pwCurrentSubView = 'hub';
  const container = document.getElementById('view-workspace');
  if (!container) return;

  const classes = pwClassesList.length;
  const subjects = pwSubjectsList.length;
  const students = pwStudentsList.length;
  if (!pwClassesList.some(c => c.name === pwPickedClass)) pwPickedClass = classes ? pwClassesList[0].name : '';

  // Until a class and a student exist there is nothing to mark, so show how to start
  const ready = classes && students;
  let top;
  if (ready) {
    const day = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
    top = `<div class="pwh-card pwh-go"><div><b>Take attendance</b><small>${day}</small></div>
      <div class="pwh-chips">${pwClassesList.map(c => `<button type="button" data-name="${escapeHtml(c.name)}" aria-pressed="${c.name === pwPickedClass}" onclick="pwPickClass(this)">${escapeHtml(c.name)}</button>`).join('')}</div>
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
  const photo = escapeHtml((currentUser && currentUser.avatarUrl) || DEFAULT_AVATAR);

  container.innerHTML = `
    <div class="pwh pw-animate-enter">
      <header>
        <button type="button" onclick="closePersonalWorkspace()" aria-label="Exit Personal Workspace">‹</button>
        <div><h2>My Workspace</h2><small>${lockSVG('12')} Only you can see this</small></div>
        <img src="${photo}" alt="">
      </header>
      <div class="pwh-body">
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
        <div id="pw-recent"></div>
        <button type="button" class="pwh-reset" onclick="pwResetWorkspace()">Reset my workspace</button>
      </div>
    </div>`;
  pwLoadRecent();
}

// The last few days that were marked
async function pwLoadRecent() {
  let sessions = [];
  try {
    sessions = (await API.getWorkspaceData()).data.attendance;
  } catch (error) {
    return;
  }
  const box = document.getElementById('pw-recent');
  if (!box || !sessions.length) return;
  box.innerHTML = `<h4>Recent attendance</h4><div class="pwh-card pwh-recent">${[...sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(a => {
    const records = a.records || [];
    const day = new Date(`${a.date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    return `<p><span>${day} · ${escapeHtml(a.class)}${a.subject ? ` · ${escapeHtml(a.subject)}` : ''}</span><b>${records.filter(r => r.status === 'P').length} / ${records.length}</b></p>`;
  }).join('')}</div>`;
}

// ---- Keep a copy, or start again ----
function pwSaveFile(data) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  link.download = `REGISTERLY_My_Workspace_${formatLocalDate()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function pwDownloadMyData() {
  try {
    pwSaveFile((await API.getWorkspaceData()).data);
    showToast('Your workspace was downloaded');
  } catch (error) {
    showToast(error.message, true);
  }
}

// Deletes everything in this person's workspace, after saving a copy of it to a file
async function pwResetWorkspace() {
  try {
    const { data } = await API.getWorkspaceData();
    const counts = `${data.classes.length} classes, ${data.subjects.length} subjects, ${data.students.length} students, ${data.attendance.length} attendance sessions`;
    if (!Object.values(data).some(list => list.length)) return showToast('Your workspace is already empty');
    pwSaveFile(data);
    const ok = await confirmByTyping({
      title: 'Reset Workspace', badge: 'Personal Workspace',
      message: `Your workspace has ${counts}. All of it will be deleted. School data is not touched. A copy was just downloaded; check that you have it.`,
      word: 'RESET'
    });
    if (!ok) return;
    const res = await API.resetWorkspace();
    await loadPrivateData();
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
  if (!pwClassesList || pwClassesList.length === 0) {
    showToast('Please add at least one private class first', true);
    return;
  }
  const className = pwPickedClass || pwClassesList[0].name;
  const subs = (pwSubjectsList || []).filter(s =>
    (s.assignedClasses || []).some(ac => isClassEqual(ac, className)) || isClassEqual(s.class, className)
  );
  await jumpToTakeAttendance(className, subs.length > 0 ? subs[0].name : '');
}

function pwOpenReports() {
  triggerNavHaptic('light');
  openPrintDataChoiceModal();
}

// ================================================================
// CLASSES sub-view
// ================================================================
async function pwOpenClasses() {
  triggerNavHaptic('light');
  pwCurrentSubView = 'classes';
  await loadPrivateData();
  renderPWClassesView();
}

function renderPWClassesView() {
  const container = document.getElementById('view-workspace');
  if (!container) return;
  const main = document.querySelector('main');
  if (main) main.scrollTop = 0;

  container.innerHTML = `
    <div class="pw-animate-enter space-y-3.5">
      <!-- Header -->
      <div class="flex items-center justify-between gap-2.5">
        <div class="flex items-center gap-2 flex-wrap min-w-0">
          <div class="flex items-center gap-1.5">
            ${lockSVG('16')}
            <h2 class="text-base font-extrabold text-pink-800 dark:text-pink-200">My Classes</h2>
          </div>
          <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-pink-500 text-white shadow-sm font-semibold text-xs">
            <span>Total:</span><span class="font-black">${pwClassesList.length}</span>
          </div>
        </div>
        <button onclick="pwOpenAddClassModal()" class="touch-btn px-3.5 py-1.5 pw-gradient-btn text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md flex-shrink-0">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          <span>Add Class</span>
        </button>
      </div>

      <!-- Classes List -->
      <div class="space-y-2.5" id="pw-class-cards">
        ${pwClassesList.length === 0
          ? `<div class="text-center py-12 text-pink-400 dark:text-pink-600">
               <svg class="w-12 h-12 mx-auto mb-3 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path></svg>
               <p class="text-sm font-bold">No private classes yet</p>
               <p class="text-xs mt-1">Tap "Add Class" to get started</p>
             </div>`
          : pwClassesList.map(cls => {
            const subs = (pwSubjectsList || []).filter(function(s) {
              const inAssigned = (s.assignedClasses || []).some(function(ac) { return (ac || '').trim().toLowerCase() === (cls.name || '').trim().toLowerCase(); });
              const inSingle = (s.class || '').trim().toLowerCase() === (cls.name || '').trim().toLowerCase();
              return inAssigned || inSingle;
            }).map(function(s) { return s.name; });
            // Follow pwSubjectsList order
            subs.sort(function(a, b) {
              const idxA = (pwSubjectsList || []).findIndex(s => s.name === a);
              const idxB = (pwSubjectsList || []).findIndex(s => s.name === b);
              return idxA - idxB;
            });
            return `
            <div class="bg-white dark:bg-[#14272d] rounded-2xl border border-pink-300 dark:border-pink-800 shadow-md overflow-hidden">
              <!-- Clean light header with SVG icon -->
              <div class="bg-pink-700 text-white p-4 rounded-t-xl flex justify-between items-center">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-9 h-9 rounded-xl bg-pink-100 dark:bg-pink-900/50 flex items-center justify-center flex-shrink-0 border border-pink-200 dark:border-pink-700">
                    <svg class="w-5 h-5 text-pink-600 dark:text-pink-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                      <polyline points="9 22 9 12 15 12 15 22"></polyline>
                    </svg>
                  </div>
                  <div class="min-w-0">
                    <div class="text-white font-bold text-lg truncate">${escapeHtml(cls.name)}</div>
                    <div class="text-[11px] text-pink-200 dark:text-pink-400 flex items-center gap-1 mt-0.5">
                      <svg class="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                      <span class="truncate">${escapeHtml(cls.classTeacher || 'No Teacher Assigned')}</span>
                    </div>
                  </div>
                </div>
                <div class="flex items-center gap-1.5 flex-shrink-0">
                  <button onclick="pwEditClass('${cls._id}')" class="w-7 h-7 rounded-lg bg-pink-50 dark:bg-pink-900/40 text-pink-600 dark:text-pink-300 hover:bg-pink-200 dark:hover:bg-pink-800 flex items-center justify-center active:scale-95 transition" title="Edit">
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                  </button>
                  <button onclick="pwDeleteClass('${cls._id}','${escapeQuotes(cls.name)}')" class="w-7 h-7 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/40 flex items-center justify-center active:scale-95 transition" title="Delete">
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14H6L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4h6v2"></path></svg>
                  </button>
                </div>
              </div>
              <!-- Body: subject pills -->
              <div class="p-3 space-y-2 bg-gradient-to-b from-pink-50 to-white dark:from-pink-950/20 dark:to-[#14272d]">
                <div class="text-[11px] font-black uppercase tracking-widest text-pink-500 dark:text-pink-400 flex items-center gap-1">
                  <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
                  Assigned Subjects
                </div>
                <div class="flex flex-wrap gap-1.5">
                  ${subs.length > 0
                    ? subs.map(sub => `<span class="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-pink-100 dark:bg-pink-900/50 text-pink-700 dark:text-pink-300 border border-pink-300 dark:border-pink-700 text-[11px] font-bold shadow-xs">${escapeHtml(sub)}</span>`).join('')
                    : `<span class="text-[11px] text-pink-300 dark:text-pink-600 italic">No subjects assigned yet</span>`}
                </div>
              </div>
            </div>`;
          }).join('')}
      </div>
    </div>`;
}

// ================================================================
// SUBJECTS sub-view
// ================================================================
async function pwOpenSubjects() {
  triggerNavHaptic('light');
  pwCurrentSubView = 'subjects';
  await loadPrivateData();
  renderPWSubjectsView();
}

function renderPWSubjectsView() {
  const container = document.getElementById('view-workspace');
  if (!container) return;
  const main = document.querySelector('main');
  if (main) main.scrollTop = 0;

  container.innerHTML = `
    <div class="pw-animate-enter space-y-3.5">
      <!-- Header -->
      <div class="flex items-center justify-between gap-2.5">
        <div class="flex items-center gap-2 flex-wrap min-w-0">
          <div class="flex items-center gap-1.5">
            ${lockSVG('16')}
            <h2 class="text-base font-extrabold text-pink-800 dark:text-pink-200">My Subjects</h2>
          </div>
        </div>
        <button onclick="pwOpenAddSubjectModal()" class="touch-btn px-3.5 py-1.5 pw-gradient-btn text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md flex-shrink-0">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          <span>Add Subject</span>
        </button>
      </div>

      <!-- Subjects List -->
      <div class="space-y-2.5">
        ${pwSubjectsList.length === 0
          ? `<div class="text-center py-12 text-pink-400 dark:text-pink-600">
               <svg class="w-12 h-12 mx-auto mb-3 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
               <p class="text-sm font-bold">No private subjects yet</p>
               <p class="text-xs mt-1">Tap "Add Subject" to get started</p>
             </div>`
          : pwSubjectsList.map(sub => `
            <div class="bg-white/80 dark:bg-pink-950/30 rounded-2xl p-3.5 border border-pink-200 dark:border-pink-800 shadow-sm flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                ${lockSVG()}
                <div class="min-w-0">
                  <div class="text-sm font-black text-pink-800 dark:text-pink-200 truncate">${escapeHtml(sub.name)}</div>
                  <div class="text-[11px] text-pink-500">Code: ${escapeHtml(sub.subjectCode || '-')} • Classes: ${(sub.assignedClasses || []).map(c => escapeHtml(c)).join(', ') || 'None'}</div>
                </div>
              </div>
              <div class="flex items-center gap-1.5 flex-shrink-0">
                <button onclick="pwEditSubject('${sub._id}')" class="w-8 h-8 rounded-xl bg-pink-100 dark:bg-pink-900/40 text-pink-600 dark:text-pink-300 flex items-center justify-center hover:bg-pink-200 active:scale-95 transition">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                </button>
                <button onclick="pwDeleteSubject('${sub._id}','${escapeQuotes(sub.name)}')" class="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-500 flex items-center justify-center hover:bg-red-100 active:scale-95 transition">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14H6L5 6"></path></svg>
                </button>
              </div>
            </div>`).join('')}
      </div>
    </div>`;
}

// ================================================================
// STUDENTS sub-view
// ================================================================
async function pwOpenStudents() {
  triggerNavHaptic('light');
  pwCurrentSubView = 'students';
  await loadPrivateData();
  renderPWStudentsView();
}

function renderPWStudentsView(filterClass = 'all', searchText = '') {
  const container = document.getElementById('view-workspace');
  if (!container) return;
  const main = document.querySelector('main');
  if (main) main.scrollTop = 0;

  let filtered = pwStudentsList;
  if (filterClass && filterClass !== 'all') {
    filtered = filtered.filter(s => (s.class || '').toLowerCase() === filterClass.toLowerCase());
  }
  if (searchText) {
    const q = searchText.toLowerCase();
    filtered = filtered.filter(s =>
      (s.name||'').toLowerCase().includes(q) ||
      String(s.studentId||'').toLowerCase().includes(q) ||
      (s.class||'').toLowerCase().includes(q)
    );
  }

  const classOptions = [`<option value="all">All Classes</option>`].concat(
    pwClassesList.map(c => `<option value="${escapeHtml(c.name)}" ${c.name === filterClass ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)
  ).join('');

  container.innerHTML = `
    <div class="pw-animate-enter space-y-3">
      <!-- Header -->
      <div class="flex items-center justify-between gap-2.5">
        <div class="flex items-center gap-2 flex-wrap min-w-0">
          <div class="flex items-center gap-1.5">
            ${lockSVG('16')}
            <h2 class="text-base font-extrabold text-pink-800 dark:text-pink-200">My Students</h2>
          </div>
          <div class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-pink-500 text-white text-xs font-semibold shadow-sm">
            <span>Total:</span><span class="font-black">${pwStudentsList.length}</span>
          </div>
        </div>
        <button onclick="pwOpenAddStudentModal()" class="touch-btn px-3.5 py-1.5 pw-gradient-btn text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md flex-shrink-0">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          <span>Add Student</span>
        </button>
      </div>

      <!-- Class Filter Dropdown -->
      <select id="pw-student-class-filter" onchange="renderPWStudentsView(this.value, document.getElementById('pw-student-search').value)"
        class="touch-input w-full bg-white/80 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-800 rounded-xl px-3 text-xs font-bold text-pink-800 dark:text-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-400">
        ${classOptions}
      </select>

      <!-- Search -->
      <div class="relative">
        <svg class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-pink-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
        <input type="text" id="pw-student-search" value="${escapeHtml(searchText)}" placeholder="Search students..." oninput="renderPWStudentsView(document.getElementById('pw-student-class-filter').value, this.value)"
          class="touch-input w-full bg-white/80 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-800 rounded-xl pl-9 pr-3 text-xs font-semibold text-pink-800 dark:text-pink-200 placeholder-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-400">
      </div>

      <!-- Students List -->
      <div class="space-y-2.5">
        ${filtered.length === 0
          ? `<div class="text-center py-12 text-pink-400 dark:text-pink-600">
               <svg class="w-12 h-12 mx-auto mb-3 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg>
               <p class="text-sm font-bold">${pwStudentsList.length === 0 ? 'No private students yet' : 'No students match filter'}</p>
               <p class="text-xs mt-1">${pwStudentsList.length === 0 ? 'Tap "Add Student" to enroll' : 'Try a different filter or search'}</p>
             </div>`
          : filtered.map(st => `
            <div class="bg-white/80 dark:bg-pink-950/30 rounded-2xl p-3 border border-pink-200 dark:border-pink-800 shadow-sm flex items-center gap-3">
              <img src="${(typeof isCustomPhoto === 'function' && isCustomPhoto(st.photoUrl)) ? escapeHtml(st.photoUrl) : getInitialsAvatar(st.name, '12796f')}" class="w-10 h-10 rounded-xl object-cover border-2 border-pink-200 dark:border-pink-700 flex-shrink-0 cursor-pointer hover:scale-105 active:scale-95 transition" alt="${escapeHtml(st.name)}" onclick="openStudentDetailsModal('${escapeQuotes(String(st.studentId))}')" title="Click to view full student details">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-1 flex-wrap">
                  ${lockSVG('12')}
                  <span class="text-sm font-black text-pink-800 dark:text-pink-200 truncate">${escapeHtml(st.name)}</span>
                  <span class="text-[11px] px-1.5 py-0.5 rounded-md bg-pink-100 dark:bg-pink-900/50 text-pink-600 dark:text-pink-300 font-bold flex-shrink-0">${lockSVG('10')}${escapeHtml(String(st.studentId))}</span>
                </div>
                <div class="text-[11px] text-pink-500 mt-0.5">${escapeHtml(st.class)} • Roll #${escapeHtml(String(st.roll ?? ''))}</div>
              </div>
              <div class="flex items-center gap-1 flex-shrink-0">
                <button onclick="pwEditStudent('${st._id}')" class="w-8 h-8 rounded-xl bg-pink-100 dark:bg-pink-900/40 text-pink-600 dark:text-pink-300 flex items-center justify-center hover:bg-pink-200 active:scale-95 transition">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                </button>
                <button onclick="pwDeleteStudent('${st._id}','${escapeQuotes(st.name)}')" class="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-500 flex items-center justify-center hover:bg-red-100 active:scale-95 transition">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14H6L5 6"></path></svg>
                </button>
              </div>
            </div>`).join('')}
      </div>
    </div>`;
}

// ================================================================

// CLASS CRUD
// ================================================================
function pwOpenAddClassModal() {
  document.getElementById('pw-modal-class').classList.remove('hidden');
  document.getElementById('pw-class-modal-title').textContent = 'Add Private Class';
  document.getElementById('pw-input-class-name').value = '';
  document.getElementById('pw-input-class-teacher').value = currentUser ? currentUser.name : '';
  pwEditClassId = null;
}

function pwCloseClassModal() {
  document.getElementById('pw-modal-class').classList.add('hidden');
  pwEditClassId = null;
}

function pwEditClass(id) {
  const cls = pwClassesList.find(c => c._id === id);
  if (!cls) return;
  pwEditClassId = id;
  document.getElementById('pw-modal-class').classList.remove('hidden');
  document.getElementById('pw-class-modal-title').textContent = 'Edit Private Class';
  document.getElementById('pw-input-class-name').value = cls.name;
  document.getElementById('pw-input-class-teacher').value = cls.classTeacher || '';
}

async function pwSaveClass(e) {
  e.preventDefault();
  const name = document.getElementById('pw-input-class-name').value.trim();
  const teacher = document.getElementById('pw-input-class-teacher').value.trim();
  if (!name) return showToast('Class name is required', true);
  try {
    if (pwEditClassId) {
      await API.request(`/classes/${pwEditClassId}`, { method: 'PUT', body: JSON.stringify({ name, classTeacher: teacher }) });
      showToast(`Class "${name}" updated!`);
    } else {
      await API.addPrivateClass(name, teacher, []);
      showToast(`Private class "${name}" created!`);
    }
    pwCloseClassModal();
    await loadPrivateData();
    renderPWClassesView();
  } catch (err) { showToast(err.message, true); }
}

async function pwDeleteClass(id, name) {
  const confirmed = typeof showCustomConfirm === 'function'
    ? await showCustomConfirm({ title: 'Delete Class', badge: 'Workspace', message: `Delete private class "${name}"? This cannot be undone.`, isDanger: true })
    : confirm(`Delete private class "${name}"? This cannot be undone.`);
  if (!confirmed) return;
  try {
    await API.deleteClass(id);
    showToast(`Class "${name}" deleted`);
    await loadPrivateData();
    renderPWClassesView();
  } catch (err) { showToast(err.message, true); }
}


// ================================================================
// SUBJECT CRUD
// ================================================================
function pwOpenAddSubjectModal() {
  document.getElementById('pw-modal-subject').classList.remove('hidden');
  document.getElementById('pw-subject-modal-title').textContent = 'Add Private Subject';
  document.getElementById('pw-input-subject-name').value = '';
  document.getElementById('pw-input-subject-code').value = '';
  document.getElementById('pw-input-subject-teacher').value = currentUser ? currentUser.name : '';
  var selAdd = document.getElementById('pw-subject-class-select');
  if (selAdd) {
    selAdd.innerHTML = '<option value="">— No class (optional) —</option>';
    (pwClassesList || []).forEach(function(c) { var o = document.createElement('option'); o.value = c.name; o.textContent = c.name; selAdd.appendChild(o); });
    selAdd.value = '';
  }
  pwEditSubjectId = null;
}

function pwCloseSubjectModal() {
  document.getElementById('pw-modal-subject').classList.add('hidden');
  pwEditSubjectId = null;
}

function pwEditSubject(id) {
  const sub = pwSubjectsList.find(s => s._id === id);
  if (!sub) return;
  pwEditSubjectId = id;
  document.getElementById('pw-modal-subject').classList.remove('hidden');
  document.getElementById('pw-subject-modal-title').textContent = 'Edit Private Subject';
  document.getElementById('pw-input-subject-name').value = sub.name;
  document.getElementById('pw-input-subject-code').value = sub.subjectCode || '';
  document.getElementById('pw-input-subject-teacher').value = sub.teacher || '';
  var selEdit = document.getElementById('pw-subject-class-select');
  if (selEdit) {
    selEdit.innerHTML = '<option value="">— No class (optional) —</option>';
    (pwClassesList || []).forEach(function(c) { var o = document.createElement('option'); o.value = c.name; o.textContent = c.name; selEdit.appendChild(o); });
    selEdit.value = (sub.assignedClasses && sub.assignedClasses[0]) || '';
  }
}

async function pwSaveSubject(e) {
  e.preventDefault();
  const name = document.getElementById('pw-input-subject-name').value.trim();
  const code = document.getElementById('pw-input-subject-code').value.trim();
  const teacher = document.getElementById('pw-input-subject-teacher').value.trim();
  var pwSelVal = (document.getElementById('pw-subject-class-select') || {}).value || '';
  const assignedClasses = pwSelVal ? [pwSelVal] : [];
  if (!name) return showToast('Subject name is required', true);
  const data = { name, subjectCode: code, teacher, assignedClasses };
  try {
    if (pwEditSubjectId) {
      await API.updateSubject(pwEditSubjectId, data);
      showToast(`Subject "${name}" updated!`);
    } else {
      await API.addPrivateSubject(data);
      showToast(`Private subject "${name}" created!`);
    }
    pwCloseSubjectModal();
    await loadPrivateData();
    renderPWSubjectsView();
  } catch (err) { showToast(err.message, true); }
}

async function pwDeleteSubject(id, name) {
  const confirmed = typeof showCustomConfirm === 'function'
    ? await showCustomConfirm({ title: 'Delete Subject', badge: 'Workspace', message: `Delete private subject "${name}"?`, isDanger: true })
    : confirm(`Delete private subject "${name}"?`);
  if (!confirmed) return;
  try {
    await API.deleteSubject(id);
    showToast(`Subject "${name}" deleted`);
    await loadPrivateData();
    renderPWSubjectsView();
  } catch (err) { showToast(err.message, true); }
}

// ================================================================
// STUDENT CRUD
// ================================================================

// PW photo state
let pwStudentPhotoUrl = '';

// Photo upload handler for PW student modal (reuses main app's compressImage + API.uploadPhoto)
async function pwHandlePhotoUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    showToast('Processing photo...');
    const base64 = await compressImage(file, 500, 500, 0.82);
    pwStudentPhotoUrl = base64;
    const preview = document.getElementById('pw-preview-photo');
    if (preview) preview.src = base64;
    showToast('Saving to storage...');
    const uploadRes = await API.uploadPhoto(file, 'students');
    if (uploadRes && uploadRes.success && uploadRes.url) {
      pwStudentPhotoUrl = uploadRes.url;
      showToast('Photo saved!');
    } else {
      showToast('Photo selected!');
    }
  } catch (err) {
    showToast('Photo selected!');
  }
}

// Helper: reset all PW student modal fields
function pwHandleStudentNameInput() {
  if (pwStudentPhotoUrl) return;
  const nameInput = document.getElementById('pw-input-student-name');
  const preview = document.getElementById('pw-preview-photo');
  if (!nameInput || !preview) return;
  if (typeof getInitialsAvatar === 'function') {
    preview.src = getInitialsAvatar(nameInput.value.trim(), '12796f');
  }
}

function pwHandleStudentClassChange(forceAutoYear = false) {
  const classSelect = document.getElementById('pw-input-student-class');
  if (!classSelect) return;
  const selClass = classSelect.value || '';
  const lvl = typeof levelOf === 'function' ? levelOf(selClass) : 'none';
  const streamWrap = document.getElementById('pw-wrap-stream');
  const degreeWrap = document.getElementById('pw-wrap-degreeYear');
  const streamInput = document.getElementById('pw-input-student-stream');
  const yearInput = document.getElementById('pw-input-student-degreeYear');

  if (streamWrap) streamWrap.classList.toggle('hidden', lvl !== 'plus');
  if (degreeWrap) degreeWrap.classList.toggle('hidden', lvl !== 'degree');

  if (lvl !== 'plus' && streamInput) {
    streamInput.value = '';
  }
  if (lvl !== 'degree') {
    if (yearInput) yearInput.value = '';
  } else if (yearInput && typeof autoYearFromClassName === 'function') {
    const autoYr = autoYearFromClassName(selClass);
    if (autoYr && (forceAutoYear || !yearInput.value)) {
      yearInput.value = autoYr;
    }
  }
}

function pwResetStudentModal() {
  pwStudentPhotoUrl = '';
  const DEFAULT_PW_AVATAR = (typeof getInitialsAvatar === 'function')
    ? getInitialsAvatar('', '12796f')
    : "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%238fdcc7'%3E%3Cpath d='M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z'/%3E%3C/svg%3E";
  const preview = document.getElementById('pw-preview-photo');
  if (preview) preview.src = DEFAULT_PW_AVATAR;
  const fileInput = document.getElementById('pw-student-photo-file');
  if (fileInput) fileInput.value = '';
  ['pw-input-student-id','pw-input-student-name','pw-input-student-roll','pw-input-student-studentPhone',
   'pw-input-student-stream','pw-input-student-degreeYear',
   'pw-input-student-address','pw-input-student-place','pw-input-student-district','pw-input-student-state',
   'pw-input-student-fatherName','pw-input-student-motherName',
   'pw-input-student-fatherMobile','pw-input-student-fatherWhatsapp',
   'pw-input-student-yearJoined','pw-input-student-rank','pw-input-student-previousCollege'
  ].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const dbId = document.getElementById('pw-input-student-db-id');
  if (dbId) dbId.value = '';
  pwHandleStudentClassChange();
}

async function pwOpenAddStudentModal() {
  pwEditStudentObjId = null;
  document.getElementById('pw-student-modal-title').textContent = 'Add Private Student';
  pwResetStudentModal();
  // Auto-generate next P- ID
  try {
    const r = await API.getNextPrivateStudentId();
    document.getElementById('pw-input-student-id').value = r.nextId || 'P-101';
  } catch(_) {
    document.getElementById('pw-input-student-id').value = 'P-101';
  }
  document.getElementById('pw-input-student-id').readOnly = false;
  // Populate class dropdown with PW classes
  const cls = document.getElementById('pw-input-student-class');
  cls.innerHTML = pwClassesList.map(c => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`).join('')
    || '<option value="">No classes — add one first</option>';
  pwHandleStudentClassChange();
  document.getElementById('pw-modal-student').classList.remove('hidden');
}

async function pwEditStudent(id) {
  const st = pwStudentsList.find(s => s._id === id);
  if (!st) return;
  pwEditStudentObjId = id;
  document.getElementById('pw-student-modal-title').textContent = 'Edit Private Student';
  pwResetStudentModal();

  // Fill all fields
  document.getElementById('pw-input-student-db-id').value = id;
  document.getElementById('pw-input-student-id').value = String(st.studentId);
  document.getElementById('pw-input-student-id').readOnly = false;
  document.getElementById('pw-input-student-name').value = st.name || '';
  document.getElementById('pw-input-student-roll').value = st.roll || '';
  const pwPhoneEl = document.getElementById('pw-input-student-studentPhone');
  if (pwPhoneEl) pwPhoneEl.value = st.personalDetails?.studentPhone || '';
  const streamEl = document.getElementById('pw-input-student-stream');
  if (streamEl) streamEl.value = st.stream || st.academicStatus?.stream || '';
  const yrEl = document.getElementById('pw-input-student-degreeYear');
  if (yrEl) yrEl.value = st.year || st.degreeYear || st.academicStatus?.degreeYear || '';
  document.getElementById('pw-input-student-address').value = st.address || '';
  document.getElementById('pw-input-student-place').value = st.place || '';
  document.getElementById('pw-input-student-district').value = st.district || '';
  document.getElementById('pw-input-student-state').value = st.state || '';
  document.getElementById('pw-input-student-fatherName').value = st.fatherName || '';
  document.getElementById('pw-input-student-motherName').value = st.motherName || '';
  document.getElementById('pw-input-student-fatherMobile').value = st.fatherMobile || '';
  document.getElementById('pw-input-student-fatherWhatsapp').value = st.fatherWhatsapp || '';
  document.getElementById('pw-input-student-yearJoined').value = st.yearJoined || '';
  document.getElementById('pw-input-student-rank').value = st.rank || '';
  document.getElementById('pw-input-student-previousCollege').value = st.previousCollege || '';

  // Load existing photo
  if (st.photoUrl && (typeof isCustomPhoto !== 'function' || isCustomPhoto(st.photoUrl))) {
    pwStudentPhotoUrl = st.photoUrl;
    const preview = document.getElementById('pw-preview-photo');
    if (preview) preview.src = st.photoUrl;
  } else {
    pwStudentPhotoUrl = '';
    const preview = document.getElementById('pw-preview-photo');
    if (preview && typeof getInitialsAvatar === 'function') {
      preview.src = getInitialsAvatar(st.name, '12796f');
    }
  }

  // Populate class dropdown
  const cls = document.getElementById('pw-input-student-class');
  cls.innerHTML = pwClassesList.map(c =>
    `<option value="${escapeHtml(c.name)}" ${isClassEqual(c.name, st.class) ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
  ).join('') || '<option value="">No classes</option>';

  pwHandleStudentClassChange();
  document.getElementById('pw-modal-student').classList.remove('hidden');
}

function pwCloseStudentModal() {
  document.getElementById('pw-modal-student').classList.add('hidden');
  pwEditStudentObjId = null;
  pwStudentPhotoUrl = '';
}

async function pwSaveStudent(e) {
  e.preventDefault();
  const studentId   = document.getElementById('pw-input-student-id').value.trim();
  const name        = document.getElementById('pw-input-student-name').value.trim();
  const roll        = document.getElementById('pw-input-student-roll').value.trim();
  const studentPhone = (document.getElementById('pw-input-student-studentPhone')?.value || '').replace(/\D/g, '').slice(-10);
  const cls         = document.getElementById('pw-input-student-class').value;
  const stream      = (document.getElementById('pw-input-student-stream')?.value || '').trim();
  const degreeYear  = (document.getElementById('pw-input-student-degreeYear')?.value || '').trim();
  const address     = document.getElementById('pw-input-student-address').value.trim();
  const place       = document.getElementById('pw-input-student-place').value.trim();
  const district    = document.getElementById('pw-input-student-district').value.trim();
  const state       = document.getElementById('pw-input-student-state').value.trim();
  const fatherName  = document.getElementById('pw-input-student-fatherName').value.trim();
  const motherName  = document.getElementById('pw-input-student-motherName').value.trim();
  const fatherMobile    = document.getElementById('pw-input-student-fatherMobile').value.trim();
  const fatherWhatsapp  = document.getElementById('pw-input-student-fatherWhatsapp').value.trim();
  const yearJoined      = document.getElementById('pw-input-student-yearJoined').value.trim();
  const rank            = document.getElementById('pw-input-student-rank').value.trim();
  const previousCollege = document.getElementById('pw-input-student-previousCollege').value.trim();

  if (!name) return showToast('Student name is required', true);
  if (!cls)  return showToast('Please select a class', true);
  if (!studentId) return showToast('Student ID is required', true);

  // Frontend duplicate check
  const dup = pwStudentsList.find(s =>
    String(s.studentId).toLowerCase() === studentId.toLowerCase() &&
    s._id !== pwEditStudentObjId
  );
  if (dup) return showToast(`ID "${studentId}" already exists in your workspace!`, true);

  const payload = {
    name, class: cls, roll, studentId, stream, year: degreeYear, degreeYear,
    photoUrl: pwStudentPhotoUrl || undefined,
    personalDetails: {
      studentPhone
    },
    address, place, district, state,
    fatherName, motherName, fatherMobile, fatherWhatsapp,
    yearJoined, rank, previousCollege,
    academicStatus: {
      stream,
      degreeYear,
      yearJoined,
      rank,
      previousCollege
    }
  };

  try {
    if (pwEditStudentObjId) {
      await API.updateStudent(pwEditStudentObjId, payload);
      showToast(`Student "${name}" updated!`);
    } else {
      await API.addPrivateStudent(payload);
      showToast(`Private student "${name}" enrolled as ${studentId}!`);
    }
    pwCloseStudentModal();
    await loadPrivateData();
    renderPWStudentsView();
  } catch (err) { showToast(err.message, true); }
}

async function pwDeleteStudent(id, name) {
  const confirmed = typeof showCustomConfirm === 'function'
    ? await showCustomConfirm({ title: 'Delete Student', badge: 'Workspace', message: `Delete private student "${name}"?`, isDanger: true })
    : confirm(`Delete private student "${name}"?`);
  if (!confirmed) return false;
  try {
    await API.deleteStudent(id);
    showToast(`Student "${name}" deleted`);
    await loadPrivateData();
    renderPWStudentsView();
    return true;
  } catch (err) { showToast(err.message, true); }
}

// ================================================================
// LOCK ICON: inject lock badges in main classes/subjects/students lists
// ================================================================
// ================================================================
// Notifications badge: update BOTH header and messages card badge
// ================================================================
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
