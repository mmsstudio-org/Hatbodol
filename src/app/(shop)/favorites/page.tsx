import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "প্রিয় তালিকা · Favorites · হাতবদল",
};

import FavoritesClient from "./_components/FavoritesClient";

export default function FavoritesPage() {
  return <FavoritesClient />;
}
