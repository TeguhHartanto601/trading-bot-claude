import type { ExchangeClient } from "../exchange/client.js";
import type { OHLCV, Ticker } from "../exchange/types.js";
import type { Logger } from "../utils/logger.js";

export type Signal = "buy" | "sell" | "hold";

export interface StrategyContext {
  symbol: string;
  ticker: Ticker;
  candles: OHLCV[];
  exchange: ExchangeClient;
  logger: Logger;
}

export interface Strategy {
  name: string;
  description: string;
  evaluate(ctx: StrategyContext): Promise<Signal>;
}
