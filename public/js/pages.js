// ================= ATTENDANCE, NOTICES, EVENTS AND MESSAGES PAGES =================
// Draws the pages that share the teal header of the home page.
// Uses the globals of app.js and the date sheet of home.js.

const PAGE_ICONS = {
  check: '<path d="M20 6L9 17l-5-5"/>',
  cross: '<path d="M18 6L6 18M6 6l12 12"/>',
  dash: '<path d="M6 12h12"/>',
  horn: '<path d="M3 11l18-5v12L3 14z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="4"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M12 22s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  left: '<path d="M15 18l-6-6 6-6"/>',
  right: '<path d="M9 18l6-6-6-6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  seen: '<path d="M1 13l5 5L17 7M12 16l2 2L23 8"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>',
  chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
  alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.6a6.5 6.5 0 0 1 3 5.4"/>',
  clipboard: '<rect x="4" y="4" width="16" height="18" rx="2.5"/><path d="M9 2h6v4H9zM9 14l2 2 4-4"/>'
};
const PAGE_TONES = ['blue', 'orange', 'teal', 'purple', 'pink', 'navy'];

function pageIcon(name, cls = '') {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PAGE_ICONS[name]}</svg>`;
}

// The person's photo, or their initials on a colour that always stays the same for that name
function personAvatar(name, photo, cls = '') {
  if (isCustomPhoto(photo)) return `<img src="${escapeHtml(photo)}" alt="" class="pg-avatar ${cls}">`;
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  const initials = words.slice(0, 2).map(w => Array.from(w)[0]).join('').toUpperCase() || '?';
  const hash = Array.from(String(name || '')).reduce((sum, ch) => (sum * 31 + ch.codePointAt(0)) >>> 0, 7);
  return `<span class="pg-avatar tone-${PAGE_TONES[hash % PAGE_TONES.length]} ${cls}" aria-hidden="true">${escapeHtml(initials)}</span>`;
}

function pageEmpty(icon, title, text) {
  return `<div class="pg-card pg-empty"><span class="pg-tile tone-teal">${pageIcon(icon)}</span><h3>${escapeHtml(title)}</h3><p>${escapeHtml(text)}</p></div>`;
}

// Shows the choices of a select in a sheet from the bottom; the select keeps the value and its change handler.
// With classSelectId, a class has to be chosen first.
function openPickSheet(selectId, title, classSelectId) {
  if (classSelectId && !document.getElementById(classSelectId)?.value) return openPickSheet(classSelectId, 'Select class');
  const select = document.getElementById(selectId);
  const options = [...select.options].filter(o => o.value && !o.disabled);
  const body = openHomeSheet(tPhrase(title));
  const wide = options.some(o => o.textContent.trim().length > 11);
  body.innerHTML = `<h3>${escapeHtml(tPhrase(title))}</h3>
    ${options.length > 15 ? `<input type="search" class="pick-search" placeholder="${escapeHtml(tPhrase('Search'))}" aria-label="${escapeHtml(tPhrase('Search'))}">` : ''}
    <div class="pick-list ${wide ? 'wide' : ''}">${options.map((o, i) => `<button type="button" data-pick="${i}" aria-pressed="${o.selected}"><span>${escapeHtml(o.textContent.trim())}</span>${o.selected ? pageIcon('check') : ''}</button>`).join('')}</div>
    ${options.length ? '' : `<p>${escapeHtml(tPhrase('Nothing to choose yet'))}</p>`}`;
  body.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  body.querySelector('.pick-search')?.addEventListener('input', e => {
    const find = e.target.value.trim().toLowerCase();
    body.querySelectorAll('[data-pick]').forEach(b => { b.hidden = !b.textContent.toLowerCase().includes(find); });
  });
  body.onclick = e => {
    const btn = e.target.closest('[data-pick]');
    if (!btn) return;
    closeHomeSheet();
    const { value } = options[btn.dataset.pick];
    if (select.value === value) return;
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  };
}

// ================= ATTENDANCE =================

let attendanceExists = false;       // The session in the list has been saved before
let attendanceFilter = null;        // { status, ids } while only some students are shown
let attendanceUndo = null;          // Marks from before the last "all present / all absent"
let attendanceUndoTimer = null;
let attendanceWeekMarks = { key: '', dates: new Set() };

function studentMark(studentId) {
  return attendanceRecords.find(r => String(r.studentId) === String(studentId));
}

function renderAttendancePlaceholder() {
  const container = document.getElementById('attendance-list');
  if (!container) return;
  container.innerHTML = pageEmpty('clipboard', 'Choose a class and subject', 'Tap the two boxes at the top to see the students.');
  _toggleAttendanceControls(false);
}

function _toggleAttendanceControls(show) {
  ['attendance-stats-bar', 'attendance-action-bar'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('hidden', !show);
  });
  if (!show) clearAttendanceUndo();
}

function attendanceNote(status) {
  return status === 'A' ? 'Absent' : status === 'L' ? 'On leave' : '';
}

// Shows a student's mark without redrawing the row, so the switch slides
function paintStudentRow(row, status) {
  row.dataset.status = status;
  row.querySelector('.att-note').textContent = attendanceNote(status);
  row.querySelectorAll('.att-switch button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mark === status)));
}

function renderAttendanceList() {
  const container = document.getElementById('attendance-list');
  if (!container) return;
  _toggleAttendanceControls(true);

  if (studentsList.length === 0) {
    container.innerHTML = pageEmpty('clipboard', 'No students in this class', 'Add students from the Students page first.');
    updateAttendanceStats();
    return;
  }

  const shown = attendanceFilter ? studentsList.filter(st => attendanceFilter.ids.has(String(st.studentId))) : studentsList;
  // The roster never shows the student id or roll number
  container.innerHTML = shown.length === 0
    ? '<div class="pg-card pg-none">No students here</div>'
    : `<div class="pg-card att-roster">${shown.map(st => {
      const status = (studentMark(st.studentId) || { status: 'P' }).status;
      const id = escapeHtml(String(st.studentId));
      return `<div class="att-row" data-id="${id}" data-status="${escapeHtml(status)}">
        <button type="button" class="att-photo" data-open aria-label="Student details">${personAvatar(st.name, st.photoUrl)}</button>
        <div class="att-name"><b>${escapeHtml(st.name)}</b><small class="att-note">${attendanceNote(status)}</small></div>
        <div class="att-switch" role="group" aria-label="${escapeHtml(st.name)}"><u></u>${[['P', 'Present'], ['A', 'Absent'], ['L', 'Leave']].map(([mark, label]) =>
          `<button type="button" data-mark="${mark}" title="${label}" aria-pressed="${status === mark}">${mark}</button>`).join('')}</div>
      </div>`;
    }).join('')}</div>`;
  updateAttendanceStats();
}

function setStudentStatus(studentId, status) {
  const record = studentMark(studentId);
  if (record && record.status === status) return;
  triggerNavHaptic('light');
  attendanceDirty = true;
  if (record) record.status = status;
  else attendanceRecords.push({ studentId, status, note: '' });
  clearAttendanceUndo();
  const row = [...document.querySelectorAll('#attendance-list .att-row')].find(r => r.dataset.id === String(studentId));
  if (row) paintStudentRow(row, status);
  updateAttendanceStats();
}

function bulkMark(status) {
  triggerNavHaptic('medium');
  const before = new Map(attendanceRecords.map(r => [String(r.studentId), r.status]));
  const wasDirty = attendanceDirty;
  const listed = new Set(studentsList.map(st => String(st.studentId)));
  for (const record of attendanceRecords) {
    if (listed.has(String(record.studentId))) record.status = status;
  }
  attendanceDirty = true;
  attendanceFilter = null;
  renderAttendanceList();
  showAttendanceUndo({ before, wasDirty }, status === 'P' ? 'Everyone marked present' : 'Everyone marked absent');
}

// All present <-> all absent. When marks differ, the first tap makes everyone present
function toggleAllAttendance() {
  if (!studentsList.length) return;
  const everyonePresent = studentsList.every(st => (studentMark(st.studentId) || {}).status === 'P');
  bulkMark(everyonePresent ? 'A' : 'P');
}

function clearAttendanceUndo() {
  clearTimeout(attendanceUndoTimer);
  attendanceUndo = null;
  const bar = document.getElementById('attendance-undo');
  if (bar) bar.classList.add('hidden');
}

function showAttendanceUndo(undo, text) {
  clearAttendanceUndo();
  attendanceUndo = undo;
  const bar = document.getElementById('attendance-undo');
  if (!bar) return;
  bar.querySelector('span').textContent = text;
  bar.classList.remove('hidden');
  attendanceUndoTimer = setTimeout(clearAttendanceUndo, 7000);
}

function undoBulkMark() {
  if (!attendanceUndo) return;
  const { before, wasDirty } = attendanceUndo;
  for (const record of attendanceRecords) {
    const old = before.get(String(record.studentId));
    if (old) record.status = old;
  }
  attendanceDirty = wasDirty;
  clearAttendanceUndo();
  renderAttendanceList();
}

// Tapping a count shows only those students; Total, or the same count again, shows everyone
function filterAttendance(status) {
  attendanceFilter = !status || (attendanceFilter && attendanceFilter.status === status) ? null : {
    status,
    ids: new Set(attendanceRecords.filter(r => r.status === status).map(r => String(r.studentId)))
  };
  renderAttendanceList();
}

function updateAttendanceStats() {
  const total = studentsList.length;
  // Count only the students in the list, not those who have since left the class
  const listed = new Set(studentsList.map(st => String(st.studentId)));
  const count = status => attendanceRecords.filter(r => r.status === status && listed.has(String(r.studentId))).length;
  const counts = { total, present: count('P'), absent: count('A'), late: count('L') };
  Object.entries(counts).forEach(([key, value]) => {
    const el = document.getElementById(`stat-${key}`);
    if (el) el.textContent = value;
  });
  document.querySelectorAll('#attendance-stats-bar [data-filter]').forEach(b =>
    b.setAttribute('aria-pressed', String((attendanceFilter ? attendanceFilter.status : '') === b.dataset.filter)));

  const toggle = document.getElementById('attendance-toggle-all');
  if (toggle) {
    const state = total && counts.absent === total ? 'absent' : counts.present === total ? 'present' : 'mixed';
    toggle.dataset.state = state;
    toggle.querySelector('i').innerHTML = pageIcon({ present: 'check', absent: 'cross', mixed: 'dash' }[state]);
    toggle.querySelector('small').textContent = { present: 'All present', absent: 'All absent', mixed: 'Mixed' }[state];
  }
  updateAttendanceSaveButton();
}

function updateAttendanceSaveButton() {
  const btn = document.getElementById('btn-save-attendance');
  const text = document.getElementById('btn-save-attendance-text');
  const saved = attendanceExists && !attendanceDirty;
  if (btn) btn.classList.toggle('saved', saved);
  if (text) text.textContent = saved ? 'Saved' : attendanceExists ? 'Update Attendance' : 'Save Attendance';
  const del = document.getElementById('btn-delete-attendance');
  if (del) del.setAttribute('aria-disabled', String(!attendanceExists));
}

function setAttendanceDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) return;
  currentDateStr = dateStr;
  updateDateDisplay();
  loadAttendanceRoster();
}

function changeDate(delta) {
  const d = homeParseDate(currentDateStr);
  d.setDate(d.getDate() + delta);
  setAttendanceDate(formatLocalDate(d));
}

function openDatePicker() {
  openDateSheet(currentDateStr, setAttendanceDate);
}

function attendanceWeek() {
  const start = homeParseDate(currentDateStr);
  start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return { d, str: formatLocalDate(d) };
  });
}

function updateDateDisplay() {
  const strip = document.getElementById('attendance-week');
  if (!strip) return;
  const today = formatLocalDate(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const date = homeParseDate(currentDateStr);
  document.getElementById('current-day').textContent =
    currentDateStr === today ? 'Today' :
    currentDateStr === formatLocalDate(yesterday) ? 'Yesterday' : date.toLocaleDateString(homeLocale(), { weekday: 'long' });
  document.getElementById('current-date').textContent = date.toLocaleDateString(homeLocale(), {
    day: 'numeric', month: 'long', ...(date.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' })
  });
  const marks = attendanceWeekMarks.key === attendanceWeekKey() ? attendanceWeekMarks.dates : new Set();
  strip.innerHTML = attendanceWeek().map(({ d, str }) => `
    <button type="button" data-date="${str}" class="${str > today ? 'later' : ''} ${marks.has(str) ? 'marked' : ''}" ${str === currentDateStr ? 'aria-current="date"' : ''}
      aria-label="${escapeHtml(d.toLocaleDateString(homeLocale(), { weekday: 'long', day: 'numeric', month: 'long' }))}">
      <small>${escapeHtml(d.toLocaleDateString(homeLocale(), { weekday: 'narrow' }))}</small><b>${d.getDate()}</b><i></i></button>`).join('');
}

function attendanceWeekKey() {
  return [currentClass, currentSubject, attendanceWeek()[0].str].join('|');
}

// Dots under the days that already have attendance for this class and subject
async function loadAttendanceWeekMarks() {
  const key = attendanceWeekKey();
  const week = attendanceWeek();
  try {
    const res = await API.getAttendanceDates(week[0].str, week[6].str, currentClass, currentSubject);
    if (key !== attendanceWeekKey()) return;
    attendanceWeekMarks = { key, dates: new Set(res.data || []) };
    updateDateDisplay();
  } catch (err) {
    console.log('[Attendance Week]', err.message);
  }
}

document.getElementById('attendance-list').addEventListener('click', event => {
  const row = event.target.closest('.att-row');
  if (!row) return;
  const mark = event.target.closest('[data-mark]');
  if (mark) setStudentStatus(row.dataset.id, mark.dataset.mark);
  else if (event.target.closest('[data-open]')) openStudentDetailsModal(row.dataset.id);
});

(() => {
  const strip = document.getElementById('attendance-week');
  let startX = null;
  strip.addEventListener('click', event => {
    const day = event.target.closest('[data-date]');
    if (day && day.dataset.date !== currentDateStr) setAttendanceDate(day.dataset.date);
  });
  strip.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  strip.addEventListener('touchend', e => {
    const moved = startX === null ? 0 : e.changedTouches[0].clientX - startX;
    startX = null;
    if (Math.abs(moved) > 60) changeDate(moved < 0 ? 7 : -7);
  }, { passive: true });
})();

// ================= NOTICES AND EVENTS =================

let boardTab = 'notices';
let boardOnlyImportant = false;
let boardMonth = null;      // First day of the month in the events calendar

async function loadTeacherAnnouncementsBoard() {
  const container = document.getElementById('teacher-announcements-board-list');
  if (!container) return;
  if (!teacherBoardAnnouncements.length && !teacherBoardEvents.length) {
    container.innerHTML = '<div class="pg-card pg-none">Loading…</div>';
  } else {
    renderTeacherAnnouncementsBoard();
  }
  try {
    const [annRes, evtRes] = await Promise.all([API.getAnnouncements(), API.getEvents(false)]);
    teacherBoardAnnouncements = ((annRes && annRes.data) || []).filter(a => a.isPublished !== false);
    teacherBoardEvents = (evtRes && evtRes.data) || [];
    renderTeacherAnnouncementsBoard();
    if (currentActiveTab === 'announcements-board') _markBoardItemsSeen(teacherBoardAnnouncements, teacherBoardEvents);
  } catch (err) {
    console.error('[Teacher Announcements Board Error]', err);
    container.innerHTML = `<div class="pg-card pg-none"><p>Could not load notices and events. Tap refresh to try again.</p>${refreshButton()}</div>`;
  }
}

function boardDate(value, options) {
  const d = value instanceof Date ? value : new Date(value);
  return isNaN(d) ? '' : d.toLocaleDateString(homeLocale(), options);
}

// Events by date, each with a colour that is the same in the calendar and the lists
function boardEvents() {
  const today = formatLocalDate(new Date());
  return teacherBoardEvents
    .map(ev => {
      const dated = /^\d{4}-\d{2}-\d{2}$/.test(ev.date || '');
      const status = ev.status || 'upcoming';
      return { ...ev, dated, status, coming: dated && status === 'upcoming' && ev.date >= today };
    })
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map((ev, i) => ({ ...ev, tone: ['purple', 'blue', 'orange', 'teal', 'pink'][i % 5] }));
}

function daysUntil(dateStr) {
  return Math.round((homeParseDate(dateStr) - homeParseDate(formatLocalDate(new Date()))) / 86400000);
}

function eventWhere(ev) {
  return `${ev.time ? `<span>${pageIcon('clock')}${escapeHtml(ev.time)}</span>` : ''}${ev.location ? `<span>${pageIcon('pin')}${escapeHtml(ev.location)}</span>` : ''}`;
}

function refreshButton() {
  return `<button type="button" class="pg-icon" data-board="refresh" title="Refresh" aria-label="Refresh">${pageIcon('refresh')}</button>`;
}

function noticesHtml() {
  const all = [...teacherBoardAnnouncements].sort((a, b) => new Date(b.publishedAt || b.createdAt) - new Date(a.publishedAt || a.createdAt));
  const notices = boardOnlyImportant ? all.filter(a => a.priority === 'important') : all;
  const lead = notices.find(a => a.priority === 'important') || notices[0];
  const rest = notices.filter(a => a !== lead);
  const coming = boardEvents().filter(ev => ev.coming);
  const shortDate = a => boardDate(a.publishedAt || a.createdAt, { day: 'numeric', month: 'short' });

  const leadHtml = lead ? `<article class="pg-card brd-lead">
      <div class="brd-lead-top">${lead.priority === 'important' ? '<span class="brd-important">Important</span>' : '<span class="brd-latest">Latest</span>'}<small>${escapeHtml(shortDate(lead))}</small>${boardEditButton(lead._id)}</div>
      <h2>${escapeHtml(lead.title)}</h2>
      <p>${escapeHtml(lead.description || '')}</p>
      <div class="brd-by">${personAvatar(lead.createdByName || 'Administration', '', 'small')}<span>${escapeHtml(lead.createdByName || 'Administration')}</span><button type="button" data-board="read" hidden><span>Read</span>${pageIcon('down')}</button></div>
    </article>` : pageEmpty('horn', boardOnlyImportant ? 'No important notices' : 'No notices yet', 'Notices from the office will appear here.');

  return `${leadHtml}
    ${coming.length ? `<div class="pg-head"><h3>Coming up</h3><button type="button" class="pg-link" data-board="events">All events</button></div>
    <div class="brd-posters">${coming.slice(0, 8).map(ev => `<button type="button" class="brd-poster tone-${ev.tone}" data-board="events">
        ${pageIcon('calendar', 'mark')}<strong>${homeParseDate(ev.date).getDate()}</strong><em>${escapeHtml(boardDate(homeParseDate(ev.date), { month: 'long' }))}</em>
        <b>${escapeHtml(ev.name)}</b><small>${escapeHtml([ev.time, ev.location].filter(Boolean).join(', '))}</small></button>`).join('')}</div>` : ''}
    <div class="pg-head"><h3>${rest.length ? 'More notices' : ''}</h3><span>
      <button type="button" class="pg-chip" data-board="important" aria-pressed="${boardOnlyImportant}">Important</button>${refreshButton()}</span></div>
    ${rest.length ? `<div class="pg-card brd-list">${rest.map((a, i) => `<details>
        <summary><span class="pg-tile tone-${a.priority === 'important' ? 'red' : PAGE_TONES[(i + 1) % 4]}">${pageIcon('horn')}</span>
          <span class="brd-text"><b>${escapeHtml(a.title)}</b><span>${escapeHtml(a.description || '')}</span></span><small>${escapeHtml(shortDate(a))}</small>${boardEditButton(a._id)}</summary>
        <p>${escapeHtml(a.description || '')}</p><small>${escapeHtml(a.createdByName || 'Administration')}</small></details>`).join('')}</div>` : ''}`;
}

function eventRowHtml(ev) {
  const d = ev.dated ? homeParseDate(ev.date) : null;
  const state = ev.status === 'cancelled' ? '<em class="off">Cancelled</em>' : ev.status === 'completed' ? '<em>Completed</em>' : '';
  return `<div class="brd-event ${ev.status}" data-day="${escapeHtml(ev.date || '')}">
    <div class="brd-day">${d ? `<small>${escapeHtml(boardDate(d, { weekday: 'short' }))}</small><b>${d.getDate()}</b>` : '<b>–</b>'}</div>
    <div class="brd-box line-${ev.tone}"><b>${escapeHtml(ev.name)}</b>${state}<div class="brd-where">${eventWhere(ev)}</div>${ev.description ? `<p>${escapeHtml(ev.description)}</p>` : ''}</div>${boardEditButton(ev._id)}</div>`;
}

function eventsHtml() {
  const events = boardEvents();
  const next = events.find(ev => ev.coming);
  if (!boardMonth) {
    const base = next ? homeParseDate(next.date) : new Date();
    boardMonth = new Date(base.getFullYear(), base.getMonth(), 1);
  }
  const y = boardMonth.getFullYear();
  const m = boardMonth.getMonth();
  const today = formatLocalDate(new Date());
  const monthKey = formatLocalDate(boardMonth).slice(0, 7);
  const inMonth = events.filter(ev => ev.dated && ev.date.startsWith(monthKey));
  const after = events.filter(ev => ev.coming && ev.date.slice(0, 7) > monthKey);
  const undated = events.filter(ev => !ev.dated);
  const byDay = new Map(inMonth.filter(ev => ev.status !== 'cancelled').map(ev => [ev.date, ev]));

  let grid = Array.from({ length: 7 }, (_, i) => `<small>${escapeHtml(boardDate(new Date(2023, 0, 1 + i), { weekday: 'narrow' }))}</small>`).join('');
  grid += '<span></span>'.repeat(boardMonth.getDay());
  for (let n = 1; n <= new Date(y, m + 1, 0).getDate(); n++) {
    const str = formatLocalDate(new Date(y, m, n));
    const ev = byDay.get(str);
    grid += ev
      ? `<button type="button" class="tone-${ev.tone}" data-board="day" data-date="${str}" aria-label="${escapeHtml(`${n}: ${ev.name}`)}">${n}</button>`
      : `<span class="${str === today ? 'today' : ''}">${n}</span>`;
  }

  const others = inMonth.filter(ev => ev !== next);
  const left = next ? daysUntil(next.date) : 0;
  const list = (title, items) => items.length ? `<div class="pg-head"><h3>${escapeHtml(title)}</h3></div><div class="brd-events">${items.map(eventRowHtml).join('')}</div>` : '';
  return `<section class="pg-card brd-cal"><div class="brd-cal-head"><b>${escapeHtml(boardDate(boardMonth, { month: 'long', year: 'numeric' }))}</b><span>${refreshButton()}
      <button type="button" class="pg-icon" data-board="prev" aria-label="Previous month">${pageIcon('left')}</button><button type="button" class="pg-icon" data-board="next" aria-label="Next month">${pageIcon('right')}</button></span></div>
      <div class="brd-grid">${grid}</div></section>
    ${next ? `<div class="pg-head"><h3>Next event</h3></div>
    <section class="brd-next tone-${next.tone}" data-day="${next.date}">${pageIcon('calendar', 'mark')}
      <div class="brd-left">${left > 1 ? `<strong>${left}</strong><span>days to go</span>` : `<b>${left === 1 ? 'Tomorrow' : 'Today'}</b>`}</div>
      <div><b>${escapeHtml(next.name)}</b><p>${escapeHtml(boardDate(homeParseDate(next.date), { weekday: 'long', day: 'numeric', month: 'long' }))}</p><div class="brd-where">${eventWhere(next)}</div>${next.description ? `<p>${escapeHtml(next.description)}</p>` : ''}</div>${boardEditButton(next._id)}</section>` : ''}
    ${list(boardDate(boardMonth, { month: 'long', year: 'numeric' }), others)}
    ${!inMonth.length ? '<div class="pg-card pg-none">No events this month</div>' : ''}
    ${list('Later', after.filter(ev => ev !== next))}
    ${list('Date not set', undated)}`;
}

function renderTeacherAnnouncementsBoard() {
  const container = document.getElementById('teacher-announcements-board-list');
  if (!container) return;
  document.querySelectorAll('#view-announcements-board [data-hub]').forEach(b => {
    if (b.dataset.hub === boardTab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  document.getElementById('board-add').classList.toggle('hidden', !(currentUser && currentUser.role === 'admin'));
  container.innerHTML = boardTab === 'events' ? eventsHtml() : noticesHtml();

  // "Read" is only needed when the notice does not fit
  const text = container.querySelector('.brd-lead p');
  if (text) container.querySelector('.brd-lead [data-board="read"]').hidden = text.scrollHeight <= text.clientHeight + 2;
}

function showBoardTab(tab) {
  boardTab = tab === 'events' ? 'events' : 'notices';
  boardMonth = null;
  renderTeacherAnnouncementsBoard();
}

function addBoardItem() {
  newAdminNotice(boardTab === 'events');
}

// Admins can change a notice or an event where it is shown
function boardEditButton(id) {
  if (!currentUser || currentUser.role !== 'admin') return '';
  return `<button type="button" class="brd-edit" data-board="edit" data-id="${escapeHtml(String(id))}" title="Edit" aria-label="Edit">${pageIcon('edit')}</button>`;
}

document.getElementById('teacher-announcements-board-list').addEventListener('click', event => {
  const target = event.target.closest('[data-board]');
  if (!target) return;
  const action = target.dataset.board;
  if (action === 'edit') {
    event.preventDefault(); // Inside a notice that opens on tap
    if (boardTab === 'events') editAdminEvent(target.dataset.id);
    else editAdminAnnouncement(target.dataset.id);
  }
  if (action === 'refresh') loadTeacherAnnouncementsBoard();
  if (action === 'events') switchHubSection('events');
  if (action === 'important') { boardOnlyImportant = !boardOnlyImportant; renderTeacherAnnouncementsBoard(); }
  if (action === 'prev' || action === 'next') {
    boardMonth = new Date(boardMonth.getFullYear(), boardMonth.getMonth() + (action === 'next' ? 1 : -1), 1);
    renderTeacherAnnouncementsBoard();
  }
  if (action === 'day') {
    const item = document.querySelector(`#teacher-announcements-board-list [data-day="${target.dataset.date}"]`);
    if (item) item.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  if (action === 'read') {
    const open = target.closest('.brd-lead').classList.toggle('open');
    target.querySelector('span').textContent = open ? 'Close' : 'Read';
  }
});

// ================= MESSAGES =================

// A message can say what it is about: kept as "[URGENT] " before the text, shown as an icon
const MESSAGE_TAGS = {
  'ANNOUNCEMENT': ['Announcement', 'teal', 'horn'],
  'EVENT': ['Event', 'blue', 'calendar'],
  'TIMETABLE UPDATE': ['Timetable', 'green', 'clock'],
  'URGENT': ['Urgent', 'red', 'alert'],
  'STAFF MEETING': ['Meeting', 'purple', 'people']
};

function splitMessageTag(text) {
  const m = /^\s*\[(ANNOUNCEMENT|EVENT|TIMETABLE(?: UPDATE)?|URGENT|STAFF MEETING)\]\s*/.exec(text || '');
  return m ? [m[1] === 'TIMETABLE' ? 'TIMETABLE UPDATE' : m[1], text.slice(m[0].length)] : ['', text || ''];
}

// The tag buttons of the new message (where = 'new') and of the edit sheet ('edit')
const chosenMessageTag = { new: '', edit: '' };
function setMessageTag(where, tag) {
  chosenMessageTag[where] = tag;
  document.getElementById(`message-tags-${where}`).innerHTML = Object.entries(MESSAGE_TAGS).map(([key, [label, tone, icon]]) =>
    `<button type="button" class="${tone}" aria-pressed="${key === tag}" onclick="chooseMessageTag('${where}', '${key}')">${pageIcon(icon)}<span>${label}</span></button>`).join('');
  const mark = document.getElementById(`message-tag-${where}`);
  if (!mark) return;
  const [label, tone, icon] = MESSAGE_TAGS[tag] || [];
  mark.hidden = !tag;
  mark.className = `msg-mark ${tone || ''}`;
  mark.title = label ? `Remove: ${label}` : '';
  mark.innerHTML = tag ? pageIcon(icon) : '';
}

function chooseMessageTag(where, tag) {
  setMessageTag(where, chosenMessageTag[where] === tag ? '' : tag);
  document.getElementById(where === 'new' ? 'message-input-text' : 'edit-message-text-input').focus();
}

function taggedMessage(where, text) {
  return chosenMessageTag[where] ? `[${chosenMessageTag[where]}] ${text}` : text;
}

function toggleMessageSearch() {
  const box = document.getElementById('messages-search');
  const input = document.getElementById('messages-search-input');
  const open = box.classList.toggle('hidden') === false;
  document.getElementById('messages-search-btn').setAttribute('aria-expanded', String(open));
  if (open) input.focus();
  else if (input.value) { input.value = ''; handleMessagesSearch(''); }
}

function messageDay(date) {
  const day = formatLocalDate(date);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (day === formatLocalDate(new Date())) return 'Today';
  if (day === formatLocalDate(yesterday)) return 'Yesterday';
  return date.toLocaleDateString(homeLocale(), { weekday: 'short', day: 'numeric', month: 'long' });
}

function messageHtml(m, myId) {
  const isMine = Boolean(myId) && messageSenderId(m) === myId;
  const name = m.senderName || 'Anonymous Teacher';
  const [tagName, text] = splitMessageTag(m.text);
  const tag = MESSAGE_TAGS[tagName];
  const time = new Date(m.createdAt).toLocaleTimeString(homeLocale(), { hour: 'numeric', minute: '2-digit' });
  const seen = (m.readBy || []).filter(id => String((id && id._id) || id) !== myId).length;
  const id = escapeHtml(String(m._id));
  return `<div class="msg ${isMine ? 'mine' : ''}">
    ${isMine ? '' : personAvatar(name, m.senderAvatar, 'medium')}
    <div class="msg-bubble" title="Press and hold to edit or delete"
      onmousedown="handleMsgStartHold(event, '${id}')" onmouseup="handleMsgEndHold(event)" onmouseleave="handleMsgEndHold(event)"
      ontouchstart="handleMsgStartHold(event, '${id}')" ontouchend="handleMsgEndHold(event)" ontouchmove="handleMsgEndHold(event)" ontouchcancel="handleMsgEndHold(event)"
      oncontextmenu="handleMsgContextMenu(event, '${id}')">
      ${isMine ? '' : `<div class="msg-from"><b>${escapeHtml(name)}</b>${m.senderRole === 'admin' ? '<em>Admin</em>' : ''}<time>${escapeHtml(time)}</time></div>
      <div class="msg-email">${escapeHtml(resolveSenderEmail(m))}</div>`}
      ${tag ? `<span class="msg-tag ${tag[1]}">${pageIcon(tag[2])}<span>${tag[0]}</span></span>` : ''}
      <p>${escapeHtml(text || '')}</p>
      ${isMine || m.isEdited ? `<div class="msg-meta">${m.isEdited ? '<span>Edited</span>' : ''}${isMine ? `<time>${escapeHtml(time)}</time>${seen ? `${pageIcon('seen')}<span>Seen by</span> ${seen}` : ''}` : ''}</div>` : ''}
    </div></div>`;
}

function renderMessagesStream() {
  const container = document.getElementById('messages-list-container');
  if (!container) return;
  const all = cachedMessages || [];
  const messages = !messagesSearchQuery ? all : all.filter(m =>
    [m.text, m.senderName, resolveSenderEmail(m)].some(v => String(v || '').toLowerCase().includes(messagesSearchQuery)));

  document.getElementById('messages-people').innerHTML = (cachedTeachersList || []).slice(0, 3)
    .map(t => personAvatar(t.name, t.avatarUrl || t.photoUrl, 'medium')).join('') || `<span class="pg-tile tone-teal">${pageIcon('message')}</span>`;
  document.getElementById('messages-count-pill').textContent = messagesSearchQuery ? `${messages.length} found` : 'All teachers can read this';

  if (!messages.length) {
    container.innerHTML = messagesSearchQuery
      ? '<div class="pg-none">No messages match your search</div>'
      : pageEmpty('message', 'No messages yet', 'Write the first message to all teachers below.');
    return;
  }
  const myId = String((currentUser && (currentUser._id || currentUser.id)) || '');
  let day = '';
  container.innerHTML = messages.map(m => {
    const label = messageDay(new Date(m.createdAt));
    const divider = label !== day ? `<div class="msg-day">${escapeHtml(label)}</div>` : '';
    day = label;
    return divider + messageHtml(m, myId);
  }).join('');
  container.scrollTop = container.scrollHeight;
}

setMessageTag('new', '');
setMessageTag('edit', '');
