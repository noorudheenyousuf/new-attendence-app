// Admin Panel: the Storage page, and the Past Years page opened from Backup & Data

const STORAGE_COLORS = { index: '#0b3b40', logs: '#168a7a', attendance: '#5fe0bd', students: '#f3c56b', other: '#b9cfcc' };

const byteText = bytes => bytes >= 1048576 ? `${(bytes / 1048576).toFixed(bytes % 1048576 === 0 ? 0 : bytes >= 104857600 ? 1 : 2)} MB` : `${Math.round(bytes / 1024)} KB`;

let storageData = null;

async function loadStoragePage() {
  const boxes = ['storage', 'years'].map(k => document.getElementById(`admin-subpage-${k}`));
  if (!storageData) boxes.forEach(b => { b.innerHTML = '<p class="ac-note">Loading...</p>'; });
  try {
    storageData = (await API.getStorage()).data;
    renderStorage(storageData);
    renderYears(storageData);
    loadPhotoUsage();
  } catch (error) {
    storageData = null;
    boxes.forEach(b => { b.innerHTML = `<p class="ac-note">${escapeHtml(error.message)}</p>`; });
  }
}

function renderStorage({ used, limit, parts }) {
  const free = Math.max(0, limit - used);
  const freePct = (free / limit) * 100;
  const [health, tone] = freePct > 30 ? ['Healthy', 'ok'] : freePct > 10 ? ['Getting full', 'warn'] : ['Almost full', 'bad'];
  const total = parts.reduce((sum, p) => sum + p.bytes, 0) || 1;
  const share = p => (p.bytes / total) * 100;
  let at = 0;
  const slices = parts.map(p => {
    const from = at;
    at += share(p);
    return `${STORAGE_COLORS[p.key]} ${from}% ${at}%`;
  }).join(', ');
  const pct = n => (n > 0 && n < 1 ? '<1%' : `${Math.round(n)}%`);

  document.getElementById('admin-subpage-storage').innerHTML = `
    <div class="st-card st-score">
      <div class="st-ring ${tone}" style="--free:${freePct}%"><div><b>${freePct >= 99.95 ? '100' : freePct.toFixed(1)}%</b><small>free</small></div></div>
      <div><h3>${byteText(used)}</h3><p>used of ${byteText(limit)}<br><b>${byteText(free)}</b> still free</p><span class="st-health ${tone}">${health}</span></div>
    </div>
    <div class="st-card st-pie">
      <div class="st-donut" style="background:conic-gradient(${slices})" role="img" aria-label="What uses the space"></div>
      <ul>${parts.map(p => `<li><i style="background:${STORAGE_COLORS[p.key]}"></i>${p.label}<b>${pct(share(p))}</b></li>`).join('')}</ul>
    </div>
    <div class="st-card">${parts.map(p => `
      <div class="st-liq"><p>${p.label}${p.count === undefined ? '' : ` · ${p.count}`}<span>${byteText(p.bytes)}</span></p><div><i style="width:${share(p)}%"></i></div></div>`).join('')}
      <small class="st-note">Bars compare the parts of the used space.</small>
    </div>
    <h4>Photos (Cloudinary)</h4>
    <div id="st-photos"><p class="ac-note">Loading...</p></div>`;
}

const PHOTO_PARTS = [['storage', 'Photos kept', '#12796f'], ['bandwidth', 'Photos viewed', '#5fe0bd'], ['transformations', 'Resizing', '#f3c56b']];

// Asked for separately: the photo store is another service and may be slow or unreachable
async function loadPhotoUsage() {
  let data;
  try {
    data = (await API.getPhotoUsage()).data;
  } catch (error) {
    data = { error: error.message };
  }
  const box = document.getElementById('st-photos');
  if (box) box.innerHTML = photoCards(data);
}

function photoCards(data) {
  if (data.error) return `<div class="st-card st-info"><p>${escapeHtml(data.error)}</p></div>`;
  if (!data.configured) return '<div class="st-card st-info"><p>Cloudinary is not connected. Photos are kept on the server.</p></div>';
  const number = n => Number(n.toFixed(2)).toLocaleString('en-GB');
  const size = bytes => (bytes >= 1073741824 ? `${(bytes / 1073741824).toFixed(2)} GB` : byteText(bytes));
  const amount = { storage: size(data.storage.amount), bandwidth: size(data.bandwidth.amount), transformations: number(data.transformations.amount) };
  // Without a limit (some plans) only the amounts are shown
  const freePct = data.limit ? Math.max(0, 100 - (data.used / data.limit) * 100) : null;
  const [health, tone] = freePct === null || freePct > 30 ? ['Healthy', 'ok'] : freePct > 10 ? ['Getting full', 'warn'] : ['Almost full', 'bad'];
  const whole = data.limit || PHOTO_PARTS.reduce((sum, [key]) => sum + data[key].credits, 0) || 1;
  let at = 0;
  const slices = PHOTO_PARTS.map(([key, , color]) => {
    const from = at;
    at = Math.min(100, at + (data[key].credits / whole) * 100);
    return `${color} ${from}% ${at}%`;
  }).join(', ');

  return `${freePct === null ? '' : `<div class="st-card st-score">
      <div class="st-ring ${tone}" style="--free:${freePct}%"><div><b>${freePct >= 99.95 ? '100' : freePct.toFixed(1)}%</b><small>free</small></div></div>
      <div><h3>${data.photos} photos</h3><p><b>${number(data.used)}</b> of ${number(data.limit)} credits used${data.plan ? `<br>${escapeHtml(data.plan)} plan` : ''}</p><span class="st-health ${tone}">${health}</span></div>
    </div>`}
    <div class="st-card st-pie">
      <div class="st-donut" style="background:conic-gradient(${slices}, var(--border-color) ${at}% 100%)" role="img" aria-label="What uses the photo credits"></div>
      <ul>${PHOTO_PARTS.map(([key, label, color]) => `<li><i style="background:${color}"></i>${label}<b>${amount[key]}</b></li>`).join('')}</ul>
    </div>
    <div class="st-card st-info"><p>One credit is 1 GB of photos kept, 1 GB of photos viewed or 1,000 resizes.${freePct === null ? ` ${data.photos} photos in all.` : ''}</p></div>`;
}

const dayText = iso => printSavedDate(iso);

function renderYears({ years }) {
  document.getElementById('admin-subpage-years').innerHTML = `
    <div class="st-card st-info st-open"><p><b>Saved a year before?</b> Open its .json file to see and print the old records.</p>
      <button type="button" class="ac-btn soft" onclick="openOfflineArchiveViewer()">Open a saved file</button></div>` + years.map(y => {
    const label = y.current ? 'Running year' : y.kept ? 'Last year is kept' : !y.sessions ? 'Nothing to delete' : y.canDelete ? 'Delete' : 'Delete (save first)';
    return `<div class="st-card st-year">
      <h3>${y.year}${y.current ? '<em>Now</em>' : ''}</h3>
      <p class="st-dates"><b>${dayText(y.from)} to ${dayText(y.to)}</b><button type="button" onclick="this.parentNode.nextElementSibling.classList.toggle('hidden')">Change dates</button></p>
      <form class="st-form hidden" onsubmit="saveYearDates(event, '${y.year}')">
        <label>First day<input type="date" name="from" value="${y.from}" required></label>
        <label>Last day<input type="date" name="to" value="${y.to}" required></label>
        <button type="submit">Save dates</button>
      </form>
      <p>${y.sessions} attendance sessions · ${byteText(y.bytes)}${y.savedAt ? ` · saved ${new Date(y.savedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}</p>
      <div class="st-acts"><button type="button" class="go" onclick="saveYearFiles('${y.year}', this)">Save this year</button>
      <button type="button" class="no" onclick="deleteYear('${y.year}')" ${y.canDelete ? '' : 'disabled'}>${label}</button></div>
    </div>`;
  }).join('') + `
    <h4>What is saved</h4>
    <div class="st-card st-info"><p><b>Excel file:</b> each student's totals and percentage.</p><p><b>Full file (JSON):</b> every day's Present, Absent and Leave, with student, class and subject names.</p></div>
    <h4>Never deleted here</h4>
    <div class="st-card st-info"><p>Students, classes, subjects and teachers. Private workspace attendance also stays. The running year and the one before it cannot be deleted.</p></div>`;
}

async function saveYearDates(event, year) {
  event.preventDefault();
  const { from, to } = event.target.elements;
  const ok = await showCustomConfirm({
    title: `${year} dates`, badge: 'Admin Panel',
    message: `${year} will run from ${dayText(from.value)} to ${dayText(to.value)}. The years beside it start and end next to these days.`
  });
  if (!ok) return;
  try {
    const res = await API.saveYearDates(year, from.value, to.value);
    appSettings.yearEnds = res.data.yearEnds;
    showToast(res.message);
    await loadStoragePage();
  } catch (error) {
    showToast(error.message, true);
  }
}

async function storageYear(year) {
  try {
    storageData = (await API.getStorage()).data;
  } catch (error) {
    showToast(error.message, true);
    return null;
  }
  return storageData.years.find(y => y.year === year) || null;
}

const isYearSaved = async year => Boolean((await storageYear(year))?.savedAt);

// Returns true once both files are downloaded
async function saveYearFiles(year, button) {
  const y = await storageYear(year);
  if (!y) return false;
  const ok = await showCustomConfirm({
    title: `Save ${year}`, badge: 'Storage',
    message: `Attendance from ${dayText(y.from)} to ${dayText(y.to)} (${y.sessions} sessions) will be saved as 2 files.`
  });
  if (!ok) return false;
  if (button) button.disabled = true;
  const full = await downloadAuthenticatedFile(`/backup/year-archive?year=${encodeURIComponent(year)}`, `REGISTERLY_Archive_${year}.json`);
  const excel = full && await downloadAuthenticatedFile(`/backup/year-csv?type=attendance&year=${encodeURIComponent(year)}`, `REGISTERLY_Attendance_${year}.csv`);
  if (excel) showToast(`Saved ${year}: 2 files downloaded`);
  if (button) button.disabled = false;
  if (document.getElementById('admin-subpage-years').offsetParent) await loadStoragePage();
  return Boolean(excel);
}

async function deleteYear(year) {
  const y = await storageYear(year);
  if (!y) return;
  const ok = await confirmByTyping({ title: `Delete ${year}`, message: `Attendance from ${dayText(y.from)} to ${dayText(y.to)} (${y.sessions} sessions) will be deleted and cannot be brought back in the app. Check that the saved file opens first.`, word: 'DELETE' });
  if (!ok) return;
  try {
    const res = await API.cleanupYearAttendance({ year });
    showToast(res.message);
  } catch (error) {
    showToast(error.message, true);
  }
  await loadStoragePage();
}
