import { SMA } from "technicalindicators";
import type { Signal, Strategy, StrategyContext } from "../base.js";

export const smaCrossover: Strategy = {
  name: "sma-crossover",
  description: "Buy when fast SMA crosses above slow SMA, sell on cross below",

  async evaluate(ctx: StrategyContext): Promise<Signal> {
    const closes = ctx.candles.map((c) => c.close);

    if (closes.length < 50) {
      ctx.logger.warn("Not enough candles for SMA crossover", {
        symbol: ctx.symbol,
        count: closes.length,
      });
      return "hold";
    }

    const fastSMA = SMA.calculate({ period: 10, values: closes });
    const slowSMA = SMA.calculate({ period: 50, values: closes });

    const currentFast = fastSMA[fastSMA.length - 1]!;
    const currentSlow = slowSMA[slowSMA.length - 1]!;
    const prevFast = fastSMA[fastSMA.length - 2]!;
    const prevSlow = slowSMA[slowSMA.length - 2]!;

    if (prevFast <= prevSlow && currentFast > currentSlow) {
      ctx.logger.info("SMA crossover BUY signal", {
        symbol: ctx.symbol,
        fastSMA: currentFast,
        slowSMA: currentSlow,
      });
      return "buy";
    }

    if (prevFast >= prevSlow && currentFast < currentSlow) {
      ctx.logger.info("SMA crossover SELL signal", {
        symbol: ctx.symbol,
        fastSMA: currentFast,
        slowSMA: currentSlow,
      });
      return "sell";
    }

    return "hold";
  },
};
