import { RSI } from "technicalindicators";
import type { Signal, Strategy, StrategyContext } from "../base.js";

export interface RSIConfig {
  period: number;
  oversold: number;
  overbought: number;
}

const DEFAULT_CONFIG: RSIConfig = {
  period: 14,
  oversold: 30,
  overbought: 70,
};

export function createRSIStrategy(config: Partial<RSIConfig> = {}): Strategy {
  const { period, oversold, overbought } = { ...DEFAULT_CONFIG, ...config };

  return {
    name: "rsi-threshold",
    description: `Buy when RSI < ${oversold}, sell when RSI > ${overbought} (period ${period})`,

    async evaluate(ctx: StrategyContext): Promise<Signal> {
      const closes = ctx.candles.map((c) => c.close);

      if (closes.length < period + 1) {
        ctx.logger.warn("Not enough candles for RSI", {
          symbol: ctx.symbol,
          count: closes.length,
          required: period + 1,
        });
        return "hold";
      }

      const rsiValues = RSI.calculate({ period, values: closes });
      const currentRSI = rsiValues[rsiValues.length - 1]!;

      ctx.logger.debug("RSI value", { symbol: ctx.symbol, rsi: currentRSI });

      if (currentRSI < oversold) {
        ctx.logger.info("RSI oversold — BUY signal", {
          symbol: ctx.symbol,
          rsi: currentRSI,
        });
        return "buy";
      }

      if (currentRSI > overbought) {
        ctx.logger.info("RSI overbought — SELL signal", {
          symbol: ctx.symbol,
          rsi: currentRSI,
        });
        return "sell";
      }

      return "hold";
    },
  };
}
