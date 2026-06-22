import http from "node:http";
import type { Config } from "../config.js";
import type { Logger } from "../utils/logger.js";
import type { TradingBot } from "../bot.js";

export interface WebhookAlert {
  action: "buy" | "sell";
  symbol: string;
  amount?: number;
  strategy?: string;
}

function parseBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString()));
    req.on("error", reject);
  });
}

function json(res: http.ServerResponse, status: number, data: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

export function createWebhookServer(
  config: Config,
  bot: TradingBot,
  logger: Logger,
): http.Server {
  const secret = config.webhook.secret;

  const server = http.createServer(async (req, res) => {
    if (req.method === "GET" && req.url === "/health") {
      json(res, 200, { status: "ok", timestamp: Date.now() });
      return;
    }

    if (req.method === "GET" && req.url === "/trades") {
      const trades = bot.getOrderManager().getAllTrades();
      json(res, 200, { trades });
      return;
    }

    if (req.method === "POST" && req.url === "/webhook") {
      try {
        const body = await parseBody(req);

        if (secret) {
          const authHeader = req.headers["x-webhook-secret"];
          if (authHeader !== secret) {
            logger.warn("Webhook auth failed");
            json(res, 401, { error: "unauthorized" });
            return;
          }
        }

        const alert: WebhookAlert = JSON.parse(body);

        if (!alert.action || !alert.symbol) {
          json(res, 400, { error: "missing action or symbol" });
          return;
        }

        logger.info("Webhook alert received", { alert });

        const orderManager = bot.getOrderManager();
        const amount = alert.amount ?? config.trading.amountUsdt;
        const strategy = alert.strategy ?? "webhook";

        if (alert.action === "buy") {
          const trade = await orderManager.executeBuy(alert.symbol, amount, strategy);
          json(res, 200, { status: "executed", trade });
        } else if (alert.action === "sell") {
          const position = orderManager.getOpenPosition(alert.symbol);
          if (position <= 0) {
            json(res, 200, { status: "skipped", reason: "no open position" });
            return;
          }
          const trade = await orderManager.executeSell(alert.symbol, position, strategy);
          json(res, 200, { status: "executed", trade });
        } else {
          json(res, 400, { error: "invalid action, use buy or sell" });
        }
      } catch (err) {
        logger.error("Webhook error", {
          error: err instanceof Error ? err.message : String(err),
        });
        json(res, 500, { error: "internal error" });
      }
      return;
    }

    json(res, 404, { error: "not found" });
  });

  return server;
}

export function startWebhookServer(
  server: http.Server,
  port: number,
  logger: Logger,
): Promise<void> {
  return new Promise((resolve) => {
    server.listen(port, "0.0.0.0", () => {
      logger.info(`Webhook server listening on port ${port}`);
      resolve();
    });
  });
}
