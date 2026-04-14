import dotenv from 'dotenv';

dotenv.config();

export interface AppConfig {
  telegramBotToken: string;
  heroSmsApiKey: string;
  heroSmsBaseUrl: string;
  heroSmsTimeoutMs: number;
  logLevel: string;
}

const DEFAULT_HEROSMS_BASE_URL = 'https://hero-sms.com/stubs/handler_api.php';
const DEFAULT_TIMEOUT_MS = 10_000;

function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function getNumberEnv(name: string, fallback: number): number {
  const rawValue = process.env[name]?.trim();

  if (!rawValue) {
    return fallback;
  }

  const parsedValue = Number(rawValue);

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    throw new Error(`Environment variable ${name} must be a positive number`);
  }

  return parsedValue;
}

/**
 * Loads and validates environment configuration.
 */
export function loadConfig(): AppConfig {
  return {
    telegramBotToken: getRequiredEnv('TELEGRAM_BOT_TOKEN'),
    heroSmsApiKey: getRequiredEnv('HEROSMS_API_KEY'),
    heroSmsBaseUrl: process.env.HEROSMS_BASE_URL?.trim() || DEFAULT_HEROSMS_BASE_URL,
    heroSmsTimeoutMs: getNumberEnv('HEROSMS_TIMEOUT_MS', DEFAULT_TIMEOUT_MS),
    logLevel: process.env.LOG_LEVEL?.trim() || 'info',
  };
}
