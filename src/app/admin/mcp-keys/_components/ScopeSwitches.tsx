"use client";

// HatBodol — MCP permission scope switches.
// Split out of McpKeysClient.tsx; behaviour unchanged.

import { num, useLang, useT2 } from "@/lib/i18n";
import { Badge, Btn, Switch } from "@/components/ui";
import {
  ALL_MCP_SCOPES,
  DEFAULT_MCP_SCOPES,
  MCP_SCOPES,
  MCP_SCOPE_GROUPS,
  READ_MCP_SCOPES,
  type McpScope,
} from "@/lib/mcp-scopes";

/** Permission groups as masonry cards: natural heights pack
 *  tightly, so an odd number of groups leaves no empty cell. */
export default function ScopeSwitches({
  value,
  onChange,
}: {
  value: McpScope[];
  onChange: (next: McpScope[]) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const toggle = (scope: McpScope, on: boolean) =>
    onChange(on ? [...value, scope] : value.filter((v) => v !== scope));
  const readOn = READ_MCP_SCOPES.filter((s) => value.includes(s)).length;
  const seriousOn = value.length - readOn;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge t="acc">
          {x(
            `দেখার অনুমতি ${num(readOn, lang)}/${num(READ_MCP_SCOPES.length, lang)}`,
            `Read ${readOn}/${READ_MCP_SCOPES.length}`,
          )}
        </Badge>
        <Badge t={seriousOn > 0 ? "warn" : "mute"}>
          {x(
            `গুরুতর অনুমতি ${num(seriousOn, lang)}/${num(ALL_MCP_SCOPES.length - READ_MCP_SCOPES.length, lang)}`,
            `Serious ${seriousOn}/${ALL_MCP_SCOPES.length - READ_MCP_SCOPES.length}`,
          )}
        </Badge>
        <span className="flex-1" />
        <Btn
          size="sm"
          v="secondary"
          onClick={() => onChange([...DEFAULT_MCP_SCOPES])}
        >
          {x("ডিফল্টে ফিরুন", "Reset to defaults")}
        </Btn>
      </div>
      <p className="text-[12.5px] text-muted leading-relaxed">
        {x(
          "দেখার অনুমতি সব key-তে ডিফল্ট চালু থাকে। লেখা, মুছে ফেলা, সম্প্রচারের মতো গুরুতর অনুমতি ডিফল্ট বন্ধ, দরকার হলে চালু করুন।",
          "Read permissions are on by default for every key. Serious permissions like write, delete and broadcast are off by default; switch them on only when needed.",
        )}
      </p>
      <div className="columns-1 md:columns-2 gap-3">
        {MCP_SCOPE_GROUPS.map((group) => {
          const scopes = MCP_SCOPES.filter((scope) => scope.group === group.key);
          if (scopes.length === 0) return null;
          const groupOn = scopes.filter((s) => value.includes(s.key)).length;
          return (
            <section
              key={group.key}
              className="mb-3 break-inside-avoid rounded-lg border border-line bg-surface2/50 p-3 grid gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[13px] font-semibold">
                  {x(group.labelBn, group.labelEn)}
                </h4>
                <span className="text-[11.5px] text-muted tabular-nums">
                  {num(groupOn, lang)}/{num(scopes.length, lang)}
                </span>
              </div>
              {scopes.map((scope) => (
                <div
                  key={scope.key}
                  className="flex items-start gap-3 rounded-[8px] border border-line bg-surface px-3 py-2.5"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px] font-medium leading-snug">
                      {x(scope.labelBn, scope.labelEn)}
                    </div>
                    <div className="text-[12px] text-muted leading-snug mt-0.5">
                      {x(scope.descBn, scope.descEn)}
                    </div>
                    <div className="text-[11px] text-muted break-all mt-1 font-mono">
                      {scope.tools.join(", ")}
                    </div>
                  </div>
                  <Switch
                    on={value.includes(scope.key)}
                    ariaLabel={x(scope.labelBn, scope.labelEn)}
                    onChange={(on) => toggle(scope.key, on)}
                  />
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
