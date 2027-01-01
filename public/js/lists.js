// ================= CLASSES, SUBJECTS, STUDENTS, TEACHERS AND OUTCOMERS =================
// Draws the four lists and lets their cards be moved. Uses the globals of app.js.

const LIST_HUES = [170, 250, 215, 200, 35, 140, 320];
const MARK_HUES = [170, 220, 35, 275, 200, 140, 320];
const LIST_ICONS = {
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
  del: '<path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  rows: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  tiles: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'
};
const listsOpen = new Set();   // Cards that show all their chips

const listIcon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LIST_ICONS[name]}</svg>`;
const listGrip = '<span class="ls-grip" title="Drag to reorder"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="8" cy="5" r="1.7"/><circle cx="16" cy="5" r="1.7"/><circle cx="8" cy="12" r="1.7"/><circle cx="16" cy="12" r="1.7"/><circle cx="8" cy="19" r="1.7"/><circle cx="16" cy="19" r="1.7"/></svg></span>';
const listNone = text => `<p class="ls-none">${escapeHtml(text)}</p>`;
const listQuery = id => (document.getElementById(id)?.value || '').trim().toLowerCase();
const listCount = (n, one, many) => `<span>${n} ${n === 1 ? one : many}</span>`;
const listFirst = name => (Array.from(String(name || '').trim())[0] || '?').toUpperCase();
const listLetter = name => escapeHtml(listFirst(name));
const listName = item => `${item.isPrivate ? listIcon('lock') : ''}${escapeHtml(item.name)}`;

function listButtons(editCall, deleteCall, what) {
  if (!canUserEditDelete()) return '';
  return `<button type="button" class="ls-ib" onclick="${editCall}" title="Edit ${what}" aria-label="Edit ${what}">${listIcon('edit')}</button>
    <button type="button" class="ls-ib del" onclick="${deleteCall}" title="Delete ${what}" aria-label="Delete ${what}">${listIcon('del')}</button>`;
}

// ---------------- Desktop: tiles of one size; a click opens the tile large with everything else ----------------

const listWide = matchMedia('(min-width: 1000px)');
const listBox = () => listWide.matches ? 'ls-cards' : 'ls-box';
let listDropped = false;   // A drop also ends in a click, which must not open the tile

const listMono = (hue, text) => `<span class="ls-mono ${text.length > 3 ? 'long' : ''}" style="--h:${hue}" aria-hidden="true">${escapeHtml(text)}</span>`;

function listTile({ open, id = '', move = false, art, name, sub, foot }) {
  return `<article class="ls-card ls-tile"${id ? ` data-id="${escapeHtml(String(id))}"` : ''}><button type="button" class="ls-open" onclick="if (!listDropped) ${open}">${art}<b>${name}</b><small>${sub}</small>${foot ? `<span class="ls-foot">${foot}</span>` : ''}</button>${move ? listGrip : ''}</article>`;
}

// Each page remembers whether its tiles show as large icons or as a compact list
['classes', 'subjects', 'students', 'teachers', 'outcomers'].forEach(page => {
  const view = document.getElementById(`view-${page}`);
  const key = `list_view_${page}`;
  view.querySelector('.ls-head').insertAdjacentHTML('beforeend', `<div class="ls-look" role="group" aria-label="View">
    <button type="button" data-look="rows" title="List" aria-label="List">${listIcon('rows')}</button>
    <button type="button" data-look="tiles" title="Large icons" aria-label="Large icons">${listIcon('tiles')}</button></div>`);
  const buttons = view.querySelectorAll('[data-look]');
  const show = look => {
    view.classList.toggle('ls-rows', look === 'rows');
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.look === look)));
  };
  buttons.forEach(b => b.addEventListener('click', () => {
    localStorage.setItem(key, b.dataset.look);
    show(b.dataset.look);
  }));
  show(localStorage.getItem(key) === 'rows' ? 'rows' : 'tiles');
});

function openListCard({ label, art, title, lines = [], body = '', buttons = '' }) {
  const box = openHomeSheet(label);
  box.closest('#home-sheet').classList.add('ls-sheet', 'ls-large');
  box.innerHTML = `<button type="button" class="oc-x" onclick="closeHomeSheet()" aria-label="Close">✕</button>
    <div class="oc-top">${art}<h3>${title}</h3>${lines.map(l => `<p>${l}</p>`).join('')}</div>${body}
    ${buttons ? `<div class="ls-do">${buttons}</div>` : ''}`;
}

const listDo = (cls, call, label) => `<button type="button" class="${cls}" onclick="closeHomeSheet(); ${call}">${label}</button>`;
const listChange = (editCall, deleteCall) => canUserEditDelete() ? listDo('ok', editCall, 'Edit') + listDo('no', deleteCall, 'Delete') : '';
const listPart = (title, names) => names.length ? `<h4 class="oc-sec">${title}</h4><div class="ls-chips">${names.map((n, i) => `<span style="--h:${LIST_HUES[i % 7]}"><i></i>${escapeHtml(n)}</span>`).join('')}</div>` : '';

listWide.addEventListener('change', () => {
  const draw = { classes: renderClassesList, subjects: renderSubjectsList, students: renderStudentsDirectory, teachers: () => renderTeachersList(true), outcomers: renderOutcomers }[currentActiveTab];
  if (draw) draw();
});

// The first three names; the rest open with a tap
function listChips(names, key, dots) {
  const open = listsOpen.has(key);
  const more = names.length - 3;
  return `<div class="ls-chips">${(open ? names : names.slice(0, 3)).map((n, i) => `<span${dots ? ` style="--h:${LIST_HUES[i % 7]}"` : ''}>${dots ? '<i></i>' : ''}${escapeHtml(n)}</span>`).join('')}${
    more > 0 ? `<button type="button" class="more" data-more="${escapeHtml(key)}" aria-expanded="${open}">${open ? (dots ? 'Show less' : 'Less') : `+${more}${dots ? ' more' : ''}`}</button>` : ''}</div>`;
}

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-more]');
  if (!btn) return;
  const key = btn.dataset.more;
  if (!listsOpen.delete(key)) listsOpen.add(key);
  if (key.startsWith('class:')) renderClassesList();
  else renderTeachersList(true);
});

// "CLASS 8" -> 8, "PLUS ONE" -> +1, "BS 4" -> BS4
function classMark(name) {
  const text = String(name || '').trim();
  const plus = /^(?:plus|\+)\s*(one|two|1|2)\b/i.exec(text);
  if (plus) return /one|1/i.test(plus[1]) ? '+1' : '+2';
  return Array.from(text.replace(/class/i, '').replace(/\s+/g, '')).slice(0, 4).join('').toUpperCase() || listLetter(text);
}

function subjectNamesOfClass(className) {
  const names = new Map();
  (subjectsList || []).forEach(s => {
    const name = (s.name || '').trim();
    if (name && !names.has(name.toLowerCase()) && (s.assignedClasses || []).some(c => isClassEqual(c, className))) names.set(name.toLowerCase(), name);
  });
  return [...names.values()];
}

async function renderClassesList() {
  const container = document.getElementById('class-cards-container');
  if (!container) return;

  // Students are only needed for the counts
  if (classesList.length && (!cachedAllStudents || !cachedAllStudents.length)) {
    try {
      const res = await API.getStudents('all');
      if (res && res.success && Array.isArray(res.data)) cachedAllStudents = res.data;
    } catch (_) {}
  }
  const query = listQuery('class-search-input');
  let inClasses = 0;

  const cards = classesList.map((c, i) => {
    const students = (cachedAllStudents || []).filter(s => isClassEqual(s.class, c.name)).length;
    const subjects = subjectNamesOfClass(c.name);
    inClasses += students;
    if (query && ![c.name, c.classTeacher, ...subjects].join(' ').toLowerCase().includes(query)) return '';
    const mark = classMark(c.name);
    if (listWide.matches) {
      return listTile({ open: `openClassCard('${c._id}')`, id: c._id, move: true, art: listMono(MARK_HUES[i % 7], mark), name: listName(c), sub: c.classTeacher ? escapeHtml(c.classTeacher) : 'No Teacher Assigned', foot: listCount(students, 'student', 'students') + ' ' + listCount(subjects.length, 'subject', 'subjects') });
    }
    return `<article class="ls-card" data-id="${escapeHtml(String(c._id))}">
      <div class="ls-line"><div class="ls-mono ${mark.length > 3 ? 'long' : ''}" style="--h:${MARK_HUES[i % 7]}" aria-hidden="true">${escapeHtml(mark)}</div>
        <div class="ls-name"><b>${listName(c)}</b><span>${c.classTeacher ? escapeHtml(c.classTeacher) : 'No Teacher Assigned'}</span></div>
        ${listButtons(`openEditClassModal('${c._id}')`, `deleteClass('${c._id}', '${escapeQuotes(c.name)}')`, 'Class')}</div>
      <div class="ls-meta"><span><b>${students}</b> <span>Students</span></span><span><b>${subjects.length}</b> <span>Subjects</span></span>${listGrip}</div>
      ${subjects.length ? listChips(subjects, `class:${c._id}`, true) : '<p class="ls-sub">No subjects assigned</p>'}</article>`;
  }).join('');

  document.getElementById('classes-count').innerHTML = listCount(classesList.length, 'class', 'classes') + ' ' + listCount(inClasses, 'student', 'students');
  container.innerHTML = cards || listNone(classesList.length ? 'No class found' : 'No classes added yet.');
}

function openClassCard(id) {
  const i = classesList.findIndex(c => String(c._id) === String(id));
  const c = classesList[i];
  const students = (cachedAllStudents || []).filter(s => isClassEqual(s.class, c.name)).length;
  const subjects = subjectNamesOfClass(c.name);
  openListCard({
    label: c.name, art: listMono(MARK_HUES[i % 7], classMark(c.name)), title: listName(c), lines: [c.classTeacher ? escapeHtml(c.classTeacher) : 'No Teacher Assigned'],
    body: `<div class="ls-stats"><span><b>${students}</b><span>Students</span></span><span><b>${subjects.length}</b><span>Subjects</span></span></div>${listPart('Subjects', subjects)}`,
    buttons: listChange(`openEditClassModal('${c._id}')`, `deleteClass('${c._id}', '${escapeQuotes(c.name)}')`)
  });
}

const subjectEditCall = s => `openEditSubjectModal('${s._id}', '${escapeQuotes(s.name)}', '${escapeQuotes(s.subjectCode || '')}', '${escapeQuotes(s.teacher || '')}')`;
const subjectDeleteCall = s => `deleteSubject('${s._id}', '${escapeQuotes(s.name)}')`;

function openSubjectCard(id, hue) {
  const s = subjectsList.find(x => String(x._id) === String(id));
  openListCard({
    label: s.name, art: listMono(hue, listFirst(s.name)), title: `${listName(s)}${s.subjectCode ? `<em class="ls-code">${escapeHtml(s.subjectCode)}</em>` : ''}`, lines: [s.teacher ? escapeHtml(s.teacher) : 'Teacher: —'],
    body: listPart('Classes', s.assignedClasses || []),
    buttons: listChange(subjectEditCall(s), subjectDeleteCall(s))
  });
}

function subjectRowHtml(s, i) {
  if (listWide.matches) {
    const hue = LIST_HUES[i % 7];
    return listTile({ open: `openSubjectCard('${s._id}', ${hue})`, id: s._id, move: true, art: listMono(hue, listFirst(s.name)), name: listName(s), sub: s.teacher ? escapeHtml(s.teacher) : 'Teacher: —', foot: s.subjectCode ? escapeHtml(s.subjectCode) : '' });
  }
  return `<div class="ls-row" data-id="${escapeHtml(String(s._id))}">${listGrip}<i class="ls-dot" style="--h:${LIST_HUES[i % 7]}"></i>
    <div class="ls-name"><b>${listName(s)}${s.subjectCode ? `<em class="ls-code">${escapeHtml(s.subjectCode)}</em>` : ''}</b><span>${s.teacher ? escapeHtml(s.teacher) : 'Teacher: —'}</span></div>
    ${listButtons(subjectEditCall(s), subjectDeleteCall(s), 'Subject')}</div>`;
}

// Subjects under their classes, in the order of the Classes page
function renderSubjectsList() {
  const container = document.getElementById('subject-cards-container');
  if (!container) return;
  const publicClasses = (classesList || []).filter(c => !c.isPrivate && (c.name || '').trim());
  const shown = new Set();

  let html = publicClasses.map(cls => {
    const name = cls.name.trim();
    const listed = (Array.isArray(cls.assignedSubjects) ? cls.assignedSubjects : []).map(n => String(n || '').trim().toLowerCase()).filter(Boolean);
    const subjects = subjectsList.filter(s => {
      if (s.isPrivate) return false;
      const classes = Array.isArray(s.assignedClasses) ? s.assignedClasses : [];
      return classes.length ? classes.some(c => isClassEqual(c, name)) : listed.includes(String(s.name || '').trim().toLowerCase());
    });
    subjects.forEach(s => shown.add(String(s._id)));
    return `<section class="ls-group"><div class="ls-gh"><b>${escapeHtml(name)}</b><span>${subjects.length}</span><button type="button" onclick="openSubjectModalForClass('${escapeQuotes(name)}')" aria-label="Add Subject">${listIcon('plus')}<span>Add</span></button></div>
      <div class="${listBox()}">${subjects.map(subjectRowHtml).join('') || '<p class="ls-sub">No subjects assigned yet.</p>'}</div></section>`;
  }).join('');

  const others = subjectsList.filter(s => !shown.has(String(s._id)));
  if (others.length) {
    html += `<section class="ls-group"><div class="ls-gh"><b>GENERAL / UNASSIGNED</b><span>${others.length}</span></div><div class="${listBox()}">${others.map(subjectRowHtml).join('')}</div></section>`;
  }
  document.getElementById('subjects-count').innerHTML = listCount(subjectsList.length, 'subject', 'subjects') + ' ' + listCount(publicClasses.length, 'class', 'classes');
  container.innerHTML = html || listNone('No subjects added yet.');
}

const studentPhoto = st => isCustomPhoto(st.photoUrl)
  ? `<img class="ls-photo" src="${escapeHtml(st.photoUrl)}" alt="" loading="lazy">`
  : `<span class="ls-mono" style="--h:170" aria-hidden="true">${listLetter(st.name)}</span>`;

let listStudents = [];
const studentEditCall = st => `openEditStudentModal('${escapeQuotes(String(st._id))}')`;
const studentDeleteCall = st => `confirmDeleteStudent('${escapeQuotes(String(st._id))}', '${escapeQuotes(st.name)}', '${escapeQuotes(String(st.studentId))}')`;

function openStudentCard(id) {
  const st = listStudents.find(x => String(x._id) === String(id));
  openListCard({
    label: st.name, art: studentPhoto(st), title: listName(st), lines: [escapeHtml(st.class || '')],
    body: `<div class="ls-stats"><span><b>${escapeHtml(String(st.roll ?? '-'))}</b><span>Roll</span></span><span><b>${escapeHtml(String(st.studentId))}</b><span>ID</span></span></div>
      <div class="ls-do">${listDo('wide', `openStudentDetailsModal('${escapeQuotes(String(st.studentId))}')`, 'Details')}</div>`,
    buttons: listChange(studentEditCall(st), studentDeleteCall(st))
  });
}

function studentRowHtml(st) {
  if (listWide.matches) return listTile({ open: `openStudentCard('${escapeQuotes(String(st._id))}')`, id: st._id, art: studentPhoto(st), name: listName(st), sub: `ID ${escapeHtml(String(st.studentId))}`, foot: `Roll ${escapeHtml(String(st.roll ?? ''))}` });
  return `<div class="ls-row" id="student-card-${escapeHtml(String(st.studentId))}" data-id="${escapeHtml(String(st._id))}">
    <button type="button" class="ls-person" onclick="openStudentDetailsModal('${escapeQuotes(String(st.studentId))}')" title="Click to view full student details">${studentPhoto(st)}<span class="ls-name"><b>${listName(st)}</b><span>Roll ${escapeHtml(String(st.roll ?? ''))} · ID ${escapeHtml(String(st.studentId))}</span></span></button>
    ${listButtons(studentEditCall(st), studentDeleteCall(st), 'Student')}</div>`;
}

const STUDENT_SORTS = {
  'roll-asc': (a, b) => (Number(a.roll) || 0) - (Number(b.roll) || 0),
  'roll-desc': (a, b) => (Number(b.roll) || 0) - (Number(a.roll) || 0),
  'name-asc': (a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }),
  'name-desc': (a, b) => (b.name || '').localeCompare(a.name || '', undefined, { sensitivity: 'base' }),
  'id-asc': (a, b) => (Number(a.studentId) || 0) - (Number(b.studentId) || 0),
  'id-desc': (a, b) => (Number(b.studentId) || 0) - (Number(a.studentId) || 0)
};

async function renderStudentsDirectory() {
  const container = document.getElementById('student-directory-cards');
  if (!container) return;
  try {
    const res = await API.getStudents('all');
    const all = (res.success && res.data) ? res.data : [];
    listStudents = all;
    const filterClass = document.getElementById('student-class-filter')?.value || 'all';
    const query = listQuery('student-search-input');

    const sortSelect = document.getElementById('student-sort-order');
    if (!sortSelect.dataset.initialized) {
      const saved = localStorage.getItem('student_sort_order');
      sortSelect.value = STUDENT_SORTS[saved] ? saved : 'roll-asc';
      sortSelect.dataset.initialized = 'true';
    }
    localStorage.setItem('student_sort_order', sortSelect.value);

    const ofClass = filterClass === 'all' ? all : all.filter(s => isClassEqual(s.class, filterClass));
    const students = (query
      ? ofClass.filter(s => [s.name, s.roll, s.studentId].some(v => v && String(v).toLowerCase().includes(query)))
      : [...ofClass]).sort(STUDENT_SORTS[sortSelect.value]);

    // With a class chosen, its name and number stand in place of the total
    document.getElementById('students-count').innerHTML = `${filterClass === 'all' ? '' : `<span>${escapeHtml(filterClass)}</span> `}${listCount(ofClass.length, 'student', 'students')}`;

    if (!students.length) {
      container.innerHTML = listNone('No students found.');
      paintStudentPicks();
      return;
    }
    const box = list => `<div class="${listBox()}">${list.map(studentRowHtml).join('')}</div>`;
    // USER DIRECTIVE: "All classes" shows the students under the name of their class, in the order of the
    // Classes page. One chosen class is shown without a heading.
    if (filterClass !== 'all') {
      container.innerHTML = box(students);
      paintStudentPicks();
      return;
    }
    const group = (title, list) => list.length ? `<section class="ls-group"><div class="ls-gh"><b>${escapeHtml(title)}</b><span>${list.length}</span></div>${box(list)}</section>` : '';
    const shown = new Set();
    const groups = classesList.map(cls => {
      const list = students.filter(s => isClassEqual(s.class, cls.name) && !shown.has(s));
      list.forEach(s => shown.add(s));
      return group(cls.name, list);
    });
    container.innerHTML = groups.join('') + group('OTHER / UNASSIGNED', students.filter(s => !shown.has(s)));
    paintStudentPicks();
  } catch (error) {
    console.log('[Students Directory Load]', error);
  }
}

const teacherPhoto = t => isCustomPhoto(t.avatarUrl)
  ? `<img class="ls-photo" src="${escapeHtml(t.avatarUrl)}" alt="" loading="lazy">`
  : listMono(275, listFirst(t.name || t.email));
const teacherTags = t => `<em class="ls-tag ${t.role === 'admin' ? 'gold' : ''}">${t.role === 'admin' ? 'Admin' : 'Teacher'}</em>${t.googleConnected ? '<em class="ls-tag green" title="Profile connected with verified Google account">✓ Google</em>' : ''}`;
const teacherTimeCall = t => `openTeacherTimetable('${escapeQuotes(t.email || '')}', '${escapeQuotes(t.name || '')}')`;

function teacherReport(t) {
  const year = document.getElementById('teachers-filter-year')?.value || 'all';
  const sessions = t.sessionCount || 0;
  return year === 'all' ? `Report (${t.totalAllTimeSessions ?? sessions})` : `Report (${sessions} in ${year})`;
}

function openTeacherCard(id) {
  const t = cachedTeachersList.find(x => String(x._id) === String(id));
  const { assignedClasses, assignedSubjects } = getTeacherAssignments(t.name, t.email);
  openListCard({
    label: t.name, art: teacherPhoto(t), title: escapeHtml(t.name), lines: [teacherTags(t), t.email ? escapeHtml(t.email) : 'No email linked'],
    body: `<div class="ls-do">${listDo('wide', teacherTimeCall(t), 'Timetable')}${listDo('wide', `openTeacherLogModal('${t._id}')`, teacherReport(t))}</div>${listPart('Classes', assignedClasses)}${listPart('Subjects', assignedSubjects)}`,
    buttons: listChange(`openProfileEditPage('${t._id}')`, `handleDeleteTeacher('${t._id}', '${escapeQuotes(t.name)}')`)
  });
}

async function renderTeachersList(skipFetch = false) {
  const container = document.getElementById('teachers-cards-container');
  if (!container) return;
  try {
    if (!skipFetch || !cachedTeachersList) await loadTeachersData();
    const all = cachedTeachersList || [];
    const query = listQuery('teacher-search-input');
    const canManage = canUserEditDelete();
    document.getElementById('teachers-count').innerHTML = listCount(all.length, 'teacher', 'teachers');

    container.innerHTML = all.map(t => {
      const { assignedClasses, assignedSubjects } = getTeacherAssignments(t.name, t.email);
      if (query && ![t.name, t.email, ...assignedClasses, ...assignedSubjects].some(v => v && v.toLowerCase().includes(query))) return '';
      if (listWide.matches) return listTile({ open: `openTeacherCard('${t._id}')`, id: t._id, move: canManage, art: teacherPhoto(t), name: escapeHtml(t.name), sub: t.email ? escapeHtml(t.email) : 'No email linked', foot: t.role === 'admin' ? 'Admin' : 'Teacher' });
      return `<article class="ls-card" id="teacher-card-${t._id}" data-id="${escapeHtml(String(t._id))}">
        <div class="ls-line">${teacherPhoto(t)}<div class="ls-name"><b>${escapeHtml(t.name)}</b><span>${teacherTags(t)}</span></div>${canManage ? listGrip : ''}</div>
        <div class="ls-line"><div class="ls-mail">${t.email ? `${listIcon('mail')}<span>${escapeHtml(t.email)}</span>` : '<span>No email linked</span>'}</div>
          ${listButtons(`openProfileEditPage('${t._id}')`, `handleDeleteTeacher('${t._id}', '${escapeQuotes(t.name)}')`, 'Teacher')}</div>
        <div class="ls-acts"><button type="button" onclick="${teacherTimeCall(t)}">Timetable</button><button type="button" onclick="openTeacherLogModal('${t._id}')">${teacherReport(t)}</button></div>
        ${assignedClasses.length ? `<div class="ls-has"><small>Classes</small>${listChips(assignedClasses, `teacher:${t._id}:c`)}</div>` : ''}
        ${assignedSubjects.length ? `<div class="ls-has"><small>Subjects</small>${listChips(assignedSubjects, `teacher:${t._id}:s`)}</div>` : ''}</article>`;
    }).join('') || listNone(all.length ? 'No teacher found' : 'No teachers added yet.');
  } catch (error) {
    console.error('[Render Teachers List Error]', error);
  }
}

// ---------------- Outcomers: students who filled the registration form ----------------

const OUTCOMER_STATUS = { pending: 'Pending', approved: 'Enrolled', rejected: 'Not Approved' };
const outcomerStatus = s => OUTCOMER_STATUS[s.registrationStatus] ? s.registrationStatus : 'pending';
const outcomerLine = s => `${escapeHtml(s.class || 'Unassigned')} · <span>Roll ${escapeHtml(String(s.roll ?? '-'))} · ID ${escapeHtml(String(s.studentId ?? '-'))}</span>`;

async function loadOutcomers(status) {
  if (status) currentOutcomersFilter = status;
  const wanted = currentOutcomersFilter;
  document.getElementById('outcomers-list-container').innerHTML = listNone('Loading outcomer submissions...');
  try {
    const res = await API.getOutcomers(wanted);
    if (wanted !== currentOutcomersFilter) return;   // Another tab was opened meanwhile
    currentOutcomersList = res.data || [];
    renderOutcomers();
    updateOutcomersBadges();
  } catch (err) {
    console.error('[Load Outcomers Error]', err);
    if (wanted === currentOutcomersFilter) document.getElementById('outcomers-list-container').innerHTML = listNone(`Failed to load outcomers: ${err.message}`);
  }
}

function filterOutcomers(filter) {
  document.querySelectorAll('[id^="outcomers-tab-"]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.id === `outcomers-tab-${filter}`)));
  return loadOutcomers(filter);
}

function outcomerButtons(s, inSheet) {
  const id = escapeQuotes(String(s._id));
  const status = outcomerStatus(s);
  const button = (cls, call, label) => `<button type="button" class="${cls}" onclick="${inSheet ? 'closeHomeSheet(); ' : ''}${call}">${label}</button>`;
  const details = inSheet ? '' : button(status === 'approved' ? 'wide' : '', `openOutcomerDetails('${id}')`, 'Details');
  const approve = button('ok', `openApproveOutcomerModal('${id}')`, 'Approve & Add');
  if (status === 'pending') return details + approve + button('no', `triggerRejectOutcomer('${id}', false)`, 'Reject');
  if (status === 'approved') return details;
  return details + approve
    + (inSheet ? button('wide', `restoreOutcomer('${id}')`, 'Move back to pending') : '')
    + button('no', `triggerRejectOutcomer('${id}', true)`, 'Remove');
}

function renderOutcomers() {
  const query = listQuery('outcomers-search-input');
  const list = currentOutcomersList.filter(s => !query || [s.name, s.class, s.studentId, s.personalDetails?.studentEmail, s.familyDetails?.fatherMobile].some(v => v && String(v).toLowerCase().includes(query)));
  const none = query ? 'No match found' : currentOutcomersFilter === 'pending' ? 'Nothing waiting for approval' : 'No students here yet';
  document.getElementById('outcomers-list-container').innerHTML = list.map(s => {
    const status = outcomerStatus(s);
    if (listWide.matches) return listTile({ open: `openOutcomerDetails('${escapeQuotes(String(s._id))}')`, art: studentPhoto(s), name: escapeHtml(s.name), sub: outcomerLine(s), foot: `<em class="ls-st ${status}">${OUTCOMER_STATUS[status]}</em>` });
    return `<article class="ls-card"><button type="button" class="ls-person" onclick="openStudentDetailsModal('${escapeQuotes(String(s._id || s.studentId))}')" title="Click to view full student details">${studentPhoto(s)}<span class="ls-name"><b>${escapeHtml(s.name)}<em class="ls-st ${status}">${OUTCOMER_STATUS[status]}</em></b><span>${outcomerLine(s)}</span></span></button>
      <div class="ls-do">${outcomerButtons(s, false)}</div></article>`;
  }).join('') || listNone(none);
}

function openOutcomerDetails(id) {
  const s = currentOutcomersList.find(o => String(o._id) === String(id));
  if (!s) return showToast('Student submission not found', true);
  const p = s.personalDetails || {}, a = s.address || {}, f = s.familyDetails || {}, ac = s.academicStatus || {};
  const status = outcomerStatus(s);
  const sent = s.createdAt ? new Date(s.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
  const phone = n => n ? `<a href="tel:${escapeHtml(n)}">${escapeHtml(n)}</a>` : '';
  const part = (title, rows) => `<h4 class="oc-sec">${title}</h4><dl class="oc-kv">${rows.map(([label, value, html]) => `<div><dt>${label}</dt><dd${value ? '' : ' class="nil"'}>${value ? (html || escapeHtml(String(value))) : 'Not filled'}</dd></div>`).join('')}</dl>`;
  const other = f.guardian === 'Other';

  openListCard({
    label: s.name, art: studentPhoto(s), title: `${escapeHtml(s.name)}<em class="ls-st ${status}">${OUTCOMER_STATUS[status]}</em>`,
    lines: [outcomerLine(s), `<span>Submitted on</span> ${escapeHtml(sent)}`, ...(s.rejectionReason ? [`<span>Reason</span>: ${escapeHtml(s.rejectionReason)}`] : [])],
    body: `${part('Personal Information', [['Date of Birth', p.dob], ['Gender', p.gender], ['Blood Group', p.bloodGroup], ['Student Email', p.studentEmail], ['Student Phone', p.studentPhone, phone(p.studentPhone)]])}
    ${part('Family & Guardian Details', [["Father's Name", f.fatherName], ["Father's Mobile", f.fatherMobile, phone(f.fatherMobile)], ["Mother's Name", f.motherName], ["Mother's Mobile", f.motherNumber, phone(f.motherNumber)], ['Guardian', f.guardian], ['Guardian Occupation', f.guardianOccupation],
      ...(other ? [['Guardian Name', f.guardianName], ['Guardian Number', f.guardianNumber, phone(f.guardianNumber)], ['Guardian Relation', f.guardianRelation]] : [])])}
    ${part('Residential Address', [['Full Address', a.fullAddress], ['Place', a.place], ['District', a.district], ['State', a.state], ['PIN Code', a.pinCode]])}
    ${part('Academic Details', [['Admission No.', ac.admissionNo], ['Admission Date', ac.admissionDate], ['Year Joined', ac.yearJoined], ['Admission Status', ac.admissionStatus], ...(ac.stream ? [['Stream', ac.stream]] : []), ...(ac.degreeYear ? [['Degree Year', ac.degreeYear]] : []), ['Previous School / College', ac.previousCollege], ['Rank / Merit', ac.rank]])}`,
    buttons: outcomerButtons(s, true)
  });
}

// Asks why a submission is refused. Gives the text, or null when closed.
function askRejectReason(name) {
  return new Promise(resolve => {
    const body = openHomeSheet('Reject');
    body.closest('#home-sheet').classList.add('ls-sheet');
    body.innerHTML = `<h3>${escapeHtml(`Reject ${name}?`)}</h3><p>The student will see a message to verify their details and submit again.</p>
      <textarea class="oc-why" maxlength="300" placeholder="Reason (optional)" aria-label="Reason (optional)"></textarea>
      <div class="ls-do"><button type="button" class="wide">Cancel</button><button type="button" class="no wide">Reject</button></div>`;
    const [cancel, reject] = body.querySelectorAll('button');
    let answer = null;
    cancel.onclick = closeHomeSheet;
    reject.onclick = () => { answer = body.querySelector('textarea').value.trim(); closeHomeSheet(); };
    // The sheet can also be closed by its backdrop, Escape or a change of page
    const sheet = document.getElementById('home-sheet');
    const watch = new MutationObserver(() => {
      if (sheet.isConnected) return;
      watch.disconnect();
      resolve(answer);
    });
    watch.observe(document.body, { childList: true });
  });
}

async function restoreOutcomer(id) {
  try {
    const res = await API.restoreOutcomer(id);
    showToast(res.message || 'Moved back to pending');
    await filterOutcomers('pending');
  } catch (err) {
    console.error('[Restore Outcomer Error]', err);
    showToast(err.message || 'Error updating submission', true);
  }
}

// ---------------- Moving cards: drag the dots, or hold the card ----------------

function initListSort(boxId, searchId, onDrop) {
  const box = document.getElementById(boxId);
  let item = null, moving = false, timer = 0, frame = 0, x = 0, y = 0, startNext = null;

  const place = () => {
    const target = document.elementFromPoint(x, y)?.closest('[data-id]');
    if (!target || target === item || target.parentNode !== item.parentNode) return;
    const r = target.getBoundingClientRect(), own = item.getBoundingClientRect();
    const sameRow = Math.abs(r.top - own.top) < 10 && Math.abs(r.left - own.left) > 10;
    const after = Boolean(item.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING);
    const past = sameRow ? x > r.left + r.width / 2 : y > r.top + r.height / 2;
    if (after && past) target.after(item);
    else if (!after && !past) target.before(item);
  };
  // Near the top or the bottom the page scrolls along
  const scroll = () => {
    const main = box.closest('main'), r = main.getBoundingClientRect();
    const by = y < r.top + 80 ? -9 : y > Math.min(r.bottom, innerHeight) - 130 ? 9 : 0;
    if (by) { main.scrollTop += by; place(); }
    frame = requestAnimationFrame(scroll);
  };
  const begin = () => {
    moving = true;
    startNext = item.nextElementSibling;
    item.classList.add('moving');
    document.body.classList.add('ls-moving');
    triggerNavHaptic('medium');
    frame = requestAnimationFrame(scroll);
  };
  const end = cancelled => {
    clearTimeout(timer);
    if (!item) return;
    const moved = item, wasMoving = moving;
    item = null;
    moving = false;
    if (!wasMoving) return;
    cancelAnimationFrame(frame);
    listDropped = true;
    setTimeout(() => { listDropped = false; }, 50);
    moved.classList.remove('moving');
    document.body.classList.remove('ls-moving');
    if (moved.nextElementSibling === startNext) return;
    if (cancelled) return moved.parentNode.insertBefore(moved, startNext);
    triggerNavHaptic('strong');
    onDrop(moved.dataset.id, moved.previousElementSibling?.dataset.id, moved.nextElementSibling?.dataset.id);
  };

  box.addEventListener('pointerdown', e => {
    const card = e.target.closest('[data-id]');
    if (item || !card || e.button || e.target.closest('button:not(.ls-open), a, input') || !card.querySelector('.ls-grip')) return;
    if (searchId && listQuery(searchId)) return;
    item = card;
    x = e.clientX; y = e.clientY;
    if (e.target.closest('.ls-grip')) { e.preventDefault(); begin(); } else timer = setTimeout(begin, 300);
  });
  document.addEventListener('pointermove', e => {
    if (!item) return;
    if (!moving) {
      if (Math.abs(e.clientX - x) > 8 || Math.abs(e.clientY - y) > 8) { clearTimeout(timer); item = null; }
      return;
    }
    x = e.clientX; y = e.clientY;
    place();
  });
  document.addEventListener('pointerup', () => end(false));
  document.addEventListener('pointercancel', () => end(true));
  box.addEventListener('touchmove', e => { if (moving) e.preventDefault(); }, { passive: false });
  box.addEventListener('contextmenu', e => { if (item) e.preventDefault(); });
  box.addEventListener('dragstart', e => e.preventDefault());
}

// Puts one item of a list next to its new neighbour; the others keep their order
function moveInList(list, id, beforeId, afterId) {
  const at = wanted => list.findIndex(o => String(o._id) === String(wanted));
  const from = at(id);
  if (from < 0) return null;
  const [moved] = list.splice(from, 1);
  const to = afterId ? at(afterId) : at(beforeId) + 1;
  list.splice(to < 0 ? from : to, 0, moved);
  return list.map(o => o._id);
}

initListSort('class-cards-container', 'class-search-input', async (...move) => {
  const ids = moveInList(classesList, ...move);
  if (!ids) return;
  renderClassesList();
  populateClassDropdowns();
  renderSubjectsList();
  try {
    await API.reorderClasses(ids);
    showToast('Class order updated!');
  } catch (err) {
    console.error('[Reorder Classes Error]', err);
    showToast('Failed to save the order', true);
  }
});
initListSort('subject-cards-container', '', async (...move) => {
  const ids = moveInList(subjectsList, ...move);
  if (!ids) return;
  renderSubjectsList();
  populateSubjectDropdowns();
  updateUserUI();
  try {
    await API.reorderSubjects(ids);
    showToast('Subject order updated!');
  } catch (err) {
    console.error('[Reorder Subjects Error]', err);
    showToast('Failed to save the order', true);
  }
});
initListSort('teachers-cards-container', 'teacher-search-input', async (...move) => {
  const ids = moveInList(cachedTeachersList, ...move);
  if (!ids) return;
  renderTeachersList(true);
  try {
    await API.reorderTeachers(ids);
    showToast('Teacher order updated!');
  } catch (err) {
    console.error('[Reorder Teachers Error]', err);
    showToast('Failed to save teacher order', true);
  }
});

// ---------------- Students: hold one to select many, then delete them together ----------------

const studentPicks = new Set();
let pickingStudents = false, deletingStudents = false;

const studentCards = () => [...document.querySelectorAll('#student-directory-cards [data-id]')];

function paintStudentPicks() {
  const cards = studentCards();
  const ids = cards.map(c => c.dataset.id);
  // Only students on the screen stay selected, so a search cannot hide what is about to be deleted
  [...studentPicks].forEach(id => { if (!ids.includes(id)) studentPicks.delete(id); });
  cards.forEach(c => c.classList.toggle('picked', studentPicks.has(c.dataset.id)));
  document.getElementById('view-students').classList.toggle('picking', pickingStudents);
  document.getElementById('pick-all').checked = cards.length > 0 && studentPicks.size === cards.length;
  document.getElementById('pick-all-label').textContent = `Select all ${cards.length}`;
  document.getElementById('pick-count').textContent = `${studentPicks.size} selected`;
  document.getElementById('pick-delete').disabled = deletingStudents || !studentPicks.size;
}

function endStudentPicking() {
  pickingStudents = false;
  studentPicks.clear();
  paintStudentPicks();
}

async function deletePickedStudents() {
  const ids = [...studentPicks];
  if (deletingStudents || !ids.length) return;
  const names = listStudents.filter(s => studentPicks.has(String(s._id))).map(s => s.name);
  const ok = await showCustomConfirm({
    title: `Delete ${ids.length} ${ids.length === 1 ? 'student' : 'students'}`,
    badge: 'Students',
    message: `${names.slice(0, 5).join(', ')}${names.length > 5 ? ` and ${names.length - 5} more` : ''}.`,
    isDanger: true
  });
  if (!ok) return;
  triggerNavHaptic('delete');
  deletingStudents = true;
  paintStudentPicks();
  let done = 0, failure = '';
  for (const id of ids) {
    try {
      await API.deleteStudent(id);
      done++;
      document.getElementById('pick-count').textContent = `Deleting ${done} of ${ids.length}`;
    } catch (error) {
      failure = error.message;
      break;
    }
  }
  deletingStudents = false;
  endStudentPicking();
  showToast(failure ? `${done} of ${ids.length} deleted. ${failure}` : `${done} ${done === 1 ? 'student' : 'students'} deleted.`, Boolean(failure));
  await renderStudentsDirectory();
  await loadAttendanceRoster();
  await loadReport();
}

(function initStudentPicking() {
  const view = document.getElementById('view-students');
  const box = document.getElementById('student-directory-cards');
  box.insertAdjacentHTML('beforebegin', `<label class="pick-top"><input type="checkbox" id="pick-all"><b id="pick-all-label"></b><button type="button" id="pick-cancel">Cancel</button></label>`);
  view.insertAdjacentHTML('beforeend', `<div class="pick-dock"><span id="pick-count" aria-live="polite"></span><button type="button" id="pick-delete">Delete</button></div>`);
  let timer = 0, x = 0, y = 0, held = false;
  const cancel = () => clearTimeout(timer);
  const toggle = id => {
    if (deletingStudents) return;
    studentPicks.has(id) ? studentPicks.delete(id) : studentPicks.add(id);
    paintStudentPicks();
  };

  box.addEventListener('pointerdown', e => {
    const card = e.target.closest('[data-id]');
    held = false;
    if (!card || pickingStudents || e.button || !canUserEditDelete() || e.target.closest('.ls-row > button:not(.ls-person)')) return;
    x = e.clientX; y = e.clientY;
    timer = setTimeout(() => {
      held = true;
      pickingStudents = true;
      triggerNavHaptic('medium');
      toggle(card.dataset.id);
    }, 500);
  });
  box.addEventListener('pointermove', e => { if (Math.abs(e.clientX - x) > 8 || Math.abs(e.clientY - y) > 8) cancel(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => box.addEventListener(type, cancel));
  box.addEventListener('contextmenu', e => { if (canUserEditDelete()) e.preventDefault(); });
  // While selecting, a tap on a student only ticks or unticks
  box.addEventListener('click', e => {
    if (!pickingStudents && !held) return;
    e.preventDefault();
    e.stopPropagation();
    if (held) { held = false; return; }   // the click that ends the hold itself
    const card = e.target.closest('[data-id]');
    if (card) toggle(card.dataset.id);
  }, true);

  document.getElementById('pick-all').addEventListener('change', e => {
    studentPicks.clear();
    if (e.target.checked) studentCards().forEach(c => studentPicks.add(c.dataset.id));
    paintStudentPicks();
  });
  document.getElementById('pick-cancel').addEventListener('click', () => { if (!deletingStudents) endStudentPicking(); });
  document.getElementById('pick-delete').addEventListener('click', deletePickedStudents);
  // Leaving the page ends the selection
  new MutationObserver(() => { if (pickingStudents && !deletingStudents && view.classList.contains('hidden')) endStudentPicking(); })
    .observe(view, { attributes: true, attributeFilter: ['class'] });
})();
