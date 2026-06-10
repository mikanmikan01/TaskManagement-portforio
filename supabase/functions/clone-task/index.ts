import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // CORS プリフライトリクエストの処理
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Service Role Key を使用してクライアントを初期化（RLSをバイパスして全ユーザーを取得・挿入するため）
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // リクエストボディからタスク情報を取得
    const { title, category_id, due_date, description, requester_id } = await req.json()

    // アクティブな全ユーザーを取得
    const { data: users, error: usersError } = await supabaseClient
      .from('users')
      .select('id')
      .eq('is_active', true)

    if (usersError) throw usersError

    // バルクインサート用の配列を作成
    const tasksToInsert = users.map((user: { id: string }) => ({
      title,
      category_id,
      due_date: due_date || null,
      detail_memo: description || null,
      requester_id,
      assignee_id: user.id,
      status: 'pending',
      reference_urls: []
    }))

    // タスクを一括登録
    const { data, error: insertError } = await supabaseClient
      .from('tasks')
      .insert(tasksToInsert)
      .select()

    if (insertError) throw insertError

    const webhookUrl = Deno.env.get('DISCORD_WEBHOOK_URL')
    if (webhookUrl) {
      // Discordへ送信するメッセージの組み立て
      const message = {
        content: `@everyone\n📢 **全員向けタスク**\n\n**タスク名:** ${title}\n**期限:** ${due_date || '設定なし'}\n**詳細:** ${description || 'なし'}\n\n各自アプリから確認と進行をお願いします！`
      }

      // Webhook URLへPOST送信（エラーが起きてもタスク作成自体は成功扱いにするためawaitのtry-catchは最小限に）
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(message)
        })
      } catch (notifyError) {
        console.error("Discord notification failed:", notifyError)
      }
    }

    return new Response(JSON.stringify({ success: true, count: data.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})