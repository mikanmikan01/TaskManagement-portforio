import { createClient } from "@/utils/supabase/server";
import type { Task, TaskRow, TaskStatus } from "@/types/task";

export type Category = {
  id: string;
  name: string;
};

export type TeamMember = {
  id: string;
  display_name: string;
};

export type FetchCategoriesResult =
  | { error: null; categories: Category[] }
  | { error: string; categories: [] };

export type FetchUsersResult =
  | { error: null; members: TeamMember[] }
  | { error: string; members: [] };

const TASK_SELECT = `
  id,
  title,
  status,
  due_date,
  detail_memo,
  assignee_id,
  requester_id,
  assignee:assignee_id ( display_name ),
  category:category_id ( name )
`;

const STATUS_ORDER: Record<TaskStatus, number> = {
  overdue: 0,
  pending: 1,
  in_progress: 2,
  completed: 3,
};

export type FetchTasksResult =
  | { error: null; myTasks: Task[]; teamTasks: Task[]; currentUserId: string }
  | { error: string; myTasks: []; teamTasks: []; currentUserId: null };

function getRelationField<T extends Record<string, string>>(
  relation: T | T[] | null,
  field: keyof T,
  fallback: string,
): string {
  if (!relation) return fallback;
  const item = Array.isArray(relation) ? relation[0] : relation;
  return item?.[field] ?? fallback;
}

function mapTaskRow(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    assignee: getRelationField(row.assignee, "display_name", "不明"),
    assigneeId: row.assignee_id,
    requesterId: row.requester_id,
    category: getRelationField(row.category, "name", "未分類"),
    dueDate: row.due_date,
    memo: row.detail_memo ?? "",
    status: row.status,
  };
}

function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const statusDiff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    if (statusDiff !== 0) return statusDiff;

    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  });
}

export async function fetchUsers(): Promise<FetchUsersResult> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("users")
    .select("id, display_name")
    .eq("is_active", true)
    .order("display_name");

  if (error) {
    return {
      error: `メンバー一覧の取得に失敗しました: ${error.message}`,
      members: [],
    };
  }

  return { error: null, members: data as TeamMember[] };
}

export async function fetchCategories(): Promise<FetchCategoriesResult> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("categories")
    .select("id, name")
    .order("name");

  if (error) {
    return {
      error: `カテゴリの取得に失敗しました: ${error.message}`,
      categories: [],
    };
  }

  return { error: null, categories: data as Category[] };
}

export async function fetchTasks(): Promise<FetchTasksResult> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: "ログイン情報を取得できませんでした。",
      myTasks: [],
      teamTasks: [],
      currentUserId: null,
    };
  }

  const [myResult, teamResult] = await Promise.all([
    supabase.from("tasks").select(TASK_SELECT).eq("assignee_id", user.id),
    supabase.from("tasks").select(TASK_SELECT),
  ]);

  if (myResult.error) {
    return {
      error: `マイタスクの取得に失敗しました: ${myResult.error.message}`,
      myTasks: [],
      teamTasks: [],
      currentUserId: null,
    };
  }

  if (teamResult.error) {
    return {
      error: `チームタスクの取得に失敗しました: ${teamResult.error.message}`,
      myTasks: [],
      teamTasks: [],
      currentUserId: null,
    };
  }

  return {
    error: null,
    myTasks: sortTasks((myResult.data as TaskRow[]).map(mapTaskRow)),
    teamTasks: sortTasks((teamResult.data as TaskRow[]).map(mapTaskRow)),
    currentUserId: user.id,
  };
}
// エラーログ用

export type NotificationLog = {
  id: string;
  sent_at: string;
  function_name: string;
  error_message: string;
  payload: Record<string, unknown> | null;
};

export async function fetchNotificationLogs() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("notification_logs")
    .select("*")
    .order("sent_at", { ascending: false });

  if (error) {
    console.error("エラーログの取得に失敗しました:", error);
    return { logs: [], error: error.message };
  }

  return { logs: (data as NotificationLog[]) || [], error: null };
}