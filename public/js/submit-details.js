// Standalone Public Student Details Submission Logic
(function () {
  'use strict';

  const STORAGE_KEY = 'registerly_public_submission_id';
  let nextRollByClass = {};
  let uploadedPhotoUrl = '';
  const urlParams = new URLSearchParams(window.location.search);
  const prefillSid = (urlParams.get('sid') || '').trim();
  const prefillSig = (urlParams.get('sig') || '').trim();
  const isPrefillMode = Boolean(prefillSid && prefillSig);

  function escHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getFirstLetterAvatar(name = '') {
    const clean = String(name || '').trim();
    const letter = escHtml(clean ? clean[0].toUpperCase() : 'S');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#245b70"/><text x="50" y="54" font-family="system-ui, -apple-system, sans-serif" font-size="48" font-weight="800" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${letter}</text></svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function handlePublicNameChange() {
    if (uploadedPhotoUrl) return;
    const name = document.getElementById('pub-name')?.value || '';
    const previewEl = document.getElementById('pub-photo-preview');
    if (previewEl) {
      previewEl.src = getFirstLetterAvatar(name);
    }
  }

  function showFormError(msg) {
    const box = document.getElementById('pub-form-error');
    const txt = document.getElementById('pub-form-error-text');
    if (!box || !txt) return;
    if (!msg) {
      box.classList.add('hidden');
      txt.textContent = '';
    } else {
      txt.textContent = msg;
      box.classList.remove('hidden');
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function renderStatusView(data) {
    const statusSec = document.getElementById('pub-status-section');
    const formSec = document.getElementById('pub-form-section');
    const iconWrap = document.getElementById('pub-status-icon-wrap');
    const badge = document.getElementById('pub-status-badge');
    const title = document.getElementById('pub-status-title');
    const message = document.getElementById('pub-status-message');
    const btnResubmit = document.getElementById('pub-btn-resubmit');

    if (formSec) formSec.classList.add('hidden');
    if (statusSec) statusSec.classList.remove('hidden');

    const status = (data && data.status) || 'pending';
    const stepperEl = document.getElementById('pub-status-stepper');
    if (stepperEl) {
      const checkSvg = '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>';
      const clockSvg = '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>';
      const xSvg = '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

      const s2Dot = status === 'approved'
        ? `<div class="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">${checkSvg}</div>`
        : (status === 'rejected'
            ? `<div class="w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-xs">${xSvg}</div>`
            : `<div class="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-xs ring-4 ring-amber-500/20 animate-pulse">${clockSvg}</div>`);
      const s3Dot = status === 'approved'
        ? `<div class="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">${checkSvg}</div>`
        : `<div class="w-7 h-7 rounded-full bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center text-[11px] font-black">3</div>`;

      stepperEl.innerHTML = `
        <div class="grid grid-cols-3 gap-2">
          <div class="flex flex-col items-center text-center gap-1.5">
            <div class="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">${checkSvg}</div>
            <span class="text-[11px] font-extrabold text-[var(--text-main)] leading-tight">1. Submitted</span>
          </div>
          <div class="flex flex-col items-center text-center gap-1.5">
            ${s2Dot}
            <span class="text-[11px] font-extrabold text-[var(--text-main)] leading-tight">${status === 'rejected' ? '2. Not Approved' : (status === 'approved' ? '2. Verified' : '2. Teacher Review')}</span>
          </div>
          <div class="flex flex-col items-center text-center gap-1.5 ${status === 'approved' ? '' : 'opacity-45'}">
            ${s3Dot}
            <span class="text-[11px] font-extrabold text-[var(--text-main)] leading-tight">3. Enrolled</span>
          </div>
        </div>
      `;
    }

    const nameEl = document.getElementById('pub-sum-name');
    const clsEl = document.getElementById('pub-sum-class');
    const rollEl = document.getElementById('pub-sum-roll');
    if (nameEl) nameEl.textContent = data.name || '-';
    if (clsEl) clsEl.textContent = data.class || '-';
    if (rollEl) rollEl.textContent = data.roll ? `#${data.roll}` : 'Pending';

    if (status === 'updated') {
      iconWrap.className = 'w-16 h-16 mx-auto rounded-3xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center';
      iconWrap.innerHTML = '<svg class="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>';
      badge.className = 'inline-flex items-center px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
      badge.textContent = 'Updated';
      title.textContent = 'Details Updated Successfully';
      message.textContent = `Student profile for ${data.name || 'Student'}${data.class ? ` (${data.class})` : ''} has been updated.`;
      if (btnResubmit) btnResubmit.classList.add('hidden');
      if (stepperEl) stepperEl.classList.add('hidden');
    } else if (status === 'approved') {
      iconWrap.className = 'w-16 h-16 mx-auto rounded-3xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center';
      iconWrap.innerHTML = '<svg class="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>';
      badge.className = 'inline-flex items-center px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
      badge.textContent = 'Approved';
      title.textContent = 'Enrollment Approved';
      message.textContent = `You have been successfully added to ${data.class || 'your class'}${data.roll ? ` (Roll No. #${data.roll})` : ''}.`;
      if (btnResubmit) btnResubmit.classList.add('hidden');
    } else if (status === 'rejected') {
      iconWrap.className = 'w-16 h-16 mx-auto rounded-3xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center';
      iconWrap.innerHTML = '<svg class="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
      badge.className = 'inline-flex items-center px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-rose-500/15 text-rose-700 dark:text-rose-300';
      badge.textContent = 'Not Approved';
      title.textContent = 'Submission Not Approved';
      message.textContent = 'Your registration request could not be approved. Please verify that all details are accurate and submit again.';
      if (btnResubmit) btnResubmit.classList.remove('hidden');
    } else {
      iconWrap.className = 'w-16 h-16 mx-auto rounded-3xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center';
      iconWrap.innerHTML = '<svg class="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>';
      badge.className = 'inline-flex items-center px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-300';
      badge.textContent = 'Pending Review';
      title.textContent = 'Submission Pending Review';
      message.textContent = 'Your details have been received and are awaiting teacher verification. Please check back shortly.';
      if (btnResubmit) btnResubmit.classList.add('hidden');
    }
  }

  async function refreshPublicSubmissionStatus() {
    const savedId = localStorage.getItem(STORAGE_KEY);
    if (!savedId) return false;
    try {
      const res = await fetch(`/api/students/public-submit-status/${encodeURIComponent(savedId)}`);
      const json = await res.json();
      if (json.success && json.data) {
        renderStatusView(json.data);
        return true;
      }
    } catch (err) {
      console.warn('[Status Check Error]', err);
    }
    return false;
  }

  function startNewPublicSubmission() {
    localStorage.removeItem(STORAGE_KEY);
    const statusSec = document.getElementById('pub-status-section');
    const formSec = document.getElementById('pub-form-section');
    if (statusSec) statusSec.classList.add('hidden');
    if (formSec) formSec.classList.remove('hidden');
    showFormError('');
  }

  function levelOf(c) {
    c = String(c || '').trim().toLowerCase();
    if (!c) return 'none';
    if (/(plus\s*(one|two|1|2)|\+[12]\b|\bxii?\b|\bclass\s*1[12]\b|\b1[12](th)?\b)/i.test(c)) {
      return 'plus';
    }
    if (
      !/^(class|std|grade)\s*([1-9]|10)\b/i.test(c) &&
      (
        /\bbs\s*-?\s*(\d+|one|two|three|four|five)\b/i.test(c) ||
        /\b(degree|ug|ba|b\.a|bsc|b\.sc|bcom|b\.com|bca|bba|btech|b\.tech|pg|ma|msc|mcom)\b/i.test(c) ||
        (!/^(class|plus)/i.test(c) && /[a-z]\s*-?\s*\d+$/i.test(c))
      )
    ) {
      return 'degree';
    }
    return 'none';
  }

  function autoYearFromClassName(c) {
    const s = String(c || '').trim().toLowerCase();
    const numMatch = s.match(/(\d+)\s*$/);
    let n = numMatch ? Number(numMatch[1]) : 0;
    if (!n) {
      if (/\bone\b/.test(s)) n = 1;
      else if (/\btwo\b/.test(s)) n = 2;
      else if (/\bthree\b/.test(s)) n = 3;
      else if (/\bfour\b/.test(s)) n = 4;
      else if (/\bfive\b/.test(s)) n = 5;
    }
    const ordinals = ['', '1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];
    return ordinals[n] || '';
  }

  async function handlePublicClassChange() {
    const cls = document.getElementById('pub-class')?.value?.trim() || '';
    const rollInput = document.getElementById('pub-roll');

    const lvl = levelOf(cls);
    const wrapStream = document.getElementById('pub-wrap-stream');
    const wrapDeg = document.getElementById('pub-wrap-degreeYear');
    const streamEl = document.getElementById('pub-stream');
    const yearEl = document.getElementById('pub-degreeYear');
    if (wrapStream) wrapStream.classList.toggle('hidden', lvl !== 'plus');
    if (wrapDeg) wrapDeg.classList.toggle('hidden', lvl !== 'degree');
    if (lvl !== 'plus' && streamEl) streamEl.value = '';
    if (lvl !== 'degree') {
      if (yearEl) yearEl.value = '';
    } else if (yearEl) {
      const autoYr = autoYearFromClassName(cls);
      if (autoYr) yearEl.value = autoYr;
    }

    if (!rollInput) return;
    if (!cls) {
      rollInput.value = '';
      rollInput.placeholder = 'Select class';
      return;
    }

    // Show cached next roll immediately while fetching live next roll from server
    if (nextRollByClass[cls]) {
      rollInput.value = String(nextRollByClass[cls]);
    } else {
      rollInput.value = '';
      rollInput.placeholder = 'Calculating...';
    }

    try {
      const res = await fetch(`/api/students/public-next-roll?class=${encodeURIComponent(cls)}`);
      const json = await res.json();
      if (json && json.success && Number.isFinite(Number(json.nextRoll))) {
        nextRollByClass[cls] = Number(json.nextRoll);
        // Only apply if user hasn't switched to another class mid-request
        const currentCls = document.getElementById('pub-class')?.value?.trim() || '';
        if (currentCls === cls) {
          rollInput.value = String(json.nextRoll);
        }
      }
    } catch (err) {
      console.warn('[Public Next Roll Lookup Error]', err);
      if (!rollInput.value && nextRollByClass[cls]) {
        rollInput.value = String(nextRollByClass[cls]);
      }
    }
  }

  function handlePublicDobChange() {
    const dob = document.getElementById('pub-dob')?.value;
    const ageEl = document.getElementById('pub-age');
    if (!ageEl) return;
    if (!dob) {
      ageEl.value = '';
      return;
    }
    const b = new Date(dob);
    if (isNaN(b.getTime())) return;
    const n = new Date();
    let age = n.getFullYear() - b.getFullYear();
    if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) age--;
    ageEl.value = age >= 0 ? `${age} years` : '';
  }

  function handlePublicGuardianChange() {
    const val = document.getElementById('pub-guardian')?.value || '';
    const box = document.getElementById('pub-guardian-other-box');
    if (box) box.classList.toggle('hidden', val !== 'Other');
  }

  async function handlePublicPhotoUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const statusEl = document.getElementById('pub-photo-status');
    const previewEl = document.getElementById('pub-photo-preview');
    if (statusEl) statusEl.textContent = 'Uploading photo...';

    try {
      const formData = new FormData();
      formData.append('photo', file);
      const res = await fetch('/api/upload/public-student-photo', {
        method: 'POST',
        body: formData
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Photo upload failed');
      }
      uploadedPhotoUrl = json.url;
      if (previewEl) previewEl.src = json.url;
      if (statusEl) statusEl.textContent = 'Photo uploaded successfully.';
    } catch (err) {
      if (statusEl) statusEl.textContent = err.message || 'Could not upload photo.';
    }
  }

  async function handlePublicStudentSubmit(event) {
    event.preventDefault();
    showFormError('');

    const name = document.getElementById('pub-name')?.value?.trim() || '';
    const cls = document.getElementById('pub-class')?.value?.trim() || '';
    if (!name) return showFormError('Please enter your Full Name.');
    if (!cls) return showFormError('Please select your Class.');

    const genderEl = document.querySelector('input[name="pub-gender"]:checked');
    const streamVal = document.getElementById('pub-stream')?.value?.trim() || '';
    const yearVal = document.getElementById('pub-degreeYear')?.value?.trim() || '';
    const payload = {
      ...(isPrefillMode ? { sid: prefillSid, sig: prefillSig } : {}),
      name,
      class: cls,
      ...(streamVal ? { stream: streamVal } : {}),
      ...(yearVal ? { year: yearVal } : {}),
      photoUrl: uploadedPhotoUrl || undefined,
      personalDetails: {
        dob: document.getElementById('pub-dob')?.value || '',
        gender: genderEl ? genderEl.value : 'Male',
        bloodGroup: document.getElementById('pub-bloodGroup')?.value || '',
        studentEmail: document.getElementById('pub-studentEmail')?.value?.trim() || '',
        studentPhone: (document.getElementById('pub-studentPhone')?.value || '').replace(/\D/g, '').slice(-10)
      },
      address: {
        fullAddress: document.getElementById('pub-fullAddress')?.value?.trim() || '',
        place: document.getElementById('pub-place')?.value?.trim() || '',
        district: document.getElementById('pub-district')?.value?.trim() || '',
        state: document.getElementById('pub-state')?.value?.trim() || '',
        pinCode: document.getElementById('pub-pinCode')?.value?.trim() || ''
      },
      familyDetails: {
        fatherName: document.getElementById('pub-fatherName')?.value?.trim() || '',
        motherName: document.getElementById('pub-motherName')?.value?.trim() || '',
        fatherMobile: document.getElementById('pub-fatherMobile')?.value?.trim() || '',
        motherNumber: document.getElementById('pub-motherNumber')?.value?.trim() || '',
        guardian: document.getElementById('pub-guardian')?.value || '',
        guardianOccupation: document.getElementById('pub-guardianOccupation')?.value?.trim() || '',
        guardianName: document.getElementById('pub-guardianName')?.value?.trim() || '',
        guardianNumber: document.getElementById('pub-guardianNumber')?.value?.trim() || '',
        guardianRelation: document.getElementById('pub-guardianRelation')?.value?.trim() || ''
      },
      academicStatus: {
        admissionNo: document.getElementById('pub-admissionNo')?.value?.trim() || '',
        admissionDate: document.getElementById('pub-admissionDate')?.value || '',
        rank: document.getElementById('pub-rank')?.value?.trim() || '',
        previousCollege: document.getElementById('pub-previousCollege')?.value?.trim() || '',
        stream: document.getElementById('pub-stream')?.value?.trim() || '',
        degreeYear: document.getElementById('pub-degreeYear')?.value?.trim() || ''
      }
    };

    const btn = document.getElementById('pub-submit-btn');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>Submitting...</span>';
    }

    try {
      const res = await fetch('/api/students/public-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Submission failed. Please check your inputs.');
      }

      if (!isPrefillMode && json.data && json.data.submissionId) {
        localStorage.setItem(STORAGE_KEY, json.data.submissionId);
      }
      renderStatusView(json.data || { status: isPrefillMode ? 'updated' : 'pending', name, class: cls });
    } catch (err) {
      showFormError(err.message || 'Could not submit form. Please try again.');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  }

  function applyPrefillStudentData(s) {
    if (!s) return;
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el && v !== undefined && v !== null) el.value = String(v);
    };

    setVal('pub-name', s.name || '');
    const clsSelect = document.getElementById('pub-class');
    if (clsSelect && s.class) {
      const matched = Array.from(clsSelect.options).find(o => o.value.toLowerCase() === String(s.class).trim().toLowerCase());
      if (matched) clsSelect.value = matched.value;
      else {
        clsSelect.add(new Option(s.class, s.class));
        clsSelect.value = s.class;
      }
    }
    const lvl = levelOf(s.class || '');
    const wrapStream = document.getElementById('pub-wrap-stream');
    const wrapDeg = document.getElementById('pub-wrap-degreeYear');
    if (wrapStream) wrapStream.classList.toggle('hidden', lvl !== 'plus');
    if (wrapDeg) wrapDeg.classList.toggle('hidden', lvl !== 'degree');
    setVal('pub-stream', s.stream || s.academicStatus?.stream || '');
    setVal('pub-degreeYear', s.year || s.academicStatus?.degreeYear || '');
    if (s.roll !== undefined && s.roll !== null) {
      setVal('pub-roll', s.roll);
    }

    if (s.photoUrl) {
      uploadedPhotoUrl = s.photoUrl;
      const previewEl = document.getElementById('pub-photo-preview');
      if (previewEl) previewEl.src = s.photoUrl;
    } else {
      handlePublicNameChange();
    }

    const p = s.personalDetails || {};
    setVal('pub-dob', p.dob || '');
    handlePublicDobChange();
    if (p.gender) {
      const gRadio = document.querySelector(`input[name="pub-gender"][value="${p.gender}"]`);
      if (gRadio) gRadio.checked = true;
    }
    setVal('pub-bloodGroup', p.bloodGroup || '');
    setVal('pub-studentEmail', p.studentEmail || '');
    setVal('pub-studentPhone', p.studentPhone || '');

    const a = s.address || {};
    setVal('pub-fullAddress', a.fullAddress || '');
    setVal('pub-place', a.place || '');
    setVal('pub-district', a.district || '');
    setVal('pub-state', a.state || '');
    setVal('pub-pinCode', a.pinCode || '');

    const f = s.familyDetails || {};
    setVal('pub-fatherName', f.fatherName || '');
    setVal('pub-motherName', f.motherName || '');
    setVal('pub-fatherMobile', f.fatherMobile || '');
    setVal('pub-motherNumber', f.motherNumber || '');
    setVal('pub-guardian', f.guardian || '');
    handlePublicGuardianChange();
    setVal('pub-guardianOccupation', f.guardianOccupation || '');
    setVal('pub-guardianName', f.guardianName || '');
    setVal('pub-guardianNumber', f.guardianNumber || '');
    setVal('pub-guardianRelation', f.guardianRelation || '');

    const ac = s.academicStatus || {};
    setVal('pub-admissionNo', ac.admissionNo || '');
    setVal('pub-admissionDate', ac.admissionDate || '');
    setVal('pub-rank', ac.rank || '');
    setVal('pub-previousCollege', ac.previousCollege || '');

    // The school manages these; the server ignores changes to them from this link
    ['pub-class', 'pub-admissionNo', 'pub-admissionDate', 'pub-rank'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.disabled = true;
      el.title = 'Managed by the school';
      el.classList.add('opacity-60', 'cursor-not-allowed');
    });

    const submitBtn = document.getElementById('pub-submit-btn');
    if (submitBtn) {
      submitBtn.innerHTML = '<span>Update Student Details</span>';
    }
  }

  async function initPublicSubmitPage() {
    try {
      const res = await fetch('/api/students/public-submit-meta');
      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;
        const appEl = document.getElementById('pub-app-name');
        const logoEl = document.getElementById('pub-app-logo');
        const schEl = document.getElementById('pub-school-name');
        const yrEl = document.getElementById('pub-year-pill');
        if (appEl && d.appName) appEl.textContent = d.appName;
        if (logoEl && d.appLogo) logoEl.src = d.appLogo;
        if (schEl && d.schoolName) schEl.textContent = d.schoolName;
        if (yrEl && d.currentAcademicYear) {
          yrEl.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-300"></span><span>${escHtml(d.currentAcademicYear)}</span>`;
        }

        nextRollByClass = d.nextRollByClass || {};
        const select = document.getElementById('pub-class');
        if (select) {
          select.innerHTML = '<option value="">Select Class</option>' +
            (d.classes || []).map(c => `<option value="${escHtml(c)}">${escHtml(c)}</option>`).join('');
        }
      }
    } catch (err) {
      showFormError('Unable to load class list. Please refresh the page.');
    }

    if (isPrefillMode) {
      try {
        const preRes = await fetch(`/api/students/public-prefill?sid=${encodeURIComponent(prefillSid)}&sig=${encodeURIComponent(prefillSig)}`);
        const preJson = await preRes.json();
        if (preRes.ok && preJson.success && preJson.data) {
          applyPrefillStudentData(preJson.data);
          return;
        }
        showFormError(preJson.message || 'Could not load existing student details.');
      } catch (err) {
        showFormError('Unable to load student details for prefill.');
      }
      return;
    }

    await refreshPublicSubmissionStatus();
  }

  window.handlePublicNameChange = handlePublicNameChange;
  window.handlePublicClassChange = handlePublicClassChange;
  window.handlePublicDobChange = handlePublicDobChange;
  window.handlePublicGuardianChange = handlePublicGuardianChange;
  window.handlePublicPhotoUpload = handlePublicPhotoUpload;
  window.handlePublicStudentSubmit = handlePublicStudentSubmit;
  window.refreshPublicSubmissionStatus = refreshPublicSubmissionStatus;
  window.startNewPublicSubmission = startNewPublicSubmission;

  document.addEventListener('DOMContentLoaded', () => {
    handlePublicNameChange();
    initPublicSubmitPage();
  });
})();
