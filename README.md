# Job Collector

日本のテック企業の採用ページから業務委託案件を自動収集するツール。  
フリーランスJS/TSエンジニア向けに、新着案件を見逃さない仕組みを提供する。

## 仕組み

1. Google Sheetsの企業リストからアクティブな企業を取得
2. 各企業の採用ページを再帰的にクロール（robots.txt準拠）
3. 求人ページを検出し、情報を構造化抽出
4. Gemini AIで業務委託案件かどうかを判定・分類
5. 結果をGoogle Sheetsに記録（重複排除あり）

毎日10:00 JST にAWS Lambdaでスケジュール実行。  
企業発見（Google Custom Search）は毎週月曜に実行。

## アーキテクチャ

```
src/
├── config/          # 環境変数、定数、ブロックドメイン
├── crawler/         # Webクロール（Cheerio + Playwright）
├── discovery/       # Google Custom Searchによる企業発見
├── enrichment/      # Gemini AIによる求人分類
├── pipeline/        # パイプラインオーケストレーション
├── storage/         # Google Sheets読み書き
├── types/           # Zodスキーマ・型定義
└── utils/           # ロガー、リトライ、レートリミッター
```

## セットアップ

### 前提条件

- Node.js 20+
- Google Cloud プロジェクト（Sheets API + Drive API有効化済み）
- Google サービスアカウントキー（JSON）
- Gemini API キー

### インストール

```bash
npm install
```

### 環境変数

`.env.example` をコピーして `.env` を作成:

```bash
cp .env.example .env
```

| 変数 | 必須 | 説明 |
|------|------|------|
| `GOOGLE_SHEETS_ID` | ✓ | スプレッドシートID |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | ✓ | サービスアカウントJSON（文字列） |
| `GEMINI_API_KEY` | ✓ | Gemini API キー |
| `GOOGLE_SEARCH_API_KEY` | | Custom Search用（企業発見に必要） |
| `GOOGLE_SEARCH_ENGINE_ID` | | Custom Search用（企業発見に必要） |

### Google Sheetsの初期セットアップ

```bash
# スプレッドシート作成 & ヘッダー設定
npx tsx scripts/setup-sheets.ts

# 初期企業データ投入
npx tsx scripts/seed-companies.ts
```

## 開発コマンド

```bash
npm run dev              # ローカルでパイプライン実行
npm run build            # TypeScriptビルド
npm run test             # テスト実行
npm run test:watch       # テストウォッチモード
npm run test:coverage    # カバレッジ付きテスト
npm run typecheck        # 型チェック
npm run lint             # リント
```

## スクリプト

```bash
# 単一企業をテストスキャン
npx tsx scripts/test-single-company.ts https://example.co.jp "Example Corp"

# 全企業パイプライン実行
npx tsx scripts/run-all.ts

# リンクデバッグ
npx tsx scripts/debug-links.ts

# HTMLページ検査
npx tsx scripts/inspect-html.ts
```

## デプロイ

AWS SAMを使用:

```bash
npm run build
sam deploy --guided
```

パラメータはSSM Parameter Storeから取得される（`/job-collector/*`）。

## 技術スタック

- **言語**: TypeScript 5.7+（strict mode, ESModules）
- **クロール**: Cheerio（静的HTML） + Playwright（動的ページ）
- **AI分類**: Google Gemini API
- **データ保存**: Google Sheets API
- **インフラ**: AWS Lambda + EventBridge（cron）
- **テスト**: Vitest
- **IaC**: AWS SAM

## ライセンス

MIT
