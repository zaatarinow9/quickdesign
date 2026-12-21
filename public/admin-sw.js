/* QuickDesign Verwaltung – Desktop-Benachrichtigungen (Web Push)
 * Zeigt Benachrichtigungen als System-Hinweis (Windows/macOS), auch wenn die Verwaltung geschlossen ist.
 * Klick öffnet die passende Seite (vorhandenes Fenster wird wiederverwendet). Zähler auf dem App-Symbol (PWA).
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const ICON = "/admin-icon-192.png";
const BADGE = "/admin-badge-96.png";

async function updateBadge() {
  try {
    const list = await self.registration.getNotifications();
    if (self.navigator.setAppBadge) {
      if (list.length) await self.navigator.setAppBadge(list.length);
      else await self.navigator.clearAppBadge();
    }
  } catch {
    /* nicht unterstützt */
  }
}

self.addEventListener("push", (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {
    d = { title: event.data ? event.data.text() : "QuickDesign" };
  }
  const title = d.title || "QuickDesign";
  event.waitUntil(
    (async () => {
      await self.registration.showNotification(title, {
        body: d.body || "",
        icon: ICON,
        badge: BADGE,
        tag: d.tag || undefined,
        renotify: !!d.tag,
        // Chat: bleibt stehen, bis man draufklickt (Windows/macOS), mit Ton
        requireInteraction: !!d.sticky,
        silent: false,
        vibrate: d.sticky ? [200, 100, 200] : undefined,
        timestamp: Date.now(),
        data: { url: d.url || "/admin", id: d.id, category: d.category },
      });
      await updateBadge();
      // offene Verwaltung informieren (Ton, Glocke aktualisieren)
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const w of wins) w.postMessage({ type: "qd-push", title, body: d.body || "", category: d.category, url: d.url });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/admin", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const admin = wins.find((w) => new URL(w.url).pathname.startsWith("/admin"));
      if (admin) {
        await admin.focus();
        try {
          await admin.navigate(url);
        } catch {
          admin.postMessage({ type: "qd-open", url });
        }
      } else {
        await self.clients.openWindow(url);
      }
      await updateBadge();
    })(),
  );
});

self.addEventListener("notificationclose", (event) => event.waitUntil(updateBadge()));

// Abo wurde vom Browser erneuert → offene Verwaltung meldet das neue Abo an
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const w of wins) w.postMessage({ type: "qd-resubscribe" });
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "qd-clear-badge") {
    event.waitUntil(
      (async () => {
        for (const n of await self.registration.getNotifications()) n.close();
        await updateBadge();
      })(),
    );
  }
});
