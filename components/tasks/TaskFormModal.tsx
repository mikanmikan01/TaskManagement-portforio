"use client";

import { useActionState, useEffect, useRef } from "react";
import { createTask, editTask } from "@/lib/actions/tasks"; // 🌟 editTask をインポートに追加
import {
  initialCreateTaskFormState,
  type CreateTaskFormState,
} from "@/lib/actions/task-form-state";
import type { Category, TeamMember } from "@/lib/tasks";
import type { Task } from "@/types/task";

type TaskFormModalProps = {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  members: TeamMember[];
  currentUserId: string;
  taskToEdit?: Task | null; // 🌟 編集用のタスクデータを受け取る
};

export function TaskFormModal({
  isOpen,
  onClose,
  categories,
  members,
  currentUserId,
  taskToEdit,
}: TaskFormModalProps) {
  const formRef = useRef<HTMLFormElement>(null);
  
  // 🌟 taskToEditの有無で、新規作成か更新かを動的に切り替え
  const [state, formAction, isPending] = useActionState<CreateTaskFormState, FormData>(
    taskToEdit ? editTask : createTask,
    initialCreateTaskFormState
  );

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
      onClose();
    }
  }, [state.success, onClose]);

  useEffect(() => {
    if (!isOpen) {
      formRef.current?.reset();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // カテゴリ名からIDを逆引きする（プレフィル用）
  const defaultCategoryId = taskToEdit
    ? categories.find((c) => c.name === taskToEdit.category)?.id
    : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button type="button" className="absolute inset-0 bg-black/50" onClick={onClose} aria-label="閉じる" />

      <div className="relative w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {taskToEdit ? "タスクを編集" : "タスクを追加"}
          </h2>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200">
            <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form ref={formRef} action={formAction} className="space-y-4">
          {/* 🌟 編集時は隠しフィールドでIDを送信 */}
          {taskToEdit && <input type="hidden" name="id" value={taskToEdit.id} />}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">タイトル <span className="text-red-500">*</span></label>
            <input
              name="title"
              type="text"
              required
              defaultValue={taskToEdit?.title || ""} // 🌟 既存値を入れる
              placeholder="タスク名を入力"
              disabled={isPending}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 disabled:opacity-60 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">担当者 <span className="text-red-500">*</span></label>
            <select
              name="assigneeId"
              required
              defaultValue={taskToEdit?.assigneeId || currentUserId}
              disabled={isPending || members.length === 0}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 disabled:opacity-60 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
              
            >
              <option value="all">全員</option>
              {members.length === 0 ? (
                <option value="" disabled>メンバーがありません</option>
              ) : (
                members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.id === currentUserId ? `${member.display_name}（自分）` : member.display_name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">カテゴリ <span className="text-red-500">*</span></label>
            <select
              name="categoryId"
              required
              defaultValue={defaultCategoryId || ""}
              disabled={isPending || categories.length === 0}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 disabled:opacity-60 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
            >
              <option value="" disabled>{categories.length === 0 ? "カテゴリがありません" : "選択してください"}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">期限</label>
            <input
              name="dueDate"
              type="date"
              defaultValue={taskToEdit?.dueDate || ""}
              disabled={isPending}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 disabled:opacity-60 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">詳細メモ</label>
            <textarea
              name="detailMemo"
              rows={3}
              defaultValue={taskToEdit?.memo || ""}
              placeholder="詳細や参考情報を入力"
              disabled={isPending}
              className="w-full resize-none rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 disabled:opacity-60 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </div>

          {state.error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
              {state.error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} disabled={isPending} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800">
              キャンセル
            </button>
            <button type="submit" disabled={isPending || categories.length === 0 || members.length === 0} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200">
              {isPending ? "保存中..." : (taskToEdit ? "更新" : "登録")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}