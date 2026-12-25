# Investing Hub · Replay Lab

**Can you trace a portfolio return back to the decision that caused it?**

[Try it locally](#try-it-locally) · [Follow one trade](#follow-one-trade) · [Architecture](ARCHITECTURE.md) · [Research roadmap](ROADMAP.md) · [Privacy](SECURITY.md) · [MIT License](LICENSE)

![Replay Lab comparing a trend strategy with buy and hold on the same synthetic series](overview.png)

*An interactive, offline experiment. Every number above comes from the included simulator on generated prices. These are not historical or live investment results.*

## Why I built this

A strategy can make money and still trail a passive alternative. A trade can look profitable before costs and almost disappear after them. And a backtest can look exceptional if the simulator lets the strategy trade on information it could not yet have known.

I built Investing Hub to investigate those problems. The larger, private research platform studies fundamental valuation, technical signals and investment theses from published commentary across three paper portfolios. It also explores how an AI-assisted research process could propose changes that a human can inspect and test before adoption.

**This public repository is a standalone teaching experiment.** It makes one part of that research reproducible: how to separate the decision, the fill and the outcome. It uses a simple moving-average rule, not the private strategies. It contains no brokerage integration, account history, AI service or proprietary market data.

## Try it locally

1. [Download the ZIP](https://github.com/vedantkardekar/investing-hub/archive/refs/heads/main.zip) or choose **Code → Download ZIP**.
2. Unzip it and open **`index.html`** in your browser.
3. Move over the chart or use the **Inspect session** slider. Open the **Decision log** and **Trades** tabs to see what happened.

No installation, sign-in, internet connection after download, or API keys are needed. The browser recomputes the simulation whenever you change an input.

## Follow one trade

Leave the initial settings at **seed 42**, **20 sessions** and **5 basis points** per fill. The tape is synthetic, but the accounting is real arithmetic.

| Session | Observation | Portfolio action |
| --- | --- | --- |
| 239 | The prior session queued an entry | Buy at the open for about $132.88 per unit |
| 250 | The close of $133.32 falls below the $133.65 moving average | Queue an exit; do not sell at that close |
| 251 | The next opening price is about $133.08 | Sell the position and record $5.57 net profit |

The gross price move looks small but positive. The profit left after both fees is even smaller. Change the cost to **25 bps** without changing the scenario. Does this same trade still make money?

![Decision log showing the signal on session 250 and execution on session 251](decisions.png)

### Three experiments worth trying

| Change | Keep fixed | Question |
| --- | --- | --- |
| Moving average: 10 vs. 50 sessions | Seed and costs | Does a faster rule improve entry timing or just increase turnover? |
| Cost: 0 vs. 25 bps | Seed and moving average | How much gross profit survives repeated entries and exits? |
| New scenario | Rule and costs | Does an apparent improvement persist on a different price path? |

Reload to return to the original seed. A new scenario changes the generated prices, not the rules or a precomputed return.

![Trade ledger with paired entry and exit sessions and after-cost profit and loss](trades.png)

## What the engine does

```mermaid
flowchart LR
    A[Seeded price path] --> B[Session open]
    B --> C[Settle prior signal and fees]
    C --> D[Mark equity at close]
    D --> E[Compare close with average]
    E --> F[Queue next action]
    F -->|Next session| B
    D --> G[Curve and drawdown]
    C --> H[Trade ledger]
    E --> I[Decision log]
```

- **One instrument, 260 simulated sessions, $10,000 starting cash.** A position is either fully invested or in cash, with fractional units. No leverage, shorts or interest.
- **No same-close entry.** The signal uses the trailing average including the current close. Orders wait until the next opening price. A pending final signal cannot fill.
- **Comparable paths.** The blue line buys the same instrument at the first open and holds it without fees. The green line includes the selected cost on each fill.
- **Separate accounting.** Open holdings are marked to the final close. The trade ledger only includes completed round trips. Drawdown measures loss from the highest equity seen so far, including initial capital.

## Inspect or test the code

The simulation is a pure JavaScript function, independent of the chart. Give it a series of positive open and close prices; it returns one decision record per session, closed trades, costs and maximum drawdown.

```js
const { generateBars, replay } = require("./replay.js");
const run = replay(generateBars(42), { lookback: 20, costBps: 5 });
console.table(run.points.slice(249, 251));
console.log(run.trades.at(-1));
```

Run the six regression tests with Node.js 22 or later:

```sh
node --test replay.test.js
```

The tests cover repeatability, next-open execution, future-data isolation, fee accounting, open positions and invalid prices. [Read the implementation](replay.js) · [Read the tests](replay.test.js)

## Limits and direction

This example is designed to reveal implementation mistakes, not demonstrate market alpha. It does not simulate spreads, partial fills, market impact, dividends or an exchange calendar. Synthetic scenarios cannot establish whether a rule will work in actual markets.

The next research question is whether an independent reviewer can find flaws in a proposed improvement before it reaches a paper portfolio. See the [roadmap](ROADMAP.md) for the experiments and acceptance criteria.

## License

Replay Lab is open source under the [MIT License](LICENSE). You can use, modify and redistribute the demo, including commercially, as long as you keep the copyright and permission notices in copies or substantial portions of the software.

This license covers only the Replay Lab materials published in this repository. The separate Investing Hub platform and its proprietary trading strategies remain private and are not licensed here.

Independent research by [@vedantkardekar](https://github.com/vedantkardekar). This is educational software, not financial advice.
