import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link"; // 🌟 Linkコンポーネントを追加
import { TaskBoardLoader } from "@/components/tasks/TaskBoardLoader";
import { TaskBoardSkeleton } from "@/components/tasks/TaskBoardSkeleton";

export const metadata: Metadata = {
  title: "タスク一覧 | ぼとるめいる タスク管理",
};

export default function HomePage() {
  return (
    <div className="min-h-full bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              ぼとるめいる タスク管理
            </h1>
          </div>
          {/* 🌟 管理者用のログ画面へ飛ぶボタンを追加 */}
          <Link
            href="/admin/logs"
            className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            システムログ
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <Suspense fallback={<TaskBoardSkeleton />}>
          <TaskBoardLoader />
        </Suspense>
      </main>
    </div>
  );
}