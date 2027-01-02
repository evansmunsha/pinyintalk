// Keeps a small copy of the app for times without internet.
// Only public pages are kept, never a page of a signed in person, because other people may use the same phone.
// Change the version name when an icon, the offline page or the list changes. Phones then throw away the old copies.
const CACHE_NAME = "pinyin-talk-shell-v26";
const ICON = "/icons/icon-b-pin.svg";
// The game "Match the word" works without internet, so its page and its files are kept too. report-flag.js is the small flag on both plain pages.
const GAME = "/word-game.html";
const APP_SHELL = ["/offline.html", "/manifest.webmanifest", ICON, GAME, "/word-game.js", "/word-game-words.js", "/report-flag.js"];
const PUBLIC_PAGES = ["/", "/about", "/tone-guide"];

// True only for pages everybody may read without signing in.
const isPublicPage = (url) => !url.search && (PUBLIC_PAGES.includes(url.pathname) || url.pathname.startsWith("/legal/"));

// Saves the offline page and the icons. The first page is saved too, but a problem with it stops nothing.
async function fillShell() {
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(APP_SHELL);
  await cache.add("/").catch(() => undefined);
}

self.addEventListener("install", (event) => {
  event.waitUntil(fillShell().then(() => self.skipWaiting()));
});

// A new version removes every older copy, also the private pages that old versions kept.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim())
  );
});

// After a sign out everything was cleared (lib/offline-copies.ts). This puts the offline page back.
self.addEventListener("message", (event) => {
  if (event.data === "refill") event.waitUntil(fillShell().catch(() => undefined));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // The game: the copy on the phone, so the page and its files always fit together. A new CACHE_NAME brings a new game.
  if (request.mode === "navigate" && url.pathname === GAME) {
    event.respondWith(caches.match(GAME).then((cached) => cached || fetch(request)).catch(() => caches.match("/offline.html")));
    return;
  }

  // Pages: always from the internet. A saved copy is used only for public pages without internet.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.status === 200 && !response.redirected && isPublicPage(url)) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(url.pathname, copy)).catch(() => undefined));
          }
          return response;
        })
        .catch(async () => (isPublicPage(url) && (await caches.match(url.pathname))) || caches.match("/offline.html"))
    );
    return;
  }

  // The icons and the app description. Everything else goes to the internet as if this file did not exist.
  if (APP_SHELL.includes(url.pathname) || url.pathname.startsWith("/icons/")) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
  }
});

// ---------- Phone alerts ----------

// Only addresses inside this app may open.
function pageInApp(address) {
  try {
    const url = new URL(address || "/me/notifications", self.location.origin);
    return url.origin === self.location.origin ? url.href : self.location.origin + "/";
  } catch {
    return self.location.origin + "/";
  }
}

// An alert arrived, also when the app is closed. The words come from lib/phone-alerts.ts.
self.addEventListener("push", (event) => {
  let alert = {};
  try {
    alert = event.data ? event.data.json() : {};
  } catch {
    // Unreadable words. A simple alert is shown below.
  }
  const page = pageInApp(alert.url);
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      // The person is already looking at this page, for example a private chat. Then no alert is needed.
      if (alert.tag !== "test" && windows.some((window) => window.focused && window.url.split("#")[0] === page.split("#")[0])) return;
      return self.registration.showNotification(alert.title || "Pinyin Talk", {
        body: alert.body || "Nǐ yǒu xīn tōngzhī · You have something new.",
        icon: "/icons/icon-192.png",
        tag: alert.tag || "pinyin-talk",
        // "quiet": only the words of an alert that is already there change.
        renotify: !alert.quiet,
        data: { page },
      });
    })
  );
});

// A tap on the alert opens the right page. An open window of the app is used again.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const page = (event.notification.data && event.notification.data.page) || self.location.origin + "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (windows) => {
      const open = windows.find((window) => window.url === page) || windows[0];
      if (!open) return self.clients.openWindow(page);
      try {
        await open.focus();
        if (open.url !== page) await open.navigate(page);
      } catch {
        // Some browsers do not let us move an open window.
        await self.clients.openWindow(page);
      }
    })
  );
});
