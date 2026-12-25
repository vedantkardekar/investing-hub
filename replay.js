// Standalone teaching example. No broker, account state, or network dependencies.
(function (root) {
  "use strict";
  function generateBars(seed = 42, count = 260) {
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const bars = [];
    let close = 100;
    for (let i = 0; i < count; i++) {
      const open = close * (1 + (rand() - 0.5) * 0.012);
      close = open * (1.0004 + 0.004 * Math.sin(i / 15) + (rand() - 0.5) * 0.041);
      bars.push({ session: i + 1, open, close });
    }
    return bars;
  }

  function replay(bars, { lookback = 20, costBps = 5, capital = 10000 } = {}) {
    if (!Number.isInteger(lookback) || lookback < 2 || !Number.isFinite(costBps) ||
        costBps < 0 || costBps > 100 || !Number.isFinite(capital) || capital <= 0 ||
        !bars.length || !bars.every(b => [b.open, b.close].every(n => Number.isFinite(n) && n > 0))) {
      throw new RangeError("Invalid observations or replay parameters");
    }
    const rate = costBps / 10000;
    const points = [], trades = [];
    let cash = capital, shares = 0, peak = capital, maxDrawdown = 0, costs = 0;
    let pending = null, entry = null;
    const passive = capital / bars[0].open;
    for (const [i, bar] of bars.entries()) {
      // Settle yesterday's decision before inspecting today's close.
      const fill = pending;
      pending = null;
      let fee = 0;
      if (fill === "enter") {
        shares = cash / (bar.open * (1 + rate));
        fee = shares * bar.open * rate;
        entry = { start: i + 1, price: bar.open, capital: cash, shares };
        cash = 0;
      } else if (fill === "exit") {
        fee = shares * bar.open * rate;
        cash = shares * bar.open - fee;
        trades.push({ ...entry, end: i + 1, exit: bar.open, pnl: cash - entry.capital });
        entry = null;
        shares = 0;
      }
      costs += fee;
      const equity = cash + shares * bar.close;
      peak = Math.max(peak, equity);
      const drawdown = equity / peak - 1;
      maxDrawdown = Math.min(maxDrawdown, drawdown);
      const mean = i + 1 < lookback ? null :
        bars.slice(i + 1 - lookback, i + 1).reduce((sum, row) => sum + row.close, 0) / lookback;
      if (mean !== null) {
        if (!shares && bar.close > mean) pending = "enter";
        if (shares && bar.close < mean) pending = "exit";
      }
      points.push({ session: i + 1, open: bar.open, close: bar.close, mean, fill, fee,
        pending, cash, shares, equity, passive: passive * bar.close, drawdown });
    }
    return { points, trades, entry, costs, maxDrawdown, capital, lookback, costBps };
  }
  const api = { generateBars, replay };
  if (typeof module === "object") module.exports = api;
  else root.ReplayLab = api;
})(globalThis);
