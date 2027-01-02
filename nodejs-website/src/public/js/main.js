(function () {
  'use strict';

  // On narrow screens the page links scroll sideways; start at the current one.
  const current = document.querySelector('.top [aria-current]');
  if (current) current.parentNode.scrollLeft = current.offsetLeft - current.parentNode.offsetLeft - 40;

  // Welcome page: the link list and the books on the reader's head light up together.
  document.querySelectorAll('.go a').forEach((link) => {
    const book = document.querySelector('.' + link.dataset.b);
    const set = (on) => () => [link, book].forEach((el) => el.classList.toggle('up', on));
    [link, book].forEach((el) => {
      ['pointerenter', 'focus'].forEach((type) => el.addEventListener(type, set(true)));
      ['pointerleave', 'blur'].forEach((type) => el.addEventListener(type, set(false)));
    });
  });

  // A failed login re-renders the page, so bring the message into view.
  const alert = document.querySelector('#login .alert');
  if (alert) document.getElementById('login').scrollIntoView();

  const contact = document.getElementById('contactForm');
  if (contact) contact.addEventListener('submit', async (event) => {
    event.preventDefault();
    const note = document.getElementById('contactMsg');
    const button = contact.querySelector('button');
    button.disabled = true;
    note.textContent = 'Sending…';
    try {
      const response = await fetch('/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(contact)))
      });
      const reply = await response.json();
      if (response.ok) contact.reset();
      note.textContent = response.ok ? 'Message sent. Thank you!' : reply.error;
    } catch (err) {
      note.textContent = 'Your message was not sent. Please try again later.';
    }
    button.disabled = false;
  });

  // Profile page: one book rises for every fifth of the form.
  const profile = document.getElementById('profileForm');
  if (profile) {
    const fields = Array.from(profile.querySelectorAll('[data-field]:not([data-optional])'));
    const books = Array.from(document.getElementById('shelf').children);
    const done = (field) => field.hasAttribute('data-saved') || Array.from(field.querySelectorAll('input, select')).every((el) => el.value.trim());
    const update = () => {
      const filled = fields.filter(done).length;
      document.getElementById('count').textContent = `${filled} of ${fields.length} details filled`;
      books.forEach((book, i) => book.classList.toggle('in-place', filled >= Math.ceil((i + 1) * fields.length / books.length)));
    };
    profile.addEventListener('input', update);
    window.addEventListener('pageshow', update);
    update();
  }
})();
