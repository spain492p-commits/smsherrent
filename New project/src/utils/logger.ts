type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_PRIORITIES: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

export interface Logger {
  debug(message: string, meta?: Record<string, unknown>): void;
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

function sanitizeValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }

  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).reduce<Record<string, unknown>>((acc, [key, item]) => {
      if (/(api.?key|token|authorization|password|secret)/i.test(key)) {
        acc[key] = '[REDACTED]';
      } else {
        acc[key] = sanitizeValue(item);
      }

      return acc;
    }, {});
  }

  return value;
}

class ConsoleLogger implements Logger {
  public constructor(private readonly level: LogLevel) {}

  public debug(message: string, meta?: Record<string, unknown>): void {
    this.log('debug', message, meta);
  }

  public info(message: string, meta?: Record<string, unknown>): void {
    this.log('info', message, meta);
  }

  public warn(message: string, meta?: Record<string, unknown>): void {
    this.log('warn', message, meta);
  }

  public error(message: string, meta?: Record<string, unknown>): void {
    this.log('error', message, meta);
  }

  private log(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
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
export function createLogger(level: string): Logger {
  const normalizedLevel = (level.toLowerCase() as LogLevel);
  return new ConsoleLogger(LOG_PRIORITIES[normalizedLevel] ? normalizedLevel : 'info');
}
