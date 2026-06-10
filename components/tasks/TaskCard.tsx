"use client";

import { useState, useTransition } from "react";
import type { Task } from "@/types/task";
import { deleteTask, updateTaskStatus } from "@/lib/actions/tasks";
import {
  TASK_STATUS_LABELS,
  TASK_STATUS_OPTIONS,
  TASK_STATUS_STYLES,
} from "@/lib/task-status";

type TaskCardProps = {
  task: Task;
  currentUserId: string;
  onEdit?: (task: Task) => void; // 🌟 編集用のコールバック
};

export function TaskCard({ task, currentUserId, onEdit }: TaskCardProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const canUpdateStatus = task.assigneeId === currentUserId;
  const canDelete =
    task.assigneeId === currentUserId || task.requesterId === currentUserId;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isOverdue =
    task.dueDate &&
    new Date(task.dueDate) < today &&
    task.status !== "completed";

  function handleStatusChange(newStatus: string) {
    if (newStatus === task.status) return;

    setError(null);
    startTransition(async () => {
      const result = await updateTaskStatus(task.id, newStatus);
      if (!result.success) {
        setError(result.error);
      }
    });
  }

  function handleDelete() {
    if (!window.confirm(`「${task.title}」を削除しますか？`)) return;

    setError(null);
    startTransition(async () => {
      const result = await deleteTask(task.id);
      if (!result.success) {
        setError(result.error);
      }
    });
  }

  return (
    <article
      onClick={() => onEdit?.(task)} // 🌟 クリック時に編集モーダルを開く
      className={`cursor-pointer rounded-lg border p-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${
        isOverdue
          ? "border-red-300 bg-red-50/60 hover:border-red-400 dark:border-red-900/50 dark:bg-red-950/20 dark:hover:border-red-800"
          : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
      } ${isPending ? "opacity-60" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            {isOverdue && (
              <span className="shrink-0 rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-600 dark:bg-red-900/50 dark:text-red-400">
                期限超過
              </span>
            )}
            <h3
              className={`font-medium ${
                isOverdue
                  ? "text-red-900 dark:text-red-200"
                  : "text-zinc-900 dark:text-zinc-50"
              }`}
            >
              {task.title}
            </h3>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {canDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation(); // 🌟 カードクリックの誤爆を防ぐ
                handleDelete();
              }}
              disabled={isPending}
              className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950/40 dark:hover:text-red-400"
              aria-label={`「${task.title}」を削除`}
            >
              <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}

          {canUpdateStatus ? (
            <select
              value={task.status}
              onClick={(e) => e.stopPropagation()} // 🌟 カードクリックの誤爆を防ぐ
              onChange={(e) => handleStatusChange(e.target.value)}
              disabled={isPending}
              aria-label="ステータスを変更"
              className={`rounded-full border-0 py-0.5 pl-2.5 pr-7 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-zinc-400 disabled:opacity-50 dark:focus:ring-zinc-500 ${TASK_STATUS_STYLES[task.status]}`}
            >
              {TASK_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TASK_STATUS_STYLES[task.status]}`}>
              {TASK_STATUS_LABELS[task.status]}
            </span>
          )}
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div>
          <dt className="text-zinc-400 dark:text-zinc-500">担当者</dt>
          <dd className="text-zinc-700 dark:text-zinc-300">{task.assignee}</dd>
        </div>
        <div>
          <dt className="text-zinc-400 dark:text-zinc-500">カテゴリ</dt>
          <dd className="text-zinc-700 dark:text-zinc-300">{task.category}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-zinc-400 dark:text-zinc-500">期限</dt>
          <dd
            className={`font-medium ${
              isOverdue
                ? "text-red-600 dark:text-red-400"
                : "text-zinc-700 dark:text-zinc-300"
            }`}
          >
            {task.dueDate ?? "未設定"}
          </dd>
        </div>
      </dl>

      {task.memo && (
        <p className="mt-3 line-clamp-2 text-sm text-zinc-500 dark:text-zinc-400">
          {task.memo}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 px-2 py-1.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}
    </article>
  );
}