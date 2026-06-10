import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// 型定義（TypeScriptの赤線警告を消すための設定）
type TaskData = {
  id: string;
  title: string;
  due_date: string;
  assignee_id: string;
  users: { display_name: string; discord_user_id: string } | null;
};

type AccType = Record<string, { name: string; tasks: TaskData[] }>;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // 実行モードの初期化（エラー時にもログに含めるため、tryの外に出しておく）
  let mode = 'daily';

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    try {
      const body = await req.json();
      if (body.mode) mode = body.mode;
    } catch {
      console.log("No JSON body provided, defaulting to daily mode.");
    }

    const todayDate = new Date();
    const today = todayDate.toISOString().split('T')[0];
    const yesterdayDate = new Date(todayDate.getTime() - 86400000);
    const yesterday = yesterdayDate.toISOString().split('T')[0];

    // ベースとなるクエリ（未完了タスク）
    let query = supabaseClient
      .from('tasks')
      .select(`
        id,
        title,
        due_date,
        assignee_id,
        users!tasks_assignee_id_fkey(display_name, discord_user_id)
      `)
      .neq('status', 'completed');

    // モードによって日付の絞り込み条件を変更
    if (mode === 'daily') {
      query = query.eq('due_date', yesterday);
    } else {
      query = query.lt('due_date', today);
    }

    const { data: overdueTasks, error } = await query;

    if (error) throw error;

    if (!overdueTasks || overdueTasks.length === 0) {
      return new Response(JSON.stringify({ message: "対象タスクなし" }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    // 担当者ごとにタスクをグループ化
    const tasksByUser = overdueTasks.reduce((acc: AccType, task: unknown) => {
      const t = task as TaskData;
      const user = t.users;
      if (!user) return acc;
      
      if (!acc[user.discord_user_id]) {
        acc[user.discord_user_id] = { name: user.display_name, tasks: [] };
      }
      acc[user.discord_user_id].tasks.push(t);
      return acc;
    }, {});

    // Discordメッセージの組み立て
    const webhookUrl = Deno.env.get('DISCORD_WEBHOOK_URL');
    if (webhookUrl) {
      let content = mode === 'daily' 
        ? "🔔 **昨日期限を迎えた未完了タスクがあります！**\n\n"
        : "📋 **【ウィークリーサマリー】現在期限を超過している全タスク一覧です。**\n\n";
      
      for (const discordId in tasksByUser) {
        const user = tasksByUser[discordId];
        content += `<@${discordId}> (${user.name})\n`;
        user.tasks.forEach((t: TaskData) => {
          content += `・ ${t.title} (期限: ${t.due_date})\n`;
        });
        content += "\n";
      }

      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
      });
    }

    return new Response(JSON.stringify({ success: true, count: overdueTasks.length, mode }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    
    // 🌟 失敗した場合、エラーログをデータベースに保存する（Step Aの追加箇所）
    try {
      const supabaseClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );

      await supabaseClient.from('notification_logs').insert({
        function_name: 'check-overdue',
        error_message: errorMessage,
        payload: { mode } // daily か weekly かを記録
      });
    } catch (logError) {
      console.error("Failed to save error log:", logError);
    }

    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})