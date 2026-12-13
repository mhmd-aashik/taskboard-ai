import Link from "next/link";

import { LayoutDashboard, Sparkles, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background">
      <header className="flex items-center justify-between border-b px-8 py-4">
        <div className="flex items-center gap-2">
          <LayoutDashboard className="size-6 text-blue-500" />

          <span className="text-xl font-bold">TaskBoard AI</span>
        </div>

        <ThemeToggle />
      </header>

      <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 py-32 text-center">
        <div className="flex items-center gap-2 rounded-full border px-4 py-2 text-sm">
          <Sparkles className="size-4 text-purple-500" />
          AI-powered project management
        </div>

        <h1 className="text-5xl font-bold tracking-tight">
          Organize work. Build better.
        </h1>

        <p className="text-lg text-muted-foreground">
          Manage boards, organize tasks, and generate actionable plans with AI.
        </p>

        <Button asChild size="lg">
          <Link href="/boards">
            Open workspace
            <ArrowRight className="ml-2 size-4" />
          </Link>
        </Button>
      </section>
    </main>
  );
}
