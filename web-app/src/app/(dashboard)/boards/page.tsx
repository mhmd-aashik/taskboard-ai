import Link from "next/link";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { mockBoard } from "@/features/boards/data/mock-board";

export default function BoardsPage() {
  const boards = [mockBoard];

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Boards</h1>

        <Button disabled>
          <Plus className="size-4" />
          Create board
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {boards.map((board) => (
          <Link
            key={board.id}
            href={`/boards/${board.id}`}
            className="overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-lg"
          >
            <div
              className="h-28"
              style={{
                backgroundColor: board.background,
              }}
            />

            <div className="space-y-1 p-4">
              <h2 className="font-semibold">{board.title}</h2>

              <p className="text-sm text-muted-foreground">
                {board.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
