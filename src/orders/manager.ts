import type { ExchangeClient } from "../exchange/client.js";
import type { Logger } from "../utils/logger.js";
import type { TradeRecord } from "./types.js";

export class OrderManager {
  private trades: TradeRecord[] = [];

  constructor(
    private exchange: ExchangeClient,
    private logger: Logger,
  ) {}

  async executeBuy(
    symbol: string,
    amountUsdt: number,
    strategy: string,
  ): Promise<TradeRecord> {
    const ticker = await this.exchange.getTicker(symbol);
    const orderId = await this.exchange.createMarketBuy(symbol, amountUsdt);
    const quantity = amountUsdt / ticker.ask;

    const trade: TradeRecord = {
      id: `trade-${Date.now()}`,
      symbol,
      side: "buy",
      quantity,
      price: ticker.ask,
      orderId,
      strategy,
      timestamp: Date.now(),
      status: "filled",
    };

    this.trades.push(trade);
    this.logger.info("Buy trade recorded", { trade });
    return trade;
  }

  async executeSell(
    symbol: string,
    quantity: number,
    strategy: string,
  ): Promise<TradeRecord> {
    const ticker = await this.exchange.getTicker(symbol);
    const orderId = await this.exchange.createMarketSell(symbol, quantity);

    const trade: TradeRecord = {
      id: `trade-${Date.now()}`,
      symbol,
      side: "sell",
      quantity,
      price: ticker.bid,
      orderId,
      strategy,
      timestamp: Date.now(),
      status: "filled",
    };

    this.trades.push(trade);
    this.logger.info("Sell trade recorded", { trade });
    return trade;
  }

  getTradesForSymbol(symbol: string): TradeRecord[] {
    return this.trades.filter((t) => t.symbol === symbol);
  }

  getOpenPosition(symbol: string): number {
    return this.trades
      .filter((t) => t.symbol === symbol && t.status === "filled")
      .reduce((acc, t) => {
        return t.side === "buy" ? acc + t.quantity : acc - t.quantity;
      }, 0);
  }

  getAllTrades(): TradeRecord[] {
    return [...this.trades];
  }
}
