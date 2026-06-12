# Kiro DevBase

Kiroで開発するための汎用ベースセット。言語・フレームワーク非依存。
サブエージェントによるチーム体制で、開発ライフサイクル全体をカバーする。

## 構成

```
.kiro/
├── steering/
│   ├── project-standards.md      # [always] コーディング規約・Git規約
│   ├── workflow.md               # [always] 開発フロー・実装原則
│   ├── testing-standards.md      # [always] テスト方針
│   ├── agent-team.md             # [auto]  チーム構成
│   ├── kiro-best-practices.md    # [manual] Kiro活用ガイド
│   └── commands/                 # [manual] スラッシュコマンド
│       ├── refine.md             #   /refine — アイデア→要件
│       ├── breakdown.md          #   /breakdown — タスク分解
│       ├── decide.md             #   /decide — 技術選定・判断
│       ├── health.md             #   /health — プロジェクト診断
│       ├── unstuck.md            #   /unstuck — 行き詰まり解消
│       ├── doc.md                #   /doc — ドキュメント生成
│       ├── ship.md               #   /ship — リリース前チェック
│       └── retro.md              #   /retro — 振り返り
├── agents/
│   ├── product-owner.md          # 🎯 企画・要件・優先順位
│   ├── researcher.md             # 🔬 技術調査・比較分析
│   ├── pm.md                     # 📋 タスク分解・スコープ管理
│   ├── architect.md              # 🏗️ 設計判断・構造評価
│   ├── ux-designer.md            # 🎨 UX設計・ユーザビリティ
│   ├── reviewer.md               # 🔍 コードレビュー・セキュリティ
│   └── qa.md                     # 🧪 テスト戦略・品質保証
├── hooks/
│   ├── self-review.json          # [自動] タスク完了後セルフレビュー
│   ├── commit-message-check.json # [手動] Conventional Commitsでコミット
│   └── quality-check.json        # [手動] lint/test/品質チェック
└── SETUP.md                      # テンプレート利用ガイド
```

## スラッシュコマンド

チャットで `/コマンド名` と入力して使用。

| コマンド | 用途 | いつ使うか |
|---|---|---|
| `/refine` | アイデアを要件に構造化 | 「こんなの作りたい」が漠然としている時 |
| `/breakdown` | タスク分解 | 何から手をつけるか迷う時 |
| `/decide` | 技術選定・設計判断 | 選択肢で迷った時 |
| `/health` | プロジェクト健康診断 | 現状を把握したい時 |
| `/unstuck` | 行き詰まり解消 | エラーが解決しない時 |
| `/doc` | ドキュメント生成・更新 | 実装後にドキュメントを整備する時 |
| `/ship` | リリース前チェック | デプロイ・マージの直前 |
| `/retro` | 振り返り | 機能完成後、改善したい時 |

## エージェントチーム

```
企画        調査        計画        設計           実装      検証
 PO    →  Researcher  →  PM  →  Architect  →  Kiro本体  →  Reviewer
                                  UX Designer              QA
```

## セットアップ

→ [SETUP.md](.kiro/SETUP.md) を参照
