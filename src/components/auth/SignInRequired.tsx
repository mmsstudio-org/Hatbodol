// HatBodol — guest state for auth-required pages.
//
// When an auth-required page's API answers 401, the page shows
// this sign-in-first state (like the profile page always did),
// never a "could not load" error: nothing failed, the visitor
// just is not signed in yet. The button carries ?next= back to
// the page, and the login flow returns the user there after
// sign-in, TOTP and onboarding. Real load failures keep their
// own retry state on each page.

"use client";

import { useT2, type Bi } from "@/lib/i18n";
import { loginHref } from "@/lib/safe-next";
import { Empty, LinkBtn } from "@/components/ui";

export default function SignInRequired({
  nextPath,
  text,
  icon = "LogIn",
}: {
  /** Page to return to after sign-in, e.g. "/proposals". */
  nextPath: string;
  /** One line saying what needs sign-in, [Bangla, English]. */
  text: Bi;
  icon?: string;
}) {
  const x = useT2();
  return (
    <Empty
      icon={icon}
      title={x("আগে সাইন ইন করুন", "Sign in first")}
      text={x(text[0], text[1])}
      action={
        <LinkBtn href={loginHref(nextPath)} icon="LogIn">
          {x("সাইন ইন", "Sign in")}
        </LinkBtn>
      }
    />
  );
}
