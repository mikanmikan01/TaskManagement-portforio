<div align="center">

# 🎮 Team Task Board

**ゲームチーム専用タスク管理システム**

[![Next.js](https://img.shields.io/badge/Next.js_14+-App_Router-black?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

<br/>
<img src="./docs/image/main.png" width="800" alt="タスク管理画面のメイン画面">
<img src="./docs/image/task.png" width="800" alt="タスク追加画面">
<img src="./docs/image/error.png" width="800" alt="システムエラー画面">
<br/>

ゲーム実況グループの運営を効率化するために、**要件定義からフルスクラッチで設計・実装**したチーム専用タスク管理 Web アプリケーション。<br/>
Next.js・TypeScript などの**未習得技術を生成 AI との対話によって習得しながら**、本番グレードのシステムとして完成させた。

[機能一覧](#-機能一覧) · [アーキテクチャ](#-アーキテクチャ) · [DB設計](#-データベース設計--権限仕様) · [セットアップ](#-セットアップ) · [AI活用について](#-ai-assisted-development)

</div>

---

## 📖 目次

- [背景・目的](#-背景目的)
- [機能一覧](#-機能一覧)
- [アーキテクチャ](#-アーキテクチャ)
- [データベース設計・権限仕様](#-データベース設計--権限仕様)
- [バッチ処理 — pg_cron](#-バッチ処理--pg_cron)
- [セットアップ](#-セットアップ)
- [デプロイ](#-デプロイ)
- [AI駆動開発について](#-ai-assisted-development)

---

## 🎯 背景・目的

チーム内でのタスク依頼は Discord チャットが主な手段であり、**依頼の埋もれ・期限の見落とし・進捗の不透明化**が慢性的な課題となっていた。

既存のタスク管理ツール（Notion・Trello 等）はチームのワークフローと合わず、過剰機能でもあったため、**チームの用途に特化した専用システムをゼロから設計・開発することを選択した。**

> このプロジェクトは、Next.js / TypeScript / Supabase を**ほぼ未習得の状態から**スタートし、生成 AI をペアプログラマーとして最大限に活用しながら完成させた個人開発プロジェクトである。

---

## ✨ 機能一覧

### 📋 タスク管理 — CRUD

| 操作            | SQL      | 仕様                                                                |
| --------------- | -------- | ------------------------------------------------------------------- |
| タスク追加/依頼 | `INSERT` | タイトル・担当者・カテゴリ・期限・詳細メモを指定して登録            |
| タスク編集      | `UPDATE` | 全フィールドをモーダルフォームから上書き修正（依頼者 / 担当者のみ） |
| ステータス更新  | `UPDATE` | `Pending → In Progress → Completed` を即時切り替え（担当者のみ）    |
| タスク削除      | `DELETE` | 依頼者または担当者による完全削除                                    |

---

### 🔍 リアルタイム検索・フィルタ（クライアントサイド）

- **4 軸同時絞り込み** — キーワード（タイトル・メモ全文）、担当者、カテゴリ、ステータスを組み合わせ
- 検索結果はサーバーリクエストなしに**待ち時間ゼロで即時反映**（クライアントサイドフィルタリング）
- **「マイタスク」/「チーム全体」** のビューを 1 クリックで切り替え

---

### ⚠️ 期限超過タスクの視覚的強調

期限日が過去かつ未完了のタスクに対し、以下を**動的に適用**する：

- 🔴 赤枠ボーダー
- 🔴 赤文字タイトル
- 🏷️ 「期限超過」警告バッジ

`pg_cron` による自動チェックと連動し、視覚的に期限切れタスクを把握できる。

---

### 🔔 自動通知システム（Discord Webhook）

担当者の `discord_user_id` を使って `<@USER_ID>` 形式のメンションを生成し、**個人への直接通知**を実現。

| 通知種別             | タイミング          | 処理内容                                       |
| -------------------- | ------------------- | ---------------------------------------------- |
| **タスク追加通知**   | タスク登録時（Bot） | 担当者へタスクが割り当てられた旨を即時通知     |
| **デイリー通知**     | 毎朝 9:00 JST       | 前日に期限を迎えた未完了タスクを自動抽出・送信 |
| **ウィークリー通知** | 毎週月曜 9:00 JST   | 現在期限超過中の全タスクサマリーを送信         |

抽出されたデータは担当者ごとにグループ化され、Discord Webhook 経由で送信される。

---

### 🛡️ エラーログの永続化（Observability）

- Discord Webhook 等の外部連携が失敗した際、エラー情報を DB（`notification_logs`）に**自動で永続化**
- 管理者専用画面 `/admin/logs` にて以下を一覧表示：
  - 発生日時 / 対象 Edge Function 名 / エラー内容 / ペイロード（JSON）

---

## 🏗️ アーキテクチャ

### 技術スタック

| Layer            | Technology                       | Notes                                         |
| ---------------- | -------------------------------- | --------------------------------------------- |
| **Frontend**     | Next.js 14+ (App Router) + React | TypeScript 必須 / SSR・Server Actions を活用  |
| **Styling**      | Tailwind CSS                     | テーマカラー: Teal / ダークモード完全対応     |
| **Backend**      | Supabase Edge Functions (Deno)   | `check-overdue` 関数で通知処理を集約          |
| **Database**     | Supabase PostgreSQL              | RLS（行レベルセキュリティ）を全テーブルに適用 |
| **Scheduler**    | Supabase `pg_cron`               | Daily / Weekly の 2 ジョブで通知を自動化      |
| **Notification** | Discord Incoming Webhook         | メンション付きプッシュ通知                    |
| **Hosting**      | Vercel                           | Next.js 公式サポート・ゼロコンフィグデプロイ  |
| **API Client**   | Supabase JS Client               | Server Actions と統合                         |

---

### ディレクトリ構成（一部抜粋）

```
.
├── app/
│   ├── admin/
│   │   └── logs/
│   │       └── page.tsx          # システムエラーログ画面（管理者専用）
│   ├── layout.tsx
│   └── page.tsx                  # メインダッシュボード
│
├── components/
│   └── tasks/
│       ├── TaskBoard.tsx         # メインコンポーネント（タブ・フィルタ・一覧制御）
│       ├── TaskCard.tsx          # 個別タスクカード（表示・削除・ステータス更新・編集トリガー）
│       └── TaskFormModal.tsx     # 新規追加・編集兼用モーダルフォーム
│
├── lib/
│   ├── actions/
│   │   ├── task-form-state.ts   # フォーム状態管理定義
│   │   └── tasks.ts             # Server Actions（createTask / editTask / deleteTask 等）
│   ├── task-status.ts           # ステータスごとのラベル・スタイル定義
│   └── tasks.ts                 # データ取得関数（fetchTasks / fetchNotificationLogs 等）
│
└── supabase/
    └── functions/
        └── check-overdue/
            └── index.ts         # 期限切れ検知・Discord 通知 Edge Function
```

---

## 🗄️ データベース設計・権限仕様

### テーブル定義

#### `tasks` — タスク情報

| Column         | Type   | Constraints         | Description                         |
| -------------- | ------ | ------------------- | ----------------------------------- |
| `id`           | `uuid` | **PK**              | —                                   |
| `title`        | `text` | NOT NULL            | タスクタイトル                      |
| `status`       | `text` | DEFAULT `'pending'` | `pending / in_progress / completed` |
| `due_date`     | `date` | NULL                | 期限（任意）                        |
| `detail_memo`  | `text` | NULL                | 詳細メモ                            |
| `assignee_id`  | `uuid` | **FK** → `users.id` | 担当者                              |
| `requester_id` | `uuid` | **FK** → `users.id` | 依頼者                              |

#### `users` — メンバー情報

| Column            | Type          | Description                                 |
| ----------------- | ------------- | ------------------------------------------- |
| `id`              | `uuid` **PK** | —                                           |
| `display_name`    | `text`        | 表示名                                      |
| `discord_user_id` | `text`        | Discord メンション生成用 ID（`<@ID>` 形式） |
| `is_active`       | `boolean`     | アクティブメンバーフラグ                    |

#### `categories` — タスク種別

| Column | Type          | Description                                  |
| ------ | ------------- | -------------------------------------------- |
| `id`   | `uuid` **PK** | —                                            |
| `name` | `text`        | カテゴリ名（例: 動画編集 / 企画 / 配信準備） |

#### `notification_logs` — システムエラーログ

| Column          | Type          | Description                            |
| --------------- | ------------- | -------------------------------------- |
| `id`            | `uuid` **PK** | —                                      |
| `sent_at`       | `timestamptz` | 通知送信日時（エラー発生日時）         |
| `function_name` | `text`        | 対象 Edge Function 名                  |
| `error_message` | `text`        | エラー内容                             |
| `payload`       | `jsonb`       | リクエスト時のペイロード（デバッグ用） |

---

### 🔐 権限仕様 — Row Level Security (RLS)

アクセス制御はアプリケーション層と DB 層の**二重構造**で実装する。

#### アプリケーション層（操作権限）

| 操作             | 許可条件                                                   |
| ---------------- | ---------------------------------------------------------- |
| ステータス更新   | タスクの `assignee_id` = ログインユーザー                  |
| タスク編集・削除 | `assignee_id` **または** `requester_id` = ログインユーザー |

#### データベース層（RLS ポリシー）

```sql
-- notification_logs テーブルに RLS を有効化
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;

-- 現状はログイン済みユーザー全員に SELECT を許可
CREATE POLICY "Allow authenticated read"
ON notification_logs
FOR SELECT
USING (auth.role() = 'authenticated');
```

---

## ⚙️ バッチ処理 — pg_cron

Supabase の `pg_cron` 拡張と `pg_net` 拡張を組み合わせ、**2 種類の通知ジョブ**を自動化する。

### Daily Job — 毎朝 9:00 JST（UTC 00:00）

前日に期限を迎えた未完了タスクを抽出し、担当者へ個別通知する。

```sql
SELECT cron.schedule(
  'check-overdue-daily',
  '0 0 * * *',  -- 毎日 00:00 UTC = 09:00 JST
  $$
    SELECT net.http_post(
      'https://your-project.supabase.co/functions/v1/check-overdue',
      '{"mode":"daily"}',
      '{}',
      '{"Authorization":"Bearer YOUR_SERVICE_ROLE_KEY"}'
    )::text
  $$
);
```

### Weekly Job — 毎週月曜 9:00 JST（UTC 00:00）

現在進行中の全期限超過タスクのサマリーを抽出し、チーム全体に通知する。

```sql
SELECT cron.schedule(
  'check-overdue-weekly',
  '0 0 * * 1',  -- 毎週月曜 00:00 UTC = 09:00 JST
  $$
    SELECT net.http_post(
      'https://your-project.supabase.co/functions/v1/check-overdue',
      '{"mode":"weekly"}',
      '{}',
      '{"Authorization":"Bearer YOUR_SERVICE_ROLE_KEY"}'
    )::text
  $$
);
```

> **実装ノート:** `mode` パラメータで処理を分岐させることで、`check-overdue` という単一の Edge Function でデイリー / ウィークリー両方の通知ロジックを集約している。

---

## 🚀 セットアップ

### 前提条件

- Node.js >= 18.x
- Supabase アカウント（プロジェクト作成済み）
- Discord サーバーの Incoming Webhook URL

### インストール

```bash
# 1. リポジトリをクローン
git clone https://github.com/your-username/team-task-board.git
cd team-task-board

# 2. 依存パッケージをインストール
npm install

# 3. 環境変数を設定
cp .env.local.example .env.local
```

### 環境変数

`.env.local` に以下を設定する：

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

### 開発サーバーの起動

```bash
npm run dev
# → http://localhost:3000
```

---

## 🌐 デプロイ

### フロントエンド — Vercel

Vercel へのデプロイは GitHub 連携によるゼロコンフィグで完結する。

1. Vercel にリポジトリをインポート
2. **Settings → Environment Variables** に `.env.local` と同等の値を設定
3. `main` ブランチへの Push で自動デプロイ

### バックエンド — Supabase Edge Functions

`check-overdue` 関数を更新した際は以下を実行する：

```bash
npx supabase functions deploy check-overdue
```

### バッチジョブの登録 — pg_cron

Supabase Dashboard の **SQL Editor** で「[バッチ処理](#-バッチ処理--pg_cron)」セクションの SQL を実行し、ジョブを登録する。

---

## 🤖 AI-Assisted Development

### 背景

開発開始時点では、Next.js (App Router) / TypeScript / Supabase のいずれも未経験だった。それでも「チームに実際に使ってもらえるものを自分で作る」という目的で始め、生成 AI を積極的に活用しながら完成まで持っていった。

### 使用したAIツールと役割分担

| ツール         | 用途                                                                   |
| -------------- | ---------------------------------------------------------------------- |
| **Gemini**     | 要件定義の壁打ち・DB設計の相談・Cursor / Claude に渡すプロンプトの作成 |
| **Cursor**     | 実際のコード作成（IDE 上でのコード生成・補完・デバッグ）               |
| **Claude 4.6** | 技術仕様の整理・ドキュメント（README・要件定義書）の構造化と文章化     |

ツールをひとつに絞らず、**「設計の相談はGemini」「コーディングはCursor」「ドキュメントはClaude」** という形で役割を分けたことで、それぞれの強みを引き出しやすくなった。

### 工夫した点

#### 「なぜ」を問うプロンプト設計

未知の技術に対して「このコードを書いてください」ではなく、**「なぜこの設計にするのか」「別の方法との違いは何か」** という問い方を意識した。たとえば：

- `pg_cron` + `pg_net` でバッチ処理を組む構成の根拠
- Server Components と Client Components をどこで分けるべきか
- エラーログを DB に残すことの運用上のメリット

こうすることで、コードの意図を理解した上で実装に落とせるようになり、後から自分で修正できる状態を維持できた。

#### AIの提案をそのまま使わない

AI が出力したコードや設計案は、必ずチームの実際の運用フローに合うか確認してから採用した。たとえば通知タイミングの設計（デイリー/ウィークリーの 2 ジョブ構成）は、AI が提示した複数の選択肢の中から実態に合うものを選んだ結果だ。

#### 改善提案を引き出す使い方

実装を進める中で、「この仕様で足りていないものはあるか」と AI に問うことで、自分では思い至らなかった点に気づくことができた。エラーログに `payload (jsonb)` カラムを持たせてデバッグ情報を残す設計は、そこから生まれたアイデアのひとつだ。

---

このプロジェクトを通じて、**どのAIツールに何を任せるかの判断**が、AI を使った開発の実用上の肝だと感じた。闇雲に使うより、目的ごとにツールと問い方を変える方が、明らかに質の高いアウトプットにつながった。

---
