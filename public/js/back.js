// ================= BACK BUTTON =================
// Every page and window that opens adds one step to the browser history, so the phone's
// back button (or the browser's) closes the last window, then returns to the page before it.
// The history is kept equal to what is on the screen; closing a window with ✕ removes its step.

const goBackOnePage = (() => {
  // Windows that must be answered, or that cover the app before it starts
  const NOT_A_STEP = ['auth-modal', 'modal-first-language-select', 'modal-sp-welcome-onboarding', 'modal-sp-onboarding-form'];
  // These open from the Print Reports list, and go back to it
  const PRINT_WINDOWS = ['modal-student-export', 'modal-attendance-export', 'modal-teacher-activity-export', 'modal-individual-attendance', 'modal-individual-student-data'];
  const CLOSE_CALL = /^\s*((pw)?close|dismiss)\w*\([^)]*\);?\s*$/i;

  let position = (history.state && history.state.step) || 0;  // Where the browser is
  let moving = false;       // The app itself is moving in the history
  let restoring = 0;        // A page is being opened again
  let pages = [];           // From the first page to the page on the screen
  let windows = [];         // Open windows, the last opened at the end
  let fromPrintList = false;
  let syncTimer = null;
  let shrinkTimer = null;

  // ---------------- What is on the screen ----------------

  function currentPage() {
    if (!currentUser) return null;
    const tab = currentActiveTab;
    if (tab === 'announcements-board' || tab === 'messages') return { key: 'hub', tab };
    // A workspace page and the school page of the same name are two different pages
    const sub = tab === 'admin' ? activeAdminSubpage : tab === 'student-portal' ? currentStudentPortalTab : API.workspace && tab !== 'workspace' ? 'workspace' : '';
    return { key: `${tab}/${sub || ''}`, tab, sub };
  }

  function readPage() {
    const page = currentPage();
    if (!page) { pages = []; return; }
    const first = page.tab === 'student-portal' ? { key: 'student-portal/home', tab: 'student-portal', sub: 'home' } : { key: 'home/', tab: 'home' };
    if (!pages.length || pages[0].key !== first.key) pages = [first];
    const known = pages.findIndex(p => p.key === page.key);
    if (known < 0) pages.push(page);
    else {
      pages.length = known + 1;
      pages[known].tab = page.tab;
    }
  }

  function readWindows() {
    const visible = [...document.querySelectorAll('.fixed.inset-0[id], #home-sheet')].filter(el =>
      /^(modal-|pw-modal-|notif-bubble-|home-sheet)/.test(el.id) && !NOT_A_STEP.includes(el.id) && !el.classList.contains('hidden') && el.getClientRects().length);
    windows = [...windows.filter(el => visible.includes(el)), ...visible.filter(el => !windows.includes(el))];
  }

  function readScreen() {
    readWindows();
    if (!restoring && !(typeof pwSwitching !== 'undefined' && pwSwitching)) readPage();
  }

  const printListWaits = () => fromPrintList && document.getElementById('modal-print-data-choice').classList.contains('hidden');
  const isPrintWindow = el => PRINT_WINDOWS.includes(el.id);
  const steps = () => Math.max(0, pages.length - 1) + windows.length + (printListWaits() && windows.some(isPrintWindow) ? 1 : 0);

  // ---------------- Keeping the history equal to the screen ----------------

  function sync() {
    syncTimer = null;
    readScreen();
    if (moving || restoring) return;
    clearTimeout(shrinkTimer);
    while (position < steps()) history.pushState({ step: ++position }, '');
    // One window often closes just before the next one opens, so wait a moment before going down
    if (position > steps()) shrinkTimer = setTimeout(shrink, 250);
  }

  function shrink() {
    readScreen();
    if (!moving && !restoring && position > steps()) move(steps() - position);
  }

  function move(by) {
    moving = true;
    history.go(by);
    setTimeout(() => { if (moving) { moving = false; later(); } }, 1000);
  }

  function later() {
    if (!syncTimer) syncTimer = setTimeout(sync, 30);
  }

  window.addEventListener('popstate', event => {
    position = (event.state && event.state.step) || 0;
    if (moving) moving = false;
    else {
      readScreen();
      for (let n = steps() - position; n > 0; n--) stepBack();
    }
    later();
  });

  // ---------------- One step back ----------------

  function stepBack() {
    const top = windows.pop();
    if (!top) { previousPage(); return; }
    const toPrintList = printListWaits() && isPrintWindow(top);
    closeWindow(top);
    if (toPrintList) {
      fromPrintList = false;
      openPrintDataChoiceModal();
    }
  }

  async function closeWindow(el) {
    if (el.id === 'home-sheet') return closeHomeSheet();
    if (el.id === 'modal-custom-dialog') {
      const cancel = document.getElementById('custom-dialog-cancel-btn');
      return (cancel.classList.contains('hidden') ? document.getElementById('custom-dialog-confirm-btn') : cancel).click();
    }
    if (el.id === 'modal-timetable-conflict') return document.getElementById('conflict-modal-cancel-btn').click();
    if (el.id === 'modal-edit-profile' && hasUnsavedProfileChanges()
      && !(await showCustomConfirm({ title: 'Discard Changes?', badge: 'Profile', message: 'You have unsaved changes. Discard changes?', isDanger: true }))) return;
    const close = [...el.querySelectorAll('[onclick]')].find(b => CLOSE_CALL.test(b.getAttribute('onclick')));
    (close || el).click();
  }

  function previousPage() {
    if (pages.length < 2) return;
    const left = pages.pop();
    if (left.tab === 'timetable') {
      timetableViewTeacherEmail = null;
      timetableViewTeacherName = null;
      timetableReadOnly = false;
    }
    const page = pages[pages.length - 1];
    restoring++;
    openPage(page).catch(err => console.error('[Back]', err)).then(() => {
      restoring--;
      const scroll = () => {
        const main = document.querySelector('main');
        if (main && page.top && !restoring && pages[pages.length - 1] === page) main.scrollTop = page.top;
      };
      scroll();
      setTimeout(scroll, 250);
      later();
    });
  }

  async function openPage({ tab, sub }) {
    if (tab === 'admin') {
      if (currentActiveTab !== 'admin') openAdminPanel();
      showAdminPage(sub);
    } else if (tab === 'workspace') {
      await openPersonalWorkspace();
    } else if (tab === 'student-portal') {
      switchStudentPortalTab(sub);
    } else {
      if (sub === 'workspace') await pwSetMode(true);
      else if (API.workspace) await pwSetMode(false);
      await selectTab(tab);
    }
  }

  // ---------------- Start ----------------

  document.addEventListener('click', event => {
    const button = event.target.closest('#modal-print-data-choice [onclick]');
    if (button) fromPrintList = !CLOSE_CALL.test(button.getAttribute('onclick'));
  }, true);

  document.addEventListener('scroll', event => {
    const last = pages[pages.length - 1];
    if (restoring || !last || !event.target.matches || !event.target.matches('main')) return;
    const page = currentPage();
    if (page && page.key === last.key) last.top = event.target.scrollTop;
  }, { capture: true, passive: true });

  new MutationObserver(later).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  // After a reload the app starts on its first page, but the browser still stands on an old step
  if (position) move(-position);
  later();

  // For the back arrows on the pages: false when there is no page to return to
  return () => {
    readScreen();
    if (pages.length < 2) return false;
    previousPage();
    later();
    return true;
  };
})();
