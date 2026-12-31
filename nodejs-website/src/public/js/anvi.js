// The "Anvi" chat button and panel. Text is always inserted as text, never as HTML.
(function () {
  'use strict';

  const box = document.createElement('div');
  box.className = 'anvi';
  box.innerHTML = `<section class="anvi-panel" id="anviPanel" aria-label="Chat with Anvi" hidden>
      <header><strong>Anvi</strong><span>College and application questions</span><button type="button" aria-label="Close chat">Close</button></header>
      <div class="anvi-log" role="log" aria-live="polite"></div>
      <form><label class="sr" for="anviInput">Your question</label><textarea id="anviInput" rows="2" maxlength="2000" required></textarea><button type="submit" class="btn">Ask</button></form>
      <p class="anvi-note">Anvi is an AI and can be wrong. Check dates on the official site. Don’t type Aadhaar, phone or password details.</p>
    </section>
    <button type="button" class="btn anvi-open" aria-expanded="false" aria-controls="anviPanel">Ask Anvi</button>`;
  document.body.appendChild(box);

  const panel = box.querySelector('.anvi-panel');
  const openButton = box.querySelector('.anvi-open');
  const log = box.querySelector('.anvi-log');
  const form = box.querySelector('form');
  const input = box.querySelector('textarea');
  const send = form.querySelector('button');
  const history = [];

  function add(who, text) {
    const message = document.createElement('p');
    message.className = `anvi-${who}`;
    message.textContent = text;
    log.appendChild(message);
    log.scrollTop = log.scrollHeight;
    return message;
  }
  add('bot', 'Hi, I’m Anvi. Ask me about colleges, entrance exams or your applications.');

  function toggle(show) {
    panel.hidden = !show;
    openButton.hidden = show;
    openButton.setAttribute('aria-expanded', String(show));
    (show ? input : openButton).focus();
  }
  openButton.addEventListener('click', () => toggle(true));
  panel.querySelector('header button').addEventListener('click', () => toggle(false));
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { event.stopPropagation(); toggle(false); }
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || send.disabled) return;
    add('user', question);
    input.value = '';
    send.disabled = true;
    const waiting = add('bot', 'Thinking…');
    try {
      const response = await fetch('/api/anvi', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ history: [...history, { role: 'user', content: question }] })
      });
      const reply = await response.json();
      if (!response.ok) throw new Error(reply.error);
      history.push({ role: 'user', content: question }, { role: 'assistant', content: reply.answer });
      waiting.textContent = reply.answer;
      reply.sources.forEach((source) => {
        const link = document.createElement('a');
        link.href = source.url;
        link.textContent = source.title;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        waiting.appendChild(link);
      });
    } catch (error) {
      waiting.textContent = error.message && !(error instanceof SyntaxError) ? error.message : 'Anvi could not answer just now.';
      input.value = question;
    }
    send.disabled = false;
    log.scrollTop = log.scrollHeight;
  });
})();
