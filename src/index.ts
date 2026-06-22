import { TradingBot } from "./bot.js";
import { loadConfig } from "./config.js";
import { registerStrategy, getStrategy } from "./strategy/registry.js";
import { smaCrossover } from "./strategy/strategies/sma-crossover.js";
import { createRSIStrategy } from "./strategy/strategies/rsi-threshold.js";
import { createWebhookServer, startWebhookServer } from "./webhook/server.js";
import { createLogger } from "./utils/logger.js";

registerStrategy(smaCrossover);
registerStrategy(createRSIStrategy());

const config = loadConfig();
const logger = createLogger(config.bot.logLevel);

const strategyName = process.argv[2] ?? "sma-crossover";
const strategy = getStrategy(strategyName);

const bot = new TradingBot(config, strategy, logger);
const server = createWebhookServer(config, bot, logger);

async function main(): Promise<void> {
  await startWebhookServer(server, config.webhook.port, logger);
  await bot.start();
}

process.on("SIGINT", () => {
  logger.info("Received SIGINT, shutting down...");
  bot.stop();
  server.close();
  process.exit(0);
});

process.on("SIGTERM", () => {
  logger.info("Received SIGTERM, shutting down...");
  bot.stop();
  server.close();
  process.exit(0);
});

main().catch((err) => {
  logger.error("Fatal error", {
    error: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
