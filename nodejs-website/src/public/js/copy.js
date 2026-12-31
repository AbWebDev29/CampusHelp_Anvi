// Copy one detail, or a whole section as "label: value" lines (Aadhaar is left out of a section).
(function () {
  'use strict';

  async function write(value) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(value);
    const area = document.createElement('textarea');
    area.value = value;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand('copy');
    area.remove();
    if (!copied) throw new Error('Clipboard copy failed');
    return undefined;
  }

  document.addEventListener('click', async (event) => {
    const button = event.target.closest('.copy-field-button, .copy-section');
    if (!button) return;
    const value = button.classList.contains('copy-section')
      ? Array.from(button.closest('.group').querySelectorAll('.f:not([data-private])'))
          .map((row) => `${row.dataset.label}: ${row.querySelector('[data-copy]').dataset.copy}`).join('\n')
      : button.dataset.copy;
    const label = button.textContent;
    try {
      await write(value);
      button.textContent = 'Copied';
      button.classList.add('ok');
      const note = document.querySelector('.note-up');
      if (note) { note.classList.remove('fly'); note.getBoundingClientRect(); note.classList.add('fly'); }
    } catch (error) {
      button.textContent = 'Retry';
    }
    button.disabled = true;
    window.setTimeout(() => { button.textContent = label; button.classList.remove('ok'); button.disabled = false; }, 1400);
  });
})();
