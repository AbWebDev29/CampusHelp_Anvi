// Ticks on public guides are kept in this browser only.
(function () {
  'use strict';
  const KEY = 'campushelp-ticks';
  let done;
  try { done = new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch { done = new Set(); }
  document.querySelectorAll('input[data-tick]').forEach((box) => {
    box.checked = done.has(box.dataset.tick);
    box.addEventListener('change', () => {
      if (box.checked) done.add(box.dataset.tick); else done.delete(box.dataset.tick);
      try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch { /* private window: the tick lasts until the page closes */ }
    });
  });
})();
