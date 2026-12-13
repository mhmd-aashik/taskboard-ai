import { MoreHorizontal, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TaskCard } from "@/features/tasks/components/task-card";

import type { BoardList } from "@/types/board";

export function KanbanList({ list }: { list: BoardList }) {
  const sortedTasks = [...list.tasks].sort(
    (a, b) => a.position - b.position || a.id.localeCompare(b.id),
  );

  return (
    <section className="flex max-h-full w-72 shrink-0 flex-col rounded-xl border bg-muted/80 p-3">
      <header className="mb-3 flex items-center gap-2">
        <h2 className="flex-1 truncate text-sm font-semibold">{list.title}</h2>

        <span className="text-xs text-muted-foreground">
          {list.tasks.length}
        </span>

        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label="List options"
          disabled
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </header>

      <div className="min-h-0 space-y-2 overflow-y-auto">
        {sortedTasks.map((task) => (
          <TaskCard key={task.id} task={task} />
        ))}
      </div>

      <Button variant="ghost" className="mt-2 w-full justify-start" disabled>
        <Plus className="size-4" />
        Add card
      </Button>
    </section>
  );
}
