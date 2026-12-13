import { Sparkles, Star, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { Board } from "@/types/board";

export function BoardHeader({ board }: { board: Board }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b bg-background/90 p-4">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold">{board.title}</h1>

          <Button
            variant="ghost"
            size="icon"
            aria-label="Favorite board"
            disabled
          >
            <Star className="size-4" />
          </Button>
        </div>

        <p className="text-sm text-muted-foreground">{board.description}</p>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="outline" disabled>
          <SlidersHorizontal className="size-4" />
          Filter
        </Button>

        <Button
          className="bg-violet-600 text-white hover:bg-violet-700"
          disabled
        >
          <Sparkles className="size-4" />
          AI Generate
        </Button>
      </div>
    </header>
  );
}
