import { notFound } from "next/navigation";

import { BoardHeader } from "@/features/boards/components/board-header";
import { KanbanBoard } from "@/features/boards/components/kanban-board";

import { mockBoard } from "@/features/boards/data/mock-board";

interface BoardPageProps {
  params: Promise<{
    boardId: string;
  }>;
}

export default async function BoardPage({ params }: BoardPageProps) {
  const { boardId } = await params;

  if (boardId !== mockBoard.id) {
    notFound();
  }

  return (
    <div
      className="flex h-full min-h-0 flex-col"
      style={{
        backgroundColor: mockBoard.background,
      }}
    >
      <BoardHeader board={mockBoard} />

      <KanbanBoard lists={mockBoard.lists} />
    </div>
  );
}
