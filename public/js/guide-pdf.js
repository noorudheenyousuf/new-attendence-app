/* ============================================================================
   REGISTERLY — COMPLETE A-TO-Z BILINGUAL PDF GUIDE GENERATOR (EN & ML)
   Fills the App Guide dialog and makes the A4 PDF with inline SVG icons, structured
   cards, tables, workflows, and crisp Noto Sans Malayalam / Inter typography.
   ============================================================================ */
(function () {
  let _isGeneratingGuidePdf = false;

  // ---------- 1. Dynamic CDN Loader (Lazy-loaded on first click with SHA-384 SRI) ----------
  function loadScriptOnce(urls, checkFn, integrity) {
    return new Promise((resolve, reject) => {
      if (checkFn()) return resolve();
      let idx = 0;
      function tryNext() {
        if (idx >= urls.length) {
          return reject(new Error('Failed to load PDF library from CDN'));
        }
        const src = urls[idx++];
        const s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.crossOrigin = 'anonymous';
        if (integrity) {
          s.integrity = integrity;
        }
        s.onload = () => (checkFn() ? resolve() : tryNext());
        s.onerror = () => tryNext();
        document.head.appendChild(s);
      }
      tryNext();
    });
  }

  async function ensurePdfLibraries() {
    await Promise.all([
      loadScriptOnce(
        [
          'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
          'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js'
        ],
        () => typeof window.html2canvas === 'function',
        'sha384-ZZ1pncU3bQe8y31yfZdMFdSpttDoPmOZg2wguVK9almUodir1PghgT0eY7Mrty8H'
      ),
      loadScriptOnce(
        [
          'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
          'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'
        ],
        () => !!(window.jspdf && window.jspdf.jsPDF),
        'sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk'
      )
    ]);
  }

  // ---------- 2. Crisp Inline SVG Icon Library (Explicit width/height) ----------
  function svg(paths, color = '#12796f', size = 18, strokeWidth = 2.1) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" style="display:block;flex-shrink:0;">${paths}</svg>`;
  }

  const ICONS = {
    book: (c, s) => svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>', c, s),
    home: (c, s) => svg('<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>', c, s),
    checkSquare: (c, s) => svg('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>', c, s),
    barChart: (c, s) => svg('<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>', c, s),
    user: (c, s) => svg('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', c, s),
    users: (c, s) => svg('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', c, s),
    layers: (c, s) => svg('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>', c, s),
    calendar: (c, s) => svg('<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>', c, s),
    bell: (c, s) => svg('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>', c, s),
    clock: (c, s) => svg('<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>', c, s),
    shield: (c, s) => svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', c, s),
    lock: (c, s) => svg('<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', c, s),
    message: (c, s) => svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', c, s),
    link: (c, s) => svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>', c, s),
    printer: (c, s) => svg('<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>', c, s),
    fileText: (c, s) => svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>', c, s),
    zap: (c, s) => svg('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>', c, s),
    award: (c, s) => svg('<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>', c, s),
    gradCap: (c, s) => svg('<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>', c, s),
    settings: (c, s) => svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>', c, s),
    camera: (c, s) => svg('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>', c, s),
    download: (c, s) => svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', c, s),
    globe: (c, s) => svg('<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>', c, s),
    star: (c, s) => svg('<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>', c, s),
    database: (c, s) => svg('<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>', c, s),
    sparkles: (c, s) => svg('<path d="M12 3l1.912 5.813a2 2 0 0 0 1.275 1.275L21 12l-5.813 1.912a2 2 0 0 0-1.275 1.275L12 21l-1.912-5.813a2 2 0 0 0-1.275-1.275L3 12l5.813-1.912a2 2 0 0 0 1.275-1.275L12 3z"/>', c, s),
    check: (c, s) => svg('<polyline points="20 6 9 17 4 12"/>', c, s, 2.8)
  };

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------- 3. Shared Layout Helpers for A4 Pages ----------
  function pageShell(pageNum, totalPages, chapterBadge, chapterTitle, bodyHtml, meta) {
    const isMl = meta.lang === 'ml';
    const pageLabel = isMl ? `പേജ് ${pageNum} / ${totalPages}` : `Page ${pageNum} of ${totalPages}`;
    return `
      <div class="gpdf-page">
        <div class="gpdf-topbar">
          <div class="gpdf-topbar-left">
            <div class="gpdf-brand-dot">${ICONS.book('#ffffff', 13)}</div>
            <div>
              <div class="gpdf-topbar-app">${esc(meta.appName)}</div>
              ${meta.schoolName ? `<div class="gpdf-topbar-school">${esc(meta.schoolName)}</div>` : ''}
            </div>
          </div>
          <div class="gpdf-chapter-pill">${esc(chapterBadge)}</div>
        </div>
        <div class="gpdf-page-body">
          <div class="gpdf-ch-header">
            <h2 class="gpdf-ch-title">${chapterTitle}</h2>
            <div class="gpdf-ch-line"></div>
          </div>
          ${bodyHtml}
        </div>
        <div class="gpdf-footer">
          <span>${esc(meta.appName)} • ${isMl ? 'സമ്പൂർണ്ണ ആപ്പ് ഗൈഡ് (A–Z)' : 'Complete A–Z User Manual & Feature Guide'}</span>
          <span class="gpdf-page-num">${pageLabel}</span>
        </div>
      </div>
    `;
  }

  function card(iconHtml, title, accentBg, accentBorder, titleColor, innerHtml) {
    return `
      <div class="gpdf-card" style="background:${accentBg};border-color:${accentBorder};">
        <div class="gpdf-card-head">
          <div class="gpdf-icon-box" style="background:${accentBorder};">${iconHtml}</div>
          <div class="gpdf-card-title" style="color:${titleColor};">${title}</div>
        </div>
        <div class="gpdf-card-content">${innerHtml}</div>
      </div>
    `;
  }

  function stepList(items, color = '#12796f') {
    return `<div class="gpdf-steps">${items
      .map(
        (text, i) => `
      <div class="gpdf-step">
        <span class="gpdf-step-num" style="background:${color};">${i + 1}</span>
        <div class="gpdf-step-txt">${text}</div>
      </div>`
      )
      .join('')}</div>`;
  }

  function bulletList(items, dotColor = '#0d9488') {
    return `<div class="gpdf-bullets">${items
      .map(
        (text) => `
      <div class="gpdf-bullet">
        <span class="gpdf-bullet-dot" style="background:${dotColor};"></span>
        <div class="gpdf-bullet-txt">${text}</div>
      </div>`
      )
      .join('')}</div>`;
  }

  function tipBox(title, body, variant = 'amber') {
    const styles =
      variant === 'emerald'
        ? { bg: '#ecfdf5', border: '#a7f3d0', title: '#065f46', icon: '#059669' }
        : variant === 'sky'
        ? { bg: '#f0f9ff', border: '#bae6fd', title: '#075985', icon: '#0284c7' }
        : { bg: '#fffbeb', border: '#fde68a', title: '#92400e', icon: '#d97706' };
    return `
      <div class="gpdf-tip" style="background:${styles.bg};border-color:${styles.border};">
        <div class="gpdf-tip-icon">${ICONS.star(styles.icon, 16)}</div>
        <div>
          <div class="gpdf-tip-title" style="color:${styles.title};">${title}</div>
          <div class="gpdf-tip-body">${body}</div>
        </div>
      </div>
    `;
  }

  // ---------- 4. The guide, written once: the App Guide dialog and the PDF both use it ----------
  // Every text is [English, Malayalam]. `steps` are numbered, `points` are not.
  const GUIDE = [
    { icon: 'zap', t: ['Start here', 'തുടക്കം'],
      steps: [
        ['Open the app and tap <b>Continue with Google</b>, or sign in with your email and password.', 'ആപ്പ് തുറന്ന് <b>ഗൂഗിൾ</b> ബട്ടൺ അമർത്തുക. ഇമെയിലും പാസ്‌വേഡും നൽകിയും കയറാം.'],
        ['Tap <b>Install</b> when the app offers it. The app then has its own icon on your phone or computer.', 'ആപ്പ് ചോദിക്കുമ്പോൾ <b>ഇൻസ്റ്റാൾ</b> അമർത്തുക. ഫോണിലും കമ്പ്യൂട്ടറിലും ആപ്പിന്റെ ഐക്കൺ വരും.'],
        ['Four buttons take you everywhere: <b>Home</b>, <b>Attendance</b>, <b>Report</b> and <b>Profile</b>. They are at the bottom on a phone and at the left on a computer.', 'നാല് ബട്ടണുകളുണ്ട്: <b>ഹോം</b>, <b>ഹാജർ</b>, <b>റിപ്പോർട്ട്</b>, <b>പ്രൊഫൈൽ</b>. മൊബൈലിൽ താഴെയും കമ്പ്യൂട്ടറിൽ ഇടതു വശത്തുമാണ്.']
      ] },
    { icon: 'home', t: ['Home page', 'ഹോം പേജ്'],
      points: [
        ['<b>Your classes today</b> are listed in order of time. The class going on now has a glowing green dot.', '<b>ഇന്നത്തെ നിങ്ങളുടെ ക്ലാസുകൾ</b> സമയക്രമത്തിൽ കാണാം. ഇപ്പോൾ നടക്കുന്ന ക്ലാസിന് പച്ച ലൈറ്റ് തെളിയും.'],
        ['The ring shows how many classes are marked. Tap a class to open its attendance at once.', 'എത്ര ക്ലാസിൽ ഹാജർ എടുത്തു എന്ന് വട്ടത്തിൽ കാണാം. ക്ലാസിൽ തൊട്ടാൽ നേരെ ഹാജർ പേജിലെത്തും.'],
        ['Tap the <b>date</b> to see another day, and the <b>year</b> to look at a past academic year.', '<b>തീയതിയിൽ</b> തൊട്ടാൽ മറ്റൊരു ദിവസവും, <b>വർഷത്തിൽ</b> തൊട്ടാൽ പഴയ അധ്യയന വർഷവും കാണാം.'],
        ['The cards open the pages for students, teachers, classes and subjects.', 'താഴെയുള്ള കാർഡുകളിൽ നിന്ന് വിദ്യാർത്ഥികൾ, അധ്യാപകർ, ക്ലാസുകൾ, വിഷയങ്ങൾ എന്നീ പേജുകൾ തുറക്കാം.']
      ] },
    { icon: 'layers', t: ['Add classes, subjects and students', 'ക്ലാസ്, വിഷയം, വിദ്യാർത്ഥികൾ ചേർക്കാൻ'],
      steps: [
        ['<b>Class:</b> open Classes, tap <b>Add class</b>, write the name and save. You can choose a class teacher too.', '<b>ക്ലാസ്:</b> ക്ലാസുകൾ തുറന്ന് <b>ക്ലാസ് ചേർക്കുക</b> അമർത്തുക. പേര് എഴുതി സേവ് ചെയ്യുക. ക്ലാസ് ടീച്ചറെയും തിരഞ്ഞെടുക്കാം.'],
        ['<b>Subject:</b> open Subjects, tap <b>Add subject</b>, then choose the teacher and the class.', '<b>വിഷയം:</b> വിഷയങ്ങൾ തുറന്ന് <b>വിഷയം ചേർക്കുക</b> അമർത്തുക. ടീച്ചറെയും ക്ലാസും തിരഞ്ഞെടുക്കുക.'],
        ['<b>Student:</b> open Students and tap <b>Add student</b>. Name, class and roll number are enough; the rest can wait.', '<b>വിദ്യാർത്ഥി:</b> വിദ്യാർത്ഥികൾ തുറന്ന് <b>ചേർക്കുക</b> അമർത്തുക. പേരും ക്ലാസും റോൾ നമ്പറും മതി; ബാക്കി പിന്നീട് ചേർക്കാം.']
      ],
      points: [
        ['Many students? <b>Save &amp; Add Next</b> keeps the form open and moves to the next roll number.', 'കുറേ പേരുണ്ടെങ്കിൽ <b>സേവ്, അടുത്തത്</b> അമർത്തുക. ഫോം അടയാതെ അടുത്ത റോൾ നമ്പറിലേക്ക് പോകും.'],
        ['On a computer the lists can be shown as <b>List</b> or <b>Large icons</b>. Classes and teachers can be dragged into another order by those who may edit.', 'കമ്പ്യൂട്ടറിൽ പട്ടിക <b>ലിസ്റ്റ്</b> ആയോ <b>വലിയ ഐക്കണുകൾ</b> ആയോ കാണാം. അനുമതിയുള്ളവർക്ക് ക്ലാസുകളുടെയും അധ്യാപകരുടെയും ക്രമം വലിച്ചു മാറ്റാം.']
      ] },
    { icon: 'calendar', t: ['Timetable', 'ടൈംടേബിൾ'],
      steps: [
        ['Open <b>Timetable</b> from Profile and tap <b>Add class</b>.', 'പ്രൊഫൈലിൽ <b>ടൈംടേബിൾ</b> തുറന്ന് <b>ക്ലാസ് ചേർക്കുക</b> അമർത്തുക.'],
        ['Choose class, subject, start and end time, and all the days of that class. Save.', 'ക്ലാസ്, വിഷയം, തുടങ്ങുന്ന സമയം, തീരുന്ന സമയം, ദിവസങ്ങൾ എന്നിവ നൽകി സേവ് ചെയ്യുക.']
      ],
      points: [
        ['Do it once. After that your classes come to the home page every day, and one tap opens the attendance.', 'ഒരു തവണ ചെയ്താൽ മതി. പിന്നെ എല്ലാ ദിവസവും ക്ലാസുകൾ ഹോമിൽ വരും. ഒന്ന് തൊട്ടാൽ ഹാജർ എടുക്കാം.'],
        ['The app warns you when two classes are at the same time, and can remind you in the morning and before a class.', 'ഒരേ സമയത്ത് രണ്ട് ക്ലാസ് വന്നാൽ ആപ്പ് പറയും. രാവിലെയും ക്ലാസിനു മുമ്പും ഓർമിപ്പിക്കും.']
      ] },
    { icon: 'checkSquare', t: ['Take attendance', 'ഹാജർ എടുക്കാൻ'],
      steps: [
        ['Tap a class on the home page, or open <b>Attendance</b> and choose class and subject.', 'ഹോമിൽ ക്ലാസിൽ തൊടുക. അല്ലെങ്കിൽ <b>ഹാജർ</b> തുറന്ന് ക്ലാസും വിഷയവും തിരഞ്ഞെടുക്കുക.'],
        ['Everyone starts as <b>P</b> (present). Tap <b>A</b> for those who are absent and <b>L</b> for those on leave.', 'ആദ്യം എല്ലാവരും <b>P</b> (ഹാജർ) ആയിരിക്കും. വരാത്തവർക്ക് <b>A</b>, ലീവ് ഉള്ളവർക്ക് <b>L</b> അമർത്തുക.'],
        ['The numbers at the top change as you tap. Then tap <b>Save Attendance</b>.', 'മുകളിലെ എണ്ണം അപ്പോൾ തന്നെ മാറും. ഇനി <b>ഹാജർ സേവ് ചെയ്യുക</b> അമർത്തുക.']
      ],
      points: [
        ['One switch marks <b>All present</b> or all absent.', 'ഒറ്റ ബട്ടണിൽ <b>എല്ലാവരും ഹാജർ</b> ആക്കാം, എല്ലാവരെയും ഹാജരില്ലാത്തവരും ആക്കാം.'],
        ['<b>Forgot a day?</b> Tap that day at the top, or open the calendar. Days with attendance have a dot.', '<b>ഒരു ദിവസം മറന്നോ?</b> മുകളിൽ ആ ദിവസത്തിൽ തൊടുക, അല്ലെങ്കിൽ കലണ്ടർ തുറക്കുക. ഹാജർ എടുത്ത ദിവസത്തിന് താഴെ പുള്ളിയുണ്ടാകും.'],
        ['A mistake? Change it and tap <b>Update Attendance</b>, or delete it with the red button.', 'തെറ്റിപ്പോയാൽ മാറ്റി <b>ഹാജർ പുതുക്കുക</b> അമർത്തുക. ചുവന്ന ബട്ടൺ അമർത്തി ഡിലീറ്റും ചെയ്യാം.']
      ] },
    { icon: 'user', t: ['Student profile', 'കുട്ടിയുടെ വിവരങ്ങൾ'],
      points: [
        ['Tap a student\'s photo in Attendance, or the student in the Students page. You see the attendance and all details.', 'ഹാജർ പേജിൽ കുട്ടിയുടെ ഫോട്ടോയിലോ, വിദ്യാർത്ഥികളുടെ പേജിൽ പേരിലോ തൊടുക. ഹാജറും മുഴുവൻ വിവരങ്ങളും കാണാം.'],
        ['<b>Call</b> or <b>WhatsApp</b> the parent from there.', 'അവിടെ നിന്ന് രക്ഷിതാവിനെ <b>വിളിക്കാം</b>, <b>WhatsApp</b> അയക്കാം.'],
        ['<b>Copy Form Link</b> gives a link with which the student completes the details.', '<b>ഫോം ലിങ്ക്</b> അയച്ചാൽ കുട്ടിക്ക് സ്വന്തം വിവരങ്ങൾ പൂർത്തിയാക്കാം.'],
        ['Write a <b>remark</b> about the student. Tap the photo to see it large or download it.', 'കുട്ടിയെക്കുറിച്ച് <b>കുറിപ്പ്</b> എഴുതാം. ഫോട്ടോയിൽ തൊട്ടാൽ വലുതായി കാണാം, ഡൗൺലോഡും ചെയ്യാം.']
      ] },
    { icon: 'barChart', t: ['Reports and printing', 'റിപ്പോർട്ടും പ്രിന്റും'],
      points: [
        ['Choose a class, and one subject or <b>All Subjects</b>. Every student is listed with sessions, present, absent, leave and percentage.', 'ക്ലാസും ഒരു വിഷയമോ <b>എല്ലാ വിഷയവും</b> എന്നതോ തിരഞ്ഞെടുക്കുക. ഓരോ കുട്ടിയുടെയും ആകെ ക്ലാസ്, ഹാജർ, ഹാജരില്ല, ലീവ്, ശതമാനം എന്നിവ കാണാം.'],
        ['Tap the period to choose one month, some months or the whole year. Courses of more than one year can be seen together.', 'മാസത്തിൽ തൊട്ട് ഒരു മാസമോ, പല മാസങ്ങളോ, മുഴുവൻ വർഷമോ തിരഞ്ഞെടുക്കാം. ഒന്നിലധികം വർഷമുള്ള കോഴ്സുകൾ ഒന്നിച്ചും കാണാം.'],
        ['<b>Leave does not lower the percentage.</b>', '<b>ലീവ് എടുത്താൽ ശതമാനം കുറയില്ല.</b>'],
        ['<b>Print Sheet</b> makes a paper or a PDF. In Profile, <b>Print Reports</b> gives student lists for print or Excel.', '<b>പ്രിന്റ്</b> അമർത്തി പേപ്പറോ PDF-ഓ എടുക്കാം. പ്രൊഫൈലിലെ <b>പ്രിന്റിൽ</b> നിന്ന് കുട്ടികളുടെ പട്ടിക പ്രിന്റായോ Excel ഫയലായോ കിട്ടും.']
      ] },
    { icon: 'link', t: ['New students fill in their own form', 'പുതിയ കുട്ടികൾ സ്വയം ഫോം പൂരിപ്പിക്കും'],
      steps: [
        ['Open <b>Outcomers</b>, tap <b>Links</b> and copy the third link. Send it to the students on WhatsApp.', '<b>പുതിയവർ</b> തുറന്ന് <b>ലിങ്കുകൾ</b> അമർത്തി മൂന്നാമത്തെ ലിങ്ക് കോപ്പി ചെയ്യുക. WhatsApp-ൽ കുട്ടികൾക്ക് അയക്കുക.'],
        ['They write their details and photo. No login is needed. The form comes to <b>Pending</b>.', 'അവർ വിവരങ്ങളും ഫോട്ടോയും നൽകും. ലോഗിൻ വേണ്ട. ഫോം <b>ബാക്കി</b> എന്നതിൽ വരും.'],
        ['Tap a name, check the details and <b>approve</b> with class and roll number. The student is now in the class.', 'പേരിൽ തൊട്ട് വിവരങ്ങൾ നോക്കി, ക്ലാസും റോൾ നമ്പറും ഉറപ്പാക്കി <b>അംഗീകരിക്കുക</b>. കുട്ടി ക്ലാസിൽ ചേർന്നു.']
      ],
      points: [
        ['If something is wrong, <b>reject</b> it and write the reason. It can be put back to pending later.', 'തെറ്റുണ്ടെങ്കിൽ കാരണം എഴുതി <b>നിരസിക്കാം</b>. പിന്നീട് തിരിച്ചെടുക്കാനും പറ്റും.']
      ] },
    { icon: 'gradCap', t: ['Student app', 'സ്റ്റുഡന്റ് ആപ്പ്'],
      points: [
        ['Send the second link in <b>Links</b>. After signing in, students see their own attendance, calendar, timetable, notices and ID card.', '<b>ലിങ്കുകളിലെ</b> രണ്ടാമത്തെ ലിങ്ക് അയക്കുക. സൈൻ ഇൻ ചെയ്താൽ കുട്ടിക്ക് സ്വന്തം ഹാജർ, കലണ്ടർ, ടൈംടേബിൾ, അറിയിപ്പുകൾ, ഐഡി കാർഡ് എന്നിവ കാണാം.'],
        ['A student who already has a login can be connected with the code in the student profile.', 'ലോഗിൻ ഉള്ള കുട്ടിയെ, കുട്ടിയുടെ പ്രൊഫൈലിലെ കോഡ് ഉപയോഗിച്ച് ബന്ധിപ്പിക്കാം.']
      ] },
    { icon: 'bell', t: ['Notices, events and messages', 'അറിയിപ്പുകളും മെസേജുകളും'],
      points: [
        ['The <b>bell</b> at the top opens announcements, events and messages.', 'മുകളിലെ <b>ബെൽ</b> അമർത്തിയാൽ അറിയിപ്പുകളും പരിപാടികളും മെസേജുകളും തുറക്കും.'],
        ['<b>Messages</b> are read by all teachers. You can change or delete your own.', '<b>മെസേജുകൾ</b> എല്ലാ അധ്യാപകർക്കും കാണാം. സ്വന്തം മെസേജ് തിരുത്താനും ഡിലീറ്റ് ചെയ്യാനും പറ്റും.']
      ] },
    { icon: 'clock', t: ['Profile and logs', 'പ്രൊഫൈലും ചരിത്രവും'],
      points: [
        ['<b>Profile Logs</b> shows how many classes you had this month, how many you marked, and the missed ones. Tap <b>Mark</b> to take a missed one now.', '<b>ഹാജർ ചരിത്രത്തിൽ</b> ഈ മാസം ആകെ എത്ര ക്ലാസ് ഉണ്ടായിരുന്നു, എത്ര എടുത്തു, ഏതൊക്കെ വിട്ടുപോയി എന്ന് കാണാം. വിട്ടുപോയത് അവിടെ നിന്നു തന്നെ എടുക്കാം.'],
        ['<b>Recent activity</b> shows who did what and when.', '<b>ചരിത്രത്തിൽ</b> ആര്, എപ്പോൾ, എന്തു ചെയ്തു എന്ന് കാണാം.'],
        ['Change your photo, name, password, notifications, <b>language</b> and <b>dark mode</b> here.', 'ഫോട്ടോ, പേര്, പാസ്‌വേഡ്, നോട്ടിഫിക്കേഷൻ, <b>ഭാഷ</b>, <b>ഡാർക്ക് മോഡ്</b> എന്നിവ ഇവിടെ മാറ്റാം.']
      ] },
    { icon: 'lock', t: ['Personal Workspace', 'എന്റെ സ്വകാര്യ ഇടം'],
      points: [
        ['A place only for you: your own classes, subjects, students, attendance and reports. Other teachers do not see it.', 'നിങ്ങൾക്ക് മാത്രമുള്ള ഇടം. സ്വന്തം ക്ലാസുകളും കുട്ടികളും ഹാജറും റിപ്പോർട്ടും ഇവിടെ സൂക്ഷിക്കാം. മറ്റ് അധ്യാപകർ കാണില്ല.'],
        ['Good for tuition and classes outside the institution.', 'ട്യൂഷനും പുറത്തുള്ള ക്ലാസുകൾക്കും ഉപകരിക്കും.']
      ] },
    { icon: 'shield', t: ['Admin panel', 'അഡ്മിൻ പാനൽ'],
      points: [
        ['<b>App &amp; Branding:</b> app name, school name and logo.', '<b>ആപ്പും ലോഗോയും:</b> ആപ്പിന്റെ പേര്, സ്ഥാപനത്തിന്റെ പേര്, ലോഗോ.'],
        ['<b>Permissions:</b> what other teachers may see, edit, delete and print.', '<b>അനുമതികൾ:</b> മറ്റ് അധ്യാപകർക്ക് എന്തെല്ലാം കാണാം, തിരുത്താം, ഡിലീറ്റ് ചെയ്യാം, പ്രിന്റ് എടുക്കാം.'],
        ['<b>Teachers &amp; Roles:</b> make someone admin, give a new password, remove an account.', '<b>അധ്യാപകരും ചുമതലയും:</b> അഡ്മിൻ ആക്കാനും പുതിയ പാസ്‌വേഡ് നൽകാനും അക്കൗണ്ട് ഒഴിവാക്കാനും.'],
        ['<b>Year &amp; Promotion:</b> move a whole class up at the end of the year, and undo it if needed.', '<b>വർഷവും പ്രൊമോഷനും:</b> വർഷം തീരുമ്പോൾ ക്ലാസിലെ എല്ലാവരെയും അടുത്ത ക്ലാസിലേക്ക് മാറ്റാം. തെറ്റിയാൽ തിരിച്ചാക്കാം.'],
        ['<b>Notices &amp; Events:</b> write announcements and events. The + button and the pencil on the Announcements and Events pages do the same.', '<b>അറിയിപ്പും പരിപാടിയും:</b> അറിയിപ്പുകളും പരിപാടികളും ചേർക്കാം. ആ പേജുകളിലെ + ബട്ടണും പെൻസിലും അമർത്തിയും ഇത് ചെയ്യാം.'],
        ['<b>Backup &amp; Data:</b> download a copy of everything. Do this often. <b>Clear</b> and <b>Reset</b> delete data, so use them with great care.', '<b>ബാക്കപ്പും ഡാറ്റയും:</b> എല്ലാ വിവരങ്ങളുടെയും പകർപ്പ് ഇടയ്ക്കിടെ ഡൗൺലോഡ് ചെയ്യുക. <b>മായ്ക്കുക</b>, <b>റീസെറ്റ്</b> എന്നിവ വിവരങ്ങൾ കളയും; വളരെ സൂക്ഷിക്കുക.']
      ] }
  ];
  const GUIDE_TIP = ['Fastest way: add your timetable once. Then every day open Home, tap the class, change only those who are absent, and save.', 'ഏറ്റവും എളുപ്പവഴി: ടൈംടേബിൾ ഒരു തവണ ചേർക്കുക. പിന്നെ ദിവസവും ഹോം തുറന്ന് ക്ലാസിൽ തൊടുക, വരാത്തവരെ മാത്രം മാറ്റുക, സേവ് ചെയ്യുക.'];
  // Which chapters share an A4 page
  const GUIDE_PAGES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11, 12]];

  // The dialog: one row for each chapter, which opens on a tap
  window.renderAppGuide = function () {
    ['en', 'ml'].forEach((lang, n) => {
      const box = document.getElementById(`guide-content-${lang}`);
      if (!box || box.childElementCount) return;
      box.innerHTML = `<p class="gd-tip">${GUIDE_TIP[n]}</p>` + GUIDE.map((c, i) => `
        <details class="gd" name="guide-${lang}"${i ? '' : ' open'}><summary><i>${ICONS[c.icon]('currentColor', 17)}</i><b>${c.t[n]}</b></summary>
          ${c.steps ? `<ol>${c.steps.map((s) => `<li>${s[n]}</li>`).join('')}</ol>` : ''}
          ${c.points ? `<ul>${c.points.map((s) => `<li>${s[n]}</li>`).join('')}</ul>` : ''}
        </details>`).join('');
    });
  };

  // ---------- 5. PDF pages: a cover with the contents, then the chapters ----------
  function buildPages(meta) {
    const n = meta.lang === 'ml' ? 1 : 0;
    const total = GUIDE_PAGES.length + 1;
    const say = (en, ml) => (n ? ml : en);
    const cover = `
      <div class="gpdf-page gpdf-cover-page">
        <div class="gpdf-cover-hero">
          <div class="gpdf-cover-brand-row">
            <div class="gpdf-cover-logo">${ICONS.book('#ffffff', 30)}</div>
            <div>
              <h1 class="gpdf-cover-title">${esc(meta.appName)}</h1>
              <div class="gpdf-cover-sub">${esc(meta.schoolName || '')}</div>
            </div>
          </div>
          <p class="gpdf-cover-desc">${say('How to use the app, from signing in to the admin panel.', 'സൈൻ ഇൻ മുതൽ അഡ്മിൻ പാനൽ വരെ, ആപ്പ് ഉപയോഗിക്കേണ്ട വിധം.')}</p>
        </div>
        <div class="gpdf-cover-body">
          <div class="gpdf-section-label">${say('In this guide', 'ഈ ഗൈഡിൽ')}</div>
          <div class="gpdf-toc-grid" style="margin-bottom:18px;">${GUIDE_PAGES.map((list, p) => list.map((i) => `<div class="gpdf-toc-item"><span class="gpdf-toc-p">${p + 2}</span><span>${GUIDE[i].t[n]}</span></div>`).join('')).join('')}</div>
          ${tipBox(say('Fastest way to work', 'എളുപ്പവഴി'), GUIDE_TIP[n].replace(/^[^:]+: /, ''), 'emerald')}
        </div>
        <div class="gpdf-footer"><span>${esc(meta.appName)} • ${esc(meta.dateStr)}</span><span class="gpdf-page-num">${say(`Page 1 of ${total}`, `പേജ് 1 / ${total}`)}</span></div>
      </div>`;
    return [cover, ...GUIDE_PAGES.map((list, p) => pageShell(p + 2, total, `${list[0] + 1} – ${list[list.length - 1] + 1}`, list.length > 3 ? say('More pages', 'മറ്റു പേജുകൾ') : GUIDE[list[0]].t[n],
      list.map((i) => card(ICONS[GUIDE[i].icon]('#12796f', 16), `${i + 1}. ${GUIDE[i].t[n]}`, '#eef6f4', '#d3e6e1', '#0b3b40',
        (GUIDE[i].steps ? stepList(GUIDE[i].steps.map((s) => s[n])) : '') + (GUIDE[i].points ? bulletList(GUIDE[i].points.map((s) => s[n])) : ''))).join(''), meta))];
  }

  // ---------- 6. Scoped Magazine-Grade CSS for A4 PDF Rendering ----------
  function getPdfStyles(isMl) {
    const bodyFont = isMl
      ? "'Noto Sans Malayalam App', 'Inter', system-ui, -apple-system, sans-serif"
      : "'Noto Sans Malayalam App', 'Inter', system-ui, -apple-system, sans-serif";
    const baseSize = isMl ? '14.6px' : '15px';
    const baseLH = isMl ? '1.62' : '1.48';

    return `
      #registerly-guide-pdf-root,
      #registerly-guide-pdf-root * {
        box-sizing: border-box;
        font-family: ${bodyFont};
        -webkit-font-smoothing: antialiased;
      }
      #registerly-guide-pdf-root {
        position: fixed;
        left: -12000px;
        top: 0;
        width: 794px;
        background: #ffffff;
        color: #0f172a;
        z-index: -1;
      }
      .gpdf-page {
        width: 794px;
        height: 1123px;
        background: #ffffff;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        overflow: hidden;
        position: relative;
        page-break-after: always;
      }
      /* Cover Page */
      .gpdf-cover-hero {
        background: linear-gradient(135deg, #163d4d 0%, #12796f 55%, #0f766e 100%);
        color: #ffffff;
        padding: 36px 40px 30px 40px;
        border-bottom: 5px solid #22d3ee;
      }
      .gpdf-cover-brand-row {
        display: flex;
        align-items: center;
        gap: 16px;
        margin-bottom: 14px;
      }
      .gpdf-cover-logo {
        width: 58px;
        height: 58px;
        border-radius: 16px;
        background: rgba(255, 255, 255, 0.16);
        border: 1.5px solid rgba(255, 255, 255, 0.35);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .gpdf-cover-title {
        margin: 0;
        font-size: 32px;
        font-weight: 900;
        letter-spacing: 1px;
        line-height: 1.15;
        color: #ffffff;
      }
      .gpdf-cover-sub {
        font-size: 13px;
        font-weight: 600;
        color: #a5f3fc;
        margin-top: 3px;
      }
      .gpdf-cover-desc {
        margin: 0;
        font-size: ${isMl ? '14.6px' : '15px'};
        line-height: ${baseLH};
        color: rgba(255, 255, 255, 0.92);
      }
      .gpdf-cover-body {
        flex: 1;
        padding: 22px 36px 14px 36px;
        display: flex;
        flex-direction: column;
      }
      .gpdf-section-label {
        font-size: 13px;
        font-weight: 800;
        letter-spacing: 0.8px;
        color: #12796f;
        text-transform: uppercase;
        margin-bottom: 10px;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .gpdf-toc-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 8px;
      }
      .gpdf-toc-item {
        display: flex;
        align-items: center;
        gap: 10px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 8px 11px;
        font-size: ${isMl ? '13.4px' : '13.8px'};
        font-weight: 700;
        color: #1e293b;
        line-height: 1.35;
      }
      .gpdf-toc-p {
        min-width: 28px;
        height: 22px;
        border-radius: 6px;
        background: #12796f;
        color: #ffffff;
        font-size: 9.5px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      /* Standard Inner Pages */
      .gpdf-topbar {
        background: linear-gradient(90deg, #1b495b 0%, #12796f 100%);
        color: #ffffff;
        padding: 14px 32px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 3px solid #22d3ee;
        flex-shrink: 0;
      }
      .gpdf-topbar-left {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .gpdf-brand-dot {
        width: 28px;
        height: 28px;
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.18);
        border: 1px solid rgba(255, 255, 255, 0.3);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .gpdf-topbar-app {
        font-size: 13px;
        font-weight: 900;
        letter-spacing: 0.6px;
        line-height: 1.15;
      }
      .gpdf-topbar-school {
        font-size: 9.5px;
        color: #bae6fd;
        font-weight: 600;
      }
      .gpdf-chapter-pill {
        background: rgba(34, 211, 238, 0.2);
        border: 1px solid rgba(103, 232, 249, 0.45);
        color: #cffafe;
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.6px;
      }
      .gpdf-page-body {
        flex: 1;
        padding: 20px 32px 14px 32px;
        display: flex;
        flex-direction: column;
        gap: 13px;
        overflow: hidden;
      }
      .gpdf-ch-header {
        margin-bottom: 2px;
      }
      .gpdf-ch-title {
        margin: 0 0 6px 0;
        font-size: ${isMl ? '21px' : '23px'};
        font-weight: 900;
        color: #0f172a;
        line-height: 1.3;
      }
      .gpdf-ch-line {
        width: 64px;
        height: 4px;
        border-radius: 999px;
        background: linear-gradient(90deg, #12796f, #14b8a6);
      }

      /* Cards & Components */
      .gpdf-card {
        border: 1.2px solid #e2e8f0;
        border-radius: 14px;
        padding: 13px 15px;
      }
      .gpdf-card-head {
        display: flex;
        align-items: center;
        gap: 9px;
        margin-bottom: 9px;
      }
      .gpdf-icon-box {
        width: 28px;
        height: 28px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .gpdf-card-title {
        font-size: ${isMl ? '16px' : '17px'};
        font-weight: 800;
        line-height: 1.3;
      }
      .gpdf-card-content {
        font-size: ${baseSize};
        line-height: ${baseLH};
        color: #1e293b;
      }

      /* Steps & Bullets */
      .gpdf-steps {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .gpdf-step {
        display: flex;
        align-items: flex-start;
        gap: 8px;
      }
      .gpdf-step-num {
        width: 22px;
        height: 22px;
        border-radius: 999px;
        color: #ffffff;
        font-size: 12px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        margin-top: 1px;
      }
      .gpdf-step-txt {
        flex: 1;
        font-size: ${baseSize};
        line-height: ${baseLH};
        color: #1e293b;
      }
      .gpdf-bullets {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .gpdf-steps + .gpdf-bullets { margin-top: 11px; }
      .gpdf-bullet {
        display: flex;
        align-items: flex-start;
        gap: 7px;
      }
      .gpdf-bullet-dot {
        width: 6px;
        height: 6px;
        border-radius: 999px;
        flex-shrink: 0;
        margin-top: 9px;
      }
      .gpdf-bullet-txt {
        flex: 1;
        font-size: ${baseSize};
        line-height: ${baseLH};
        color: #1e293b;
      }

      /* Tables */

      /* Status Cards (P / A / L) */

      /* Pro Tip Box */
      .gpdf-tip {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        border: 1.2px solid #fde68a;
        border-radius: 12px;
        padding: 10px 13px;
      }
      .gpdf-tip-icon {
        margin-top: 1px;
        flex-shrink: 0;
      }
      .gpdf-tip-title {
        font-size: ${isMl ? '14.5px' : '15px'};
        font-weight: 800;
        margin-bottom: 2px;
      }
      .gpdf-tip-body {
        font-size: ${isMl ? '13.8px' : '14.2px'};
        line-height: ${isMl ? '1.54' : '1.45'};
        color: #334155;
      }

      /* Footer */
      .gpdf-footer {
        padding: 11px 32px;
        border-top: 1px solid #e2e8f0;
        background: #f8fafc;
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 9.8px;
        font-weight: 700;
        color: #64748b;
        flex-shrink: 0;
      }
      .gpdf-page-num {
        color: #12796f;
        font-weight: 800;
      }
    `;
  }

  // ---------- 7. Offline Fallback Print Window ----------
  function openFallbackPrintWindow(pagesHtml, styles, title) {
    const win = window.open('', '_blank');
    if (!win) {
      if (typeof showToast === 'function') showToast('Please allow popups to save the PDF');
      return;
    }
    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${esc(title)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
  <style>
    @font-face { font-family: 'Noto Sans Malayalam App'; src: url('/fonts/noto-sans-malayalam.woff2') format('woff2'); font-weight: 100 900; unicode-range: U+0D00-0D7F, U+200C-200D, U+25CC; }
    @page { size: A4 portrait; margin: 0; }
    body { margin: 0; background: #e2e8f0; display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 16px 0; }
    ${styles.replace('#registerly-guide-pdf-root {', '#registerly-guide-pdf-root { position: static; left: auto; z-index: 1; background: transparent;')}
    @media print {
      body { background: #ffffff; padding: 0; gap: 0; }
      .gpdf-page { box-shadow: none !important; margin: 0 !important; }
    }
  </style>
</head>
<body>
  <div id="registerly-guide-pdf-root">${pagesHtml}</div>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 600);
    };
  <\/script>
</body>
</html>`);
    win.document.close();
  }

  // ---------- 8. Main Export Function ----------
  window.downloadCompleteAppGuidePDF = async function () {
    if (_isGeneratingGuidePdf) return;
    _isGeneratingGuidePdf = true;

    // Respect the Guide modal's active language toggle
    const lang = window.currentGuideLanguage === 'ml' ? 'ml' : 'en';
    const isMl = lang === 'ml';

    const btn = document.getElementById('guide-more-pdf-btn');
    const labelEl = document.getElementById('guide-more-pdf-label');
    const badgeEl = document.getElementById('guide-more-pdf-badge');
    const iconEl = document.getElementById('guide-more-pdf-icon');

    const origLabel = labelEl ? labelEl.textContent : 'Guide More';
    const origBadge = badgeEl ? badgeEl.textContent : 'PDF';
    const origIconHtml = iconEl ? iconEl.outerHTML : '';

    function setBtnProgress(text, badgeText) {
      if (labelEl) labelEl.textContent = text;
      if (badgeEl) badgeEl.textContent = badgeText;
    }

    if (btn) {
      btn.disabled = true;
      btn.classList.add('opacity-80', 'cursor-wait');
    }
    if (iconEl) {
      iconEl.classList.add('animate-spin');
    }
    setBtnProgress(isMl ? 'തയ്യാറാക്കുന്നു...' : 'Preparing...', 'PDF');

    const appName =
      typeof appSettings !== 'undefined' && appSettings && appSettings.appName && appSettings.appName.trim()
        ? appSettings.appName.trim()
        : localStorage.getItem('registerly_app_name') || 'REGISTERLY';
    const schoolName =
      typeof appSettings !== 'undefined' && appSettings && appSettings.schoolName && appSettings.schoolName.trim()
        ? appSettings.schoolName.trim()
        : '';

    const today = new Date();
    const dateStr = today.toLocaleDateString(isMl ? 'ml-IN' : 'en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });

    const meta = { lang, appName, schoolName, dateStr };
    const pages = buildPages(meta);
    const pagesHtml = pages.join('');
    const styles = getPdfStyles(isMl);

    const safeBaseName = appName.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'REGISTERLY';
    const fileName = `${safeBaseName}-Complete-Guide-${isMl ? 'Malayalam' : 'English'}.pdf`;

    let container = null;
    let styleTag = null;

    try {
      await ensurePdfLibraries();

      // Ensure fonts (Noto Sans Malayalam + Inter) are fully ready before capture
      if (document.fonts && document.fonts.ready) {
        await Promise.race([
          document.fonts.ready,
          new Promise((r) => setTimeout(r, 2500))
        ]);
      }

      styleTag = document.createElement('style');
      styleTag.id = 'registerly-guide-pdf-styles';
      styleTag.textContent = styles;
      document.head.appendChild(styleTag);

      container = document.createElement('div');
      container.id = 'registerly-guide-pdf-root';
      container.innerHTML = pagesHtml;
      document.body.appendChild(container);

      const pageNodes = container.querySelectorAll('.gpdf-page');
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      for (let i = 0; i < pageNodes.length; i++) {
        setBtnProgress(isMl ? 'PDF തയ്യാറാക്കുന്നു' : 'Creating PDF', `${i + 1}/${pageNodes.length}`);
        const canvas = await window.html2canvas(pageNodes[i], {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          width: 794,
          height: 1123,
          windowWidth: 794,
          logging: false
        });
        const imgData = canvas.toDataURL('image/jpeg', 0.94);
        if (i > 0) pdf.addPage('a4', 'portrait');
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      }

      pdf.save(fileName);

      if (typeof showToast === 'function') {
        showToast(
          isMl
            ? 'സമ്പൂർണ്ണ മലയാളം ആപ്പ് ഗൈഡ് PDF ഡൗൺലോഡ് ചെയ്തു!'
            : 'Complete English App Guide PDF downloaded!'
        );
      }
    } catch (err) {
      console.error('[Guide PDF Error]', err);
      // Graceful offline fallback: open print-ready A4 view
      openFallbackPrintWindow(pagesHtml, styles, fileName);
      if (typeof showToast === 'function') {
        showToast(
          isMl
            ? 'പ്രിന്റ്/സേവ് PDF വിൻഡോ തുറന്നു'
            : 'Opened print-ready PDF view'
        );
      }
    } finally {
      if (container && container.parentNode) container.parentNode.removeChild(container);
      if (styleTag && styleTag.parentNode) styleTag.parentNode.removeChild(styleTag);
      if (btn) {
        btn.disabled = false;
        btn.classList.remove('opacity-80', 'cursor-wait');
      }
      if (iconEl) {
        iconEl.classList.remove('animate-spin');
      }
      setBtnProgress(origLabel, origBadge);
      _isGeneratingGuidePdf = false;
    }
  };
})();
