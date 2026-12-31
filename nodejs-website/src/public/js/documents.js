// Files are sent and removed in the background: reloading would wipe unsaved details.
(function () {
  'use strict';
  const status = document.getElementById('documentStatus');

  async function send(url, options, done) {
    status.textContent = 'Saving…';
    try {
      const response = await fetch(url, options);
      if (response.redirected) throw new Error('You are logged out. Log in from a new tab, then try again.');
      const reply = await response.json();
      if (!response.ok) throw new Error(reply.error);
      done();
    } catch (error) {
      status.textContent = error instanceof SyntaxError || !error.message ? 'That did not work. Try again.' : error.message;
    }
  }

  document.querySelectorAll('input[type=file][data-kind]').forEach((input) => {
    const saved = input.parentNode.querySelector('.saved');
    input.addEventListener('change', () => {
      const file = input.files[0];
      if (!file) return;
      if (file.size > 1024 * 1024) { status.textContent = 'That file is over 1 MB. Choose a smaller one.'; return; }
      send(`/documents/${input.dataset.kind}`, { method: 'POST', headers: { 'content-type': file.type }, body: file }, () => {
        saved.hidden = false;
        status.textContent = '✓ File saved.';
      });
    });
    saved.querySelector('[data-remove]').addEventListener('click', () => {
      send(`/documents/${input.dataset.kind}/delete`, { method: 'POST', headers: { accept: 'application/json' } }, () => {
        saved.hidden = true;
        input.value = '';
        status.textContent = 'File removed.';
      });
    });
  });
})();
