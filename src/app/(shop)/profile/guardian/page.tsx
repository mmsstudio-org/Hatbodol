import type { Metadata } from "next";
import ModuleGate from "@/components/site/ModuleGate";
import GuardianDashboard from "./_components/GuardianDashboard";

export const metadata: Metadata = {
  title: "আমার টিউটর চাওয়া পোস্ট · My Tutor-Wanted Posts · হাতবদল",
  robots: { index: false },
};

export default function GuardianPage() {
  return (
    <ModuleGate moduleKey="tutors">
      <GuardianDashboard />
    </ModuleGate>
  );
}
