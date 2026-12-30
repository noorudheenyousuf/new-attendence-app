// ================= REPORT PAGE =================
// Class average, month bars, each student's totals, the month picker and the student sheet.
// Uses the globals of app.js, the sheets of home.js and the page pieces of pages.js.

const REPORT_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const REPORT_STATUSES = [
  { name: 'Excellent', from: 90, note: '90% and up' },
  { name: 'Regular', from: 75, note: '75 to 89%' },
  { name: 'Warning', from: 60, note: '60 to 74%' },
  { name: 'Critical', from: 0, note: 'Below 60%' }
];

// What the report covers: chosen months of one year, every year, or the student's whole course
let reportRange = null;
let reportStudents = [];   // As sent by the server: each with counts per month and class
let reportFilter = '';     // A status name or 'attention' while only some students are listed
let reportRequest = 0;

function monthsUpTo(year) {
  const now = new Date();
  return year < now.getFullYear() ? 12 : now.getMonth() + 1;
}

function fullYearRange(year) {
  return { mode: 'months', year, months: Array.from({ length: 12 }, (_, i) => i + 1) };
}

function getReportRange() {
  if (!reportRange) reportRange = fullYearRange(new Date().getFullYear());
  return reportRange;
}

// ---------------- Counting ----------------

// Approved leave never lowers the percentage
function attendancePercentOf(present, absent) {
  return present + absent > 0 ? Number((present / (present + absent) * 100).toFixed(1)) : null;
}

function reportStatusOf(percent) {
  return percent === null ? 'No data' : REPORT_STATUSES.find(s => Math.round(percent) >= s.from).name;
}

// The course a class belongs to. Courses are viewed as a whole: junior (up to Class 10), +1 and +2, BS1 to BS5.
function courseOfClass(name) {
  const s = String(name || '').trim().toLowerCase();
  const words = { one: 1, two: 2, three: 3, four: 4, five: 5 };
  let m = s.match(/^bs\s*-?\s*(\d|one|two|three|four|five)\b/);
  if (m) return { key: 'bs', step: words[m[1]] || Number(m[1]) };
  m = s.match(/^(?:class\s*)?(?:plus\s*-?\s*(one|two|1|2)|\+\s*([12])|(1[12])(?:th)?|(xii?))\b/);
  if (m) return { key: 'plus', step: m[4] ? m[4].length - 1 : m[3] ? Number(m[3]) - 10 : words[m[1]] || Number(m[1] || m[2]) };
  m = s.match(/^(?:class|std|standard|grade)?\s*-?\s*(10|[1-9])(?:th)?(?:\s*-?\s*[a-z])?$/);
  const start = Number(appSettings && appSettings.juniorCourseStart) || 6;
  if (m && Number(m[1]) >= start) return { key: 'junior', step: Number(m[1]) };
  return null;
}

function inReportRange(count, range) {
  if (range.mode === 'months') {
    return Number(count.month.slice(0, 4)) === range.year && range.months.includes(Number(count.month.slice(5)));
  }
  if (range.mode === 'course') {
    const course = courseOfClass(count.class);
    return Boolean(course) && course.key === range.course;
  }
  return true;
}

function tallyCounts(counts) {
  const sum = { present: 0, absent: 0, leave: 0 };
  counts.forEach(c => { sum.present += c.present; sum.absent += c.absent; sum.leave += c.leave; });
  return { ...sum, sessions: sum.present + sum.absent + sum.leave, percent: attendancePercentOf(sum.present, sum.absent) };
}

function averagePercent(list) {
  const known = list.filter(p => p !== null);
  return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
}

// The bars of the chart: 12 months, or one for every class of the course, or one for every year
function reportGroups(range) {
  if (range.mode === 'months') {
    return REPORT_MONTHS.map((name, i) => ({
      label: name.slice(0, 1), short: name.slice(0, 3), title: name, month: i + 1, on: range.months.includes(i + 1),
      has: c => c.month === `${range.year}-${String(i + 1).padStart(2, '0')}`
    }));
  }
  const all = reportStudents.flatMap(st => st.counts).filter(c => inReportRange(c, range));
  if (range.mode === 'course') {
    const names = new Map();
    all.forEach(c => { const key = c.class.trim().toLowerCase(); if (!names.has(key)) names.set(key, c.class.trim()); });
    return [...names].sort((a, b) => courseOfClass(a[1]).step - courseOfClass(b[1]).step || a[1].localeCompare(b[1]))
      .map(([key, name]) => ({ label: name, short: name, title: name, on: true, has: c => c.class.trim().toLowerCase() === key }));
  }
  return [...new Set(all.map(c => c.month.slice(0, 4)))].sort()
    .map(year => ({ label: year, short: year, title: year, on: true, has: c => c.month.startsWith(year) }));
}

function needsAttention(row) {
  return (row.percent !== null && Math.round(row.percent) < 75) || (row.sessions > 0 && row.leave / row.sessions > 0.2);
}

function buildReport() {
  const range = getReportRange();
  const rows = reportStudents.map(st => {
    const total = tallyCounts(st.counts.filter(c => inReportRange(c, range)));
    return { ...st, ...total, status: reportStatusOf(total.percent) };
  });
  const groups = reportGroups(range).map(g => ({
    ...g,
    percent: averagePercent(reportStudents.map(st => tallyCounts(st.counts.filter(c => g.has(c) && (range.mode === 'months' || inReportRange(c, range)))).percent))
  }));
  return {
    range, rows, groups,
    average: averagePercent(rows.map(r => r.percent)),
    sessions: Math.max(0, ...rows.map(r => r.sessions)),
    attention: rows.filter(needsAttention).sort((a, b) => (a.percent ?? 101) - (b.percent ?? 101))
  };
}

function reportRangeLabel(range = getReportRange()) {
  if (range.mode === 'course') return 'Full course';
  if (range.mode === 'all') return 'All years';
  const { months, year } = range;
  if (months.length === 12) return `Year ${year}`;
  if (months.length === 1) return `${REPORT_MONTHS[months[0] - 1]} ${year}`;
  const names = months.map(m => REPORT_MONTHS[m - 1].slice(0, 3));
  if (months.length <= 3) return `${names.join(', ')} ${year}`;
  const inRow = months[months.length - 1] - months[0] === months.length - 1;
  return inRow ? `${names[0]} – ${names[names.length - 1]} ${year}` : `${months.length} months ${year}`;
}

// ---------------- Loading ----------------

// The empty card of the page, with its button inside
function reportNotice(title, text, button) {
  return pageEmpty('chart', title, text).replace(/<\/div>\s*$/, `${button}</div>`);
}

function renderReportPlaceholder() {
  const box = document.getElementById('report-placeholder');
  if (box) box.innerHTML = reportNotice('Choose a class', 'Pick a class to see the report.', `<button type="button" class="rep-show" onclick="openPickSheet('report-class', 'Select class')">Select class</button>`);
  _toggleReportControls(false);
}

function _toggleReportControls(show) {
  document.getElementById('report-placeholder')?.classList.toggle('hidden', show);
  document.getElementById('report-content')?.classList.toggle('hidden', !show);
  document.getElementById('report-summary')?.classList.toggle('hidden', !show);
  document.getElementById('report-period-btn')?.classList.toggle('hidden', !reportReadyToLoad);
}

async function handleReportClassChange() {
  const selectedClass = document.getElementById('report-class')?.value || '';
  reportReadyToLoad = true;
  reportFilter = '';
  // A course belongs to the class it was chosen for
  if (getReportRange().mode !== 'months') {
    const course = courseOfClass(selectedClass);
    reportRange = course ? { mode: 'course', course: course.key } : { mode: 'all' };
  }
  updateReportSubjectsDropdown(selectedClass);
  await loadReport();
}

async function handleReportSubjectChange() {
  reportReadyToLoad = true;
  await loadReport();
}

async function loadReport() {
  const repClass = document.getElementById('report-class')?.value;
  if (!reportReadyToLoad || !repClass) {
    renderReportPlaceholder();
    return;
  }
  document.getElementById('report-class').parentElement.dataset.prefix = /^\d/.test(repClass) ? tPhrase('Class') : '';
  const range = getReportRange();
  const request = ++reportRequest;
  const label = document.getElementById('report-period-label');
  if (label) label.textContent = reportRangeLabel(range);
  document.getElementById('view-report').setAttribute('aria-busy', 'true');
  try {
    const res = await API.getReportMonths(repClass, document.getElementById('report-subject')?.value || 'whole', range.mode === 'months' ? range.year : '');
    if (request !== reportRequest) return;
    reportStudents = res.data || [];
    // The bars grow once when new figures arrive
    const bars = document.getElementById('report-bars');
    bars.classList.add('grow');
    setTimeout(() => bars.classList.remove('grow'), 700);
    renderReport();
  } catch (error) {
    if (request !== reportRequest) return;
    reportStudents = [];
    document.getElementById('report-placeholder').innerHTML = reportNotice('Could not load the report', error.message,
      '<button type="button" class="rep-retry" onclick="loadReport()">Try again</button>');
    _toggleReportControls(false);
  } finally {
    if (request === reportRequest) document.getElementById('view-report').removeAttribute('aria-busy');
  }
}

// ---------------- Drawing ----------------

const percentText = percent => (percent === null ? '–' : `${Math.round(percent)}`);

function reportBars(groups, range) {
  return groups.map(g => {
    const height = g.percent === null ? 0 : Math.max(4, Math.round(g.percent * 0.62));
    const inside = `<em>${g.percent === null ? '' : percentText(g.percent)}</em><i style="height:${height || 3}px" class="${height ? '' : 'none'}"></i><small>${escapeHtml(g.label)}</small>`;
    const name = `${g.title}: ${g.percent === null ? 'no attendance' : `${percentText(g.percent)}%`}`;
    return range.mode === 'months'
      ? `<button type="button" class="${g.on ? 'on' : ''}" aria-pressed="${g.on}" aria-label="${escapeHtml(name)}" onclick="toggleReportMonth(${g.month})">${inside}</button>`
      : `<div class="on" title="${escapeHtml(name)}">${inside}</div>`;
  }).join('');
}

function reportRow(row) {
  const parts = [['p', row.present], ['a', row.absent], ['l', row.leave]].filter(([, n]) => n > 0);
  return `<button type="button" class="rep-row ${row.status.toLowerCase().replace(' ', '-')}" onclick="openReportStudent('${escapeQuotes(String(row.studentId))}')">
    ${personAvatar(row.name, row.photoUrl)}
    <span class="rep-mid"><b class="rep-name">${escapeHtml(row.name)}</b>
      <span class="rep-mix">${parts.map(([k, n]) => `<i class="${k}" style="flex:${n}"></i>`).join('')}</span>
      <span class="rep-nums"><span class="p">${row.present} <span>present</span></span><span class="a">${row.absent} <span>absent</span></span><span class="l">${row.leave} <span>leave</span></span></span></span>
    <span class="rep-end"><strong>${percentText(row.percent)}${row.percent === null ? '' : '%'}</strong><em>${row.sessions} <span>total</span></em></span>
  </button>`;
}

function renderReport() {
  const report = buildReport();
  const { range, rows, groups } = report;
  _toggleReportControls(true);
  document.getElementById('report-period-label').textContent = reportRangeLabel(range);
  document.getElementById('report-average').innerHTML = report.average === null ? '–' : `${percentText(report.average)}<sup>%</sup>`;
  document.getElementById('report-sessions').textContent = report.sessions;
  document.getElementById('report-bars').innerHTML = reportBars(groups, range);

  document.getElementById('report-groups').innerHTML = REPORT_STATUSES.map(s =>
    `<button type="button" class="${s.name.toLowerCase()}" aria-pressed="${reportFilter === s.name}" onclick="filterReport('${s.name}')"><b>${rows.filter(r => r.status === s.name).length}</b><span>${s.name}</span><small>${s.note}</small></button>`).join('');

  const attention = report.attention;
  const box = document.getElementById('report-attention');
  box.hidden = attention.length === 0;
  box.innerHTML = `<div class="pg-head"><h3>Needs attention</h3>${attention.length > 3 ? `<button type="button" class="pg-link" aria-pressed="${reportFilter === 'attention'}" onclick="filterReport('attention')"><span>See all</span> ${attention.length}</button>` : ''}</div>
    <div class="rep-low">${attention.slice(0, 10).map(r => `<button type="button" onclick="openReportStudent('${escapeQuotes(String(r.studentId))}')">${personAvatar(r.name, r.photoUrl)}<b class="rep-name">${escapeHtml(r.name)}</b>${
      r.percent !== null && Math.round(r.percent) < 75 ? `<strong>${percentText(r.percent)}%</strong>` : `<strong class="l">${r.leave} <span>leave</span></strong>`}</button>`).join('')}</div>`;

  const shown = !reportFilter ? rows : reportFilter === 'attention' ? attention : rows.filter(r => r.status === reportFilter);
  document.getElementById('report-list-title').textContent = !reportFilter ? 'All students' : reportFilter === 'attention' ? 'Needs attention' : reportFilter;
  document.getElementById('report-show-all').hidden = !reportFilter;
  document.getElementById('report-table-body').innerHTML = rows.length === 0
    ? '<p class="pg-none">No students in this class</p>'
    : report.sessions === 0
      ? '<p class="pg-none">No attendance was taken in this period</p>'
      : shown.map(reportRow).join('') || '<p class="pg-none">No students here</p>';
}

function filterReport(filter) {
  reportFilter = reportFilter === filter ? '' : filter;
  renderReport();
  if (reportFilter) document.getElementById('report-list-title').scrollIntoView({ block: 'start', behavior: 'smooth' });
}

// ---------------- Choosing months ----------------

async function setReportRange(range) {
  const old = getReportRange();
  reportRange = range;
  reportFilter = '';
  // Another month of a year that is already here needs no request
  if (range.mode === 'months' && old.mode === 'months' && range.year === old.year && reportStudents.length) renderReport();
  else await loadReport();
}

// A tap on a bar shows only that month; a second tap goes back to the whole year
function toggleReportMonth(month) {
  const { year, months } = getReportRange();
  setReportRange(months.length === 1 && months[0] === month ? fullYearRange(year) : { mode: 'months', year, months: [month] });
}

function openReportPeriodSheet() {
  const body = openHomeSheet(tPhrase('Choose months'));
  const now = new Date();
  const thisYear = now.getFullYear();
  const current = getReportRange();
  let { year, months } = current.mode === 'months' ? current : { year: thisYear, months: [] };
  const course = courseOfClass(document.getElementById('report-class')?.value);
  const quick = [
    ['This month', { mode: 'months', year: thisYear, months: [now.getMonth() + 1] }],
    ['This year', fullYearRange(thisYear)],
    ['Last year', fullYearRange(thisYear - 1)],
    course ? ['Full course', { mode: 'course', course: course.key }] : ['All years', { mode: 'all' }]
  ];
  const pick = range => { closeHomeSheet(); setReportRange(range); };

  const draw = () => {
    const last = monthsUpTo(year);
    const chosen = months.filter(m => m <= last);
    const full = months.length === 12;
    body.innerHTML = `
      <div class="home-cal-head"><h3>${escapeHtml(tPhrase('Choose months'))}</h3>
        <div class="rep-year"><button type="button" data-year="-1" aria-label="${year - 1}">${pageIcon('left')}</button><b>${year}</b><button type="button" data-year="1" aria-label="${year + 1}" ${year >= thisYear ? 'disabled' : ''}>${pageIcon('right')}</button></div></div>
      <div class="rep-quick">${quick.map(([label], i) => `<button type="button" data-quick="${i}">${escapeHtml(tPhrase(label))}</button>`).join('')}</div>
      <div class="rep-months">${REPORT_MONTHS.map((name, i) => `<button type="button" data-month="${i + 1}" aria-pressed="${chosen.includes(i + 1)}" ${i + 1 > last ? 'disabled' : ''}>${escapeHtml(tPhrase(name))}</button>`).join('')}</div>
      <button type="button" class="rep-show" data-show ${chosen.length ? '' : 'disabled'}>${escapeHtml(tPhrase(full ? 'Show the full year' : chosen.length === 1 ? 'Show 1 month' : chosen.length ? `Show ${chosen.length} months` : 'Choose a month'))}</button>`;
  };
  body.onclick = e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.quick) return pick(quick[btn.dataset.quick][1]);
    if ('show' in btn.dataset) {
      const last = monthsUpTo(year);
      return pick({ mode: 'months', year, months: months.length === 12 ? months : months.filter(m => m <= last) });
    }
    if (btn.dataset.year) year += Number(btn.dataset.year);
    if (btn.dataset.month) {
      const m = Number(btn.dataset.month);
      // From the whole year, the first tap picks just that month
      if (months.length === 12) months = [m];
      else months = months.includes(m) ? months.filter(x => x !== m) : [...months, m].sort((a, b) => a - b);
      if (months.length === 12) months = fullYearRange(year).months;
    }
    const focus = btn.dataset.month ? `[data-month="${btn.dataset.month}"]` : `[data-year="${btn.dataset.year}"]`;
    draw();
    body.querySelector(focus)?.focus({ preventScroll: true });
  };
  draw();
}

// ---------------- One student ----------------

function openReportStudent(studentId) {
  const report = buildReport();
  const row = report.rows.find(r => String(r.studentId) === String(studentId));
  if (!row) return;
  const say = text => escapeHtml(tPhrase(text));
  const heading = { months: `Month by month, ${report.range.year}`, course: 'Class by class', all: 'Year by year' }[report.range.mode];
  const cells = report.groups.map(g => {
    const { percent, sessions } = tallyCounts(row.counts.filter(g.has));
    const status = percent === null ? 'none' : reportStatusOf(percent).toLowerCase();
    const label = report.range.mode === 'months' ? tPhrase(g.short) : g.short;
    return `<div class="${status} ${g.on ? '' : 'off'}"><small>${escapeHtml(label)}</small><b>${percent === null ? (sessions ? say('Leave') : '–') : `${percentText(percent)}%`}</b></div>`;
  }).join('');
  const body = openHomeSheet(row.name);
  body.innerHTML = `
    <div class="rep-who">${personAvatar(row.name, row.photoUrl)}<div><h3>${escapeHtml(row.name)}</h3><small>${/^\d/.test(row.class) ? `${say('Class')} ` : ''}${escapeHtml(row.class)}, ${say(reportRangeLabel(report.range))}</small></div>
      <strong class="${row.status.toLowerCase().replace(' ', '-')}">${percentText(row.percent)}${row.percent === null ? '' : '%'}</strong></div>
    <div class="rep-boxes"><div><b>${row.sessions}</b>${say('total')}</div><div class="p"><b>${row.present}</b>${say('present')}</div><div class="a"><b>${row.absent}</b>${say('absent')}</div><div class="l"><b>${row.leave}</b>${say('leave')}</div></div>
    <h4>${say(heading)}</h4><div class="rep-cells">${cells}</div>
    <div id="report-absences"></div>
    <div class="rep-acts"><button type="button" class="rep-show" data-logs>${say('See every session')}</button><button type="button" class="rep-profile" data-profile>${say('Profile')}</button></div>`;
  body.querySelector('[data-logs]').onclick = () => { closeHomeSheet(); openStudentLogModal(row.studentId, row.name, row.roll ?? ''); };
  body.querySelector('[data-profile]').onclick = () => { closeHomeSheet(); openStudentDetailsModal(String(row.studentId)); };
  if (row.absent) showReportAbsences(row, report.range, body.querySelector('#report-absences'));
}

async function showReportAbsences(row, range, box) {
  try {
    const { logs = [] } = await API.getStudentLogs(row.studentId);
    const subject = document.getElementById('report-subject')?.value || 'whole';
    const days = [...new Set(logs.filter(l => l.status === 'A' &&
      (subject === 'whole' || String(l.subject).trim().toLowerCase() === subject.trim().toLowerCase()) &&
      (range.mode !== 'months' || inReportRange({ month: l.date.slice(0, 7) }, range))).map(l => l.date))].slice(0, 6);
    if (!days.length) return;
    const [thisYear] = formatLocalDate().split('-');
    box.innerHTML = `<h4>${escapeHtml(tPhrase('Last absences'))}</h4><div class="rep-days">${days.map(d => {
      const [y, m, day] = d.split('-').map(Number);
      const week = HOME_DAYS[new Date(y, m - 1, day).getDay()].slice(0, 3);
      return `<span>${escapeHtml(`${tPhrase(week)} ${day} ${tPhrase(REPORT_MONTHS[m - 1].slice(0, 3))}${String(y) === thisYear ? '' : ` ${y}`}`)}</span>`;
    }).join('')}</div>`;
  } catch (_) { /* The sheet stays useful without the dates */ }
}

// ---------------- Print ----------------

async function printReport() {
  const report = buildReport();
  if (!report.rows.length || !report.sessions) {
    showToast('There is no attendance to print for this period.', true);
    return;
  }
  // One extra column for every chosen month, class or year, as long as they fit on the paper
  const columns = report.groups.filter(g => g.on && g.percent !== null);
  await generateAndPrintAttendanceSheet({
    classVal: document.getElementById('report-class').value,
    subjectVal: document.getElementById('report-subject').value,
    report: {
      period: reportRangeLabel(report.range),
      summary: { classAverage: report.average === null ? null : report.average.toFixed(1), totalSessions: report.sessions },
      columns: columns.length > 1 && columns.length <= 6 ? columns.map(g => g.short) : [],
      data: report.rows.map(r => ({ ...r, parts: columns.map(g => tallyCounts(r.counts.filter(g.has)).percent) }))
    }
  });
}

// ---------------- Course setting (Admin panel) ----------------

function showCourseSetting() {
  const select = document.getElementById('admin-junior-course-start');
  if (select) select.value = String((appSettings && appSettings.juniorCourseStart) || 6);
}

async function handleAdminCourseStart(value) {
  try {
    const res = await API.updateAdminSettings({ juniorCourseStart: Number(value) });
    appSettings.juniorCourseStart = res.data.juniorCourseStart;
    showToast('Course saved');
  } catch (error) {
    showToast('Failed: ' + error.message, true);
  }
  showCourseSetting();
}
