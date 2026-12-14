// HatBodol — role management (fix batch 4). Super Admin only; the
// API enforces it and this page shows the same gate. A separate
// panel (not inside Site Settings): list roles, create a role,
// toggle its permissions, delete it, assign/unassign users.
// Documentation and Site Settings permissions are grantable here;
// without a grant they stay Super Admin only. Every change is a
// sensitive action: when the 15-minute TOTP window has expired the
// API answers needTwoFactor, the code modal opens, and the same
// action retries after a correct code.


"use client";

import { num } from "@/lib/i18n";
import { Badge, Btn, Icon, Pagination, SkeletonCardGrid } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import { PER_PAGE } from "./roles-shared";
import { useRoles } from "./useRoles";
import RolesModals from "./RolesModals";

export default function RolesClient() {
  const state = useRoles();
  const {
    x, lang, page, setPage, setDeleteTarget, setUsersRole, setUsersPage,
    setSearch, setSearchPage, rolesQuery, roles, totalPages, pageRoles,
    openCreate, openEdit, permLabel,
  } = state;

  if (rolesQuery.isError) {
    return (
      <Card className="text-center py-12 grid gap-2 justify-items-center">
        <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
          <Icon n="Lock" s={24} />
        </span>
        <div className="font-serif font-bold text-[17px]">
          {x("শুধু Super Admin", "Super Admin only")}
        </div>
        <p className="text-[14px] text-muted">
          {x(
            "রোল ব্যবস্থাপনা শুধু Super Admin করতে পারেন।",
            "Only a Super Admin can manage roles.",
          )}
        </p>
      </Card>
    );
  }

  return (
    <div>
      <AdminTitle
        title={x("রোল", "Roles")}
        sub={x(
          "রোল তৈরি করুন, অনুমতি ঠিক করুন, ব্যবহারকারী যোগ করুন। ডকুমেন্টেশন ও সাইট সেটিংস অনুমতি দিলেই খুলবে।",
          "Create roles, set permissions, assign users. Documentation and Site Settings open only with a grant.",
        )}
        actions={
          <Btn size="sm" icon="Plus" onClick={openCreate}>
            {x("নতুন রোল", "New role")}
          </Btn>
        }
      />

      {rolesQuery.isPending ? (
<SkeletonCardGrid cards={4} image={false} label={x("রোল লোড হচ্ছে", "Loading roles")} className="grid gap-4 lg:grid-cols-2" />
      ) : roles.length === 0 ? (
        <Card className="py-12 grid gap-3 justify-items-center text-center">
          <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
            <Icon n="Users" s={24} />
          </span>
          <b className="font-serif text-[17px]">
            {x("এখনো কোনো রোল তৈরি হয়নি", "No roles created yet")}
          </b>
          <p className="text-[14px] text-muted sm:w-2/3 lg:w-1/2">
            {x(
              "রোল বানিয়ে ঠিক করুন কে কোন অংশ দেখতে বা বদলাতে পারবে। অনুমতি না পাওয়া পর্যন্ত সবকিছু শুধু Super Admin-এর হাতে থাকে।",
              "Create a role to decide who can see or change each part. Until a permission is granted, everything stays with the Super Admin.",
            )}
          </p>
          <Btn icon="Plus" onClick={openCreate}>
            {x("প্রথম রোল তৈরি করুন", "Create the first role")}
          </Btn>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2 items-stretch">
            {pageRoles.map((role) => (
              <Card
                key={role.id}
                className={`grid gap-3 content-start h-full ${pageRoles.length === 1 ? "lg:col-span-2" : ""}`}
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <span className="grid gap-0.5">
                    <b className="flex items-center gap-2 flex-wrap">
                      {x(role.labelBn, role.labelEn)}
                      {role.isSystem && (
                        <Badge t="acc">{x("সিস্টেম", "System")}</Badge>
                      )}
                    </b>
                    <span className="text-[12px] text-muted tabular-nums">
                      {x("ব্যবহারকারী", "Users")}: {num(role.userCount, lang)}
                      {" · "}
                      {x("অনুমতি", "Permissions")}: {num(role.permissions.length, lang)}
                    </span>
                  </span>
                  <span className="flex gap-1.5 flex-wrap">
                    <Btn v="secondary" size="sm" icon="Pencil" onClick={() => openEdit(role)}>
                      {x("সম্পাদনা", "Edit")}
                    </Btn>
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Users"
                      onClick={() => {
                        setUsersRole(role);
                        setUsersPage(1);
                        setSearch("");
                        setSearchPage(1);
                      }}
                    >
                      {x("ব্যবহারকারী", "Users")}
                    </Btn>
                    {!role.isSystem && (
                      <Btn v="danger" size="sm" icon="Trash2" onClick={() => setDeleteTarget(role)}>
                        {x("মুছুন", "Delete")}
                      </Btn>
                    )}
                  </span>
                </div>
                {role.permissions.length === 0 ? (
                  <p className="text-[13px] text-muted">
                    {x("কোনো অনুমতি নেই।", "No permissions.")}
                  </p>
                ) : (
                  <div className="flex gap-1.5 flex-wrap">
                    {role.permissions.map((key) => (
                      <Badge key={key}>{permLabel(key)}</Badge>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
          <div className="mt-4">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={roles.length}
              perPage={PER_PAGE}
              onChange={setPage}
            />
          </div>
        </>
      )}

      <RolesModals state={state} />
    </div>
  );
}
