# HatBadal Firebase Push Notifications (FCM)

Push notifications are optional. With no Firebase env values set,
push silently stays off and in-app notifications work exactly as
before. This guide sets it up end to end.

## 1. Create the Firebase project

1. Open the [Firebase Console](https://console.firebase.google.com).
2. **Add project**, name it (for example `hatbadal`), and finish
   the wizard. Google Analytics is not needed for push. Analytics, Remote Config maintenance and Performance Monitoring are covered in `docs/firebase-analytics.md`.

## 2. Add a Web app and copy the web config

1. In the project overview, click the **Web** icon (`</>`) to add
   a web app. Name it `HatBadal Web`. Firebase Hosting is not
   needed.
2. Firebase shows a `firebaseConfig` object. Copy each value into
   `.env.local` (local) or the Vercel environment variables
   (production):

```env
NEXT_PUBLIC_FIREBASE_API_KEY="..."
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-project"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="your-project.firebasestorage.app"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="1234567890"
NEXT_PUBLIC_FIREBASE_APP_ID="1:1234567890:web:abcdef"
# Optional, Analytics only. See docs/firebase-analytics.md.
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID="G-XXXXXXXXXX"
```

These are public values. They are safe in the browser.

## 3. Generate the Web Push VAPID key pair

1. Firebase Console > **Project settings** (gear icon) > **Cloud
   Messaging** tab.
2. Under **Web configuration**, click **Generate key pair**.
3. Copy the public key:

```env
NEXT_PUBLIC_FIREBASE_VAPID_KEY="B..."
```

## 4. Create the service account private key (server secret)

1. Firebase Console > **Project settings** > **Service accounts**
   tab.
2. Click **Generate new private key** and confirm. A JSON file
   downloads. Treat it like a password; never commit it.
3. From the JSON, copy `project_id`, `client_email` and
   `private_key` into the server env:

```env
FIREBASE_PROJECT_ID="your-project"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

Keep the private key on **one line**, in quotes, with the literal
`\n` escapes exactly as they appear in the JSON. The server turns
them back into real newlines. These three values are secrets:
server env only, never `NEXT_PUBLIC_`, never in the browser.

## 5. Database and restart

```bash
npx prisma db push
```

This creates the `PushToken` table and the user push toggle column
(plus any other pending schema changes). This project never uses
migration files.

Then restart the dev server, or redeploy on Vercel so the new env
values load. `NEXT_PUBLIC_` values are baked in at build time, so
production needs a fresh deploy after changing them.

## 6. Test it

1. Open the site over **HTTPS** (or `http://localhost` for local
   development; push does not work on plain HTTP domains).
2. Sign in with Google. A friendly card asks to turn on
   notifications. Tap **Enable** and allow the browser prompt.
   Guests never see this prompt.
3. Go to **Settings > Push notifications** and tap **Send a test
   notification**. It should arrive on this device.
4. Close the tab and send another test from a second device or
   browser signed in to the same account, or trigger a real event
   (a proposal from another account). Tapping the notification
   opens the relevant page.

If the card does not appear: check the toggle in Settings is on,
the browser permission is not blocked (site settings in the
browser), and Admin > Site Settings > Push notifications shows
"Firebase push is configured". Dismissing the card hides it for
7 days; Settings can always turn push on later.

## How it works

- **Tokens per device.** Each browser/device gets one FCM token,
  stored as a `PushToken` row. A user can have many devices;
  sending targets all of them. The same browser signing in as a
  different user reassigns the token row to the new user.
- **Logout.** Signing out removes this browser's token and
  unsubscribes it from the topic, so the next person on a shared
  browser never receives the previous user's pushes. If removal
  fails, reassignment at the next login still protects.
- **Token refresh.** When permission is already granted, the app
  silently re-registers at most once a day per user/device,
  refreshing `lastSeenAt`. A changed token re-registers and
  re-subscribes to the topic.
- **All-users topic.** Every registered token is subscribed
  server-side to the FCM topic `all_users`. Admin broadcasts
  (Site Settings > Push notifications, permission
  `site_settings.technical`, TOTP window required) send to that
  topic and are audit-logged. Logout, toggle off, token removal,
  pruning and stale cleanup unsubscribe.
- **Master toggle.** Settings > Push notifications. Off removes
  every device token and stops the prompt until turned back on.
- **Events.** Proposal received, accepted/reserved, declined with
  reason, released, sale completed, listing approved/rejected,
  report updates and reservation expiry all create the in-app
  notification and send a push in the user's language with a deep
  link. Foreground pushes show a toast and refresh the bell.
- **Sample data.** `npm run db:seed:sample` creates in-app
  notification rows only. It registers no push tokens and sends no
  FCM messages, so sample notifications never reach a device. See
  `docs/sample-data.md`.
- **Pruning and cleanup.** Tokens FCM reports as dead are deleted
  on send. A daily cron deletes tokens not seen for the retention
  period (Site Settings > Cleanup, default 90 days) and sold
  listing images older than the sold retention (default 30 days).

## Production notes (Vercel)

- Set every variable above in Vercel > Project > Settings >
  Environment Variables, for Production (and Preview if wanted),
  then redeploy.
- Push needs the production domain on HTTPS, which Vercel
  provides. Add the domain in Firebase Console > Authentication
  is not needed; FCM web push works on any HTTPS origin with the
  VAPID key.
- The service worker is served from `/firebase-messaging-sw.js`
  with the public config injected from env. No static file to edit.
