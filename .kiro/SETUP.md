# セットアップガイド

このテンプレートを新しいプロジェクトに適用する手順。

## 1. コピー

```bash
# 既存プロジェクトに追加
cp -r /path/to/kiro-devbase/.kiro your-project/.kiro
```

## 2. プロジェクト固有のSteeringを作成

以下のファイルをプロジェクトに合わせて作成する（公式推奨）:

| ファイル | 内容 | 必須度 |
|---|---|---|
| `steering/product.md` | プロダクトの目的、ターゲットユーザー、主要機能 | ★★★ |
| `steering/tech.md` | 技術スタック、フレームワーク、ツール、制約 | ★★★ |
| `steering/structure.md` | ディレクトリ構成、命名規則、import規約 | ★★☆ |
| `steering/api-standards.md` | REST/GraphQL規約、エラーフォーマット（API有の場合） | ★☆☆ |

### テンプレート例: `product.md`

```markdown
---
inclusion: always
---

# プロダクト概要

## 目的
（このプロダクトが解決する課題）

## ターゲットユーザー
（誰が使うか）

## 主要機能
- 機能1
- 機能2
```

### テンプレート例: `tech.md`

```markdown
---
inclusion: always
---

# 技術スタック

## 言語・フレームワーク
- 言語: 
- フレームワーク: 
- ランタイム: 

## 主要ライブラリ
- 

## 開発ツール
- パッケージマネージャー: 
- リンター: 
- フォーマッター: 
- テストフレームワーク: 

## 制約・方針
- 
```

## 3. 不要なエージェントを整理

プロジェクトの性質に応じて不要なエージェントを削除:

- **CLIツール/ライブラリ開発** → `ux-designer.md` を削除
- **小規模プロジェクト** → `pm.md` を削除（タスク管理不要なら）
- **技術が確定済み** → `researcher.md` を削除

## 4. Hooksを確認

- `self-review.json` — Specモードのタスク完了後に自動発火。そのまま使える
- `commit-message-check.json` — Agent Hooksパネルのボタンで手動実行
- `quality-check.json` — Agent Hooksパネルのボタンで手動実行

プロジェクト固有のHookを追加する場合:
- lint/format: `fileEdited` トリガーで特定パターンに限定
- テスト同期: `fileEdited` トリガーでソースファイルのみ対象

## 5. 動作確認

1. Kiroでプロジェクトを開く
2. Steeringパネルでファイルが認識されているか確認
3. Agent Hooksパネルで手動Hookのボタンが表示されているか確認
4. チャットで「チーム構成を教えて」と聞いて `agent-team.md` が自動読み込みされるか確認
