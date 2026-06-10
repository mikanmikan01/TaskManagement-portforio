"use client";

import { useRouter } from "next/navigation";

type TaskListErrorProps = {
  message: string;
};

export function TaskListError({ message }: TaskListErrorProps) {
  const router = useRouter();

  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950/40"
    >
      <h2 className="text-sm font-medium text-red-800 dark:text-red-300">
        タスクの取得に失敗しました
      </h2>
      <p className="mt-2 text-sm text-red-700 dark:text-red-400">{message}</p>
      <button
        type="button"
        onClick={() => router.refresh()}
        className="mt-4 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-800 transition-colors hover:bg-red-50 dark:border-red-800 dark:bg-red-950 dark:text-red-300 dark:hover:bg-red-900/60"
      >
        再読み込み
      </button>
    </div>
  );
}
