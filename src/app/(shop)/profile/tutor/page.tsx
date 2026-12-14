import type { Metadata } from "next";
import ModuleGate from "@/components/site/ModuleGate";
import TutorDashboard from "./_components/TutorDashboard";

export const metadata: Metadata = {
  title: "আমার টিউটর প্রোফাইল · My Tutor Profile · হাতবদল",
  robots: { index: false },
};

export default function TutorProfilePage() {
  return (
    <ModuleGate moduleKey="tutors">
      <TutorDashboard />
    </ModuleGate>
  );
}
