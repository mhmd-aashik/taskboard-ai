import Link from "next/link";

import { LayoutDashboard, ListChecks, Users, Settings } from "lucide-react";

import { Separator } from "@/components/ui/separator";

const navigation = [
  {
    label: "Boards",
    icon: LayoutDashboard,
    href: "/boards",
  },
  {
    label: "My Tasks",
    icon: ListChecks,
  },
  {
    label: "Members",
    icon: Users,
  },
  {
    label: "Settings",
    icon: Settings,
  },
];

export function AppSidebar() {
  return (
    <aside className="hidden w-60 shrink-0 flex-col gap-4 border-r bg-background p-4 md:flex">
      <p className="text-xs font-semibold uppercase text-muted-foreground">
        Workspace
      </p>

      <nav className="space-y-1">
        {navigation.map((item) => {
          const Icon = item.icon;

          const content = (
            <>
              <Icon className="size-4" />
              {item.label}
            </>
          );

          return item.href ? (
            <Link
              key={item.label}
              href={item.href}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-muted"
            >
              {content}
            </Link>
          ) : (
            <div
              key={item.label}
              aria-disabled="true"
              className="flex items-center gap-3 px-3 py-2 text-sm text-muted-foreground"
            >
              {content}
            </div>
          );
        })}
      </nav>

      <Separator />

      <p className="text-xs font-semibold uppercase text-muted-foreground">
        Your Boards
      </p>

      <Link
        href="/boards/board-1"
        className="flex items-center gap-2 rounded-md p-2 text-sm hover:bg-muted"
      >
        <span className="size-3 rounded bg-blue-500" />
        Engineering Sprint
      </Link>
    </aside>
  );
}
