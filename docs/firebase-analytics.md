# HatBadal Firebase Analytics, Remote Config and Performance

Firebase Analytics, Remote Config maintenance mode and Performance
Monitoring are optional. They reuse the same public Firebase web
config as push notifications. With no web config, all three stay
off and the site works normally. A blank measurement ID turns
Analytics off only; Remote Config and Performance do not need a
measurement ID.

Push setup is in `docs/firebase-push.md`. Announcements stay in
the admin panel. Remote Config controls maintenance mode only.
App Check is not enabled.

## 1. Enable Analytics and copy the measurement ID

1. Open the Firebase Console and choose the HatBadal project.
2. If Analytics is not enabled yet, enable Google Analytics for
   the project and link or create a GA4 property.
3. Go to **Project settings > Your apps > Web app**.
4. Copy `measurementId`. It looks like `G-XXXXXXXXXX`.
5. Add it to `.env.local` locally, or to the Vercel environment
   variables in production:

```env
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID="G-XXXXXXXXXX"
```

The other `NEXT_PUBLIC_FIREBASE_*` web config values must also be
set. `NEXT_PUBLIC_` values are baked in at build time, so restart
the dev server locally or redeploy on Vercel after changing them.

Remote Config and Performance Monitoring reuse that web config.
They need no extra env var.

## 2. Admin toggles

In **Admin > Site Settings > Analytics**:

- **Enable Firebase Analytics** (`analytics_enabled`, default ON)
  controls Analytics collection at runtime.
- **Enable Firebase Performance** (`performance_enabled`, default
  ON) controls Performance Monitoring collection at runtime.

Turning a toggle off stops new collection from browsers that read
the updated setting. It does not delete data already sent to
Google.

## 3. What Analytics collects

Analytics records product events so the admin can see visits,
posts, proposals, sales and donations. Event parameters are
limited to non-personal values such as listing id, module,
category key, area slug, price, offer price, counts, language and
theme.

| Event | When it fires | Main parameters |
| --- | --- | --- |
| `page_view` | Every SPA route change | `page_path`, `page_title`, `page_location` without query string |
| `login` | Existing user signs in with Google | `method` |
| `sign_up` | New user signs in with Google | `method` |
| `onboarding_complete` | Onboarding is saved | `area_slug` |
| `search` | A debounced listing search is applied | safe `search_term` when not phone-like or email-like, `search_term_length`, `module`, `category`, `area_slug` |
| `view_item_list` | A listing list loads or filters change | `item_list_id`, `module`, `category`, `area_slug`, `sort`, `page`, `item_count`, `total_count`, `has_search` |
| `select_item` | A listing card is clicked | `item_id`, `module`, `category`, `area_slug`, `price`, `currency` |
| `view_item` | A listing detail loads | `item_id`, `module`, `category`, `area_slug`, `price`, `value`, `currency`, `status`, `proposal_count`, `has_photo`, `has_video` |
| `post_created` | A listing post succeeds | `module`, `category`, `area_slug`, `price`, `value`, `currency`, `has_photo`, `photo_count`, `has_video`, `condition` |
| `proposal_sent` | A proposal succeeds | `item_id`, `module`, `category`, `area_slug`, `offer_price`, `asking_price`, `value`, `currency` |
| `proposal_accepted` | Seller accepts a proposal | item, module, category, area, offer and asking price, `value`, `currency` |
| `proposal_reserved` | Same accept action, because accept reserves the buyer | Same as `proposal_accepted` |
| `proposal_declined` | Seller declines a proposal | item, module, category, area, prices, `blocked_buyer` |
| `proposal_released` | A reservation is released | item, module, category, area, prices where known |
| `sale_completed` | Seller or reserved buyer marks the sale complete | item, module, category, area, asking price, agreed `value`, `currency`, `actor_role` |
| `donation_verified` | Backend payment verification succeeds | `value`, `currency`, `share_name` |
| `blog_view` | Blog list or article loads | `view_type`, `slug`, `category`, `reading_minutes` for articles |
| `gallery_view` | Gallery page loads | `page_path` |
| `support_view` | Support page loads | `page_path` |
| `safety_view` | Safety page loads | `page_path` |
| `share` | Listing share link is copied | `method`, `content_type`, item, module, category, area |
| `add_to_favorite` | Favourite heart is turned on | item, module, category, price, currency |
| `remove_from_favorite` | Favourite heart is turned off | item, module, category, price, currency |
| `phone_verified` | SMS OTP verification succeeds | `method` |
| `push_permission_result` | Browser push permission is explicitly requested | `result` (`granted` or `denied`) |
| `language_change` | Language toggle changes | `language` |
| `theme_change` | Theme changes | `theme` |
| `module_view` | An enabled module list page loads | `module_key`, `page_path` |

There is no seller post-edit screen in the app, so there is no
`post_edited` event yet.

GA4 also records automatic first visit, session and engagement
events from the SDK. Manual SPA `page_view` is the source of
truth for route changes. In GA4 Enhanced Measurement, keep
history-change page views off to avoid double-counting page
views.

### User properties

Non-personal user properties only:

- `role`: `user`, `admin` or `super_admin`
- `language`: `bn` or `en`
- `theme`: `light`, `gray` or `dark`
- `home_area_slug`
- `phone_verified`: boolean

Account properties are cleared on logout. Language and theme stay
as browser preferences.

### Never collected

Analytics never receives name, email, phone number, address,
TrxID, password, token, proposal note, meetup text or contact
text. The client sanitiser drops sensitive keys and email-like or
phone-like string values as a second line of defence.

Donation amount is sent only as the anonymous conversion `value`
after backend verification succeeds. It is never sent with a
name, email or TrxID, and it never appears on the public donor
list.

Actions done by another person, an admin, Telegram or a cron job
cannot always be logged by the acting browser. For example, a
sale is logged by the seller or buyer who taps Mark as sold, not
by the other party.

## 4. View reports and mark conversions

Reports:

1. Firebase Console > **Analytics > Dashboard** for users,
   sessions, engagement and top events.
2. Firebase Console > **Analytics > Events** for event counts and
   parameters.
3. Google Analytics > **Reports > Engagement > Events** for GA4
   reporting, comparisons and explorations.

Mark these events as key events, formerly called conversions, in
GA4:

1. Open Google Analytics > **Admin > Data display > Key events**.
2. Create or mark `sale_completed`, `donation_verified` and
   `proposal_accepted`.
3. If an event has not appeared yet, send it once from the site,
   wait for it to show in Events, then mark it.

Custom parameters such as `module`, `category` and `area_slug`
may need custom dimensions in GA4 before they appear in standard
reports. Event `value` and `currency` work as conversion value
once the event is marked as a key event.

## 5. DebugView test

1. Pull the latest `muse` branch and run `npm install` if needed.
2. Set the Firebase web config and
   `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` in `.env.local`.
3. Run `npx prisma db push` for the schema changes in this batch,
   then start the dev server.
4. Open the site with `?analytics_debug=1`, for example
   `http://localhost:3000/?analytics_debug=1`.
5. Open Firebase Console > **Analytics > DebugView**, or Google
   Analytics > **Admin > DebugView**.
6. Browse listings, open a listing, search, sign in, send a
   proposal and complete a test sale or donation. Events should
   appear in DebugView within seconds.
7. Remove `analytics_debug=1` for normal use. The debug flag can
   also be stored with
   `localStorage.setItem("hb_analytics_debug", "1")` and removed
   with `localStorage.removeItem("hb_analytics_debug")`.

If nothing appears, check that the measurement ID is present,
the Analytics toggle is ON, the browser is not blocking Google
Analytics, and the dev server was restarted after env changes.

## 6. Remote Config maintenance mode

Remote Config controls maintenance mode only. The parameters are:

| Parameter | Type | Default |
| --- | --- | --- |
| `maintenance_enabled` | BOOLEAN | `false` |
| `maintenance_message_bn` | STRING | Bangla maintenance message in code |
| `maintenance_message_en` | STRING | English maintenance message in code |
| `maintenance_until` | STRING | empty |

Setup:

1. Firebase Console > **Remote Config**.
2. Import the JSON template from the bottom of **Admin > Site
   Settings**, or add the four parameters manually with the exact
   names, types and defaults above.
3. Press **Publish**.
4. To start maintenance, set `maintenance_enabled` to `true`,
   edit the messages and `maintenance_until` if needed, then
   Publish again.
5. To end maintenance, set it to `false` and Publish.

When maintenance is on, public visitors see a clean maintenance
screen in their language, with the until text when set. Logged-in
Admin and Super Admin users bypass it and see the site normally
with a small maintenance banner. The login page stays reachable
so admin can sign in.

The client fetches and activates Remote Config with a minimum
fetch interval of 5 minutes in production and 1 minute in
development. Fetch failure or missing Firebase config fails open:
the site stays completely normal.

## 7. Performance Monitoring

Performance Monitoring initializes in the browser after hydration
when the Firebase web config is present and
`performance_enabled` is ON. It never blocks rendering.
Unconfigured Firebase means a complete no-op.

Automatic traces include page load and network requests. Custom
traces:

- `post_create`: listing post submission request.
- `proposal_submit`: proposal submission request.

View results in Firebase Console > **Performance**. Data can take
some time to appear after the first traces. Keep ad
personalization and Google Signals off unless the privacy policy
is updated first.
