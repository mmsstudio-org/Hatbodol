// HatBodol — admin Areas form, delete and toggle-confirm modals.

"use client";

import { num } from "@/lib/i18n";
import { Btn, Field, Switch } from "@/components/ui";
import { LEVEL_LABEL } from "./areas-shared";
import type { useAdminAreas } from "./useAdminAreas";

type Areas = ReturnType<typeof useAdminAreas>;

export function AreaFormModal({ a }: { a: Areas }) {
  const { x, form, setForm, addLevel, formError, formBusy, submitForm } = a;
  return (
    <>
{/* Create / edit modal */}
{form && (
  <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
    <button
      type="button"
      aria-label={x("বন্ধ", "Close")}
      onClick={() => setForm(null)}
      className="absolute inset-0 bg-black/50"
    />
    <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-4 w-full sm:w-[440px]">
      <h3 className="font-serif font-bold text-[19px]">
        {form.mode === "create"
          ? addLevel
            ? x(
                `${x(LEVEL_LABEL[addLevel][0], LEVEL_LABEL[addLevel][1])} যোগ করুন`,
                `Add ${LEVEL_LABEL[addLevel][1]}`,
              )
            : x("যোগ করুন", "Add")
          : x("নাম বদলান", "Rename")}
      </h3>
      <div className="grid gap-3">
        <Field label={x("নাম (বাংলা)", "Name (Bangla)")}>
          <input
            value={form.nameBn}
            onChange={(e) => setForm({ ...form, nameBn: e.target.value })}
            placeholder={x("যেমন: মিরপুর", "e.g. Mirpur")}
            className="w-full h-11 px-3 rounded-[8px] bg-surface border border-line outline-none focus:border-accent text-[15px]"
          />
        </Field>
        <Field label={x("নাম (English)", "Name (English)")}>
          <input
            value={form.nameEn}
            onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
            placeholder="e.g. Mirpur"
            className="w-full h-11 px-3 rounded-[8px] bg-surface border border-line outline-none focus:border-accent text-[15px]"
          />
        </Field>
      </div>
      {formError && (
        <p className="text-[13px] text-bad">
          {x(
            "দুটি নামই দিতে হবে। সংরক্ষণ করা যায়নি।",
            "Both names are required. Could not save.",
          )}
        </p>
      )}
      <div className="flex gap-2 justify-end">
        <Btn v="secondary" onClick={() => setForm(null)}>
          {x("বাতিল", "Cancel")}
        </Btn>
        <Btn
          st={formBusy ? "disabled" : "default"}
          onClick={() => void submitForm()}
        >
          {formBusy
            ? x("চলছে…", "Working…")
            : form.mode === "create"
              ? x("যোগ করুন", "Add")
              : x("সংরক্ষণ করুন", "Save")}
        </Btn>
      </div>
    </div>
  </div>

      )}
    </>
  );
}

export function AreaDeleteModal({ a }: { a: Areas }) {
  const { x, lang, del, setDel, delForce, setDelForce, delBusy, totpRetry, submitDelete } = a;
  return (
    <>
{/* Delete modal (hidden while the TOTP modal is open; the
    target row and the force checkbox stay as the user set
    them, so the retry deletes exactly what was confirmed) */}
{del && !totpRetry && (
  <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
    <button
      type="button"
      aria-label={x("বন্ধ", "Close")}
      onClick={() => setDel(null)}
      className="absolute inset-0 bg-black/50"
    />
    <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-4 w-full sm:w-[440px]">
      <h3 className="font-serif font-bold text-[19px]">
        {x("মুছে ফেলবেন?", "Delete this?")}
      </h3>
      <p className="text-[14px] text-muted">
        <b className="text-ink">{x(del.nameBn, del.nameEn)}</b>
        {del.childrenCount > 0
          ? x(
              ` এর ভেতরে ${num(del.childrenCount, lang)}টি এলাকা আছে। এগুলো না মুছে এটি মোছা যাবে না।`,
              ` has ${del.childrenCount} areas inside. It cannot be deleted without removing them.`,
            )
          : x(" মুছে ফেললে আর ফেরত আসবে না।", " This cannot be undone.")}
      </p>
      {del.childrenCount > 0 && (
        <div className="flex items-center gap-3 text-[14px]">
          <Switch on={delForce} onChange={setDelForce} />
          <span>
            {x(
              `ভেতরের ${num(del.childrenCount, lang)}টি এলাকাসহ সব মুছে ফেলুন`,
              `Delete everything inside too (${del.childrenCount})`,
            )}
          </span>
        </div>
      )}
      <div className="flex gap-2 justify-end">
        <Btn v="secondary" onClick={() => setDel(null)}>
          {x("বাতিল", "Cancel")}
        </Btn>
        <Btn
          v="danger"
          st={delBusy || (del.childrenCount > 0 && !delForce) ? "disabled" : "default"}
          onClick={() => void submitDelete()}
        >
          {delBusy ? x("চলছে…", "Working…") : x("মুছে ফেলুন", "Delete")}
        </Btn>
      </div>
    </div>
  </div>

      )}
    </>
  );
}

export function AreaConfirmModal({ a }: { a: Areas }) {
  const { x, lang, confirm, setConfirm, toggling, doToggle } = a;
  return (
    <>
{/* Confirmation modal */}
{confirm && (
  <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
    <button
      type="button"
      aria-label={x("বন্ধ", "Close")}
      onClick={() => setConfirm(null)}
      className="absolute inset-0 bg-black/50"
    />
    <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-4 w-full sm:w-[440px]">
      <h3 className="font-serif font-bold text-[19px]">
        {confirm.next
          ? x("এলাকাটি চালু করবেন?", "Enable this area?")
          : x("এলাকাটি বন্ধ করবেন?", "Disable this area?")}
      </h3>
      <p className="text-[14px] text-muted">
        <b className="text-ink">{x(confirm.row.nameBn, confirm.row.nameEn)}</b>
        {confirm.next
          ? x(
              " চালু হলে এটি আবার সব জায়গায় দেখাবে। উপরের লেভেল বন্ধ থাকলে অবশ্য এটি তখনো লুকানো থাকবে।",
              " will show everywhere again. If a parent level is off, it stays hidden until the parent is on.",
            )
          : x(
              ` বন্ধ হলে এটি এবং এর ভেতরের ${num(confirm.descendants, lang)}টি এলাকা সব জায়গায় লুকিয়ে যাবে, পাবলিক পিকার, অনবোর্ডিং ও পোস্ট ফ্লোতে আর আসবে না। ডাটা মুছবে না, পরে আবার চালু করা যাবে।`,
              ` will hide it and its ${confirm.descendants} inner areas everywhere. They will no longer appear in public pickers, onboarding or the post flow. Nothing is deleted; it can be enabled again later.`,
            )}
      </p>
      <div className="flex gap-2 justify-end">
        <Btn v="secondary" onClick={() => setConfirm(null)}>
          {x("বাতিল", "Cancel")}
        </Btn>
        <Btn
          v={confirm.next ? "primary" : "danger"}
          st={toggling ? "disabled" : "default"}
          onClick={() => void doToggle()}
        >
          {toggling
            ? x("চলছে…", "Working…")
            : confirm.next
              ? x("চালু করুন", "Enable")
              : x("বন্ধ করুন", "Disable")}
        </Btn>
      </div>
    </div>
  </div>

      )}
    </>
  );
}

