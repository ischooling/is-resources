// Shows the school's web push notifications. The message is read straight from the push event, without the Firebase scripts: they
// would otherwise show nothing while the dashboard is the tab in front.
self.addEventListener("install", () => self.skipWaiting()); // an updated worker takes over at once

self.addEventListener("push", (event) => {
  const { notification = {}, data = {} } = event.data?.json() ?? {};
  event.waitUntil(
    self.registration.showNotification(notification.title || data.title || "New notification", {
      body: notification.body || data.body || "",
      icon: "/static/theme2/images/favicon.ico",
    }),
  );
});

// Back to the dashboard tab when one is open, else a new one.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((tabs) => (tabs.length ? tabs[0].focus() : self.clients.openWindow("/"))),
  );
});
