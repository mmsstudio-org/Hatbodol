# Tutor module

Tutors and guardian tutor-wanted posts for HatBodol. No reviews.

## Turn it on

1. `npx prisma db push` (never migrate, never force-reset).
2. `npm run db:seed` adds the `tutors` module flag (OFF), the
   `admin.tutors` permission and rate-limit defaults. Seed never
   overwrites existing home copy or module enabled state.
3. Admin > Modules: enable Tutors when ready. Books stays locked.
4. Admin > Tutors > Fee packages (also Site Settings > Tutors):
   name BN/EN, duration days, price (0 = free promo, claimable
   once per tutor), active toggle, sort order. Defaults created
   once when the table is empty: 30 days/100, 60/200, 90/300.
   Defaults carry stable keys (default-30/60/90) and are
   upserted by key, so parallel first reads cannot duplicate
   them. Re-running seed also removes duplicate default rows
   left by the old race, keeping the grant-referenced (else
   oldest) row and reassigning its free grants first. Admin
   edits to a default price/name are never overwritten.
5. Site Settings: donation payment methods are shown to tutors;
   payment verification config verifies TrxID + amount on the
   server only. The API URL, key and raw messages never reach
   the browser.
6. Telegram: bot token, admin chat id and webhook secret in Site
   Settings, then Set webhook with the public HTTPS URL. New
   tutor verification, guardian review and tutor reports arrive
   with Accept/Deny (and Suspend) buttons.

## Flows

- Tutor: Profile > My tutor profile. Create profile, optionally
  add your own public photo (upload or public Drive link,
  clearly separate from verification), submit 1-2 verification
  documents (student ID, academic proof, or optional NID; each
  an upload or a public Drive link), wait for admin/Telegram
  approval, then activate a free or paid package. Paid time
  bought before approval is banked and activates on approval.
  Expiry countdown and renew are on the dashboard. Availability
  and public-contact are switches; the account phone is the
  contact phone.
- Verification documents: uploads and Drive links are both
  stored encrypted in the database, viewable only by
  `admin.tutors` admins (audit-logged, no-store, per-document
  View buttons), and deleted on approve or reject. Only the
  verified mark and the decision audit stay. The original
  Drive file stays in the tutor Drive; the tutor is told to
  make it private after the decision.
- Salary: tutor expected salary and guardian wanted salary
  offer presets up to 30,000 BDT/month plus a typed custom
  amount, server-validated to at most 100,000. The public
  tutor filter offers budgets up to 30,000 and a
  more-than-20,000 band.
- Guardian: Profile > My tutor-wanted posts, or /tutors/wanted.
  Posts start in REVIEW and go public only after admin/Telegram
  approval. Reject reason is shown; edit and resubmit returns
  the post to REVIEW. Posts expire after 30 days; reopen also
  returns to REVIEW.
- Contact privacy: a tutor phone is public only if the tutor
  enables it. Otherwise phones are revealed both ways after an
  accepted contact request (guardian to tutor) or an accepted
  application (tutor to guardian post).
- Matching: subject 50 + class 30 + area/online 20. Guardian
  post detail and dashboard show matching tutors; the tutor
  dashboard shows matching guardian posts; new matches notify
  both sides in-app and by push, respecting preferences.
- Free access: Admin > Tutors, per tutor or any user. Choose a
  package or a custom valid-until date. Expiry is shown to the
  tutor and admin. A grant for a user without a profile applies
  when the profile is created.
- Reports: tutor detail report (fake/safety/contact misuse),
  handled in Admin > Tutors > Reports with resolve, dismiss or
  suspend. Suspend/reactivate/remove live on the tutor row.
- Homepage: after the books sections, up to 6 available verified
  tutors, View all to /tutors, guardian post CTA. Hidden when
  the module is OFF or no tutor qualifies. Nav modules dropdown
  gains Tutors and Tutor Wanted when enabled.

## Hero eyebrow and nationwide copy

The hero small text now promotes books, tuition/tutors and more
(BN+EN), editable in Site Settings home copy as "Hero eyebrow".
Existing databases may already hold the old seeded value; seed
does not overwrite it, so edit it once in Site Settings to see
the new text. Static defaults no longer name one city; real
area data (seed launch areas) and sample data intentionally
keep their real names.
