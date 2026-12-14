import "server-only";
import path from "node:path";
import winston from "winston";
import DailyRotateFile from "winston-daily-rotate-file";

const level =
    process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "info" : "debug");

const toFile = !process.env.VERCEL;

const line = winston.format.printf((info) => {
    const { timestamp, level: lvl, message, service, component, ...rest } = info;
    const context = String(service ?? component ?? "app");
    const extra = Object.keys(rest).length > 0 ? ` ${JSON.stringify(rest)}` : "";
    return `${timestamp} ${String(lvl).toUpperCase().padEnd(5)} [${context}] ${message}${extra}`;
});

function build(): winston.Logger {
    const transports: winston.transport[] = [new winston.transports.Console()];

    if (toFile) {
        transports.push(
            new DailyRotateFile({
                dirname: path.join(process.cwd(), "logs"),
                filename: "petcare-%DATE%.log",
                datePattern: "YYYYMMDD",
                maxFiles: "14d",
            })
        );
    }

    return winston.createLogger({
        level,
        format: winston.format.combine(
            winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
            winston.format.errors({ stack: true }),
            line
        ),
        transports,
    });
}

const g = globalThis as typeof globalThis & { __petcareLogger?: winston.Logger };
export const rootLogger: winston.Logger = (g.__petcareLogger ??= build());