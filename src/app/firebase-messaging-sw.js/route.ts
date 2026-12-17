// HatBadal — Firebase messaging service worker.
// GET /firebase-messaging-sw.js serves the background push worker
// with the public Firebase config injected from env, so no config
// is hardcoded in a static file. Only NEXT_PUBLIC values are used;
// server secrets never appear here. When unconfigured it serves a
// harmless no-op worker.

import { firebaseClientConfig, isFirebaseClientConfigured } from "@/lib/push-shared";

const FIREBASE_JS_VERSION = "13.5.0";

export function GET(request: Request) {
  void new URL(request.url).searchParams.get("t");
  const config = firebaseClientConfig(process.env);
  const configured = isFirebaseClientConfigured(process.env);
  const body = configured
    ? `
importScripts("https://www.gstatic.com/firebasejs/${FIREBASE_JS_VERSION}/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/${FIREBASE_JS_VERSION}/firebase-messaging-compat.js");

firebase.initializeApp(${JSON.stringify({
        apiKey: config.apiKey,
        authDomain: config.authDomain,
        projectId: config.projectId,
        storageBucket: config.storageBucket,
        messagingSenderId: config.messagingSenderId,
        appId: config.appId,
      })});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = (payload.notification && payload.notification.title) || "HatBadal";
  const options = {
    body: (payload.notification && payload.notification.body) || "",
    icon: "/logo.png",
    data: { url: (payload.data && payload.data.url) || "/notifications" },
  };
  self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/notifications";
  const url = new URL(target, self.location.origin).href;
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (new URL(client.url).origin === self.location.origin && "focus" in client) {
          if ("navigate" in client) client.navigate(url);
          return client.focus();
        }
      }
      return clients.openWindow(url);
    })
  );
});
`
    : "// Firebase push is not configured on this deployment.\n";
  return new Response(body, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache",
      "Service-Worker-Allowed": "/",
    },
  });
}
