import type { Config } from "./config.js";
import { ExchangeClient } from "./exchange/client.js";
import { OrderManager } from "./orders/manager.js";
import type { Signal, Strategy, StrategyContext } from "./strategy/base.js";
import type { Logger } from "./utils/logger.js";

export class TradingBot {
  private exchange: ExchangeClient;
  private orderManager: OrderManager;
  private running = false;
  private tickTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private config: Config,
    private strategy: Strategy,
    private logger: Logger,
  ) {
    this.exchange = new ExchangeClient(config, logger);
    this.orderManager = new OrderManager(this.exchange, logger);
  }

  async start(): Promise<void> {
    this.logger.info("Starting trading bot", {
      strategy: this.strategy.name,
      pairs: this.config.trading.pairs,
      dryRun: this.config.trading.dryRun,
    });

    await this.exchange.loadMarkets();
    this.running = true;

    await this.tick();

    this.tickTimer = setInterval(
      () => void this.tick(),
      this.config.bot.tickIntervalMs,
    );

    this.logger.info("Bot running", {
      intervalMs: this.config.bot.tickIntervalMs,
    });
  }

  stop(): void {
    this.running = false;
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    this.logger.info("Bot stopped");
  }

  private async tick(): Promise<void> {
    if (!this.running) return;

    for (const symbol of this.config.trading.pairs) {
      try {
        await this.processSymbol(symbol);
      } catch (err) {
        this.logger.error(`Error processing ${symbol}`, {
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  private async processSymbol(symbol: string): Promise<void> {
    const [ticker, candles] = await Promise.all([
      this.exchange.getTicker(symbol),
      this.exchange.getOHLCV(symbol, "1h", 100),
    ]);

    const ctx: StrategyContext = {
      symbol,
      ticker,
      candles,
      exchange: this.exchange,
      logger: this.logger,
    };

    const signal: Signal = await this.strategy.evaluate(ctx);

    this.logger.debug("Strategy signal", { symbol, signal, price: ticker.last });

    await this.executeSignal(signal, symbol);
  }

  private async executeSignal(signal: Signal, symbol: string): Promise<void> {
    if (signal === "hold") return;

    const position = this.orderManager.getOpenPosition(symbol);

    if (signal === "buy" && position <= 0) {
      await this.orderManager.executeBuy(
        symbol,
        this.config.trading.amountUsdt,
        this.strategy.name,
      );
    } else if (signal === "sell" && position > 0) {
      await this.orderManager.executeSell(
        symbol,
        position,
        this.strategy.name,
      );
    }
  }

  getOrderManager(): OrderManager {
    return this.orderManager;
  }
}
