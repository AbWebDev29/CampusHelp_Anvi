// Reminders in this browser, and copying the calendar link.
(function () {
  'use strict';
  const button = document.getElementById('remindButton');
  const message = document.getElementById('remindMsg');
  const copy = document.getElementById('copyLink');

  if (copy) copy.addEventListener('click', async () => {
    const field = document.getElementById('calendarLink');
    try { await navigator.clipboard.writeText(field.value); copy.textContent = 'Copied'; } catch { field.select(); }
  });

  const isIphone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    button.hidden = true;
    message.textContent = isIphone
      ? 'On an iPhone or iPad, press Share, then Add to Home Screen. Open CampusHelp from there to turn reminders on.'
      : 'This browser cannot show reminders. Use the calendar instead.';
    return;
  }

  const send = async (path, body) => {
    const response = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (response.status === 403) throw new Error((await response.json()).error);
    if (response.redirected || !response.ok) throw new Error('');
  };
  const bytes = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (character) => character.charCodeAt(0));
  let subscription = null;
  const show = (text) => {
    button.textContent = subscription ? 'Turn reminders off' : 'Turn reminders on';
    button.disabled = false;
    if (text !== undefined) message.textContent = text;
  };

  navigator.serviceWorker.register('/sw.js')
    .then((registration) => registration.pushManager.getSubscription())
    .then(async (saved) => {
      // Sent again on each visit, in case another account used this browser
      subscription = saved;
      if (saved) await send('/reminders', saved.toJSON());
      show(saved ? 'Reminders are on in this browser.' : '');
    })
    .catch(() => show('Reminders could not be checked. Try again later.'));

  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      if (subscription) {
        await send('/reminders/off', { endpoint: subscription.endpoint });
        await subscription.unsubscribe();
        subscription = null;
        show('Reminders are off in this browser.');
        return;
      }
      if (await Notification.requestPermission() !== 'granted') {
        show('Your browser is blocking notifications for this site. Allow them in its settings first.');
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const created = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(button.dataset.key) });
      await send('/reminders', created.toJSON());
      subscription = created;
      show('Reminders are on: 7, 3 and 1 days before, and on the day.');
    } catch (err) {
      show(subscription === null && err.message.includes('Account page') ? err.message : 'That did not work. Check your connection and try again.');
    }
  });
})();
