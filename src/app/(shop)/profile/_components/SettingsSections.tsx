// HatBadal — settings sections inside the profile page.
// Settings merged into Profile (13 Dec 2026): /settings redirects to
// /profile#settings and these cards render under that heading.
// Every control here is real: notification toggles persist through
// PATCH /api/profile, the area picker preselects the saved area and
// never auto-overwrites it, phone and OTP go through the existing
// profile phone APIs with localized errors, and account deletion
// calls DELETE /api/profile behind a confirm dialog.


// Split into one file per card under ./settings/; this module
// re-exports them so existing imports keep working.

export { formatNextAllowed } from "./settings/settings-shared";
export { DisplayNameCard } from "./settings/DisplayNameCard";
export { AppearanceCard } from "./settings/AppearanceCard";
export { NotificationPrefsCard } from "./settings/NotificationPrefsCard";
export { AreaCard } from "./settings/AreaCard";
export { PhoneCard } from "./settings/PhoneCard";
export { ModulesCard } from "./settings/ModulesCard";
export { DangerZoneCard } from "./settings/DangerZoneCard";
export { TwoFactorCard } from "./settings/TwoFactorCard";
