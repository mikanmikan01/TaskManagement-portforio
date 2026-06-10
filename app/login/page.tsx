import type { Metadata } from "next";
import { DiscordLoginButton } from "@/components/login/DiscordLoginButton";

export const metadata: Metadata = {
  title: "ログイン | ぼとるめいる タスク管理",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-full flex-1 items-center justify-center bg-zinc-50 px-4 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            ぼとるめいる
          </h1>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            タスク管理システム
          </p>
        </div>

        <DiscordLoginButton />

        <p className="mt-6 text-center text-xs leading-relaxed text-zinc-400 dark:text-zinc-500">
          ログインには Discord アカウントを使用します。
          <br />
          取得する情報はユーザー識別（identify）のみに限定しています。
        </p>
      </div>
    </div>
  );
}
