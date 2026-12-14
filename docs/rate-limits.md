# Rate limits and OTP protection

All limits are admin-set in Site Settings, TECHNICAL segment.
The Phone card holds the OTP limits, the Rate limits and security
card holds the API limits. Every field is a whole number; saving
outside its range is rejected. A value of 0 turns that one limit
off (unlimited). That is an explicit admin choice: no default is 0.

## Phone OTP

Checked before any SMS is sent, by counting PhoneVerification rows
in the database, so the limits hold across accounts and across
serverless instances:

| Setting | Default | Meaning |
| --- | --- | --- |
| `otp_phone_hourly_limit` | 3 | Codes to the same phone number per hour, all accounts combined |
| `otp_phone_daily_limit` | 5 | Codes to the same phone number per 24 hours; the same cap applies per account |
| `otp_ip_hourly_limit` | 10 | Code requests from the same IP per hour, any number |

The existing 60 second resend cooldown per account stays. The
requesting IP is stored only as a SHA-256 hash (`ipHash`).
Blocked requests return 429 with a Bangla and English message, a
`code` (`cooldown`, `hourly_limit`, `ip_limit`, `daily_limit`),
`retryAfterSeconds`, and a `Retry-After` header. No SMS is sent
for a blocked request, which is the point: the SMS quota is
protected before the gateway is called.

## Sensitive API endpoints

Per user and per IP, per hour, sliding window:

| Endpoint | Bucket | User default | IP default |
| --- | --- | --- | --- |
| Sign-in POST, TOTP challenge/verify, OTP confirm | `auth_signin` / `auth_check` | 30 | 60 |
| `POST /api/proposals` | `proposal_create` | 20 | 60 |
| `POST /api/listings` | `listing_create` | 10 | 30 |
| `POST /api/reports` | `report_create` | 10 | 30 |
| `POST /api/donations` (TrxID verify) | `donation_verify` | 10 | 30 |
| `POST /api/favorites` | `favorite_toggle` | 120 | 300 |
| `POST /api/uploads` | `upload` | 60 | 120 |

Setting keys follow `rate_limit_<action>_user_per_hour` and
`rate_limit_<action>_ip_per_hour` (auth, proposal, listing,
report, donation, favorite, upload). Blocked requests return 429
with a Bangla and English message, `code: "rate_limited"`,
`retryAfterSeconds`, and a `Retry-After` header. A blocked attempt
is not recorded, so retrying does not extend the window.

## How counting works, honestly

Counters are DB-backed: each allowed attempt writes one
`RateLimitHit` row per subject (user id, hashed IP), and a check
counts rows inside the window. This is deliberate. An in-memory
counter on Vercel would live per serverless instance, reset on
cold starts, and multiply the real limit by the instance count.

Known limits of this design:

- Check-then-insert is not atomic, so a burst of truly parallel
  requests can overshoot a limit by a few. It stops sustained
  abuse and quota burn, which is the goal; it is not a hard
  concurrency gate.
- If the database read fails, the API limiter fails open so a DB
  hiccup never locks everyone out. OTP is stricter: its counts
  are part of the OTP flow itself, so a DB failure stops the
  request before any SMS.
- IP limits trust the first `x-forwarded-for` entry (then
  `cf-connecting-ip`, then `x-real-ip`), which is correct behind
  Vercel's proxy. Shared IPs (campus NAT, mobile carrier NAT)
  share one IP budget, which is why IP defaults are higher than
  user defaults.
- Expired `RateLimitHit` rows are deleted opportunistically for
  the bucket being checked; no cron is needed.
