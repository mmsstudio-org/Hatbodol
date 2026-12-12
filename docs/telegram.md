# HatBodol Telegram Bot

Approve / decline listings from Telegram. When someone posts a listing
and it waits for review, the bot sends a message to a Telegram
channel/group with the title, price and area, plus **অনুমোদন করুন**
and **প্রত্যাখ্যান করুন** buttons and a **দেখুন** button that opens
the listing on the site. Tapping a button updates the
listing in the database, notifies the seller, writes an audit log
entry (`listing.telegram_approve` / `listing.telegram_decline`) and
edits the message to show the decision.

When a listing is approved it can also be posted to the Telegram
channel automatically — see [Channel posting](#6-channel-posting)
below. That is OFF by default.

The bot does **not** exist yet. Nothing below is live until the
user creates it. The code is built so it works the moment the
token and IDs are pasted into Site Settings.

## 1. Create the bot

1. Open Telegram and talk to **@BotFather**.
2. Send `/newbot`, follow the prompts (name, username).
3. BotFather replies with the bot token, like
   `123456789:AAEhBOweik6ad9r_QXMENQjcrGbqCr6y`. Keep it secret.

## 2. Create the channel or group

1. Create a Telegram channel (or a group) for review notices.
2. Add the bot as an **admin** of the channel/group, so it can post.
3. Get the chat ID:
   - **Channel:** forward a message from the channel to
     **@userinfobot** or **@getmyid_bot**; the channel ID looks like
     `-1001234567890` (channels start with `-100`).
   - **Group:** add **@getmyid_bot** to the group; it replies with
     the group ID (a negative number like `-123456789`).
   - Or open `https://api.telegram.org/bot<token>/getUpdates` in a
     browser after sending a message in the group/channel, and read
     `chat.id` from the JSON.

## 3. Paste the settings

Admin > Site Settings > Technical (Super Admin only):

| Setting | Value |
| --- | --- |
| `telegram_bot_token` | The BotFather token (secret, stored encrypted) |
| `telegram_channel_id` | Public channel ID (`-100…`) for approved-listing posts; review fallback only when no chat ID is set |
| `telegram_chat_id` | Admin group/private chat ID for review messages; this wins over the channel for Approve/Decline |
| `telegram_channel_enabled` | OFF by default. ON = approved listings are also posted to the channel (section 6) |
| `telegram_webhook_url` | The webhook URL, prefilled with the site URL + `/api/telegram/webhook` |
| `telegram_webhook_secret` | Any long random string, e.g. from `openssl rand -hex 32` |

Save the section first. Test message and Set webhook always use
saved settings, not unsaved edits. Saving purges the settings cache.

## 4. Set the webhook

No Postman or curl needed. In Admin > Site Settings > Telegram,
the **ওয়েবহুক URL** field is already prefilled with the site URL +
`/api/telegram/webhook` (edit it if the site lives somewhere else),
then press **ওয়েবহুক সেট করুন** (Set webhook). The button calls
Telegram's `setWebhook` with that URL and the webhook secret from
step 3 (sent as `secret_token`; omitted when the secret is empty),
and shows a success / failure toast. The same section shows the
current webhook state from Telegram's `getWebhookInfo`: the URL
Telegram has, pending updates, and the last error if any. The URL
must be public HTTPS. Telegram servers cannot reach
`http://localhost:3000`, a LAN address, or any private URL, so on a
local Mac use a public HTTPS tunnel to port 3000 or the deployed
domain, put `<public-url>/api/telegram/webhook` in the field, Save,
then press Set webhook again. Pending updates mean callback
delivery is failing. After changing the webhook secret, Save and
press Set webhook again or callbacks will fail secret verification.
The settings section also shows the last Telegram failure and
success recorded by the site.

The manual way still works, if you ever need it. Replace
`<domain>` with the real domain and `<secret>` with the webhook
secret from step 3:

```bash
curl -X POST "https://api.telegram.org/bot<token>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://<domain>/api/telegram/webhook",
    "secret_token": "<secret>"
  }'
```

Telegram answers `{"ok":true,"result":true,"description":"Webhook was set"}`.

The webhook also accepts the secret as a query parameter,
`https://<domain>/api/telegram/webhook?secret=<secret>`, but the
header form above is the recommended one. When
`telegram_webhook_secret` is empty the webhook accepts requests
without verification — set the secret before going live.

Check the webhook state any time:

```bash
curl "https://api.telegram.org/bot<token>/getWebhookInfo"
```

## 5. Test

0. **Quick check first:** in Admin > Site Settings > Telegram, press
   **টেস্ট মেসেজ পাঠান** (Send test message). A test message with
   the same Approve / Decline buttons lands in the channel/group,
   plus a **দেখুন** button that opens the site home when the site
   URL is public HTTPS. On localhost that View button is omitted on
   purpose, because Telegram can reject the whole message for a
   non-public inline URL; Approve/Decline still send.
   Tapping either button answers "টেস্ট বাটন কাজ করছে" and rewrites
   the message — it changes NO listing, notification or audit row.
   If the send fails, the admin panel now shows Telegram's own
   error description; use it to fix the token, chat/channel ID, or
   bot admin permission.

1. Post a listing as a normal (not trusted) user, so it lands in
   REVIEW. Trusted users (2+ confirmed deals) go live at once and
   are never announced.
2. The bot posts the review message to the channel/group within
   seconds.
3. Tap **অনুমোদন করুন**: the listing becomes ACTIVE, the seller is
   notified in-app, the audit log gains a
   `listing.telegram_approve` entry, and the Telegram message is
   edited to say it was approved.
4. Tap **প্রত্যাখ্যান করুন** on another pending listing: it becomes
   REJECTED, the seller is notified, and the message is edited to
   say it was declined.
5. Tapping a button on a listing that was already decided answers
   "এই বিজ্ঞাপনের সিদ্ধান্ত আগেই নেওয়া হয়েছে" and changes nothing.

## 6. Channel posting

When a listing is approved and becomes ACTIVE, it can also be
posted to the configured Telegram channel — but only if the admin
turns it on: Site Settings > Telegram >
**চ্যানেলে বিজ্ঞাপন পোস্ট করুন** (`telegram_channel_enabled`,
default OFF). The channel gets nothing until then.

The post carries PUBLIC info only: the product photo (first
listing image, when it has a public URL), title, description
(truncated to ~300 characters), price, and a **দেখুন** button
linking to the listing. No seller name, phone or address, ever.
When there is no usable photo URL the post is a text message
with the same button.

The post is fired from all three approve paths — the Telegram
Approve button, Admin > Review approve, and bulk approve — and
is fire-and-forget: a Telegram failure never blocks or breaks
the approval. It is NOT sent for trusted users whose listings go
live at once without review. The channel post always goes to
`telegram_channel_id`; when no channel ID is set, nothing is
posted. The "দেখুন" button is omitted when no site URL is known
(`NEXTAUTH_URL`); it never links to a broken address.

## What happens when Telegram is not set up

- No token: `notifyListingForReview` returns false and posting works
  exactly as before. No error is shown to the poster.
- Telegram unreachable or the token wrong: the same — the listing
  is saved, the notification is skipped, and the admin review queue
  in Admin > Review still works.
- Webhook not set: buttons do nothing until step 4 is done.

## Files

- `src/lib/telegram.ts` — Bot API calls, message text, config,
  channel posting (`postListingToChannel`), webhook set / status
- `src/app/api/telegram/webhook/route.ts` — callback handler
  (also posts approved listings to the channel)
- `src/app/api/admin/review/[id]/route.ts` and
  `src/app/api/admin/review/route.ts` — admin approve / bulk
  approve (also post approved listings to the channel)
- `src/app/api/admin/settings/telegram-test/route.ts` — test message
- `src/app/api/admin/settings/telegram-set-webhook/route.ts` —
  one-click `setWebhook` (Super Admin only)
- `src/app/api/admin/settings/telegram-webhook-status/route.ts` —
  `getWebhookInfo` status (Super Admin only)
- `src/app/api/listings/route.ts` — fires the notification on REVIEW
- `src/lib/site-settings.ts` — `telegram_*` keys in
  `DEFAULT_TECHNICAL_SETTINGS`
