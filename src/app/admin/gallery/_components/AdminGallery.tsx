// HatBadal — admin Gallery management (13 Dec 2026).
// Photos and YouTube videos in one list: create/edit in a
// modal (type toggle, title BN/EN, rich-text description BN/EN,
// YouTube URL or photo upload), visible toggle, manual reorder
// with up/down buttons, delete behind the 2FA window. Permission
// admin.gallery; the API enforces it too.


"use client";

import { Btn, Pagination } from "@/components/ui";
import { AdminTitle } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal from "@/components/auth/TotpConfirmModal";
import { PER_PAGE, blankForm } from "./gallery-shared";
import { useAdminGallery } from "./useAdminGallery";
import GalleryList from "./GalleryList";
import { GalleryDeleteModal, GalleryFormModal } from "./GalleryModals";

export default function AdminGallery() {
  const g = useAdminGallery();
  const {
    x, page, setPage, total, totalPages,
    setForm, setDescLang, totpRetry, setTotpRetry,
  } = g;

  return (
    <div>
      <AdminTitle
        title={x("গ্যালারি", "Gallery")}
        sub={x(
          "ছবি ও YouTube ভিডিও: হোম পেজ ও গ্যালারি পেজে দেখাবে",
          "Photos and YouTube videos for the home page and Gallery page",
        )}
        actions={
          <Btn
            icon="Plus"
            onClick={() => {
              setDescLang("bn");
              setForm(blankForm());
            }}
          >
            {x("নতুন আইটেম", "New item")}
          </Btn>
        }
      />

      <GalleryList g={g} />

      <div className="mt-4">
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          perPage={PER_PAGE}
          onChange={setPage}
        />
      </div>

      <GalleryFormModal g={g} />

      <GalleryDeleteModal g={g} />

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
