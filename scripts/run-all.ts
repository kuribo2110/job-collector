/**
 * Run the full pipeline for all companies.
 * Run: npx tsx scripts/run-all.ts
 */

import 'dotenv/config';
import { runPipeline } from '../src/pipeline/orchestrator.js';
import { getEnv } from '../src/config/env.js';

async function main() {
  getEnv();
  console.log('\n🚀 Starting full pipeline...\n');

  const result = await runPipeline();

  console.log('\n' + '═'.repeat(50));
  console.log('📊 Pipeline Results');
  console.log('═'.repeat(50));
  console.log(`   Companies scanned: ${result.companiesScanned}`);
  console.log(`   Job pages found: ${result.jobPagesFound}`);
  console.log(`   Jobs saved (new): ${result.jobsSaved}`);
  console.log(`   Companies discovered: ${result.companiesDiscovered}`);

  if (result.errors.length > 0) {
    console.log(`\n   ⚠️ Errors (${result.errors.length}):`);
    for (const err of result.errors) {
      console.log(`     - ${err}`);
    }
  }

  console.log('\n✅ Done!');
}

main().catch((error) => {
  console.error('Pipeline failed:', error);
  process.exit(1);
});
