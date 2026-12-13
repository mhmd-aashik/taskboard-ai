export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface Task {
  id: string;
  listId: string;
  title: string;
  description: string | null;
  position: number;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BoardList {
  id: string;
  boardId: string;
  title: string;
  position: number;
  tasks: Task[];
  createdAt: string;
  updatedAt: string;
}

export interface Board {
  id: string;
  ownerId: string;
  title: string;
  description: string | null;
  background: string;
  isArchived: boolean;
  lists: BoardList[];
  createdAt: string;
  updatedAt: string;
}
