"use client";

// HatBodol - read-only Remote Config documentation card at the
// very bottom of Site Settings. Remote Config controls
// maintenance mode only. Announcements stay in the admin panel.

import { useState } from "react";
import { toast } from "react-toastify";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";
import {
  MAINTENANCE_PARAMETERS,
  REMOTE_CONFIG_JSON_TEMPLATE,
} from "@/lib/remote-config";

export default function RemoteConfigInfoCard() {
  const x = useT2();
  const [copied, setCopied] = useState(false);

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(REMOTE_CONFIG_JSON_TEMPLATE);
      setCopied(true);
      toast.success(x("JSON কপি হয়েছে", "JSON copied"));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(x("কপি করা যায়নি", "Could not copy"));
    }
  };

  return (
    <div id="settings-remote-config" className="scroll-mt-32 lg:scroll-mt-36 mt-4">
      <Card className="grid gap-4 content-start">
        <div className="grid gap-0.5">
          <b>{x("Remote Config: মেইনটেন্যান্স মোড", "Remote Config: maintenance mode")}</b>
          <span className="text-[12.5px] text-muted">
            {x(
              "শুধু মেইনটেন্যান্স মোডের জন্য। ঘোষণা Admin Panel থেকেই যাবে, Remote Config থেকে নয়।",
              "For maintenance mode only. Announcements stay in the admin panel, not Remote Config.",
            )}
          </span>
        </div>

        <div className="grid gap-2 text-[14px] leading-relaxed">
          <p>
            {x(
              "maintenance_enabled true হলে সাধারণ ভিজিটররা মেইনটেন্যান্স পাতা দেখবেন। লগইন করা Admin ও Super Admin সাইট স্বাভাবিকভাবে দেখবেন, উপরে ছোট একটি সতর্কবার্তা থাকবে। Login পাতা সবসময় খোলা থাকবে, যাতে Admin কখনো আটকে না যান।",
              "When maintenance_enabled is true, public visitors see the maintenance screen. Logged-in Admin and Super Admin users see the site normally with a small banner. The login page always stays reachable, so admin is never locked out.",
            )}
          </p>
          <p className="text-muted">
            {x(
              "Remote Config সেটআপ না থাকলে বা fetch ব্যর্থ হলে সাইট সম্পূর্ণ স্বাভাবিক চলবে। Production-এ সর্বোচ্চ ৫ মিনিট পরপর নতুন মান fetch হবে।",
              "If Remote Config is not set up or a fetch fails, the site runs completely normally. In production, fresh values are fetched at most every 5 minutes.",
            )}
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-surface2">
              <tr>
                <th className="px-3 py-2 font-semibold">
                  {x("প্যারামিটার", "Parameter")}
                </th>
                <th className="px-3 py-2 font-semibold">{x("ধরন", "Type")}</th>
                <th className="px-3 py-2 font-semibold">
                  {x("ডিফল্ট মান", "Default")}
                </th>
              </tr>
            </thead>
            <tbody>
              {MAINTENANCE_PARAMETERS.map((p) => (
                <tr key={p.key} className="border-t border-line align-top">
                  <td className="px-3 py-2 font-mono break-all">{p.key}</td>
                  <td className="px-3 py-2">{p.type}</td>
                  <td className="px-3 py-2 break-words">
                    {p.defaultValue || x("(খালি)", "(empty)")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <b className="text-[14px]">
              {x("Firebase Console-এ import করার JSON", "JSON template for Firebase console import")}
            </b>
            <Btn
              v="secondary"
              size="sm"
              icon={copied ? "Check" : "Copy"}
              onClick={copyJson}
            >
              {copied ? x("কপি হয়েছে", "Copied") : x("JSON কপি করুন", "Copy JSON")}
            </Btn>
          </div>
          <pre className="overflow-x-auto rounded-lg border border-line bg-surface2 p-3 text-[12px] leading-relaxed">
            {REMOTE_CONFIG_JSON_TEMPLATE}
          </pre>
        </div>

        <div className="grid gap-2 text-[14px] leading-relaxed">
          <b>{x("সেটআপের ধাপ", "Setup steps")}</b>
          <ol className="list-decimal pl-5 grid gap-1 text-muted">
            <li>
              {x(
                "Firebase Console খুলুন, HatBodol project বেছে নিন, বাম মেনু থেকে Remote Config-এ যান।",
                "Open Firebase console, choose the HatBodol project, then open Remote Config from the left menu.",
              )}
            </li>
            <li>
              {x(
                "উপরের JSON কপি করে import করুন, অথবা চারটি প্যারামিটার হাতে যোগ করুন। নাম, ধরন ও ডিফল্ট মান হুবহু উপরের টেবিলের মতো রাখুন।",
                "Import the JSON above, or add the four parameters manually. Keep names, types and defaults exactly as in the table.",
              )}
            </li>
            <li>
              {x(
                "Publish চাপুন। Publish না করলে সাইট নতুন মান পাবে না।",
                "Press Publish. The site will not receive new values until you publish.",
              )}
            </li>
            <li>
              {x(
                "মেইনটেন্যান্স চালু করতে maintenance_enabled true করুন, দরকার হলে বার্তা ও maintenance_until বদলান, তারপর আবার Publish করুন। বন্ধ করতে false করে Publish করুন।",
                "To start maintenance, set maintenance_enabled to true, edit the messages and maintenance_until if needed, then Publish again. To end it, set it to false and Publish.",
              )}
            </li>
          </ol>
          <p className="inline-flex items-start gap-2 text-[13px] text-muted">
            <Icon n="Info" s={15} c="shrink-0 mt-0.5 text-accent" />
            {x(
              "Remote Config ও Performance Monitoring একই Firebase web config ব্যবহার করে। আলাদা কোনো env var লাগে না।",
              "Remote Config and Performance Monitoring reuse the same Firebase web config. No extra env var is needed.",
            )}
          </p>
        </div>
      </Card>
    </div>
  );
}
