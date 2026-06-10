import type { Metadata } from "next";
import Link from "next/link";
import { fetchNotificationLogs } from "@/lib/tasks";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "システムエラーログ | 管理者用",
};

export default async function AdminLogsPage() {
  // サーバーサイドでエラーログを取得
  const { logs, error } = await fetchNotificationLogs();

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              システムエラーログ
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              バックエンド処理・通知機能の失敗履歴（管理者専用）
            </p>
          </div>
          <Link
            href="/"
            className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            タスク一覧に戻る
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {error ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
            <p className="font-medium">エラーログの読み込みに失敗しました</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
                <thead className="bg-zinc-50 dark:bg-zinc-800/50">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3 text-left font-semibold text-zinc-900 dark:text-zinc-100">発生日時</th>
                    <th className="whitespace-nowrap px-4 py-3 text-left font-semibold text-zinc-900 dark:text-zinc-100">対象機能</th>
                    <th className="px-4 py-3 text-left font-semibold text-zinc-900 dark:text-zinc-100">エラー内容</th>
                    <th className="px-4 py-3 text-left font-semibold text-zinc-900 dark:text-zinc-100">ペイロード</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-12 text-center text-zinc-500 dark:text-zinc-400">
                        エラーは記録されていません。システムは正常に稼働しています。
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                        <td className="whitespace-nowrap px-4 py-3 text-zinc-600 dark:text-zinc-400">
                          {new Date(log.sent_at).toLocaleString("ja-JP")}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="rounded-md bg-zinc-100 px-2 py-1 font-mono text-xs text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300">
                            {log.function_name}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-red-600 dark:text-red-400">
                          {log.error_message}
                        </td>
                        <td className="px-4 py-3">
                          <pre className="max-w-xs overflow-x-auto rounded-md bg-zinc-100 p-2 font-mono text-[10px] text-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                            {JSON.stringify(log.payload, null, 2)}
                          </pre>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}