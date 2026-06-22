import ccxt, { type Exchange } from "ccxt";
import type { Config } from "../config.js";
import type { Logger } from "../utils/logger.js";
import type { Balance, OHLCV, Ticker, Timeframe } from "./types.js";

export class ExchangeClient {
  private exchange: Exchange;
  private dryRun: boolean;

  constructor(
    private config: Config,
    private logger: Logger,
  ) {
    this.dryRun = config.trading.dryRun;
    this.exchange = new ccxt.bitget({
      apiKey: config.exchange.apiKey,
      secret: config.exchange.secret,
      password: config.exchange.password,
      enableRateLimit: true,
    });
  }

  async loadMarkets(): Promise<void> {
    if (this.dryRun) {
      this.logger.info("DRY RUN: skipping market load");
      return;
    }
    await this.exchange.loadMarkets();
    this.logger.info("Markets loaded", {
      count: Object.keys(this.exchange.markets).length,
    });
  }

  async getTicker(symbol: string): Promise<Ticker> {
    if (this.dryRun) {
      const price = symbol.startsWith("BTC") ? 100000 : 1000;
      return {
        symbol, last: price, bid: price, ask: price,
        high: price, low: price, volume: 0, timestamp: Date.now(),
      };
    }
    const raw = await this.exchange.fetchTicker(symbol);
    return {
      symbol: raw.symbol,
      last: raw.last ?? 0,
      bid: raw.bid ?? 0,
      ask: raw.ask ?? 0,
      high: raw.high ?? 0,
      low: raw.low ?? 0,
      volume: raw.baseVolume ?? 0,
      timestamp: raw.timestamp ?? Date.now(),
    };
  }

  async getOHLCV(
    symbol: string,
    timeframe: Timeframe = "1h",
    limit: number = 100,
  ): Promise<OHLCV[]> {
    if (this.dryRun) {
      return [];
    }
    const raw = await this.exchange.fetchOHLCV(symbol, timeframe, undefined, limit);
    return raw.map(([timestamp, open, high, low, close, volume]) => ({
      timestamp: timestamp!,
      open: open!,
      high: high!,
      low: low!,
      close: close!,
      volume: volume!,
    }));
  }

  async getBalances(): Promise<Balance[]> {
    const raw = await this.exchange.fetchBalance();
    const balances: Balance[] = [];
    const totals = raw.total as unknown as Record<string, number>;
    const frees = raw.free as unknown as Record<string, number>;
    const useds = raw.used as unknown as Record<string, number>;
    for (const [currency, total] of Object.entries(totals)) {
      if (total > 0) {
        balances.push({
          currency,
          free: frees[currency] ?? 0,
          used: useds[currency] ?? 0,
          total,
        });
      }
    }
    return balances;
  }

  async createMarketBuy(symbol: string, amountUsdt: number): Promise<string> {
    if (this.dryRun) {
      this.logger.info("DRY RUN: market buy", { symbol, amountUsdt });
      return `dry-run-${Date.now()}`;
    }
    const ticker = await this.getTicker(symbol);
    const quantity = amountUsdt / ticker.ask;
    const order = await this.exchange.createMarketBuyOrder(symbol, quantity);
    this.logger.info("Market buy executed", {
      symbol,
      quantity,
      orderId: order.id,
    });
    return order.id;
  }

  async createMarketSell(symbol: string, quantity: number): Promise<string> {
    if (this.dryRun) {
      this.logger.info("DRY RUN: market sell", { symbol, quantity });
      return `dry-run-${Date.now()}`;
    }
    const order = await this.exchange.createMarketSellOrder(symbol, quantity);
    this.logger.info("Market sell executed", {
      symbol,
      quantity,
      orderId: order.id,
    });
    return order.id;
  }

  async createLimitBuy(
    symbol: string,
    quantity: number,
    price: number,
  ): Promise<string> {
    if (this.dryRun) {
      this.logger.info("DRY RUN: limit buy", { symbol, quantity, price });
      return `dry-run-${Date.now()}`;
    }
    const order = await this.exchange.createLimitBuyOrder(symbol, quantity, price);
    this.logger.info("Limit buy placed", {
      symbol,
      quantity,
      price,
      orderId: order.id,
    });
    return order.id;
  }

  async createLimitSell(
    symbol: string,
    quantity: number,
    price: number,
  ): Promise<string> {
    if (this.dryRun) {
      this.logger.info("DRY RUN: limit sell", { symbol, quantity, price });
      return `dry-run-${Date.now()}`;
    }
    const order = await this.exchange.createLimitSellOrder(symbol, quantity, price);
    this.logger.info("Limit sell placed", {
      symbol,
      quantity,
      price,
      orderId: order.id,
    });
    return order.id;
  }

  async cancelOrder(orderId: string, symbol: string): Promise<void> {
    if (this.dryRun) {
      this.logger.info("DRY RUN: cancel order", { orderId, symbol });
      return;
    }
    await this.exchange.cancelOrder(orderId, symbol);
    this.logger.info("Order cancelled", { orderId, symbol });
  }
}
