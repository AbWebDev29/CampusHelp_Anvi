// Each section is sent on its own without leaving the page, so nothing typed elsewhere is lost.
(function () {
  'use strict';
  let dirty = new Set();

  document.querySelectorAll('form.section').forEach((form) => {
    const message = form.querySelector('.msg');
    form.addEventListener('input', () => { dirty.add(form); message.textContent = ''; });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const body = new URLSearchParams(new FormData(form));
      const consent = document.getElementById('consent');
      if (consent) {
        if (!consent.checked) {
          message.textContent = 'Tick the consent box at the top first.';
          consent.focus();
          return;
        }
        body.set('consent', 'yes');
      }
      message.textContent = 'Saving…';
      try {
        const response = await fetch(form.action, { method: 'POST', body });
        if (response.redirected) throw new Error('You are logged out. Log in from a new tab, then press Save again.');
        const reply = await response.json();
        if (!response.ok) throw new Error(reply.error);
        dirty.delete(form);
        message.textContent = `✓ ${reply.message}`;
        const aadhaar = reply.aadhaar && form.querySelector('[data-field=adharNumber]');
        if (aadhaar) {
          aadhaar.setAttribute('data-saved', '');
          aadhaar.querySelector('input').value = '';
          aadhaar.querySelector('input').required = false;
          let hint = aadhaar.querySelector('small');
          if (!hint) hint = aadhaar.appendChild(document.createElement('small'));
          hint.textContent = `Saved: ${reply.aadhaar}. Leave blank to keep it.`;
        }
      } catch (error) {
        message.textContent = error instanceof SyntaxError || error instanceof TypeError ? 'Could not save. Check your connection and try again.' : error.message;
      }
    });
  });

  window.addEventListener('beforeunload', (event) => { if (dirty.size) event.preventDefault(); });
})();
