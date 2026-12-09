// HatBodol — module flags, server-side.
// One source of truth for "is this module on". The Books module is
// the primary feature and is always ON (locked in the seed). Every
// other module is OFF until an admin turns it on, and OFF means off
// everywhere: nav, home, post flow, search and API all ask here
// (or the public /api/modules route, which reads the same table).

import db from "@/lib/db";

export interface ModuleFlagInfo {
  key: string;
  labelBn: string;
  labelEn: string;
  isEnabled: boolean;
  isLocked: boolean;
}

export async function getModuleFlags(): Promise<ModuleFlagInfo[]> {
  const rows = await db.moduleFlag.findMany({ orderBy: { key: "asc" } });
  return rows.map(
    (r: {
      key: string;
      labelBn: string;
      labelEn: string;
      isEnabled: boolean;
      isLocked: boolean;
    }) => ({
      key: r.key,
      labelBn: r.labelBn,
      labelEn: r.labelEn,
      isEnabled: r.isEnabled,
      isLocked: r.isLocked,
    }),
  );
}

/** Books is the primary feature and is always on, even if the row is missing. */
export async function isModuleEnabled(key: string): Promise<boolean> {
  if (key === "books") return true;
  const row = await db.moduleFlag.findUnique({
    where: { key },
    select: { isEnabled: true },
  });
  return row?.isEnabled ?? false;
}
