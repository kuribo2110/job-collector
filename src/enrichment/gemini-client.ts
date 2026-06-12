/**
 * Gemini Flash API client with rate limiting.
 * Uses the free tier (15 RPM, 1M tokens/day).
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { getEnv } from '../config/env.js';
import { DEFAULT_PIPELINE_CONFIG } from '../config/constants.js';
import { logger } from '../utils/logger.js';
import { waitForRateLimit } from '../utils/rate-limiter.js';

const GEMINI_DOMAIN = 'gemini-api';
const MODEL_NAME = 'gemini-3.1-flash-lite';

let genAI: GoogleGenerativeAI | null = null;

function getClient(): GoogleGenerativeAI {
  if (genAI) return genAI;
  const env = getEnv();
  genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
  return genAI;
}

/**
 * Call Gemini Flash with a prompt and return parsed JSON response.
 * Returns null on failure (quota exceeded, parse error, etc.).
 */
export async function generateJson<T>(prompt: string): Promise<T | null> {
  await waitForRateLimit(GEMINI_DOMAIN, DEFAULT_PIPELINE_CONFIG.geminiRateLimit);

  try {
    const client = getClient();
    const model = client.getGenerativeModel({
      model: MODEL_NAME,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.3,
        maxOutputTokens: 4096,
      },
    });

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text().trim();

    return parseJsonResponse<T>(text);
  } catch (error) {
    logger.error('Gemini API call failed', {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

/**
 * Parse a JSON response from Gemini, handling markdown code blocks.
 */
function parseJsonResponse<T>(text: string): T | null {
  try {
    // Handle markdown code blocks
    let cleaned = text;
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.split('\n').slice(1).join('\n');
      cleaned = cleaned.replace(/```\s*$/, '');
    }

    return JSON.parse(cleaned.trim()) as T;
  } catch (error) {
    logger.warn('Failed to parse Gemini JSON response', {
      error: String(error),
      responsePreview: text.slice(0, 200),
    });
    return null;
  }
}

/**
 * Reset the client (for testing).
 */
export function resetGeminiClient(): void {
  genAI = null;
}
