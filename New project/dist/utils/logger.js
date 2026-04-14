"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createLogger = createLogger;
const LOG_PRIORITIES = {
    debug: 10,
    info: 20,
    warn: 30,
    error: 40,
};
function sanitizeValue(value) {
    if (Array.isArray(value)) {
        return value.map((item) => sanitizeValue(item));
    }
    if (value && typeof value === 'object') {
        return Object.entries(value).reduce((acc, [key, item]) => {
            if (/(api.?key|token|authorization|password|secret)/i.test(key)) {
                acc[key] = '[REDACTED]';
            }
            else {
                acc[key] = sanitizeValue(item);
            }
            return acc;
        }, {});
    }
    return value;
}
class ConsoleLogger {
    level;
    constructor(level) {
        this.level = level;
    }
    debug(message, meta) {
        this.log('debug', message, meta);
    }
    info(message, meta) {
        this.log('info', message, meta);
    }
    warn(message, meta) {
        this.log('warn', message, meta);
    }
    error(message, meta) {
        this.log('error', message, meta);
    }
    log(level, message, meta) {
        if (LOG_PRIORITIES[level] < LOG_PRIORITIES[this.level]) {
            return;
        }
        const payload = {
            level,
            message,
            timestamp: new Date().toISOString(),
            ...(meta ? { meta: sanitizeValue(meta) } : {}),
        };
        const serialized = JSON.stringify(payload);
        if (level === 'error') {
            console.error(serialized);
            return;
        }
        if (level === 'warn') {
            console.warn(serialized);
            return;
        }
        console.log(serialized);
    }
}
/**
 * Creates a logger instance with basic secret redaction.
 */
function createLogger(level) {
    const normalizedLevel = level.toLowerCase();
    return new ConsoleLogger(LOG_PRIORITIES[normalizedLevel] ? normalizedLevel : 'info');
}
