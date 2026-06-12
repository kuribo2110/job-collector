/**
 * Keyword dictionaries for the recursive page crawler.
 *
 * 3 dictionaries:
 * 1. DIVE_KEYWORDS — link text matching these → follow the link (go deeper)
 * 2. FULLTIME_KEYWORDS — page text matching these → record "正社員あり"
 * 3. CONTRACT_KEYWORDS_DICT — page text matching these → record "業務委託あり"
 */

/**
 * Keywords in link text that indicate we should follow (dive into) the link.
 * If a link's text matches any of these, open that page and continue scanning.
 */
export const DIVE_KEYWORDS: readonly string[] = [
  // 採用系
  '採用',
  '採用情報',
  '採用ページ',
  'リクルート',
  'recruit',
  'careers',
  'career',
  'hiring',
  'jobs',
  'job',
  'join us',
  'join our team',

  // 募集系
  '募集',
  '募集中',
  '募集職種',
  '募集一覧',
  '職種一覧',
  'オープンポジション',
  'open positions',
  'openings',

  // エンジニア系
  'エンジニア',
  'エンジニア採用',
  'エンジニア募集',
  'engineer',
  'engineering',
  '技術職',
  '開発職',
  'テックチーム',

  // 業務委託系（リンクとして「業務委託」があれば詳細を見に行く）
  '業務委託',
  'フリーランス',
  'パートナー',
  'パートナー募集',
  '外部パートナー',
  '協力会社',
  '副業',
  '複業',

  // 職種カテゴリ
  'フロントエンド',
  'バックエンド',
  'フルスタック',
  'frontend',
  'backend',
  'fullstack',
  'full-stack',
  'web',
  'webエンジニア',

  // その他ナビゲーション
  '仲間を募集',
  '一緒に働く',
  '一緒に働きませんか',
  'チームに参加',
  '人材募集',
  '中途採用',
  'キャリア',
  '働く',
  '働き方',
  'culture',
  'team',
  'people',
  '求人',
  '求人情報',
  '求人一覧',
  'もっと見る',
  '詳しく見る',
  '詳細',
  '一覧を見る',
  'view all',
  'see all',
  'more',
];

/**
 * Keywords in page body text that indicate fulltime (正社員) hiring.
 * If page text contains any of these → record hasFulltime = true.
 */
export const FULLTIME_KEYWORDS: readonly string[] = [
  '正社員',
  '正社員募集',
  '正社員採用',
  '新卒',
  '新卒採用',
  '新卒募集',
  '中途採用',
  '中途入社',
  '正規雇用',
  '無期雇用',
  '総合職',
  '一般職',
  '正社員（',
  '雇用形態：正社員',
  '雇用形態: 正社員',
  '雇用形態 正社員',
  'full-time',
  'full time',
  'permanent',
];

/**
 * Keywords in page body text that indicate contract/freelance (業務委託) hiring.
 * If page text contains any of these → record hasContract = true.
 */
export const CONTRACT_KEYWORDS_DICT: readonly string[] = [
  '業務委託',
  '業務委託契約',
  '業務委任',
  '準委任',
  '準委任契約',
  '請負',
  '請負契約',
  'フリーランス',
  'フリーランス歓迎',
  'フリーランス可',
  '外部委託',
  '外部パートナー',
  'パートナー募集',
  '協力会社募集',
  '副業',
  '副業OK',
  '副業可',
  '副業歓迎',
  '複業',
  '複業OK',
  '複業可',
  '複業歓迎',
  'スポット',
  'スポット参画',
  '業務委託メンバー',
  '外部メンバー',
  '業務委託エンジニア',
  '委託',
  'パートナーエンジニア',
  '業務委託（',
  '雇用形態：業務委託',
  '雇用形態: 業務委託',
  '雇用形態 業務委託',
  'contract',
  'freelance',
  'contractor',
];

/**
 * Keywords in page body text that indicate compensation/salary information.
 * If page text contains any of these → record hasCompensation = true.
 */
export const COMPENSATION_KEYWORDS: readonly string[] = [
  // 単価系
  '万円',
  '円/月',
  '円/時',
  '円〜',
  '円～',
  '万〜',
  '万～',
  '月額',
  '月単価',
  '時給',
  '日給',
  '年収',
  '年俸',
  '想定年収',
  '想定単価',

  // 報酬表現
  '報酬',
  '単価',
  '給与',
  '賃金',
  '給料',
  '月給',
  '基本給',
  '固定給',
  '手当',
  '賞与',
  'ボーナス',
  'インセンティブ',

  // 金額パターン
  '〜万',
  '～万',
  '万/月',
  '万/h',
  '万円/月',
  '万円/時間',

  // 英語表現
  'salary',
  'compensation',
  'pay range',
];

/**
 * Keywords that indicate the page is a job posting page (individual listing).
 * These are keywords that appear in the BODY of a job posting,
 * NOT in navigation menus or generic career site headers.
 *
 * If ANY of these appear → treat as a job posting page.
 * Focus on keywords unique to job detail pages, not career site navigation.
 */
export const JOB_PAGE_KEYWORDS: readonly string[] = [
  // 雇用形態（求人詳細にのみ出現）
  '雇用形態',
  '契約形態',
  '就業形態',
  '雇用形態：',
  '雇用形態:',

  // 応募資格・要件（求人詳細特有）
  '応募資格',
  '応募条件',
  '必須スキル',
  '必須要件',
  '必須条件',
  '歓迎スキル',
  '歓迎要件',
  '歓迎条件',
  '求める人物像',
  '求めるスキル',
  '必要な経験',
  '必要なスキル',
  '応募要件',

  // 募集要項（求人詳細ページのセクション見出し）
  '募集要項',
  '募集背景',
  'ポジション概要',

  // 業務内容の詳細記述
  '業務内容',
  '仕事内容',
  '職務内容',
  '担当業務',
  '主な業務',
  '具体的な業務',

  // 選考プロセス（求人詳細にのみ記載）
  '選考フロー',
  '選考プロセス',
  '選考ステップ',

  // 応募アクション（求人詳細ページ末尾）
  '応募する',
  'この求人に応募',
  'エントリーする',
  '今すぐ応募',
  'Apply Now',

  // 勤務条件の詳細（セクション見出しとして）
  '勤務時間：',
  '勤務時間:',
  '就業時間：',
  '就業時間:',
  '勤務地：',
  '勤務地:',

  // 報酬の詳細記述
  '想定年収',
  '想定単価',
  '月単価',
  '給与レンジ',

  // 契約期間（求人詳細特有）
  '契約期間',
  '試用期間',
  '稼働日数',
  '稼働率',

  // 開発体制の詳細（求人詳細ページ特有の記述）
  '開発体制',
  'チーム構成',
  '組織構成',
  '使用技術',
  '技術スタック',
  '開発環境',
];
