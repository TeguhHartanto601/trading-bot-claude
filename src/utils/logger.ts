import winston from "winston";

const { combine, timestamp, printf, colorize } = winston.format;

const logFormat = printf(({ level, message, timestamp, ...meta }) => {
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
  return `${timestamp} [${level}]${metaStr} ${message}`;
});

export function createLogger(level: string = "info"): winston.Logger {
  return winston.createLogger({
    level,
    format: combine(timestamp({ format: "YYYY-MM-DD HH:mm:ss" }), logFormat),
    transports: [
      new winston.transports.Console({
        format: combine(colorize(), logFormat),
      }),
      new winston.transports.File({
        filename: "bot.log",
        maxsize: 10_000_000,
        maxFiles: 3,
      }),
    ],
  });
}

export type Logger = winston.Logger;
