// ================= CLASSES, SUBJECTS, STUDENTS AND TEACHERS =================
// Draws the four lists and lets their cards be moved. Uses the globals of app.js.

const LIST_HUES = [170, 250, 215, 200, 35, 140, 320];
const MARK_HUES = [170, 220, 35, 275, 200, 140, 320];
const LIST_ICONS = {
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
  del: '<path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>'
};
const listsOpen = new Set();   // Cards that show all their chips

const listIcon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LIST_ICONS[name]}</svg>`;
const listGrip = '<span class="ls-grip" title="Drag to reorder"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="8" cy="5" r="1.7"/><circle cx="16" cy="5" r="1.7"/><circle cx="8" cy="12" r="1.7"/><circle cx="16" cy="12" r="1.7"/><circle cx="8" cy="19" r="1.7"/><circle cx="16" cy="19" r="1.7"/></svg></span>';
const listNone = text => `<p class="ls-none">${escapeHtml(text)}</p>`;
const listQuery = id => (document.getElementById(id)?.value || '').trim().toLowerCase();
const listCount = (n, one, many) => `<span>${n} ${n === 1 ? one : many}</span>`;
const listLetter = name => escapeHtml((Array.from(String(name || '').trim())[0] || '?').toUpperCase());
const listName = item => `${item.isPrivate ? listIcon('lock') : ''}${escapeHtml(item.name)}`;

function listButtons(editCall, deleteCall, what) {
  if (!canUserEditDelete()) return '';
  return `<button type="button" class="ls-ib" onclick="${editCall}" title="Edit ${what}" aria-label="Edit ${what}">${listIcon('edit')}</button>
    <button type="button" class="ls-ib del" onclick="${deleteCall}" title="Delete ${what}" aria-label="Delete ${what}">${listIcon('del')}</button>`;
}

// The first three names; the rest open with a tap
function listChips(names, key, none, dots) {
  if (!names.length) return `<div class="ls-chips"><span class="no">${none}</span></div>`;
  const open = listsOpen.has(key);
  const more = names.length - 3;
  return `<div class="ls-chips">${(open ? names : names.slice(0, 3)).map((n, i) => `<span${dots ? ` style="--h:${LIST_HUES[i % 7]}"` : ''}>${dots ? '<i></i>' : ''}${escapeHtml(n)}</span>`).join('')}${
    more > 0 ? `<button type="button" class="more" data-more="${escapeHtml(key)}" aria-expanded="${open}">${open ? 'Show less' : `+${more} more`}</button>` : ''}</div>`;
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
    return `<article class="ls-card" data-id="${escapeHtml(String(c._id))}">
      <div class="ls-line"><div class="ls-mono ${mark.length > 3 ? 'long' : ''}" style="--h:${MARK_HUES[i % 7]}" aria-hidden="true">${escapeHtml(mark)}</div>
        <div class="ls-name"><b>${listName(c)}</b><span>${c.classTeacher ? escapeHtml(c.classTeacher) : 'No Teacher Assigned'}</span></div>
        ${listButtons(`openEditClassModal('${c._id}')`, `deleteClass('${c._id}', '${escapeQuotes(c.name)}')`, 'Class')}</div>
      <div class="ls-meta"><span><b>${students}</b> <span>Students</span></span><span><b>${subjects.length}</b> <span>Subjects</span></span>${listGrip}</div>
      ${listChips(subjects, `class:${c._id}`, 'No subjects assigned', true)}</article>`;
  }).join('');

  document.getElementById('classes-count').innerHTML = listCount(classesList.length, 'class', 'classes') + ' ' + listCount(inClasses, 'student', 'students');
  container.innerHTML = cards || listNone(classesList.length ? 'No class found' : 'No classes added yet.');
}

function subjectRowHtml(s, i) {
  return `<div class="ls-row" data-id="${escapeHtml(String(s._id))}">${listGrip}<i class="ls-dot" style="--h:${LIST_HUES[i % 7]}"></i>
    <div class="ls-name"><b>${listName(s)}${s.subjectCode ? `<em class="ls-code">${escapeHtml(s.subjectCode)}</em>` : ''}</b><span>${s.teacher ? escapeHtml(s.teacher) : 'No Teacher Assigned'}</span></div>
    ${listButtons(`openEditSubjectModal('${s._id}', '${escapeQuotes(s.name)}', '${escapeQuotes(s.subjectCode || '')}', '${escapeQuotes(s.teacher || '')}')`, `deleteSubject('${s._id}', '${escapeQuotes(s.name)}')`, 'Subject')}</div>`;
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
      <div class="ls-box">${subjects.map(subjectRowHtml).join('') || '<div class="ls-row"><div class="ls-name"><span>No subjects assigned yet.</span></div></div>'}</div></section>`;
  }).join('');

  const others = subjectsList.filter(s => !shown.has(String(s._id)));
  if (others.length) {
    html += `<section class="ls-group"><div class="ls-gh"><b>GENERAL / UNASSIGNED</b><span>${others.length}</span></div><div class="ls-box">${others.map(subjectRowHtml).join('')}</div></section>`;
  }
  document.getElementById('subjects-count').innerHTML = listCount(subjectsList.length, 'subject', 'subjects') + ' ' + listCount(publicClasses.length, 'class', 'classes');
  container.innerHTML = html || listNone('No subjects added yet.');
}

function studentRowHtml(st) {
  const photo = isCustomPhoto(st.photoUrl)
    ? `<img class="ls-photo" src="${escapeHtml(st.photoUrl)}" alt="" loading="lazy">`
    : `<span class="ls-mono" style="--h:170" aria-hidden="true">${listLetter(st.name)}</span>`;
  return `<div class="ls-row" id="student-card-${escapeHtml(String(st.studentId))}">
    <button type="button" class="ls-person" onclick="openStudentDetailsModal('${escapeQuotes(String(st.studentId))}')" title="Click to view full student details">${photo}<span class="ls-name"><b>${listName(st)}</b><span>Roll ${escapeHtml(String(st.roll ?? ''))} · ID ${escapeHtml(String(st.studentId))}</span></span></button>
    ${listButtons(`openEditStudentModal('${escapeQuotes(String(st._id))}')`, `confirmDeleteStudent('${escapeQuotes(String(st._id))}', '${escapeQuotes(st.name)}', '${escapeQuotes(String(st.studentId))}')`, 'Student')}</div>`;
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
      return;
    }
    const box = list => `<div class="ls-box">${list.map(studentRowHtml).join('')}</div>`;
    // USER DIRECTIVE: "All classes" shows the students under the name of their class, in the order of the
    // Classes page. One chosen class is shown without a heading.
    if (filterClass !== 'all') {
      container.innerHTML = box(students);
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
  } catch (error) {
    console.log('[Students Directory Load]', error);
  }
}

async function renderTeachersList(skipFetch = false) {
  const container = document.getElementById('teachers-cards-container');
  if (!container) return;
  try {
    if (!skipFetch || !cachedTeachersList) await loadTeachersData();
    const all = cachedTeachersList || [];
    const query = listQuery('teacher-search-input');
    const year = document.getElementById('teachers-filter-year')?.value || 'all';
    const canManage = canUserEditDelete();
    document.getElementById('teachers-count').innerHTML = listCount(all.length, 'teacher', 'teachers');

    container.innerHTML = all.map(t => {
      const { assignedClasses, assignedSubjects } = getTeacherAssignments(t.name, t.email);
      if (query && ![t.name, t.email, ...assignedClasses, ...assignedSubjects].some(v => v && v.toLowerCase().includes(query))) return '';
      const sessions = t.sessionCount || 0;
      const report = year === 'all' ? `Report (${t.totalAllTimeSessions ?? sessions})` : `Report (${sessions} in ${year})`;
      const photo = isCustomPhoto(t.avatarUrl)
        ? `<img class="ls-photo" src="${escapeHtml(t.avatarUrl)}" alt="" loading="lazy">`
        : `<div class="ls-mono" style="--h:275" aria-hidden="true">${listLetter(t.name || t.email)}</div>`;
      return `<article class="ls-card" id="teacher-card-${t._id}" data-id="${escapeHtml(String(t._id))}">
        <div class="ls-line">${photo}<div class="ls-name"><b>${escapeHtml(t.name)}</b><span><em class="ls-tag ${t.role === 'admin' ? 'gold' : ''}">${t.role === 'admin' ? 'Admin' : 'Teacher'}</em>${
          t.googleConnected ? '<em class="ls-tag green" title="Profile connected with verified Google account">✓ Google</em>' : ''}</span></div>${canManage ? listGrip : ''}</div>
        <div class="ls-line"><div class="ls-mail">${t.email ? `${listIcon('mail')}<span>${escapeHtml(t.email)}</span>` : '<span>No email linked</span>'}</div>
          ${listButtons(`openProfileEditPage('${t._id}')`, `handleDeleteTeacher('${t._id}', '${escapeQuotes(t.name)}')`, 'Teacher')}</div>
        <div class="ls-acts"><button type="button" onclick="openTeacherTimetable('${escapeQuotes(t.email || '')}', '${escapeQuotes(t.name || '')}')">Timetable</button><button type="button" onclick="openTeacherLogModal('${t._id}')">${report}</button></div>
        <div class="ls-has"><small>Classes</small>${listChips(assignedClasses, `teacher:${t._id}:c`, 'None assigned')}</div>
        <div class="ls-has"><small>Subjects</small>${listChips(assignedSubjects, `teacher:${t._id}:s`, 'None assigned')}</div></article>`;
    }).join('') || listNone(all.length ? 'No teacher found' : 'No teachers added yet.');
  } catch (error) {
    console.error('[Render Teachers List Error]', error);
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
    moved.classList.remove('moving');
    document.body.classList.remove('ls-moving');
    if (moved.nextElementSibling === startNext) return;
    if (cancelled) return moved.parentNode.insertBefore(moved, startNext);
    triggerNavHaptic('strong');
    onDrop(moved.dataset.id, moved.previousElementSibling?.dataset.id, moved.nextElementSibling?.dataset.id);
  };

  box.addEventListener('pointerdown', e => {
    const card = e.target.closest('[data-id]');
    if (item || !card || e.button || e.target.closest('button, a, input') || !card.querySelector('.ls-grip')) return;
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
