export type NotificationType = "new_task" | "completed" | "overdue";

export type NotifyUserPayload = {
  id: string;
  display_name: string;
  discord_user_id: string;
};

/** Edge Function `/notify` へ POST するリクエストボディ */
export type NotifyRequestPayload = {
  notification_type: NotificationType;
  task_id: string;
  task_title: string;
  due_date: string | null;
  category_name: string | null;
  requester: NotifyUserPayload;
  assignee: NotifyUserPayload;
  is_retry?: boolean;
};

/** Edge Function `/notify` のレスポンス */
export type NotifyResponsePayload = {
  success: boolean;
  discord_message?: string;
  error?: string;
};
