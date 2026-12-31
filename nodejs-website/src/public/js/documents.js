// Each chosen file is sent on its own; the page reloads to show it as saved.
(function () {
  'use strict';
  const status = document.getElementById('documentStatus');
  document.querySelectorAll('input[type=file][data-kind]').forEach((input) => {
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      if (file.size > 1024 * 1024) { status.textContent = 'That file is over 1 MB. Choose a smaller one.'; return; }
      status.textContent = 'Saving…';
      try {
        const response = await fetch(`/documents/${input.dataset.kind}`, { method: 'POST', headers: { 'content-type': file.type }, body: file });
        const reply = await response.json();
        if (!response.ok) throw new Error(reply.error);
        window.location.hash = 'documents';
        window.location.reload();
      } catch (error) {
        status.textContent = error instanceof SyntaxError || !error.message ? 'The file could not be saved.' : error.message;
      }
    });
  });
})();
