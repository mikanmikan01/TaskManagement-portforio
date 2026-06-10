export type TaskStatus = "pending" | "in_progress" | "completed" | "overdue";

export type Task = {
  id: string;
  title: string;
  assignee: string;
  assigneeId: string;
  requesterId: string;
  category: string;
  dueDate: string | null;
  memo: string;
  status: TaskStatus;
};

export type TaskRow = {
  id: string;
  title: string;
  status: TaskStatus;
  due_date: string | null;
  detail_memo: string | null;
  assignee_id: string;
  requester_id: string;
  assignee: { display_name: string } | { display_name: string }[] | null;
  category: { name: string } | { name: string }[] | null;
};
