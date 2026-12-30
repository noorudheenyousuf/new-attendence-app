// ================= TEACHER REPORT (PROFILE LOGS) =================
// How many periods of the timetable were marked, which ones were not, and how each class attends.
// Uses the globals of app.js.

let currentTeacherLogData = null;
let currentTeacherSessions = [];
let teacherLogShowAll = false;

const tlogEl = id => document.getElementById(id);
const tlogKey = (...parts) => parts.map(p => String(p || '').trim().toLowerCase()).join('|');
const tlogPeriod = () => tlogEl('tlog-period')?.value || formatLocalDate(new Date()).slice(0, 7);
const tlogInPeriod = (date, period) => period === 'all' || String(date).startsWith(period);
const tlogFirstDay = period => (period.length === 4 ? `${period}-01-01` : `${period}-01`);
const tlogIsMine = () => String(currentTeacherLogData?.teacher?.id || '') === String(currentUser?._id || currentUser?.id || '-');

async function openTeacherLogModal(teacherId) {
  currentTeacherLogData = null;
  currentTeacherSessions = [];
  teacherLogShowAll = false;
  selectTab('teacher-log');
  tlogEl('tlog-name').textContent = '';
  tlogEl('tlog-total').textContent = '';
  tlogEl('tlog-avatar').src = DEFAULT_AVATAR;
  tlogEl('tlog-pick').classList.add('hidden');
  tlogEl('tlog-body').innerHTML = '<p class="tl-note">Loading...</p>';

  try {
    const res = await API.getTeacherLogs(teacherId, 'all', 'all');
    currentTeacherLogData = res;
    // A private class is shown only to the person it belongs to
    currentTeacherSessions = (res.sessions || []).filter(s => !s.isPrivate || tlogIsMine());
    const { teacher } = res;
    const days = new Set(currentTeacherSessions.map(s => s.date)).size;
    tlogEl('tlog-name').textContent = teacher.name;
    tlogEl('tlog-total').textContent = `All time: ${currentTeacherSessions.length} ${currentTeacherSessions.length === 1 ? 'session' : 'sessions'} · ${days} ${days === 1 ? 'day' : 'days'}`;
    tlogEl('tlog-avatar').src = isCustomPhoto(teacher.avatarUrl) ? teacher.avatarUrl : getEmailAvatarPreview(teacher.email, teacher.name);
    fillTeacherLogPeriods();
    renderTeacherLog();
  } catch (err) {
    console.error('[Teacher Logs Error]', err);
    tlogEl('tlog-body').innerHTML = `<p class="tl-note">Could not load the report. ${escapeHtml(err.message)}</p>`;
  }
}

function closeTeacherLogModal() {
  currentTeacherLogData = null;
  currentTeacherSessions = [];
  goBackFromSubPage('settings');
}

// Every month from the first session or timetable class until now, then the years, then all time
function fillTeacherLogPeriods() {
  const thisMonth = formatLocalDate(new Date()).slice(0, 7);
  const starts = [thisMonth, ...currentTeacherSessions.map(s => s.date), ...(currentTeacherLogData.timetable || []).map(s => formatLocalDate(new Date(s.createdAt)))]
    .map(d => String(d).slice(0, 7)).filter(m => /^\d{4}-\d{2}$/.test(m));
  const first = starts.sort()[0];
  const options = [];
  let [year, month] = thisMonth.split('-').map(Number);
  for (let value = thisMonth; value >= first; value = `${year}-${String(month).padStart(2, '0')}`) {
    options.push([value, `${REPORT_MONTHS[month - 1]} ${year}`]);
    if (--month === 0) { month = 12; year--; }
  }
  for (let y = Number(thisMonth.slice(0, 4)); y >= Number(first.slice(0, 4)); y--) options.push([String(y), `Year ${y}`]);
  options.push(['all', 'All time']);
  tlogEl('tlog-period').innerHTML = options.map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
  tlogEl('tlog-pick').classList.remove('hidden');
}

function changeTeacherLogPeriod() {
  teacherLogShowAll = false;
  renderTeacherLog();
}

// ---------------- Counting ----------------

// The moment from which a class of the timetable counts on a week day
const tlogSince = (slot, day) => new Date((slot.startedOn && slot.startedOn[day]) || slot.createdAt || 0);

function buildTeacherLog(period) {
  const data = currentTeacherLogData;
  const now = new Date();
  const today = formatLocalDate(now);
  const slots = data.timetable || [];
  const schoolDays = new Set(data.schoolDays || []);
  const marks = new Map();          // Everything taken for these classes, whoever took it
  (data.marks || []).forEach(m => marks.set(tlogKey(m.date, m.class, m.subject), m));
  const rows = new Map();
  const missed = [];
  const counted = new Set();
  const rowOf = (cls, subject) => {
    const key = tlogKey(cls, subject);
    if (!rows.has(key)) rows.set(key, { class: cls, subject, marked: 0, total: 0, taken: new Map() });
    return rows.get(key);
  };

  const starts = slots.flatMap(s => timetableSlotDays(s).map(d => tlogSince(s, d))).sort((a, b) => a - b);
  const known = starts.length ? formatLocalDate(starts[0]) : null;    // The timetable gives totals from this day

  // Every class of the timetable, day by day
  const firstMark = (data.marks || []).reduce((min, m) => (m.date < min ? m.date : min), known || today);
  const day = homeParseDate(period === 'all' || firstMark > tlogFirstDay(period) ? firstMark : tlogFirstDay(period));
  for (; slots.length; day.setDate(day.getDate() + 1)) {
    const date = formatLocalDate(day);
    if (date > today || !tlogInPeriod(date, period)) break;
    const weekday = HOME_DAYS[day.getDay()];
    for (const slot of slots) {
      if (!timetableSlotDays(slot).includes(weekday)) continue;
      const start = (_parseSlotTimeRange(slot.timeSlot) || {}).startMin ?? 0;
      const moment = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, start);
      const mark = marks.get(tlogKey(date, slot.class, slot.subject)) || marks.get(tlogKey(date, slot.class, 'all'));
      if (mark) {
        const row = rowOf(slot.class, slot.subject);
        row.marked++;
        row.total++;
        row.taken.set(date, mark);
        counted.add(tlogKey(date, slot.class, mark.subject));
        continue;
      }
      // Not due yet, not in the timetable yet, or a day on which nobody in the school took attendance
      if (moment > now || moment < tlogSince(slot, weekday) || (date !== today && !schoolDays.has(date))) continue;
      rowOf(slot.class, slot.subject).total++;
      missed.push({ date, start, class: slot.class, subject: slot.subject });
    }
  }

  // Classes taken outside the timetable count as taken too
  const sessions = currentTeacherSessions.filter(s => tlogInPeriod(s.date, period));
  for (const s of sessions) {
    const subject = s.subject || 'all';
    if (counted.has(tlogKey(s.date, s.class, subject))) continue;
    const row = rowOf(s.class, subject);
    row.marked++;
    row.total++;
    row.isPrivate = row.isPrivate || s.isPrivate;
    row.taken.set(s.date, { date: s.date, class: s.class, subject, present: s.presentCount, absent: s.absentCount, leave: s.leaveCount });
  }

  const list = [...rows.values()].map(row => {
    const sum = key => [...row.taken.values()].reduce((n, m) => n + (m[key] || 0), 0);
    return { ...row, percent: attendancePercentOf(sum('present'), sum('absent')) };
  }).sort((a, b) => b.total - a.total || a.class.localeCompare(b.class));
  const total = list.reduce((n, r) => n + r.total, 0);
  return {
    rows: list,
    missed: missed.sort((a, b) => b.date.localeCompare(a.date) || b.start - a.start),
    marked: total - missed.length,
    total,
    sessions,
    known,
    knows: Boolean(known) && (period === 'all' || known.slice(0, period.length) <= period)
  };
}

// ---------------- Drawing ----------------

const tlogSubject = subject => (subject && subject !== 'all' ? subject : 'All Subjects');
const tlogTitle = r => `${escapeHtml(r.class)} · ${escapeHtml(tlogSubject(r.subject))}`;
const tlogTone = percent => (percent === null ? 'none' : percent >= 75 ? 'good' : percent >= 60 ? 'mid' : 'low');
const tlogBar = (percent, tone = '') => `<i class="tl-bar ${tone}"><u style="width:${percent || 0}%"></u></i>`;
const tlogDay = date => homeParseDate(date).toLocaleDateString(homeLocale(), { weekday: 'short', day: 'numeric', month: 'short', ...(tlogPeriod() === 'all' ? { year: 'numeric' } : {}) });
const tlogCount = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function teacherLogScore(log, period) {
  const label = period === 'all' ? 'Periods marked so far' : period.length === 4 ? 'Periods marked this year' : period === formatLocalDate(new Date()).slice(0, 7) ? 'Periods marked this month' : 'Periods marked';
  const left = log.total - log.marked;
  if (!log.knows) {
    const why = currentTeacherLogData.timetable?.length
      ? 'The timetable was added later, so the total is not known.'
      : tlogIsMine() ? 'Add your timetable to see how many classes there are in total.' : 'No timetable yet, so the total is not known.';
    return `<section class="tl-score"><small>${label}</small><div><b>${log.marked}</b></div><p>${why}</p></section>`;
  }
  if (!log.total) return `<section class="tl-score"><small>${label}</small><div><b>0</b></div><p>No classes in this time.</p></section>`;
  const percent = Math.floor(log.marked / log.total * 100);
  const from = period === 'all' || log.known > tlogFirstDay(period)
    ? `<p class="tl-from">${escapeHtml(`Counted from ${tlogDay(log.known)}, when the timetable was added`)}</p>` : '';
  return `<section class="tl-score"><small>${label}</small><div><b>${log.marked}</b><span>of ${log.total}</span><em>${percent}%</em></div>${tlogBar(percent)}
    <p>${left ? `${tlogCount(left, 'period is', 'periods are')} not marked yet` : 'Every period is marked ✓'}</p>${from}</section>`;
}

function teacherLogMissed(log) {
  if (!log.missed.length) return '';
  const mine = tlogIsMine();
  const shown = teacherLogShowAll ? log.missed : log.missed.slice(0, 2);
  return `<section class="tl-missed"><h3>Not marked</h3><div class="tl-grid">${shown.map(m => `<div class="tl-row"><span><b>${tlogTitle(m)}</b><small>${escapeHtml(tlogDay(m.date))} · ${timetableClock(m.start)}</small></span>${mine
    ? `<button type="button" data-mark="${m.date}" data-class="${escapeHtml(m.class)}" data-subject="${escapeHtml(m.subject)}">Mark</button>` : ''}</div>`).join('')}</div>
    ${log.missed.length > 2 ? `<button type="button" class="tl-all" data-all aria-expanded="${teacherLogShowAll}">${teacherLogShowAll ? 'Show less' : `Show all ${log.missed.length}`}</button>` : ''}</section>`;
}

function renderTeacherLog() {
  if (!currentTeacherLogData) return;
  const period = tlogPeriod();
  const log = buildTeacherLog(period);
  tlogEl('tlog-period-name').textContent = tlogEl('tlog-period').selectedOptions[0]?.textContent || '';
  const rows = log.rows.map((r, i) => `<button type="button" class="tl-class" data-row="${i}"><span class="tl-line"><span><b>${r.isPrivate ? listIcon('lock') : ''}${tlogTitle(r)}</b>
      <small>${log.knows ? `${r.marked} of ${r.total} periods marked` : tlogCount(r.marked, 'period marked', 'periods marked')}</small></span><strong class="${tlogTone(r.percent)}">${r.percent === null ? '–' : `${Math.round(r.percent)}%`}</strong></span>
      ${tlogBar(r.percent, tlogTone(r.percent))}<small>${r.percent === null ? 'Not marked yet' : r.percent < 60 ? 'Low student attendance, needs follow-up' : 'Average student attendance'}</small></button>`).join('');
  tlogEl('tlog-body').innerHTML = `${teacherLogScore(log, period)}${teacherLogMissed(log)}
    <section class="tl-classes"><h3>Class by class</h3>${rows ? `<div class="tl-grid">${rows}</div>` : '<p class="tl-note">No attendance was taken in this time.</p>'}
    ${log.knows ? '<p class="tl-note">Days on which nobody took attendance count as holidays.</p>' : ''}</section>`;
}

// The days one class was taken
function openTeacherLogClass(row) {
  const mine = tlogIsMine() && !row.isPrivate;
  const days = [...row.taken.values()].sort((a, b) => b.date.localeCompare(a.date));
  const say = text => escapeHtml(tPhrase(text));
  const body = openHomeSheet(row.class);
  body.innerHTML = `<h3>${escapeHtml(row.class)} · ${escapeHtml(tlogSubject(row.subject) === 'All Subjects' ? tPhrase('All Subjects') : row.subject)}</h3>
    <div class="tl-days">${days.map(d => `<${mine ? `button type="button" data-mark="${d.date}"` : 'div'} class="tl-day"><b>${escapeHtml(tlogDay(d.date))}</b><i class="p">${d.present || 0} ${say('P')}</i><i class="a">${d.absent || 0} ${say('A')}</i><i class="l">${d.leave || 0} ${say('L')}</i></${mine ? 'button' : 'div'}>`).join('')
    || `<p>${say('Not marked yet')}</p>`}</div>`;
  body.onclick = e => {
    const btn = e.target.closest('[data-mark]');
    if (!btn) return;
    closeHomeSheet();
    jumpToTakeAttendance(row.class, row.subject, btn.dataset.mark);
  };
}

function teacherLogClick(event) {
  const btn = event.target.closest('button');
  if (!btn) return;
  if (btn.dataset.mark) return jumpToTakeAttendance(btn.dataset.class, btn.dataset.subject, btn.dataset.mark);
  if ('all' in btn.dataset) {
    teacherLogShowAll = !teacherLogShowAll;
    renderTeacherLog();
    return tlogEl('tlog-body').querySelector('[data-all]')?.focus({ preventScroll: true });
  }
  if (btn.dataset.row) openTeacherLogClass(buildTeacherLog(tlogPeriod()).rows[btn.dataset.row]);
}

// ---------------- Paper and file ----------------

function teacherLogForExport() {
  if (!currentTeacherLogData?.teacher) {
    showToast('No teacher log data loaded', true);
    return null;
  }
  const log = buildTeacherLog(tlogPeriod());
  return { log, label: tlogEl('tlog-period').selectedOptions[0].textContent };
}

function printTeacherLogDirect() {
  const out = teacherLogForExport();
  if (!out) return;
  const { sessions } = out.log;
  const stats = {
    totalSessions: sessions.length,
    totalDays: new Set(sessions.map(s => s.date)).size,
    classesCount: new Set(sessions.map(s => s.class)).size
  };
  _renderAndPrintTeacherActivitySheet({ teacher: currentTeacherLogData.teacher, stats, sessions }, out.label, 'all', out.log);
}

function exportTeacherLogCSVDirect() {
  const out = teacherLogForExport();
  if (out) _downloadTeacherActivityCSV(currentTeacherLogData.teacher.name || 'Teacher', out.label, 'all', out.log.sessions, out.log);
}
