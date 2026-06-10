"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import type { CreateTaskFormState } from "@/lib/actions/task-form-state";
import type { ActionResult } from "@/lib/actions/types";
import { invokeNotify } from "@/lib/notify";
import { parseTaskStatus } from "@/lib/task-status";

export async function createTask(
  _prevState: CreateTaskFormState,
  formData: FormData,
): Promise<CreateTaskFormState> {
  const title = String(formData.get("title") ?? "").trim();
  const categoryId = String(formData.get("categoryId") ?? "").trim();
  const assigneeId = String(formData.get("assigneeId") ?? "").trim();
  const dueDateRaw = String(formData.get("dueDate") ?? "").trim();
  const detailMemo = String(formData.get("detailMemo") ?? "").trim();

  if (!title) {
    return { success: false, error: "タイトルは必須です。" };
  }

  if (!categoryId) {
    return { success: false, error: "カテゴリを選択してください。" };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "ログイン情報を取得できませんでした。" };
  }

  // カテゴリの取得（クローンでも単体でも使うため先に取得）
  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("name")
    .eq("id", categoryId)
    .maybeSingle();

  if (categoryError || !category) {
    return { success: false, error: "カテゴリが見つかりません。" };
  }

  const dueDate = dueDateRaw || null;

  // 🌟 ここから分岐
  if (assigneeId === "all") {
    // --- 【A】全員クローン処理 ---
    const { error: cloneError } = await supabase.functions.invoke('clone-task', {
      body: {
        title,
        category_id: categoryId,
        due_date: dueDate,
        description: detailMemo,
        requester_id: user.id
      }
    });

    if (cloneError) {
      // エラーオブジェクトの中身を解析して、具体的な文言を取り出す
      console.error("Clone Error Detail:", cloneError);
      
      // Edge Functionが返した { error: "エラー詳細" } を取得
      let detail = cloneError.message;
      if (cloneError.context && cloneError.context.error) {
        detail = cloneError.context.error;
      }
      
      return { success: false, error: `エラー原因: ${detail || JSON.stringify(cloneError)}` };
    }
    revalidatePath("/");
    return { success: true, error: null };
  } else {
    // --- 【B】通常の単体タスク作成処理 ---
    const resolvedAssigneeId = assigneeId || user.id;

    const { data: assigneeUser, error: assigneeError } = await supabase
      .from("users")
      .select("id")
      .eq("id", resolvedAssigneeId)
      .eq("is_active", true)
      .maybeSingle();

    if (assigneeError || !assigneeUser) {
      return { success: false, error: "担当者が見つかりません。" };
    }

    const { data: task, error } = await supabase
      .from("tasks")
      .insert({
        title,
        requester_id: user.id,
        assignee_id: resolvedAssigneeId,
        category_id: categoryId,
        due_date: dueDate,
        detail_memo: detailMemo || null,
        status: "pending",
        reference_urls: [],
      })
      .select("id")
      .single();

    if (error || !task) {
      return {
        success: false,
        error: `タスクの登録に失敗しました: ${error?.message ?? "不明なエラー"}`,
      };
    }

    // --- 単体タスクの場合のみ通知処理を実行 ---
    const { data: notifyUsers } = await supabase
      .from("users")
      .select("id, display_name, discord_user_id")
      .in("id", [user.id, resolvedAssigneeId]);

    const requester = notifyUsers?.find((member) => member.id === user.id);
    const assignee = notifyUsers?.find(
      (member) => member.id === resolvedAssigneeId,
    );

    if (
      requester?.discord_user_id &&
      assignee?.discord_user_id
    ) {
      await invokeNotify({
        notification_type: "new_task",
        task_id: task.id,
        task_title: title,
        due_date: dueDate,
        category_name: category.name,
        requester: {
          id: requester.id,
          display_name: requester.display_name,
          discord_user_id: requester.discord_user_id,
        },
        assignee: {
          id: assignee.id,
          display_name: assignee.display_name,
          discord_user_id: assignee.discord_user_id,
        },
      });
    }
  }

  // 共通の成功処理
  revalidatePath("/");
  return { success: true, error: null };
}

export async function updateTaskStatus(
  taskId: string,
  status: string,
): Promise<ActionResult> {
  if (!taskId) {
    return { success: false, error: "タスク ID が指定されていません。" };
  }

  const parsedStatus = parseTaskStatus(status);
  if (!parsedStatus) {
    return { success: false, error: "無効なステータスです。" };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "ログイン情報を取得できませんでした。" };
  }

  const { data: task, error: fetchError } = await supabase
    .from("tasks")
    .select("assignee_id")
    .eq("id", taskId)
    .maybeSingle();

  if (fetchError || !task) {
    return { success: false, error: "タスクが見つかりません。" };
  }

  if (task.assignee_id !== user.id) {
    return {
      success: false,
      error: "ステータスは担当者本人のみ変更できます。",
    };
  }

  const { error } = await supabase
    .from("tasks")
    .update({ status: parsedStatus })
    .eq("id", taskId);

  if (error) {
    return {
      success: false,
      error: `ステータスの更新に失敗しました: ${error.message}`,
    };
  }

  revalidatePath("/");
  return { success: true };
}

export async function deleteTask(taskId: string): Promise<ActionResult> {
  if (!taskId) {
    return { success: false, error: "タスク ID が指定されていません。" };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "ログイン情報を取得できませんでした。" };
  }

  const { data: task, error: fetchError } = await supabase
    .from("tasks")
    .select("assignee_id, requester_id")
    .eq("id", taskId)
    .maybeSingle();

  if (fetchError || !task) {
    return { success: false, error: "タスクが見つかりません。" };
  }

  if (task.assignee_id !== user.id && task.requester_id !== user.id) {
    return { success: false, error: "このタスクを削除する権限がありません。" };
  }

  const { error } = await supabase.from("tasks").delete().eq("id", taskId);

  if (error) {
    return {
      success: false,
      error: `タスクの削除に失敗しました: ${error.message}`,
    };
  }

  revalidatePath("/");
  return { success: true };
}
// @/lib/actions/tasks.ts への追記

export async function editTask(
  prevState: CreateTaskFormState,
  formData: FormData
): Promise<CreateTaskFormState> {
  const supabase = await createClient();
  const id = formData.get("id") as string;
  const title = formData.get("title") as string;
  const assigneeId = formData.get("assigneeId") as string;
  const categoryId = formData.get("categoryId") as string;
  const dueDate = formData.get("dueDate") as string;
  const detailMemo = formData.get("detailMemo") as string;

  if (!id || !title || !assigneeId || !categoryId) {
    return { success: false, error: "必須項目が入力されていません。" };
  }

  const { error } = await supabase
    .from("tasks")
    .update({
      title,
      assignee_id: assigneeId,
      category_id: categoryId,
      due_date: dueDate || null,
      detail_memo: detailMemo || null,
    })
    .eq("id", id);

  if (error) {
    return { success: false, error: `更新に失敗しました: ${error.message}` };
  }

  revalidatePath("/");
  return { success: true, error: null };
}
