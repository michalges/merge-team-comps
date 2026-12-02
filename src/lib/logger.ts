/* oxlint-disable no-console */
import { styleText } from "node:util";

const LOG_LEVELS = {
  info: { label: "[INFO]", color: "blue", write: console.log },
  success: { label: "[SUCCESS]", color: "green", write: console.log },
  warn: { label: "[WARN]", color: "yellow", write: console.warn },
  error: { label: "[ERROR]", color: "red", write: console.error },
} as const;

type LogLevel = keyof typeof LOG_LEVELS;

function getLogFunction(level: LogLevel) {
  const { label, color, write } = LOG_LEVELS[level];

  return (message: string, ...details: unknown[]) => {
    const timestamp = new Date().toISOString();
    write(`${styleText(color, label)}(${timestamp}) - ${message}`, ...details);
  };
}

export const logger = {
  info: getLogFunction("info"),
  success: getLogFunction("success"),
  warn: getLogFunction("warn"),
  error: getLogFunction("error"),
};
