import "dotenv/config";

export interface Config {
  exchange: {
    apiKey: string;
    secret: string;
    password: string;
  };
  trading: {
    pairs: string[];
    amountUsdt: number;
    dryRun: boolean;
  };
  bot: {
    logLevel: string;
    tickIntervalMs: number;
  };
  webhook: {
    port: number;
    secret: string;
  };
}

export function loadConfig(): Config {
  const dryRun = process.env["DRY_RUN"] !== "false";

  if (!dryRun) {
    const missing = ["BITGET_API_KEY", "BITGET_SECRET", "BITGET_PASSWORD"]
      .filter((k) => !process.env[k]);
    if (missing.length > 0) {
      throw new Error(`Live trading requires: ${missing.join(", ")}`);
    }
  }

  return {
    exchange: {
      apiKey: process.env["BITGET_API_KEY"] ?? "",
      secret: process.env["BITGET_SECRET"] ?? "",
      password: process.env["BITGET_PASSWORD"] ?? "",
    },
    trading: {
      pairs: (process.env["TRADING_PAIRS"] ?? "BTC/USDT").split(","),
      amountUsdt: Number(process.env["TRADE_AMOUNT_USDT"] ?? "10"),
      dryRun,
    },
    bot: {
      logLevel: process.env["LOG_LEVEL"] ?? "info",
      tickIntervalMs: Number(process.env["TICK_INTERVAL_MS"] ?? "60000"),
    },
    webhook: {
      port: Number(process.env["PORT"] ?? "3000"),
      secret: process.env["WEBHOOK_SECRET"] ?? "",
    },
  };
}
