import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import type {
  NotificationType,
  NotifyRequestPayload,
} from "../_shared/notify-types.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function mention(discordUserId: string): string {
  return `<@${discordUserId}>`;
}

function formatDueDate(dueDate: string | null): string {
  return dueDate ?? "未設定";
}

function buildDiscordMessage(payload: NotifyRequestPayload): string {
  const { notification_type, task_title, due_date, requester, assignee } =
    payload;

  switch (notification_type) {
    case "new_task":
      return `${mention(assignee.discord_user_id)} ${mention(requester.discord_user_id)} から依頼が届きました：${task_title}（期限：${formatDueDate(due_date)}）`;
    case "completed":
      return `${mention(requester.discord_user_id)} ${assignee.display_name} がタスクを完了しました：${task_title}`;
    case "overdue":
      return `⚠️ ${mention(assignee.discord_user_id)} 期限を過ぎたタスクがあります：${task_title}（期限：${formatDueDate(due_date)}）`;
    default:
      return `タスク通知：${task_title}`;
  }
}

function getTargetUserId(
  notificationType: NotificationType,
  payload: NotifyRequestPayload,
): string {
  switch (notificationType) {
    case "new_task":
    case "overdue":
      return payload.assignee.id;
    case "completed":
      return payload.requester.id;
    default:
      return payload.assignee.id;
  }
}

async function logNotification(
  payload: NotifyRequestPayload,
  status: "success" | "failed",
  errorMessage: string | null,
): Promise<void> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Supabase credentials not configured for notification log");
    return;
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  await supabase.from("notification_logs").insert({
    task_id: payload.task_id,
    notification_type: payload.notification_type,
    target_user_id: getTargetUserId(payload.notification_type, payload),
    status,
    error_message: errorMessage,
    is_retry: payload.is_retry ?? false,
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ success: false, error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let payload: NotifyRequestPayload;

  try {
    payload = await req.json();
  } catch {
    return new Response(
      JSON.stringify({ success: false, error: "Invalid JSON body" }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }

  const webhookUrl = Deno.env.get("DISCORD_WEBHOOK_URL");
  if (!webhookUrl) {
    await logNotification(payload, "failed", "DISCORD_WEBHOOK_URL is not set");
    return new Response(
      JSON.stringify({
        success: false,
        error: "DISCORD_WEBHOOK_URL is not configured",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }

  const discordMessage = buildDiscordMessage(payload);

  try {
    const discordResponse = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: discordMessage }),
    });

    if (!discordResponse.ok) {
      const errorText = await discordResponse.text();
      await logNotification(
        payload,
        "failed",
        `Discord API error (${discordResponse.status}): ${errorText}`,
      );
      return new Response(
        JSON.stringify({
          success: false,
          error: "Failed to send Discord notification",
        }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    await logNotification(payload, "success", null);

    return new Response(
      JSON.stringify({ success: true, discord_message: discordMessage }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await logNotification(payload, "failed", message);
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
