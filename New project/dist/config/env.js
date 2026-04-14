"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadConfig = loadConfig;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const DEFAULT_HEROSMS_BASE_URL = 'https://hero-sms.com/stubs/handler_api.php';
const DEFAULT_TIMEOUT_MS = 10_000;
function getRequiredEnv(name) {
    const value = process.env[name]?.trim();
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}
function getNumberEnv(name, fallback) {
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
function loadConfig() {
    return {
        telegramBotToken: getRequiredEnv('TELEGRAM_BOT_TOKEN'),
        heroSmsApiKey: getRequiredEnv('HEROSMS_API_KEY'),
        heroSmsBaseUrl: process.env.HEROSMS_BASE_URL?.trim() || DEFAULT_HEROSMS_BASE_URL,
        heroSmsTimeoutMs: getNumberEnv('HEROSMS_TIMEOUT_MS', DEFAULT_TIMEOUT_MS),
        logLevel: process.env.LOG_LEVEL?.trim() || 'info',
    };
}
