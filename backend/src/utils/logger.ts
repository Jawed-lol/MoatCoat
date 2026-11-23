type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  meta?: Record<string, unknown>;
}

const isProduction = process.env.NODE_ENV === 'production';

function formatEntry(level: LogLevel, message: string, meta?: Record<string, unknown>): LogEntry {
  return {
    timestamp: new Date().toISOString(),
    level,
    message,
    meta,
  };
}

function writeEntry(entry: LogEntry): void {
  const output = JSON.stringify(entry);
  if (entry.level === 'error') {
    console.error(output);
  } else if (entry.level === 'warn') {
    console.warn(output);
  } else if (!isProduction) {
    console.log(output);
  }
}

export const logger = {
  debug: (message: string, meta?: Record<string, unknown>) =>
    writeEntry(formatEntry('debug', message, meta)),
  info: (message: string, meta?: Record<string, unknown>) =>
    writeEntry(formatEntry('info', message, meta)),
  warn: (message: string, meta?: Record<string, unknown>) =>
    writeEntry(formatEntry('warn', message, meta)),
  error: (message: string, meta?: Record<string, unknown>) =>
    writeEntry(formatEntry('error', message, meta)),
};
