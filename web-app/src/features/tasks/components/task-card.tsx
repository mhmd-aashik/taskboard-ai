import { AlignLeft, CalendarDays } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import type { Task, TaskPriority } from "@/types/board";

const priorityStyles: Record<TaskPriority, string> = {
  low: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
  medium: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  high: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  urgent: "bg-red-500/15 text-red-600 dark:text-red-400",
};

const priorityColors: Record<TaskPriority, string> = {
  low: "bg-slate-500",
  medium: "bg-blue-500",
  high: "bg-amber-500",
  urgent: "bg-red-500",
};

export function TaskCard({ task }: { task: Task }) {
  return (
    <article className="space-y-3 rounded-lg border bg-card p-3 shadow-sm transition-shadow hover:shadow-md">
      <div
        className={`h-1.5 w-10 rounded-full ${priorityColors[task.priority]}`}
      />

      <h3 className="wrap-break-word text-sm font-medium">{task.title}</h3>

      <div className="flex flex-wrap items-center gap-2">
        {task.description && (
          <AlignLeft className="size-4 text-muted-foreground" />
        )}

        {task.dueDate && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarDays className="size-3" />

            {new Date(task.dueDate).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              timeZone: "UTC",
            })}
          </div>
        )}

        <Badge
          variant="secondary"
          className={`ml-auto capitalize ${priorityStyles[task.priority]}`}
        >
          {task.priority}
        </Badge>
      </div>
    </article>
  );
}
