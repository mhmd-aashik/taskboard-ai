import { LayoutDashboard } from "lucide-react";

export default function BoardsPage() {
  return (
    <main className="p-8">
      <div className="flex items-center gap-3">
        <LayoutDashboard className="size-7" />

        <h1 className="text-2xl font-bold">My Boards</h1>
      </div>

      <p className="mt-4 text-muted-foreground">
        Board integration is coming soon.
      </p>
    </main>
  );
}
