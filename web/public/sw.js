// FDE Journey's service worker (M6b, design spec 11.13 "The notification"). Plain JavaScript with
// no build step, scoped to "/". The Settings card registers it only after the person turns
// notifications on, never on a first visit.
//
// It does two things: shows a notice when the server sends one ("push"), and opens the app at the
// notice's page when it is tapped ("notificationclick"). There is no fetch handler and no cache, so
// it changes nothing about how pages load or work offline.
//
// Safety: a payload is only ever read as JSON data, never run. A tap only opens a path on this
// app's own origin; anything else opens /notifications. tests/unit/sw.test.ts runs this file in Node
// with a made-up `self`.
"use strict";

var APP_TITLE = "FDE Journey";
var FALLBACK_BODY = "Something new was added.";
var FALLBACK_PATH = "/notifications";
/** Next serves app/apple-icon.png here (180 px). No separate badge (lead decision 5). */
var ICON = "/apple-icon.png";
var BODY_MAX = 500;
var PATH_MAX = 2048;
var TAG = /^[A-Za-z0-9_-]{1,100}$/;

/**
 * A path on this app's origin to open, from untrusted input: it must start with "/" (not "//"),
 * and still be on `origin` once the browser's URL parser has read it (which drops tabs and line
 * breaks and reads "\" as "/"). The path the parser gives back must not start with "//" either:
 * "/.//evil.com" or "/a/..//evil.com" normalise to "//evil.com", which a later
 * `new URL(path, origin)` would read as another host. Anything else gives /notifications.
 */
function safePath(value, origin) {
  if (typeof value !== "string" || value.length === 0 || value.length > PATH_MAX) return FALLBACK_PATH;
  if (value.charAt(0) !== "/" || value.charAt(1) === "/" || value.charAt(1) === "\\") return FALLBACK_PATH;
  var url;
  try {
    url = new URL(value, origin);
  } catch {
    return FALLBACK_PATH;
  }
  if (url.origin !== origin) return FALLBACK_PATH;
  if (url.pathname.charAt(0) !== "/" || url.pathname.charAt(1) === "/" || url.pathname.charAt(1) === "\\") return FALLBACK_PATH;
  return url.pathname + url.search + url.hash;
}

/**
 * The notice to show for a push message's text: { title, options }. The title is always the app's
 * name. A missing or broken payload still shows a notice (browsers require one for every push):
 * "Something new was added.", opening /notifications.
 */
function notificationFrom(text, origin) {
  var data = null;
  if (typeof text === "string") {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) data = {};
  var body = typeof data.body === "string" && data.body.trim() !== "" ? data.body.slice(0, BODY_MAX) : FALLBACK_BODY;
  var options = {
    body: body,
    icon: ICON,
    renotify: false,
    data: { url: safePath(data.url, origin) },
  };
  // A repeat with the same tag replaces the earlier notice instead of stacking.
  if (typeof data.tag === "string" && TAG.test(data.tag)) options.tag = data.tag;
  return { title: APP_TITLE, options: options };
}

/**
 * Focus an open window of the app and take it to `path`; if there is none, or it can't be moved
 * there (a page this worker doesn't control yet), open a new one.
 */
function openApp(path) {
  var origin = self.location.origin;
  var url = new URL(path, origin);
  // Checked again where it's used: only ever a page of this app.
  var target = url.origin === origin ? url.href : new URL(FALLBACK_PATH, origin).href;
  return self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (windows) {
    var client = null;
    for (var i = 0; i < windows.length; i++) {
      if (new URL(windows[i].url).origin === origin) {
        client = windows[i];
        break;
      }
    }
    if (!client) return self.clients.openWindow(target);
    return Promise.resolve(client.focus())
      .then(function (focused) {
        var win = focused || client;
        if (typeof win.navigate !== "function") throw new Error("can't navigate");
        return win.navigate(target);
      })
      .then(function (moved) {
        if (!moved) return self.clients.openWindow(target);
        return moved;
      })
      .catch(function () {
        return self.clients.openWindow(target);
      });
  });
}

self.addEventListener("install", function () {
  // Nothing is cached, so a new version can take over at once.
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  // Lets a tap navigate the page that turned notifications on, without a reload first.
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", function (event) {
  var text = null;
  try {
    text = event.data ? event.data.text() : null;
  } catch {
    text = null;
  }
  var notice = notificationFrom(text, self.location.origin);
  event.waitUntil(self.registration.showNotification(notice.title, notice.options));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var data = event.notification.data;
  var path = safePath(data && typeof data === "object" ? data.url : null, self.location.origin);
  event.waitUntil(openApp(path));
});
