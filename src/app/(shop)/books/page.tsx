import { redirect } from "next/navigation";

/** Friendly alias: /books points to the used-book marketplace. */
export default function BooksAliasPage() {
  redirect("/listings");
}
