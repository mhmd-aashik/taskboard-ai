import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

import { KanbanList } from "@/features/lists/components/kanban-list";

import type { BoardList } from "@/types/board";

export function KanbanBoard({ lists }: { lists: BoardList[] }) {
  const sortedLists = [...lists].sort(
    (a, b) => a.position - b.position || a.id.localeCompare(b.id),
  );

  return (
    <div className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden">
      <div className="flex h-full w-max items-start gap-4 p-4">
        {sortedLists.map((list) => (
          <KanbanList key={list.id} list={list} />
        ))}

        <Button
          variant="secondary"
          className="w-72 shrink-0 justify-start"
          disabled
        >
          <Plus className="size-4" />
          Add another list
        </Button>
      </div>
    </div>
  );
}
