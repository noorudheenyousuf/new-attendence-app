// ================= STUDENT APP: HOME, MY ATTENDANCE, MY SUBJECTS, PROFILE =================
// Sign-in, registration and the notice window are in app.js.

const SP_TABS = ['home', 'attendance', 'classes', 'profile'];
const SP_STATUS = { P: 'Present', A: 'Absent', L: 'Leave' };
const SP_FEED_SIZE = 6;

let spFeed = null;          // { announcements, events } once loaded
let spFeedType = 'all';     // all | events | notices
let spFeedAll = false;
let spMonth = null;         // First day of the month in the calendar

const spEl = id => document.getElementById(id);
const spHas = value => value !== undefined && value !== null && String(value).trim() !== '';
const spNote = text => `<p class="sp-card sp-note">${escapeHtml(text)}</p>`;

function switchStudentPortalTab(tab) {
  const page = SP_TABS.includes(tab) ? tab : 'home';
  currentStudentPortalTab = page;
  SP_TABS.forEach(t => spEl(`sp-content-${t}`).classList.toggle('hidden', t !== page));
  spEl('sp-unregistered-banner').classList.toggle('hidden', page !== 'home' || spEl('sp-unregistered-banner').dataset.hasProgress !== 'true');
  ['home', 'profile'].forEach(t => {
    const button = spEl(`sp-bnav-${t}`);
    if ((page === 'profile') === (t === 'profile')) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  const main = document.querySelector('main');
  if (main) main.scrollTop = 0;

  if (page === 'home') loadStudentHome();
  if (page === 'attendance') loadStudentAttendancePage();
  if (page === 'classes') loadStudentSubjects();
  if (page === 'profile' && currentStudentData) renderStudentProfile(currentStudentData);
}

// The arrow on My Attendance and My Subjects
function studentBack() {
  if (!goBackOnePage()) switchStudentPortalTab('home');
}

// ---------------- Home ----------------

function renderStudentHero(student, user) {
  const hour = new Date().getHours();
  const name = (student && student.name) || (user && user.name) || 'Student';
  const photo = [student && student.photoUrl, user && user.avatarUrl].find(url => isCustomPhoto(url));
  const picture = spEl('sp-avatar');
  picture.onerror = () => { picture.onerror = null; picture.src = getInitialsAvatar(name, '12796f'); };
  picture.src = photo || getInitialsAvatar(name, '12796f');
  spEl('sp-greeting').textContent = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  spEl('sp-name').textContent = name;
  spEl('sp-chips').innerHTML = student ? [
    student.class,
    spHas(student.roll) && `Roll ${student.roll}`,
    spHas(student.studentId) && `ID ${student.studentId}`
  ].filter(Boolean).map(text => `<span>${escapeHtml(text)}</span>`).join('') : '';
}

async function loadStudentHome() {
  renderStudentFeed();
  const [dashboard, updates] = await Promise.allSettled([API.getStudentDashboard(), API.getStudentAnnouncements()]);
  if (dashboard.status === 'fulfilled' && dashboard.value && dashboard.value.success) {
    const stats = dashboard.value.stats || {};
    const percent = spHas(stats.percentage) ? stats.percentage : null;
    spEl('sp-home-ring').style.setProperty('--p', percent || 0);
    spEl('sp-home-att-pct').textContent = percent === null ? '–' : `${percent}%`;
    spEl('sp-home-att-sub').textContent = stats.totalSessions ? `${stats.present || 0} of ${stats.totalSessions} present` : 'No classes marked yet';
  }
  if (updates.status === 'fulfilled' && updates.value) {
    // The notice window in app.js finds its text in these two lists
    currentStudentAnnouncements = updates.value.announcements || [];
    currentStudentEvents = updates.value.events || [];
    spFeed = { announcements: currentStudentAnnouncements, events: currentStudentEvents };
  } else if (!spFeed) {
    spEl('sp-feed').innerHTML = spNote('Could not load. Check your internet and open this page again.');
    return;
  }
  renderStudentFeed();
}

// A picture that suits the event, found from the words in its name
const SP_ART = {
  exam: ['#0f5a55', '#1d8f7d', '<rect x="34" y="16" width="44" height="58" rx="7" fill="#fff"/><path d="M42 30h28M42 41h28M42 52h18" stroke="#9cc9bf" stroke-width="4" stroke-linecap="round"/><path d="M84 30l10 8-27 34-12 4 2-12z" fill="#f3c56b"/>'],
  book: ['#3d3a8c', '#6a63d6', '<path d="M20 62q20-9 40 3q20-12 40-3V30q-20-9-40 3q-20-12-40-3z" fill="#fff"/><path d="M60 33v32M28 39q12-3 24 2M28 49q12-3 24 2M68 41q12-5 24-2M68 51q12-5 24-2" stroke="#a9a6e6" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M36 72l48 12M84 72l-48 12" stroke="#f3c56b" stroke-width="5" stroke-linecap="round"/>'],
  mosque: ['#8a3f2c', '#e0913f', '<path fill="#fff" d="M34 90V61c0-15 20-22 26-36c6 14 26 21 26 36v29z"/><path fill="#ffe3bd" d="M18 90V38l5-14 5 14v52zM15 52h16v5H15zM92 90V38l5-14 5 14v52zM89 52h16v5H89z"/><path d="M55 90V74a5 7 0 0 1 10 0v16z" fill="#8a3f2c"/>'],
  cup: ['#1f5f8b', '#3f97cf', '<path d="M42 20h36v18a18 18 0 0 1-36 0z" fill="#f3c56b"/><path d="M42 25H31c0 12 5 18 13 19M78 25h11c0 12-5 18-13 19" stroke="#f3c56b" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M56 55h8v11h-8z" fill="#fff"/><rect x="44" y="66" width="32" height="9" rx="3" fill="#fff"/>'],
  meeting: ['#5b3f7a', '#8f69ba', '<circle cx="60" cy="33" r="11" fill="#fff"/><path d="M39 72c1-28 41-28 42 0z" fill="#fff"/><circle cx="33" cy="41" r="8" fill="#f3c56b"/><circle cx="87" cy="41" r="8" fill="#f3c56b"/><path d="M18 72c0-19 14-22 20-16-3 5-4 10-4 16zM102 72c0-19-14-22-20-16 3 5 4 10 4 16z" fill="#f3c56b"/>'],
  day: ['#12695f', '#2aa391', '<rect x="32" y="20" width="56" height="54" rx="9" fill="#fff"/><path d="M32 38V29a9 9 0 0 1 9-9h38a9 9 0 0 1 9 9v9z" fill="#f3c56b"/><path d="M45 14v12M75 14v12" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M48 56l9 9 16-17" stroke="#12796f" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  notice: ['#0b4a50', '#16807a', '<path d="M30 42l46-19v44L30 53z" fill="#fff"/><path d="M76 23v44" stroke="#f3c56b" stroke-width="7" stroke-linecap="round"/><path d="M39 56l5 18h10l-5-15z" fill="#f3c56b"/><path d="M88 35l8-5M90 45h10M88 55l8 5" stroke="#5fe0bd" stroke-width="4" stroke-linecap="round"/>'],
  important: ['#93352b', '#d8604f', '<path d="M60 16l36 60H24z" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/><path d="M60 37v20" stroke="#d8503f" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="68" r="4.5" fill="#d8503f"/>']
};
const SP_ART_WORDS = [
  ['exam', /exam|test|quiz|hall ticket|പരീക്ഷ/i],
  ['cup', /sport|game|match|fest|competition|prize|arts|കായിക|മത്സര|കലാ/i],
  ['meeting', /meet|parent|pta|യോഗം|മീറ്റിങ്/i],
  ['mosque', /ziyara|meelad|milad|mawlid|moulid|nabi|jumu?a|masjid|ramadan|ramzan|eid|dhikr|swalath|uroos|urs\b|സിയാറത്ത്|നബി|മൗലിദ്|പള്ളി|റമദാ|റമളാ|പെരുന്നാ|സ്വലാത്ത്/i],
  ['book', /class|dars|course|book|quran|study|lecture|reading|ക്ലാസ്|ദർസ്|ഖുർആൻ|പഠന/i]
];

function studentCardArt(text, fallback) {
  const found = SP_ART_WORDS.find(([, words]) => words.test(text));
  const [back, glow, shapes] = SP_ART[found ? found[0] : fallback];
  return `<div class="sp-ban" style="background:${back}"><svg viewBox="0 0 120 90" aria-hidden="true"><circle cx="96" cy="20" r="34" fill="${glow}" opacity=".55"/>${shapes}</svg>`;
}

function studentFeedCard({ id, type, title, sub, date, art, tag, hot }) {
  const day = date && !isNaN(date) ? `<span class="sp-date">${escapeHtml(date.toLocaleDateString(homeLocale(), { month: 'short' }))}<b>${date.getDate()}</b></span>` : '';
  return `<button type="button" class="sp-ev" onclick="openStudentNoticeModal('${escapeHtml(String(id))}', '${type}')">
    ${studentCardArt(title, art)}${day}</div>
    <span class="sp-tx"><b class="sp-raw">${escapeHtml(title)}</b><span class="sp-raw">${escapeHtml(sub)}</span>${tag ? `<em class="${hot ? 'hot' : ''}">${escapeHtml(tag)}</em>` : ''}</span></button>`;
}

function studentFeedItems() {
  const events = spFeed.events.map(ev => {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(ev.date || '') ? homeParseDate(ev.date) : null;
    const left = date ? daysUntil(ev.date) : null;
    return {
      id: ev._id, type: 'event', title: ev.name || '', date, art: 'day',
      sub: [ev.time, ev.location].filter(Boolean).join(', ') || (date ? date.toLocaleDateString(homeLocale(), { weekday: 'long' }) : ''),
      tag: left === null ? '' : left === 0 ? 'Today' : left === 1 ? 'Tomorrow' : `In ${left} days`, hot: left !== null && left < 2
    };
  });
  const notices = spFeed.announcements.map(n => {
    const important = n.priority === 'important';
    return {
      id: n._id, type: 'announcement', title: n.title || '', sub: n.description || '', date: new Date(n.publishedAt || n.createdAt),
      art: important ? 'important' : 'notice', tag: important ? 'Important' : 'Announcement', hot: important
    };
  });
  return spFeedType === 'events' ? events : spFeedType === 'notices' ? notices : [...events, ...notices];
}

function renderStudentFeed() {
  document.querySelectorAll('#sp-feed-tabs [data-feed]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.feed === spFeedType)));
  const box = spEl('sp-feed');
  if (!spFeed) { box.innerHTML = spNote('Loading…'); return; }
  const items = studentFeedItems();
  const shown = spFeedAll ? items : items.slice(0, SP_FEED_SIZE);
  box.innerHTML = items.length
    ? `<div class="sp-evs">${shown.map(studentFeedCard).join('')}</div>${items.length > shown.length ? '<button type="button" class="sp-btn sp-more" onclick="showAllStudentFeed()">Show more</button>' : ''}`
    : spNote('Nothing new right now');
}

function filterStudentFeed(type) {
  spFeedType = type;
  spFeedAll = false;
  renderStudentFeed();
}

function showAllStudentFeed() {
  spFeedAll = true;
  renderStudentFeed();
}

// ---------------- My Attendance ----------------

async function loadStudentAttendancePage() {
  const today = new Date();
  spMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  spEl('sp-subject-attendance-list').innerHTML = spNote('Loading…');
  const [attendance, subjects] = await Promise.allSettled([API.getStudentAttendance(), API.getStudentSubjects(), loadStudentMonth()]);

  if (attendance.status === 'fulfilled') {
    const stats = attendance.value.stats || {};
    spEl('sp-attendance-pct').textContent = spHas(stats.percentage) ? `${stats.percentage}%` : '–';
    spEl('sp-att-present').textContent = stats.present || 0;
    spEl('sp-att-absent').textContent = stats.absent || 0;
    spEl('sp-att-leave').textContent = stats.leave || 0;
  }
  if (subjects.status === 'fulfilled') renderSubjectAttendance(subjects.value.subjects || []);
  else spEl('sp-subject-attendance-list').innerHTML = spNote('Could not load. Check your internet and open this page again.');
}

function moveStudentMonth(by) {
  spMonth = new Date(spMonth.getFullYear(), spMonth.getMonth() + by, 1);
  loadStudentMonth();
}

async function loadStudentMonth() {
  const month = spMonth;
  renderStudentMonth({});
  try {
    const res = await API.getStudentAttendanceCalendar(month.getFullYear(), month.getMonth() + 1);
    if (month === spMonth) renderStudentMonth(res.days || {});
  } catch (error) {
    if (month === spMonth) showToast('Could not load this month', true);
  }
}

function renderStudentMonth(days) {
  const y = spMonth.getFullYear();
  const m = spMonth.getMonth();
  const now = new Date();
  const thisMonth = now.getFullYear() === y && now.getMonth() === m;
  spEl('sp-month-name').textContent = spMonth.toLocaleDateString(homeLocale(), { month: 'long', year: 'numeric' });
  spEl('sp-month-next').disabled = thisMonth;
  let html = Array.from({ length: 7 }, (_, i) => `<i>${escapeHtml(new Date(2023, 0, 1 + i).toLocaleDateString(homeLocale(), { weekday: 'narrow' }))}</i>`).join('');
  html += '<span class="gap"></span>'.repeat(spMonth.getDay());
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const status = days[d] && SP_STATUS[days[d].status] ? days[d].status : '';
    html += `<span class="${status}${thisMonth && d === now.getDate() ? ' now' : ''}"${status ? ` title="${SP_STATUS[status]}"` : ''}>${d}</span>`;
  }
  spEl('sp-month').innerHTML = html;
}

function renderSubjectAttendance(subjects) {
  spEl('sp-subject-attendance-list').innerHTML = subjects.length ? `<div class="sp-card sp-subs">${subjects.map(s => {
    const att = s.attendance || {};
    const percent = spHas(att.percentage) ? Number(att.percentage) : null;
    return `<div><p><b class="sp-raw">${escapeHtml(s.name || '')}</b><strong>${percent === null ? '–' : `${percent}%`}</strong></p>
      <span class="sp-bar"><i class="${percent !== null && percent < 75 ? 'low' : ''}" style="width:${percent || 0}%"></i></span>
      <small>${att.totalSessions ? `${att.present || 0} of ${att.totalSessions} present` : 'No classes marked yet'}</small></div>`;
  }).join('')}</div>` : spNote('No subjects in your class yet');
}

// ---------------- My Subjects ----------------

async function loadStudentSubjects() {
  const box = spEl('sp-subjects-list');
  if (!box.children.length) box.innerHTML = spNote('Loading…');
  try {
    const subjects = (await API.getStudentSubjects()).subjects || [];
    box.innerHTML = subjects.length ? subjects.map(s => `<div class="sp-card sp-row">
        <span class="sp-ic"><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="38" width="48" height="12" rx="3" fill="#12796f"/><rect x="12" y="25" width="42" height="12" rx="3" fill="#f3c56b"/><rect x="10" y="12" width="40" height="12" rx="3" fill="#5b55c9"/><path d="M16 12v12M20 25v12M16 38v12" stroke="#fff" stroke-width="3"/></svg></span>
        <span class="sp-grow"><b class="sp-raw">${escapeHtml(s.name || '')}</b><span class="sp-raw">${escapeHtml(s.teacher || '')}</span></span>
        ${s.subjectCode ? `<span class="sp-pill">${escapeHtml(s.subjectCode)}</span>` : ''}</div>`).join('') : spNote('No subjects in your class yet');
  } catch (error) {
    box.innerHTML = spNote('Could not load. Check your internet and open this page again.');
  }
}

// ---------------- Profile ----------------

function renderStudentProfile(student) {
  renderStudentIdCard(student);
  const p = student.personalDetails || {};
  const a = student.address || {};
  const f = student.familyDetails || {};
  const c = student.academicStatus || {};
  const joined = Number(c.yearJoined);
  const person = (name, phone, relation) => [relation ? `${name} (${relation})` : name, phone].filter(spHas).join('\n');
  const father = person(f.fatherName, f.fatherMobile);
  const mother = person(f.motherName, f.motherNumber);
  const guardian = f.guardian === 'Other' ? person(f.guardianName, f.guardianNumber, f.guardianRelation) : f.guardian;

  // [label, value, shown only when it is filled]
  const groups = [
    ['Student details', [
      ['Class', student.class], ['Roll number', student.roll], ['Student ID', student.studentId],
      ['Academic year', joined ? `${joined}–${joined + 1}` : ''],
      ['Admission number', c.admissionNo, true], ['Admission date', formatIdCardDate(c.admissionDate, ''), true],
      ['Stream', c.stream, true], ['Year of study', c.degreeYear, true], ['Rank', c.rank, true], ['Previous college', c.previousCollege, true]
    ]],
    ['', [
      ['Date of birth', formatIdCardDate(p.dob, '')], ['Phone', p.studentPhone],
      ['Email', p.studentEmail || (currentUser && currentUser.role === 'student' ? currentUser.email : '')],
      ['Blood group', p.bloodGroup], ['Gender', p.gender, true]
    ]],
    ['Address', [
      ['Place', a.place], ['Post office', a.fullAddress], ['District', a.district], ['State', a.state], ['PIN code', a.pinCode, true]
    ]],
    ['Family', [
      ['Father', father], ['Mother', mother], ['Guardian', guardian], ["Guardian's job", f.guardianOccupation]
    ]]
  ];
  spEl('sp-details').innerHTML = groups.map(([title, rows]) => `${title ? `<h2>${title}</h2>` : ''}<div class="sp-card sp-kv">${rows.filter(r => spHas(r[1]) || !r[2]).map(([label, value]) =>
    `<div><span>${escapeHtml(label)}</span>${spHas(value) ? `<b class="sp-raw">${escapeHtml(String(value))}</b>` : '<b class="nil">Not filled</b>'}</div>`).join('')}</div>`).join('');
}

async function confirmStudentLogout() {
  if (await showCustomConfirm({ title: 'Sign out?', badge: 'Profile', message: 'You can sign in again at any time.', confirmText: 'Sign Out', isDanger: true })) handleStudentLogout();
}
