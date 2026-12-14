// Never cache a signed-in page or API response.
const cacheName = "cvp-shell-v2";
const home = "/career-visibility-playbook/dashboard";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches.open(cacheName).then((c) => c.addAll(["./offline.html", "./offline.js", "./icon-192.png", "./icon-512.png"])),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches
        .keys()
        .then((keys) =>
          Promise.all(keys.filter((k) => k.startsWith("cvp-shell-") && k !== cacheName).map((k) => caches.delete(k))),
        ),
    ]),
  ),
);
self.addEventListener("fetch", (e) => {
  if (new URL(e.request.url).pathname === "/career-visibility-playbook/offline.js")
    return e.respondWith(caches.match("./offline.js"));
  if (e.request.mode === "navigate" && new URL(e.request.url).pathname.startsWith("/career-visibility-playbook/"))
    e.respondWith(fetch(e.request).catch(() => caches.match("./offline.html")));
});
self.addEventListener("push", (e) =>
  e.waitUntil(
    self.registration.showNotification("Buggle Learn", {
      body: e.data?.text() || "Open your playbook",
      icon: "./icon-192.png",
    }),
  ),
);
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow(home));
});
