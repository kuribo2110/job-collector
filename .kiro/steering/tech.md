---
inclusion: always
---

# 技術スタック

## 言語・ランタイム

- 言語: TypeScript 5.7+（strict mode）
- ランタイム: Node.js 20+
- モジュール: ESModules（`"type": "module"`）

## 主要ライブラリ

- cheerio: HTML解析・スクレイピング
- playwright-core: 動的ページのレンダリング
- @google/generative-ai: Gemini APIによる求人分類
- googleapis: Google Sheets API連携
- zod: スキーマバリデーション
- dotenv: 環境変数管理

## インフラ

- AWS Lambda: スケジュール実行
- AWS SAM: IaCテンプレート（`infra/template.yaml`）

## 開発ツール

- パッケージマネージャー: npm
- ビルド: tsc
- 実行: tsx（開発時）
- テストフレームワーク: Vitest
- リンター: ESLint 9（Flat Config）
- 型チェック: `tsc --noEmit`

## 開発コマンド

```bash
npm run dev          # ローカル実行
npm run build        # TypeScriptビルド
npm run test         # テスト実行
npm run test:watch   # テストウォッチモード
npm run typecheck    # 型チェック
npm run lint         # リント
```

## 制約・方針

- 外部APIコールにはレートリミット・リトライを適用
- robots.txtを遵守
- ブロックドメインリストで不要なクロール先を除外
- パス解決に `@/*` エイリアス使用（`src/*` にマッピング）
