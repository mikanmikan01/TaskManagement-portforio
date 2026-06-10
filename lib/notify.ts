import { createClient } from "@/utils/supabase/server";
import type { NotifyRequestPayload } from "@/types/notify";

/**
 * タスク通知用 Edge Function `/notify` を呼び出す。
 * 失敗しても例外を投げず、呼び出し元のトランザクションは継続する（FR-007-4）。
 */
export async function invokeNotify(
  payload: NotifyRequestPayload,
): Promise<void> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.functions.invoke("notify", {
      body: payload,
    });

    if (error) {
      console.error("[invokeNotify] Edge Function error:", error.message);
    }
  } catch (err) {
    console.error("[invokeNotify] Unexpected error:", err);
  }
}
