/**
 * Lambda handler entry point.
 * Runs the job collection pipeline on schedule.
 */

import { runPipeline } from './pipeline/orchestrator.js';
import { logger } from './utils/logger.js';

interface LambdaEvent {
  readonly source?: string;
  readonly detail?: Record<string, unknown>;
}

interface LambdaResponse {
  readonly statusCode: number;
  readonly body: string;
}

/**
 * AWS Lambda handler.
 */
export async function handler(event: LambdaEvent): Promise<LambdaResponse> {
  logger.info('Pipeline started', { event });

  try {
    const result = await runPipeline();

    const response: LambdaResponse = {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        ...result,
      }),
    };

    logger.info('Pipeline finished successfully', result);
    return response;
  } catch (error) {
    logger.error('Pipeline failed', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
    };
  }
}

/**
 * Local execution entry point.
 */
async function main(): Promise<void> {
  const result = await handler({ source: 'local' });
  console.log(result.body);
  process.exit(result.statusCode === 200 ? 0 : 1);
}

// Run directly if not imported
const isMainModule = process.argv[1]?.endsWith('index.ts') || process.argv[1]?.endsWith('index.js');
if (isMainModule) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}
