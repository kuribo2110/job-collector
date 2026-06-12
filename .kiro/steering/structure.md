---
inclusion: always
---

# ディレクトリ構成

```
src/
├── config/          # 環境変数、定数、設定
├── crawler/         # Webクロール・スクレイピング
├── discovery/       # 企業発見ロジック
├── enrichment/      # AI分類・エンリッチメント（Gemini）
├── pipeline/        # 全体オーケストレーション
├── storage/         # Google Sheets永続化
├── types/           # 共通型定義（Zodスキーマ）
├── utils/           # ユーティリティ（ロガー、リトライ等）
└── index.ts         # Lambda / ローカルエントリポイント

scripts/             # 開発用スクリプト（tsx実行）
tests/unit/          # ユニットテスト
infra/               # AWS SAMテンプレート
```

## 命名規則

- ファイル: kebab-case（`career-page-finder.ts`）
- クラス/型: PascalCase
- 関数/変数: camelCase
- 定数: UPPER_SNAKE_CASE

## import規約

- 相対パスを使用（`./`, `../`）
- `.js` 拡張子を付与（ESModules対応）
- 型のみのimportは `import type` を使用
