import 'dotenv/config';
import { crawlPage, initBrowser, closeBrowser } from '../src/crawler/page-crawler.js';

const url = process.argv[2] || 'https://layerx.co.jp/jobs';

async function main() {
  await initBrowser();
  const r = await crawlPage(url);
  await closeBrowser();
  const html = r.html;

  // Find lines with relevant keywords
  const keywords = /業務委託|フリーランス|エンジニア|TypeScript|React|フロントエンド|job|career|position/i;
  const lines = html.split('\n');
  const matches: string[] = [];

  for (const line of lines) {
    if (keywords.test(line)) {
      matches.push(line.trim().slice(0, 200));
    }
  }

  console.log(`URL: ${url}`);
  console.log(`HTML length: ${html.length}`);
  console.log(`Matching lines: ${matches.length}\n`);
  matches.slice(0, 30).forEach((m, i) => console.log(`${i + 1}: ${m}`));
}

main().catch((e) => { closeBrowser().catch(()=>{}); console.error(e); });
