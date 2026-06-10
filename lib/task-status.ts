import type { TaskStatus } from "@/types/task";

export const TASK_STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: "pending", label: "未着手" },
  { value: "in_progress", label: "進行中" },
  { value: "completed", label: "完了" },
  { value: "overdue", label: "期限超過" },
];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: "未着手",
  in_progress: "進行中",
  completed: "完了",
  overdue: "期限超過",
};

export const TASK_STATUS_STYLES: Record<TaskStatus, string> = {
  pending:
    "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  in_progress:
    "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  completed:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  overdue: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

const VALID_STATUSES = new Set<TaskStatus>([
  "pending",
  "in_progress",
  "completed",
  "overdue",
]);

export function parseTaskStatus(status: string): TaskStatus | null {
  const normalized = status.replace(/-/g, "_") as TaskStatus;
  return VALID_STATUSES.has(normalized) ? normalized : null;
}
