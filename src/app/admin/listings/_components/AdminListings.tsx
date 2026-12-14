// HatBodol — admin listings, wired to the real database.
// Status filter + search, paginated. Hide / unhide / reject /
// revert a sold listing back to Active /
// delete, every action audit-logged on the server.

"use client";

import { Badge, Pagination } from "@/components/ui";
import { AdminTitle } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal from "@/components/auth/TotpConfirmModal";
import { PER_PAGE } from "./listings-shared";
import { useAdminListings } from "./useAdminListings";
import ListingsFilterBar from "./ListingsFilterBar";
import ListingsList from "./ListingsList";
import ListingsModals from "./ListingsModals";

export default function AdminListings() {
  const a = useAdminListings();
  const {
    x, page, setPage, total, totalPages, totpRetry, setTotpRetry,
  } = a;

  return (
    <div>
      <AdminTitle
        title={x("বিজ্ঞাপন", "Listings")}
        sub={x("সব বিজ্ঞাপন দেখুন ও ব্যবস্থা নিন", "View all listings and take action")}
      />

      <ListingsFilterBar a={a} />

      <ListingsList a={a} />

      <div className="mt-4">
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          perPage={PER_PAGE}
          onChange={(p) => {
            setPage(p);
          }}
        />
      </div>

      <div className="mt-4">
        <Badge t="mute" icon="Info">
          {x("অপসারণের কারণ অডিট লগে থাকবে", "Removal reasons are kept in the audit log")}
        </Badge>
      </div>

      <ListingsModals a={a} />

      {totpRetry && (
        <TotpConfirmModal
          onClose={() => setTotpRetry(null)}
          onVerified={() => {
            const retry = totpRetry;
            setTotpRetry(null);
            retry();
          }}
        />
      )}

    </div>
  );
}
