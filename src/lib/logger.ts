import pino from "pino";

const isProd = process.env.NODE_ENV === "production";
const level = process.env.LOG_LEVEL ?? (isProd ? "info" : "debug");

export const logger = pino({
    level,
    redact: {
        paths: [
            "password",
            "senha",
            "senhaHash",
            "token",
            "jwt",
            "JWT_SECRET",
            "authorization",
            "cookie",
            "*.password",
            "*.senha",
            "*.senhaHash",
            "*.token",
            "*.jwt",
            "*.authorization",
            "*.cookie",
        ],
        censor: "[REDACTED]",
    },
    ...(isProd
        ? {}
        : {
              transport: {
                  target: "pino-pretty",
                  options: { colorize: true, translateTime: "HH:MM:ss", ignore: "pid,hostname" },
              },
          }),
});
