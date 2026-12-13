import Link from "next/link";

import { LayoutDashboard, Bell, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

import { ThemeToggle } from "./theme-toggle";

export function AppHeader() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4">
      <Link href="/boards" className="flex items-center gap-2">
        <LayoutDashboard className="size-6 text-blue-500" />

        <span className="text-lg font-bold">TaskBoard AI</span>
      </Link>

      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Search" disabled>
          <Search className="size-5" />
        </Button>

        <Button variant="ghost" size="icon" aria-label="Notifications" disabled>
          <Bell className="size-5" />
        </Button>

        <ThemeToggle />

        <Avatar className="size-8">
          <AvatarFallback className="bg-violet-600 text-white">
            MA
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
