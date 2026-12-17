"use client";

// HatBadal — role management modals: create/edit role, assigned
// users + picker, delete confirm, TOTP retry.
// Split out of RolesClient.tsx; behaviour unchanged.

import { num } from "@/lib/i18n";
import { Btn, Modal, Pagination, Switch, SkeletonModalList } from "@/components/ui";
import TotpConfirmModal from "@/components/auth/TotpConfirmModal";
import { GROUPS, PER_PAGE } from "./roles-shared";
import type { RolesState } from "./useRoles";

export default function RolesModals({ state }: { state: RolesState }) {
  const {
    x, lang, totpRetry, setTotpRetry, busy, editing, setEditing, labelBn,
    setLabelBn, labelEn, setLabelEn, roleKey, setRoleKey, picked,
    setPicked, deleteTarget, setDeleteTarget, usersRole, setUsersRole,
    usersPage, setUsersPage, search, setSearch, searchPage, setSearchPage,
    catalogue, assignedQuery, searchQuery, saveRole, deleteRole, assign,
    unassign,
  } = state;
  return (
    <>
      {/* Create / edit role */}
      {editing && (
        <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setEditing(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full md:w-4/5 lg:w-3/4 xl:w-2/3">
            <Modal
              title={
                editing === "new"
                  ? x("নতুন রোল তৈরি করুন", "Create a new role")
                  : x("রোল সম্পাদনা", "Edit role")
              }
              sub={x(
                "নাম দিন, তারপর এই রোলের অনুমতিগুলো চালু করুন।",
                "Give it a name, then switch on the permissions this role gets.",
              )}
              onClose={() => setEditing(null)}
              closeLabel={x("বন্ধ", "Close")}
              w="w-full"
              foot={
                <>
                  <span className="mr-auto text-[12.5px] text-muted">
                    {labelBn.trim() && labelEn.trim()
                      ? x(
                          `অনুমতি বাছাই: ${num(picked.length, lang)}টি`,
                          `${picked.length} permission${picked.length === 1 ? "" : "s"} selected`,
                        )
                      : x(
                          "বাংলা ও ইংরেজি নাম দুটোই লাগবে।",
                          "Both the Bangla and English name are required.",
                        )}
                  </span>
                  <Btn v="secondary" onClick={() => setEditing(null)}>
                    {x("ক্যানসেল", "Cancel")}
                  </Btn>
                  <Btn
                    icon={editing === "new" ? "Plus" : "Check"}
                    st={busy || !labelBn.trim() || !labelEn.trim() ? "disabled" : "default"}
                    onClick={() => void saveRole()}
                  >
                    {busy
                      ? x("সংরক্ষণ হচ্ছে…", "Saving…")
                      : editing === "new"
                        ? x("রোল তৈরি করুন", "Create role")
                        : x("সংরক্ষণ করুন", "Save changes")}
                  </Btn>
                </>
              }
            >
              <div className="grid gap-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5 content-start">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-semibold">
                        {x("বাংলা নাম", "Bangla name")}{" "}
                        <span className="text-bad" aria-hidden>
                          *
                        </span>
                      </span>
                      <span className="text-[11.5px] text-muted tabular-nums">
                        {num(labelBn.length, lang)}/{num(60, lang)}
                      </span>
                    </span>
                    <input
                      value={labelBn}
                      autoFocus
                      maxLength={60}
                      onChange={(e) => setLabelBn(e.target.value)}
                      placeholder={x("যেমন: সহায়তা দল", "e.g. সহায়তা দল")}
                      className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent w-full"
                    />
                  </label>
                  <label className="grid gap-1.5 content-start">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-semibold">
                        {x("ইংরেজি নাম", "English name")}{" "}
                        <span className="text-bad" aria-hidden>
                          *
                        </span>
                      </span>
                      <span className="text-[11.5px] text-muted tabular-nums">
                        {num(labelEn.length, lang)}/{num(60, lang)}
                      </span>
                    </span>
                    <input
                      value={labelEn}
                      maxLength={60}
                      onChange={(e) => setLabelEn(e.target.value)}
                      placeholder={x("যেমন: Support Team", "e.g. Support Team")}
                      className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent w-full"
                    />
                  </label>
                </div>
                {editing === "new" && (
                  <label className="grid gap-1.5 sm:w-1/2">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-semibold">
                        {x("কী (ঐচ্ছিক)", "Key (optional)")}
                      </span>
                      <span className="text-[11.5px] text-muted tabular-nums">
                        {num(roleKey.length, lang)}/{num(40, lang)}
                      </span>
                    </span>
                    <input
                      value={roleKey}
                      maxLength={40}
                      onChange={(e) => setRoleKey(e.target.value)}
                      placeholder="support-team"
                      className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent w-full font-mono"
                    />
                    <span className="text-[12px] text-muted">
                      {x(
                        "খালি রাখলে ইংরেজি নাম থেকে তৈরি হবে। ছোট হাতের ইংরেজি অক্ষর, সংখ্যা আর হাইফেন।",
                        "Leave empty to build it from the English name. Lowercase letters, numbers and hyphens.",
                      )}
                    </span>
                  </label>
                )}
                <h4 className="text-[13px] font-semibold">
                  {x("অনুমতি", "Permissions")}
                </h4>
                <div className="columns-1 md:columns-2 gap-3">
                  {GROUPS.map((group) => {
                    const items = catalogue.filter((c) => group.match(c.key));
                    if (items.length === 0) return null;
                    const groupOn = items.filter((c) => picked.includes(c.key)).length;
                    return (
                      <section
                        key={group.id}
                        className="mb-3 break-inside-avoid rounded-lg border border-line bg-surface2/50 p-3 grid gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="text-[13px] font-semibold">
                            {x(group.title[0], group.title[1])}
                          </h5>
                          <span className="text-[11.5px] text-muted tabular-nums">
                            {num(groupOn, lang)}/{num(items.length, lang)}
                          </span>
                        </div>
                        {items.map((info) => {
                          const on = picked.includes(info.key);
                          return (
                            <div
                              key={info.key}
                              className="flex items-center justify-between gap-3 rounded-[8px] border border-line bg-surface px-3 py-2.5"
                            >
                              <span className="grid min-w-0">
                                <span className="text-[14px] font-medium leading-snug">
                                  {x(info.labelBn, info.labelEn)}
                                </span>
                                <span className="text-[11px] text-muted font-mono break-all">
                                  {info.key}
                                </span>
                              </span>
                              <Switch
                                on={on}
                                ariaLabel={x(info.labelBn, info.labelEn)}
                                onChange={(v) =>
                                  setPicked((prev) =>
                                    v
                                      ? [...prev, info.key]
                                      : prev.filter((k) => k !== info.key),
                                  )
                                }
                              />
                            </div>
                          );
                        })}
                      </section>
                    );
                  })}
                </div>
              </div>
            </Modal>
          </div>
        </div>
      )}

      {/* Assigned users + picker */}
      {usersRole && (
        <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setUsersRole(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full md:w-3/4 lg:w-2/3 xl:w-3/5">
            <Modal
              title={`${x(usersRole.labelBn, usersRole.labelEn)} · ${x("ব্যবহারকারী", "Users")}`}
              sub={x(
                "এই রোলের ব্যবহারকারী দেখুন, নতুন কাউকে যোগ করুন বা সরিয়ে দিন।",
                "See who has this role, assign someone new, or remove them.",
              )}
              onClose={() => setUsersRole(null)}
              closeLabel={x("বন্ধ", "Close")}
              w="w-full"
              foot={
                <Btn v="secondary" onClick={() => setUsersRole(null)}>
                  {x("বন্ধ", "Close")}
                </Btn>
              }
            >
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <b className="text-[13px]">
                    {x("যোগ করা ব্যবহারকারী", "Assigned users")}
                  </b>
                  {assignedQuery.isPending ? (
<SkeletonModalList rows={3} label={x("যোগ করা ব্যবহারকারী লোড হচ্ছে", "Loading assigned users")} />
                  ) : (assignedQuery.data?.items.length ?? 0) === 0 ? (
                    <p className="text-[13px] text-muted">
                      {x("এখনো কেউ যোগ হয়নি।", "Nobody assigned yet.")}
                    </p>
                  ) : (
                    <>
                      {assignedQuery.data?.items.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between gap-3 py-1"
                        >
                          <span className="grid min-w-0">
                            <span className="text-[14px] truncate">{u.name}</span>
                            <span className="text-[12px] text-muted truncate">
                              {u.email ?? ""} · {u.role}
                            </span>
                          </span>
                          <Btn
                            v="danger"
                            size="sm"
                            st={busy ? "disabled" : "default"}
                            onClick={() => void unassign(u)}
                          >
                            {x("সরান", "Remove")}
                          </Btn>
                        </div>
                      ))}
                      <Pagination
                        page={usersPage}
                        totalPages={assignedQuery.data?.totalPages ?? 1}
                        total={assignedQuery.data?.total}
                        perPage={PER_PAGE}
                        onChange={setUsersPage}
                      />
                    </>
                  )}
                </div>
                <div className="grid gap-2">
                  <b className="text-[13px]">
                    {x("ব্যবহারকারী খুঁজে যোগ করুন", "Find and assign a user")}
                  </b>
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setSearchPage(1);
                    }}
                    placeholder={x("নাম, ইমেইল বা ফোন…", "Name, email or phone…")}
                    className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
                  />
                  {search.trim().length >= 2 &&
                    (searchQuery.isPending ? (
<SkeletonModalList rows={3} label={x("ব্যবহারকারী খোঁজা হচ্ছে", "Searching users")} />
                    ) : (searchQuery.data?.items.length ?? 0) === 0 ? (
                      <p className="text-[13px] text-muted">
                        {x("কেউ পাওয়া যায়নি।", "No user found.")}
                      </p>
                    ) : (
                      <>
                        {searchQuery.data?.items.map((u) => (
                          <div
                            key={u.id}
                            className="flex items-center justify-between gap-3 py-1"
                          >
                            <span className="grid min-w-0">
                              <span className="text-[14px] truncate">{u.name}</span>
                              <span className="text-[12px] text-muted truncate">
                                {u.email ?? ""} · {u.role}
                              </span>
                            </span>
                            <Btn
                              size="sm"
                              st={busy ? "disabled" : "default"}
                              onClick={() => void assign(u)}
                            >
                              {x("যোগ করুন", "Assign")}
                            </Btn>
                          </div>
                        ))}
                        <Pagination
                          page={searchPage}
                          totalPages={searchQuery.data?.totalPages ?? 1}
                          total={searchQuery.data?.total}
                          perPage={PER_PAGE}
                          onChange={setSearchPage}
                        />
                      </>
                    ))}
                </div>
              </div>
            </Modal>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteTarget && (
        <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setDeleteTarget(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full sm:w-2/3 lg:w-1/2 xl:w-2/5">
            <Modal
              title={x("রোল মুছবেন?", "Delete this role?")}
              onClose={() => setDeleteTarget(null)}
              closeLabel={x("বন্ধ", "Close")}
              w="w-full"
              foot={
                <>
                  <Btn v="secondary" onClick={() => setDeleteTarget(null)}>
                    {x("ক্যানসেল", "Cancel")}
                  </Btn>
                  <Btn
                    v="danger"
                    st={busy ? "disabled" : "default"}
                    onClick={() => void deleteRole()}
                  >
                    {x("মুছে ফেলুন", "Delete")}
                  </Btn>
                </>
              }
            >
              <p className="text-[14px]">
                {x(
                  "রোলটি আর এর সব ব্যবহারকারী-যোগ মুছে যাবে। অডিট লগে রেকর্ড থাকবে।",
                  "The role and all its user assignments will be deleted. The audit log keeps a record.",
                )}
              </p>
              <p className="text-[14px] font-semibold mt-2">
                {x(deleteTarget.labelBn, deleteTarget.labelEn)}
              </p>
            </Modal>
          </div>
        </div>
      )}

      {totpRetry && (
        <TotpConfirmModal
          title={x("আগে যাচাই করুন", "Verify first")}
          onClose={() => setTotpRetry(null)}
          onVerified={() => {
            const retry = totpRetry;
            setTotpRetry(null);
            retry();
          }}
        />
      )}
    </>
  );
}
