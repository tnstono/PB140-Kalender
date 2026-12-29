
/* Toms Kalender: Jahresabgleich Statistik <-> Urlaub v2.
   Beim Tabwechsel wird immer das aktuelle Kalenderjahr angezeigt.
   Aendert keine Buchungen oder Urlaubsdaten. */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  let busy = false;
let syncing = false;

  const currentYear = () => new Date().getFullYear();

  const year = id => {
    const text = $(id)?.textContent?.trim() || '';
    return /^\d{4}$/.test(text) ? Number(text) : null;
  };

  function move(target, prev, next, wanted) {
    if (wanted === null || year(target) === null) return;

    let steps = 0;

    while (year(target) !== wanted && steps++ < 100) {
      const current = year(target);
      if (current === null) break;

      const button = $(current < wanted ? next : prev);
      if (!button) break;

      button.click();
      if (year(target) === current) break;
    }
  }

  function align(source) {
  if (busy || syncing) return;

  busy = true;
  syncing = true;

  try {
    if (source === 'urlaub') {
      move('statYear', 'statPrev', 'statNext', year('uvYear'));
    } else {
      move('uvYear', 'uvPrev', 'uvNext', year('statYear'));
    }
  } finally {
    busy = false;
    syncing = false;
  }
}

  function setCurrentYear() {
    if (busy) return;

    busy = true;

    try {
      const wanted = currentYear();

      move('statYear', 'statPrev', 'statNext', wanted);
      move('uvYear', 'uvPrev', 'uvNext', wanted);
    } finally {
      busy = false;
    }
  }

  function init() {
    if (!$('statYear') || !$('statPrev') || !$('statNext')) return;
window.addEventListener('urlaubJahrGeaendert', event => {
  if (busy) return;
  busy = true;
  try {
    move('statYear', 'statPrev', 'statNext', event.detail);
  } finally {
    busy = false;
  }
});
    const connect = () => {
      if (!$('uvYear') || !$('uvPrev') || !$('uvNext') ||
          $('uvYear').dataset.yearSyncReady) return false;

      $('uvYear').dataset.yearSyncReady = '1';

      document.addEventListener('click', event => {
  const button = event.target.closest?.(
    '#statPrev, #statNext, #uvPrev, #uvNext'
  );

  if (!button) return;

  const source = button.id.startsWith('uv')
    ? 'urlaub'
    : 'statistik';

  alert('Pfeil erkannt: ' + button.id);

  if (!syncing) {
    setTimeout(() => align(source), 50);
  }
});

      document.querySelectorAll(
        '[data-tab="statTab"], [data-tab="urlaubTab"]'
      ).forEach(btn => {
        btn.addEventListener('click', setCurrentYear);
      });

      setCurrentYear();

      return true;
    };

    if (connect()) return;

    const observer = new MutationObserver(() => {
      if (connect()) observer.disconnect();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
})();
