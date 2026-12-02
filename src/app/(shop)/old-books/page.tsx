import { redirect } from "next/navigation";

/** Friendly alias: /old-books points to the used-book marketplace. */
export default function OldBooksAliasPage() {
  redirect("/listings");
}
