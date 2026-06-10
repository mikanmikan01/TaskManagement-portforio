"use client";

import { useState, useMemo } from "react";
import type { Task } from "@/types/task";
import type { Category, TeamMember } from "@/lib/tasks";
import { TaskCard } from "@/components/tasks/TaskCard";
import { TaskFormModal } from "@/components/tasks/TaskFormModal";
import { TASK_STATUS_OPTIONS } from "@/lib/task-status";

type Tab = "my" | "team";

type TaskBoardProps = {
  myTasks: Task[];
  teamTasks: Task[];
  categories: Category[];
  members: TeamMember[];
  currentUserId: string;
};

export function TaskBoard({
  myTasks,
  teamTasks,
  categories,
  members,
  currentUserId,
}: TaskBoardProps) {
  const [activeTab, setActiveTab] = useState<Tab>("my");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formSession, setFormSession] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterAssignee, setFilterAssignee] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const baseTasks = activeTab === "my" ? myTasks : teamTasks;

  const filteredTasks = useMemo(() => {
    return baseTasks.filter((task) => {
      const matchesSearch =
        searchQuery === "" ||
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.memo?.toLowerCase() || "").includes(searchQuery.toLowerCase());

      const matchesAssignee =
        filterAssignee === "all" || task.assigneeId === filterAssignee;

      const matchesCategory =
        filterCategory === "all" || task.category === filterCategory;

      const matchesStatus =
        filterStatus === "all" || task.status === filterStatus;

      return matchesSearch && matchesAssignee && matchesCategory && matchesStatus;
    });
  }, [baseTasks, searchQuery, filterAssignee, filterCategory, filterStatus]);

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    setSearchQuery("");
    setFilterAssignee("all");
    setFilterCategory("all");
    setFilterStatus("all");
  };

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* 🌟 枠線の色もアクセントカラーに合わせて微調整 */}
        <div className="inline-flex rounded-lg border border-teal-100/50 bg-zinc-100/80 p-1 dark:border-teal-900/30 dark:bg-zinc-800/80">
          <TabButton
            label="マイタスク"
            isActive={activeTab === "my"}
            onClick={() => handleTabChange("my")}
          />
          <TabButton
            label="チーム全体"
            isActive={activeTab === "team"}
            onClick={() => handleTabChange("team")}
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setFormSession((session) => session + 1);
            setIsFormOpen(true);
          }}
          // 🌟 アクセントカラー（Teal）を適用
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-700 hover:shadow-md hover:shadow-teal-600/20 active:scale-95 dark:bg-teal-500 dark:hover:bg-teal-400"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          タスクを追加
        </button>
      </div>

      <div className="mb-6 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-500 dark:text-zinc-400">キーワード検索</label>
            {/* 🌟 フォーカス時のリング色をTealに変更 */}
            <input type="search" placeholder="タイトル・メモ..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:border-teal-500 dark:focus:ring-teal-500" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-500 dark:text-zinc-400">担当者</label>
            <select value={filterAssignee} onChange={(e) => setFilterAssignee(e.target.value)} disabled={activeTab === "my"} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:border-teal-500 dark:focus:ring-teal-500">
              <option value="all">全員</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>{member.id === currentUserId ? "自分" : member.display_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-500 dark:text-zinc-400">カテゴリ</label>
            <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:border-teal-500 dark:focus:ring-teal-500">
              <option value="all">すべて</option>
              {categories.map((category) => (
                <option key={category.id} value={category.name}>{category.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-500 dark:text-zinc-400">ステータス</label>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:border-teal-500 dark:focus:ring-teal-500">
              <option value="all">すべて</option>
              {TASK_STATUS_OPTIONS.map((status) => (
                <option key={status.value} value={status.value}>{status.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between text-sm text-zinc-500 dark:text-zinc-400">
        <p>全 {baseTasks.length} 件中 <strong>{filteredTasks.length}</strong> 件を表示</p>
      </div>

      {filteredTasks.length === 0 ? (
        <p className="py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">条件に一致するタスクがありません</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTasks.map((task) => (
            <li key={task.id}>
              <TaskCard task={task} currentUserId={currentUserId} />
            </li>
          ))}
        </ul>
      )}

      <TaskFormModal
        key={formSession}
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        categories={categories}
        members={members}
        currentUserId={currentUserId}
      />
    </>
  );
}

type TabButtonProps = {
  label: string;
  isActive: boolean;
  onClick: () => void;
};

function TabButton({ label, isActive, onClick }: TabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md px-4 py-1.5 text-sm font-medium transition-all duration-200 active:scale-95 ${
        isActive
          ? "bg-teal-50 text-teal-700 shadow-sm ring-1 ring-teal-600/20 dark:bg-teal-900/40 dark:text-teal-300 dark:ring-teal-500/30"
          : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
      }`}
    >
      {label}
    </button>
  );
}