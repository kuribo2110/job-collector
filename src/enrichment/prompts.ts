/**
 * AI prompt templates for job classification and scoring.
 */

/**
 * Build a prompt to classify, score, and summarize a batch of jobs.
 * Single API call per batch to minimize quota usage.
 */
export function buildEnrichmentPrompt(
  jobs: ReadonlyArray<{ title: string; description: string; companyName: string }>,
  techPreferences: readonly string[],
): string {
  const jobsText = jobs
    .map(
      (job, i) =>
        `Job ${i + 1}:\n  Company: ${job.companyName}\n  Title: ${job.title}\n  Description: ${job.description.slice(0, 500)}`,
    )
    .join('\n\n');

  return `あなたはフリーランスエンジニア向けの求人分析AIです。
以下の${jobs.length}件の求人を分析し、JSON形式で回答してください。

# 求人一覧
${jobsText}

# ユーザーの技術スタック
${techPreferences.join(', ')}

# 分析指示
各求人について以下を判定してください:
1. contract_type: "業務委託" | "準委任" | "請負" | "不明"
2. tech_stack: 求人に含まれる技術キーワードの配列
3. location: "リモート" | "オンサイト" | "ハイブリッド" | "不明"
4. score: 0-100のマッチ度スコア（以下の基準で採点）
   - 技術スタックの一致度 (40点)
   - リモートワーク可否 (20点)
   - 単価情報の透明性 (15点)
   - 業務委託であること (15点)
   - 案件の具体性・明確さ (10点)
5. summary: 2文以内の日本語要約

# 出力形式
以下のJSON形式で回答してください。他のテキストは含めないでください。
{"results": [{"contract_type": "...", "tech_stack": [...], "location": "...", "score": N, "summary": "..."}]}`;
}
