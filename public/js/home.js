// ================= HOME PAGE =================
// Greeting, the live/next class, the day's timeline, campus counts and the date picker sheet.
// Uses the globals of app.js (currentUser, classesList, subjectsList, appSettings, API ...).

const HOME_TEXT = {
  en: {
    salam: 'Assalamu Alaikum', backToday: 'Back to Today',
    present: 'present',
    todayAttendance: "Today's attendance", all: 'All', pendingBadge: 'Pending', upNext: 'Up next', doneShort: 'Done', emptyGroup: 'Nothing here',
    mark: 'Mark attendance', markPending: 'Mark next pending',
    pending: 'classes pending', onePending: 'class pending', allMarked: 'All classes marked',
    classes: 'classes', oneClass: 'class', marked: 'marked', markedBadge: 'Marked', now: 'Now', markShort: 'Mark',
    todays: "Today's classes", daysClasses: 'Classes', viewAll: 'View all', showLess: 'Show less',
    noClasses: 'No classes scheduled', noClassesSub: 'There is nothing on your timetable for this day.',
    goAttendance: 'Go to Attendance', loading: 'Loading classes…', failed: 'Could not load the timetable.', retry: 'Try again',
    tileStudents: 'Students', tileTeachers: 'Teachers', tileClasses: 'Classes', tileSubjects: 'Subjects',
    workspace: 'Personal Workspace', workspaceSub: 'Your private classes', klass: 'Class',
    today: 'Today', yesterday: 'Yesterday', lastWeek: 'Last week', swipe: '← swipe to change month →', show: 'Show',
    monthYear: 'Month & year', year: 'YEAR', month: 'MONTH', done: 'Done',
    earlyText: 'This class has not started yet. Mark attendance now?', markNow: 'Mark now', notNow: 'Not now'
  },
  ml: {
    salam: 'അസ്സലാമു അലൈക്കും', backToday: 'ഇന്നിലേക്ക്',
    present: 'ഹാജർ',
    todayAttendance: 'ഇന്നത്തെ ഹാജർ', all: 'എല്ലാം', pendingBadge: 'ബാക്കി', upNext: 'അടുത്തത്', doneShort: 'കഴിഞ്ഞു', emptyGroup: 'ഇവിടെ ഒന്നുമില്ല',
    mark: 'ഹാജർ എടുക്കുക', markPending: 'ബാക്കിയുള്ളത് എടുക്കുക',
    pending: 'ക്ലാസുകൾ ബാക്കി', onePending: 'ക്ലാസ് ബാക്കി', allMarked: 'എല്ലാ ക്ലാസും എടുത്തു',
    classes: 'ക്ലാസുകൾ', oneClass: 'ക്ലാസ്', marked: 'എടുത്തു', markedBadge: 'എടുത്തു', now: 'ഇപ്പോൾ', markShort: 'എടുക്കുക',
    todays: 'ഇന്നത്തെ ക്ലാസുകൾ', daysClasses: 'ക്ലാസുകൾ', viewAll: 'എല്ലാം കാണുക', showLess: 'ചുരുക്കുക',
    noClasses: 'ക്ലാസുകളില്ല', noClassesSub: 'ഈ ദിവസം നിങ്ങളുടെ ടൈംടേബിളിൽ ക്ലാസില്ല.',
    goAttendance: 'ഹാജർ പേജിലേക്ക്', loading: 'ക്ലാസുകൾ എടുക്കുന്നു…', failed: 'ടൈംടേബിൾ ലഭിച്ചില്ല.', retry: 'വീണ്ടും ശ്രമിക്കുക',
    tileStudents: 'കുട്ടികൾ', tileTeachers: 'അധ്യാപകർ', tileClasses: 'ക്ലാസുകൾ', tileSubjects: 'വിഷയങ്ങൾ',
    workspace: 'പേഴ്സണൽ വർക്ക്സ്പേസ്', workspaceSub: 'നിങ്ങളുടെ സ്വകാര്യ ക്ലാസുകൾ', klass: 'ക്ലാസ്',
    today: 'ഇന്ന്', yesterday: 'ഇന്നലെ', lastWeek: 'കഴിഞ്ഞ ആഴ്ച', swipe: '← മാസം മാറ്റാൻ സ്വൈപ്പ് ചെയ്യുക →', show: 'കാണിക്കുക:',
    monthYear: 'മാസവും വർഷവും', year: 'വർഷം', month: 'മാസം', done: 'ശരി',
    earlyText: 'ഈ ക്ലാസ് തുടങ്ങിയിട്ടില്ല. ഇപ്പോൾ ഹാജർ എടുക്കണോ?', markNow: 'ഇപ്പോൾ എടുക്കുക', notNow: 'പിന്നീട്'
  }
};

const HOME_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const homeState = {
  date: '',          // the date the slots below belong to
  slots: null,       // null while loading
  students: null,
  teacherCount: null,
  error: false,
  filter: 'all',     // all | pending | marked
  expanded: false
};
let homeRequest = null;
let homeRequestAgain = false;
let homeToday = '';

function homeLang() {
  return (typeof getAppLanguage === 'function' ? getAppLanguage() : 'en') === 'ml' ? 'ml' : 'en';
}
function ht(key) { return HOME_TEXT[homeLang()][key]; }
function homeLocale() { return homeLang() === 'ml' ? 'ml-IN' : 'en-GB'; }
function homeParseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function homeClassLabel(name) {
  const clean = String(name || '').trim();
  return /class|ക്ലാസ്/i.test(clean) ? clean : `${ht('klass')} ${clean}`;
}
function homeClock(min) {
  return min === null ? '—' : `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}
function homeDuration(min) {
  if (homeLang() === 'ml') return min < 60 ? `${min} മിനിറ്റ്` : `${Math.floor(min / 60)} മ. ${min % 60} മി.`;
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m`;
}

// ---------------- Data ----------------

async function homeFetch() {
  const date = getActiveAppDateStr();
  const email = String(currentUser.email || '').trim().toLowerCase();
  const day = HOME_DAYS[homeParseDate(date).getDay()].toLowerCase();

  const [tt, att, students, teachers] = await Promise.allSettled([
    API.getTimetable('', '', email),
    API.getAttendance(date),
    API.getStudents('all'),
    (cachedTeachersList || []).length ? Promise.resolve({ data: cachedTeachersList }) : API.getTeachers()
  ]);

  if (students.status === 'fulfilled' && Array.isArray(students.value && students.value.data)) {
    homeState.students = students.value.data.filter(s => !s.isPrivate);
  }
  if (teachers.status === 'fulfilled' && Array.isArray(teachers.value && teachers.value.data)) {
    homeState.teacherCount = teachers.value.data.length;
  }

  homeState.date = date;
  homeState.error = tt.status !== 'fulfilled' || att.status !== 'fulfilled';
  if (homeState.error) {
    homeState.slots = [];
    return;
  }

  const records = [].concat((att.value && att.value.data) || []);
  homeState.slots = ((tt.value && tt.value.data) || [])
    .filter(s => String(s.teacherEmail || '').trim().toLowerCase() === email)
    .filter(s => {
      const days = [s.day, ...String(s.day || '').split(','), ...(s.days || [])]
        .map(x => String(x || '').trim().toLowerCase());
      return days.includes(day) || days.includes('all days');
    })
    .map(s => {
      const range = _parseSlotTimeRange(s.timeSlot || s.time) || {};
      const subject = String(s.subject || '').trim().toLowerCase();
      return {
        class: s.class || '',
        subject: s.subject || '',
        startMin: range.startMin ?? null,
        endMin: range.endMin ?? null,
        record: records.find(r => isClassEqual(r.class, s.class) &&
          (String(r.subject || '').trim().toLowerCase() === subject || r.subject === 'all')) || null
      };
    })
    .sort((a, b) => (a.startMin ?? 9999) - (b.startMin ?? 9999));
}

// Several parts of the app ask for a refresh at the same time; run one request and repeat it once if needed
function loadHomeDashboard() {
  updateWelcomeGreeting();
  renderHome();
  if (!currentUser || currentUser.role === 'student') return Promise.resolve();
  if (homeRequest) {
    homeRequestAgain = true;
    return homeRequest;
  }
  homeRequest = (async () => {
    do {
      homeRequestAgain = false;
      await homeFetch();
    } while (homeRequestAgain && currentUser);
    renderHome();
  })().catch(err => console.error('[Home]', err)).finally(() => { homeRequest = null; });
  return homeRequest;
}

// Called across the app after attendance, profile or language changes
function updateProfileDashboardKPIs() {
  return loadHomeDashboard();
}

// ---------------- Rendering ----------------

// status: marked | now | missed | upcoming
function homeSlotsWithStatus() {
  const today = formatLocalDate(new Date());
  const now = new Date();
  const minute = now.getHours() * 60 + now.getMinutes();
  return (homeState.slots || []).map(slot => {
    let status = 'upcoming';
    const live = homeState.date === today && slot.startMin !== null && minute >= slot.startMin && minute < slot.endMin;
    if (slot.record) status = 'marked';
    else if (homeState.date < today) status = 'missed';
    else if (live) status = 'now';
    else if (homeState.date === today && slot.endMin !== null && minute >= slot.endMin) status = 'missed';
    const wait = homeState.date === today && status === 'upcoming' && slot.startMin !== null ? slot.startMin - minute : null;
    return { ...slot, status, live, wait };
  });
}

function updateWelcomeGreeting() {
  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  const year = (appSettings && (appSettings.currentAcademicYear || appSettings.academicYear)) ||
    `${new Date().getFullYear()}-${String(new Date().getFullYear() + 1).slice(2)}`;
  set('home-salam', `${ht('salam')} 👋`);
  set('welcome-user-name', (currentUser && currentUser.name) || 'Ustadh');
  set('dashboard-academic-year', year);
  set('dashboard-day-name', getActiveAppDateObj().toLocaleDateString(homeLocale(), { weekday: 'short', day: 'numeric', month: 'short' }));
  set('home-back-today', `↺ ${ht('backToday')}`);
  const back = document.getElementById('home-back-today');
  if (back) back.hidden = isActiveAppDateToday();
}

const HOME_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

function homeButton(label, action, index, secondary) {
  return `<button type="button" class="home-cta${secondary ? ' secondary' : ''}" data-home="${action}" data-index="${index ?? ''}">${escapeHtml(label)} ${HOME_ARROW}</button>`;
}

// The class the page points at: the live one, else the next to start, else the first left unmarked
function homeFocus(slots) {
  return slots.find(s => s.status === 'now') || slots.find(s => s.status === 'upcoming' && s.wait !== null) ||
    slots.find(s => s.status !== 'marked');
}

function homeHeroHtml(slots) {
  const marked = slots.filter(s => s.status === 'marked').length;
  const pending = slots.length - marked;
  const isToday = homeState.date === formatLocalDate(new Date());
  const tag = isToday ? ht('todayAttendance')
    : homeParseDate(homeState.date).toLocaleDateString(homeLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
  const title = pending ? `${pending} ${ht(pending === 1 ? 'onePending' : 'pending')}` : ht('allMarked');
  const next = slots.find(s => s.status === 'now') || slots.find(s => s.status === 'missed') || homeFocus(slots);
  return `<div class="home-sum"><div><span class="home-tag">${escapeHtml(tag)}</span>
      <h3>${escapeHtml(title)}</h3><p>${escapeHtml(`${slots.length} ${ht(slots.length === 1 ? 'oneClass' : 'classes')} · ${marked} ${ht('marked')}`)}</p></div>
      <button type="button" class="home-ring" data-home="marked-list" style="--p:${Math.round(marked / slots.length * 100)}%">
        <span><b>${marked}/${slots.length}</b><small>${escapeHtml(ht('marked'))}</small></span></button></div>
    ${next ? homeButton(ht('markPending'), next.status === 'upcoming' ? 'early' : 'open', slots.indexOf(next)) : ''}`;
}

const HOME_CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

function homeRowHtml(slot, index, isFocus) {
  const done = slot.status === 'marked';
  const sum = done && slot.record.summary;
  const note = sum && sum.total && homeState.date < formatLocalDate(new Date()) ? ` · ${sum.present}/${sum.total} ${ht('present')}` : '';
  const time = slot.startMin === null ? '—' : `${homeClock(slot.startMin)} – ${homeClock(slot.endMin)}`;
  let pill = ht(done ? 'markedBadge' : 'pendingBadge');
  if (slot.status === 'now') pill = `<u></u>${ht('now')}`;
  else if (slot.wait !== null) pill = `${isFocus ? `<u></u>${ht('upNext')} · ` : ''}${homeDuration(slot.wait)}`;
  const button = `<button type="button" class="home-mark">${done ? '✓ ' : ''}${escapeHtml(ht(done ? 'doneShort' : isFocus ? 'mark' : 'markShort'))}${isFocus ? ` ${HOME_ARROW}` : ''}</button>`;
  return `<div class="home-row ${slot.status}${isFocus ? ' focus' : ''}"><i class="home-dot"></i>
    <div class="home-box" data-home="${slot.status === 'upcoming' ? 'early' : 'open'}" data-index="${index}">
      <div class="home-when"><time>${HOME_CLOCK}${time}</time><span class="home-pill">${pill}</span></div>
      <div class="home-line"><span class="home-letter" aria-hidden="true">${escapeHtml([...String(slot.subject).trim()][0] || '')}</span>
        <span class="home-what"><b>${escapeHtml(slot.subject)}</b><small>${escapeHtml(homeClassLabel(slot.class) + note)}</small></span>${isFocus ? '' : button}</div>
      ${isFocus ? button : ''}</div></div>`;
}

function homeListHtml(slots) {
  const today = formatLocalDate(new Date());
  const groups = { all: slots, pending: slots.filter(s => s.status !== 'marked'), marked: slots.filter(s => s.status === 'marked') };
  const focus = homeState.date === today ? homeFocus(slots) : null;
  let shown = groups[homeState.filter];
  let toggle = '';

  if (homeState.date < today) {
    // Past days show everything, with the classes still to be marked first
    shown = [...shown].sort((a, b) => (a.status === 'marked') - (b.status === 'marked'));
  } else if (shown.length > 3) {
    if (!homeState.expanded) {
      const start = Math.min(Math.max(shown.indexOf(focus), 0), shown.length - 3);
      shown = shown.slice(start, start + 3);
    }
    toggle = `<button type="button" class="home-toggle" data-home="toggle">${escapeHtml(ht(homeState.expanded ? 'showLess' : 'viewAll'))}</button>`;
  }

  const title = homeState.date === today ? ht('todays')
    : `${homeParseDate(homeState.date).toLocaleDateString(homeLocale(), { weekday: 'long' })} · ${ht('daysClasses')}`;
  const tabs = [['all', 'all'], ['pending', 'pendingBadge'], ['marked', 'markedBadge']].map(([key, label]) =>
    `<button type="button" data-home="filter" data-filter="${key}" aria-pressed="${homeState.filter === key}">${escapeHtml(ht(label))} · ${groups[key].length}</button>`).join('');
  return `<div class="home-list-head"><h4>${escapeHtml(title)}</h4>${toggle}</div>
    <div class="home-tabs">${tabs}</div>
    ${shown.map(s => homeRowHtml(s, slots.indexOf(s), s === focus)).join('') || `<p class="home-empty">${escapeHtml(ht('emptyGroup'))}</p>`}`;
}

function renderHome() {
  const hero = document.getElementById('home-hero');
  const list = document.getElementById('home-list');
  if (!hero || !list) return;

  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };
  set('dash-stat-students', homeState.students ? homeState.students.length : '–');
  set('dash-stat-teachers', homeState.teacherCount ?? '–');
  set('dash-stat-classes', (classesList || []).filter(c => !c.isPrivate).length);
  set('dash-stat-subjects', (subjectsList || []).filter(s => !s.isPrivate).length);
  ['Students', 'Teachers', 'Classes', 'Subjects'].forEach(k => set(`home-label-${k.toLowerCase()}`, ht(`tile${k}`)));
  set('home-workspace-title', ht('workspace'));
  set('home-workspace-sub', ht('workspaceSub'));
  const teachersTile = document.getElementById('dash-stat-card-teachers');
  if (teachersTile) teachersTile.style.display = canViewTeachersTab() ? '' : 'none';

  const stale = homeState.date !== getActiveAppDateStr();
  list.hidden = true;
  if (!currentUser || stale || homeState.slots === null) {
    hero.innerHTML = `<p class="home-empty">${escapeHtml(ht('loading'))}</p>`;
    return;
  }
  if (homeState.error) {
    hero.innerHTML = `<p class="home-empty">${escapeHtml(ht('failed'))}</p>${homeButton(ht('retry'), 'retry', null, true)}`;
    return;
  }
  const slots = homeSlotsWithStatus();
  if (!slots.length) {
    hero.innerHTML = `<div class="home-sum"><div><h3>${escapeHtml(ht('noClasses'))}</h3><p>${escapeHtml(ht('noClassesSub'))}</p></div></div>
      ${homeButton(ht('goAttendance'), 'attendance', null, true)}`;
    return;
  }
  hero.innerHTML = homeHeroHtml(slots);
  list.innerHTML = homeListHtml(slots);
  list.hidden = false;
}

function homeClick(event) {
  const target = event.target.closest('[data-home]');
  if (!target) return;
  const action = target.dataset.home;
  const slot = target.dataset.index ? homeSlotsWithStatus()[Number(target.dataset.index)] : null;

  if (action === 'open' && slot) jumpToTakeAttendance(slot.class, slot.subject);
  else if (action === 'early' && slot) openHomeEarlySheet(slot);
  else if (action === 'toggle') { homeState.expanded = !homeState.expanded; renderHome(); }
  else if (action === 'filter') { homeState.filter = target.dataset.filter; homeState.expanded = false; renderHome(); }
  else if (action === 'marked-list') openTodayMarkedModal();
  else if (action === 'retry') { homeState.slots = null; loadHomeDashboard(); }
  else if (action === 'attendance') { syncAttendanceDateWithActiveDate(); selectTab('attendance'); }
}

// ---------------- Bottom sheets ----------------

function closeHomeSheet() {
  const sheet = document.getElementById('home-sheet');
  if (sheet) sheet.remove();
}

function openHomeSheet(label) {
  closeHomeSheet();
  const sheet = document.createElement('div');
  sheet.id = 'home-sheet';
  sheet.className = 'no-print';
  sheet.innerHTML = `<div class="home-sheet-panel" role="dialog" aria-modal="true" aria-label="${escapeHtml(label)}" tabindex="-1"><div class="home-grab"></div><div class="home-sheet-body"></div></div>`;
  sheet.addEventListener('click', e => { if (e.target === sheet) closeHomeSheet(); });
  document.body.appendChild(sheet);
  sheet.firstElementChild.focus();
  return sheet.querySelector('.home-sheet-body');
}

function openHomeEarlySheet(slot) {
  const body = openHomeSheet(slot.subject);
  const when = slot.startMin === null ? '' : `${homeClock(slot.startMin)} – ${homeClock(slot.endMin)}${slot.wait !== null ? ` · ${homeDuration(slot.wait)}` : ''}`;
  body.innerHTML = `<h3>${escapeHtml(slot.subject)} · ${escapeHtml(homeClassLabel(slot.class))}</h3>
    <p>${escapeHtml(when)}<br>${escapeHtml(ht('earlyText'))}</p>
    <button type="button" class="home-cta" data-go>${escapeHtml(ht('markNow'))}</button>
    <button type="button" class="home-cta secondary" data-close>${escapeHtml(ht('notNow'))}</button>`;
  body.querySelector('[data-go]').onclick = () => { closeHomeSheet(); jumpToTakeAttendance(slot.class, slot.subject); };
  body.querySelector('[data-close]').onclick = closeHomeSheet;
}

// The calendar that replaces the phone's own date picker
function openAppDatePickerModal() {
  openDateSheet(getActiveAppDateStr(), date => {
    homeState.expanded = false;
    setActiveAppDate(date);
  });
}

function openDateSheet(current, onPick) {
  const body = openHomeSheet(ht('monthYear'));
  let selected = current;
  const start = homeParseDate(selected);
  let year = start.getFullYear();
  let month = start.getMonth();
  let choosingMonth = false;
  let touchX = null;

  const monthName = (m, style) => new Date(2000, m, 1).toLocaleDateString(homeLocale(), { month: style });
  const shift = step => {
    const d = new Date(year, month + step, 1);
    year = d.getFullYear();
    month = d.getMonth();
    draw();
  };
  const apply = date => { closeHomeSheet(); onPick(date); };
  const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return formatLocalDate(d); };

  function draw() {
    if (choosingMonth) {
      const thisYear = new Date().getFullYear();
      const years = [...new Set([thisYear - 3, thisYear - 2, thisYear - 1, thisYear, thisYear + 1, year])].sort();
      body.innerHTML = `<div class="home-cal-head"><button type="button" data-cal="back">‹</button><h3>${escapeHtml(ht('monthYear'))}</h3><button type="button" data-cal="close">✕</button></div>
        <div class="home-label">${escapeHtml(ht('year'))}</div>
        <div class="home-picks">${years.map(y => `<button type="button" class="${y === year ? 'on' : ''}" data-year="${y}">${y}</button>`).join('')}</div>
        <div class="home-label">${escapeHtml(ht('month'))}</div>
        <div class="home-picks">${Array.from({ length: 12 }, (_, m) => `<button type="button" class="${m === month ? 'on' : ''}" data-month="${m}">${escapeHtml(monthName(m, 'short'))}</button>`).join('')}</div>
        <button type="button" class="home-cta" data-cal="back">${escapeHtml(ht('done'))}</button>`;
      return;
    }
    const first = new Date(year, month, 1).getDay();
    const cells = Math.ceil((first + new Date(year, month + 1, 0).getDate()) / 7) * 7;
    const today = formatLocalDate(new Date());
    let grid = Array.from({ length: 7 }, (_, i) =>
      `<small>${escapeHtml(new Date(2023, 0, 1 + i).toLocaleDateString(homeLocale(), { weekday: 'narrow' }))}</small>`).join('');
    for (let i = 0; i < cells; i++) {
      const d = new Date(year, month, 1 - first + i);
      const str = formatLocalDate(d);
      const cls = [d.getMonth() !== month ? 'dim' : (d.getDay() === 0 ? 'sun' : ''), str === today ? 'today' : '', str === selected ? 'sel' : ''].join(' ');
      grid += `<button type="button" class="${cls}" data-date="${str}" aria-pressed="${str === selected}">${d.getDate()}</button>`;
    }
    body.innerHTML = `<div class="home-cal-head"><button type="button" data-cal="prev" aria-label="Previous month">‹</button>
        <button type="button" class="home-cal-title" data-cal="months">${escapeHtml(monthName(month, 'long'))} <em>${year} ▾</em></button>
        <button type="button" data-cal="next" aria-label="Next month">›</button></div>
      <div class="home-chips"><button type="button" data-go="${today}">${escapeHtml(ht('today'))}</button><button type="button" data-go="${daysAgo(1)}">${escapeHtml(ht('yesterday'))}</button><button type="button" data-go="${daysAgo(7)}">${escapeHtml(ht('lastWeek'))}</button></div>
      <div class="home-cal">${grid}</div>
      <div class="home-hint">${escapeHtml(ht('swipe'))}</div>
      <button type="button" class="home-cta" data-cal="apply">${escapeHtml(ht('show'))} ${escapeHtml(homeParseDate(selected).toLocaleDateString(homeLocale(), { weekday: 'short', day: 'numeric', month: 'long' }))}</button>`;
  }

  body.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b) return;
    const { cal, date, go, year: y, month: m } = b.dataset;
    if (go) return apply(go);
    if (cal === 'apply') return apply(selected);
    if (cal === 'close') return closeHomeSheet();
    if (cal === 'prev') return shift(-1);
    if (cal === 'next') return shift(1);
    if (cal === 'months') choosingMonth = true;
    if (cal === 'back') choosingMonth = false;
    if (y) year = Number(y);
    if (m !== undefined) { month = Number(m); choosingMonth = false; }
    if (date) {
      selected = date;
      const d = homeParseDate(date);
      year = d.getFullYear();
      month = d.getMonth();
    }
    draw();
  });
  body.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
  body.addEventListener('touchend', e => {
    if (touchX === null || choosingMonth) return;
    const moved = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(moved) > 50) shift(moved < 0 ? 1 : -1);
  }, { passive: true });
  draw();
}

// ---------------- Keeping the page current ----------------

function homeIsVisible() {
  const view = document.getElementById('view-home');
  return Boolean(view && !view.classList.contains('hidden') && !document.hidden);
}

// Countdowns move every half minute; a page left open over midnight moves to the new day
setInterval(() => {
  const today = formatLocalDate(new Date());
  const rolledOver = homeToday && homeToday !== today && getActiveAppDateStr() === homeToday;
  homeToday = today;
  if (rolledOver) activeAppDateStr = today;
  if (!currentUser || !homeIsVisible()) return;
  if (rolledOver) loadHomeDashboard();
  else renderHome();
}, 30000);

document.addEventListener('visibilitychange', () => {
  if (homeIsVisible() && currentUser) loadHomeDashboard();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeHomeSheet(); });
document.getElementById('view-home').addEventListener('click', homeClick);
homeToday = formatLocalDate(new Date());
