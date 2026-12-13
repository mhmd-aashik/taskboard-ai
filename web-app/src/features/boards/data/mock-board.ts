import type { Board, Task, TaskPriority } from "@/types/board";

const timestamp = "2026-12-13T08:00:00Z";

function createTask(
  id: string,
  listId: string,
  title: string,
  position: number,
  priority: TaskPriority = "medium",
): Task {
  return {
    id,
    listId,
    title,
    position,
    priority,
    description: null,
    dueDate: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export const mockBoard: Board = {
  id: "board-1",
  ownerId: "user-1",
  title: "Engineering Sprint",
  description: "Software development workspace",
  background: "#0079BF",
  isArchived: false,
  createdAt: timestamp,
  updatedAt: timestamp,

  lists: [
    {
      id: "list-1",
      boardId: "board-1",
      title: "To Do",
      position: 0,
      createdAt: timestamp,
      updatedAt: timestamp,

      tasks: [
        createTask("task-1", "list-1", "Configure RabbitMQ", 0, "high"),
        createTask("task-2", "list-1", "Implement Redis caching", 1024),
        createTask("task-3", "list-1", "Write unit tests", 2048, "low"),
      ],
    },

    {
      id: "list-2",
      boardId: "board-1",
      title: "In Progress",
      position: 1024,
      createdAt: timestamp,
      updatedAt: timestamp,

      tasks: [
        createTask("task-4", "list-2", "Build board layout", 0, "high"),
        createTask("task-5", "list-2", "Implement card ordering", 1024),
      ],
    },

    {
      id: "list-3",
      boardId: "board-1",
      title: "Done",
      position: 2048,
      createdAt: timestamp,
      updatedAt: timestamp,

      tasks: [
        createTask("task-6", "list-3", "JWT authentication", 0, "high"),
        createTask("task-7", "list-3", "Board CRUD", 1024),
      ],
    },
  ],
};
