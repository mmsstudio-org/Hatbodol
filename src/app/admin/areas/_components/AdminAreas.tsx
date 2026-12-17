// HatBadal — admin Areas panel, rebuilt on the database.
// Drill-down: Divisions → click one → its Districts → Upazilas →
// Areas → Sub-areas. ANY row can be opened, even one with no children
// yet, so an admin can always add a child under it. Every level has a
// toggle switch. Toggling asks for confirmation first and explains the
// effect: turning a parent OFF hides it and all of its descendants
// everywhere (public pickers, onboarding, post flow) until it is
// turned back on. Mobile first, responsive, container width via the
// admin shell.

"use client";

import { Btn, Pagination } from "@/components/ui";
import { AdminTitle } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal from "@/components/auth/TotpConfirmModal";
import { LEVEL_LABEL, PER_PAGE } from "./areas-shared";
import { useAdminAreas } from "./useAdminAreas";
import AreasList from "./AreasList";
import {
  AreaConfirmModal, AreaDeleteModal, AreaFormModal,
} from "./AreasModals";

export default function AdminAreas() {
  const a = useAdminAreas();
  const {
    x, page, setPage, total, totalPages, addLevel,
    setForm, totpRetry, setTotpRetry,
  } = a;

  return (
    <div>
      <AdminTitle
        title={x("এলাকা ব্যবস্থাপনা", "Area Management")}
        sub={x(
          "বিভাগ, জেলা, উপজেলা ও এলাকা চালু বা বন্ধ করুন। উপরের লেভেল বন্ধ থাকলে ভেতরের সব লেভেল সব জায়গায় লুকানো থাকে। এলাকা ম্যানুয়ালি যোগ করা হয়, পোস্ট অফিস কোনো লেভেল নয়।",
          "Enable or disable divisions, districts, upazilas and areas. When a parent level is off, everything inside it stays hidden everywhere. Areas are added manually, post offices are not a level.",
        )}
        actions={
          addLevel ? (
            <Btn
              size="sm"
              icon="Plus"
              onClick={() => setForm({ mode: "create", nameBn: "", nameEn: "" })}
            >
              {x(
                `${x(LEVEL_LABEL[addLevel][0], LEVEL_LABEL[addLevel][1])} যোগ করুন`,
                `Add ${LEVEL_LABEL[addLevel][1]}`,
              )}
            </Btn>
          ) : undefined
        }
      />

      <AreasList a={a} />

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

      {addLevel && (
        <p className="mt-3 text-[13px] text-muted">
          {x(
            "কোনো একটিতে ক্লিক করলে তার ভেতরের লেভেল দেখাবে। ভেতরে কিছু না থাকলেও ঢোকা যায়।",
            "Click one to see the level inside it. You can open one even when it is empty.",
          )}
        </p>
      )}

      <AreaFormModal a={a} />

      <AreaDeleteModal a={a} />

      {/* TOTP check for the delete: after a correct code the same
          delete (same row, same force choice) runs once. Closing
          it brings the delete confirm back. */}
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

      <AreaConfirmModal a={a} />
    </div>
  );
}
