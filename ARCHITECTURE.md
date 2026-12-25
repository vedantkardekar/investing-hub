# Architecture

[Replay Lab](README.md) / Design and verification

## Public experiment

Everything runs in one browser tab. There is no backend, broker SDK, model service, build pipeline or external asset request.

```mermaid
flowchart TB
  U[Lookback and cost controls] --> R
  S[Scenario seed] --> G[Generate synthetic opens and closes]
  G --> R[Pure replay function]
  G --> P[Passive reference]
  R --> L[Session records]
  R --> T[Completed trades]
  L --> I[Decision inspector]
  L --> C[Equity curve]
  P --> C
  T --> D[After-cost trade ledger]
```

| File | Responsibility |
| --- | --- |
| [index.html](index.html) | Local entry point, controls, navigation, network restrictions |
| [styles.css](styles.css) | Responsive layout, keyboard focus and chart presentation |
| [replay.js](replay.js) | Deterministic price generator, execution and portfolio accounting |
| [app.js](app.js) | Canvas chart, inspection cursor, scenario selection and ledger |
| [replay.test.js](replay.test.js) | Regression fixtures that exercise the engine without a browser |

## The order of events is part of the model

```mermaid
sequenceDiagram
    participant M as Synthetic tape
    participant S as Strategy
    participant P as Portfolio
    M->>S: Session t closes
    S->>S: Compare close with trailing mean
    S->>P: Queue action, no fill yet
    M->>P: Session t+1 opens
    P->>P: Apply price and transaction cost
    M->>P: Session t+1 closes
    P->>P: Mark equity and update peak
```

The replay never reads the next opening price while deciding. A **prefix test** runs a short tape and a longer tape with identical first observations and checks that every earlier decision record matches. This detects some forms of look-ahead bias, not every possible form.

### Accounting

For starting cash C, opening price P and proportional fee f = basis points / 10,000:

- Units bought = C / (P × (1 + f)). This reserves the entry fee without borrowing.
- Sale proceeds = units × sale price × (1 − f).
- Realized P&L = sale proceeds − cash before entry.
- Equity = cash + units × close.
- Drawdown = equity / running peak − 1. The maximum drawdown field reports the most negative observation.

Calculations retain floating-point precision; only display values are rounded. The reference pays no fees, so the comparison includes both timing and trading-cost differences.

## Relationship to the larger project

The private Investing Hub studies three independent paper strategies and compares proposed policy decisions with a baseline. This public release illustrates the simpler, shared research question: **what information existed at decision time, and what happened after the decision?**

The price generator and teaching rule are intentionally independent. The public experiment cannot connect to the private system, read its journals or place orders. Shadow policy evaluation, external research feeds and model-assisted analysis are not features of this demo.
