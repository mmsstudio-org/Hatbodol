import ModuleGate from "@/components/site/ModuleGate";
import NewBooksClient from "./_components/NewBooksClient";

export default function NewBooksPage() {
  return (
    <ModuleGate moduleKey="new_books">
      <NewBooksClient />
    </ModuleGate>
  );
}
