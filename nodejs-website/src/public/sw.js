// Shows deadline reminders. It stores nothing and does not touch page loading.
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data.json(); } catch { /* shown with the defaults */ }
  event.waitUntil(self.registration.showNotification(data.title || 'CampusHelp deadline', { body: data.body || 'Open your deadlines.', icon: '/img/icon-192.png', data: { url: data.url || '/deadlines' } }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(new URL(event.notification.data.url, self.location.origin).href));
});
