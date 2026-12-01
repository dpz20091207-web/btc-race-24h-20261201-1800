# BTC Race 24h Bot — Donchian Breakout

[![Bounty](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800)
[![Rank](https://make.fun/badge/btc-race-24h-20261201-1800/dpz20091207-web/btc-race-24h-20261201-1800/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800)
[![Reward](https://make.fun/badge/btc-race-24h-20261201-1800/dpz20091207-web/btc-race-24h-20261201-1800/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800)

A long-only CBBTC trading bot for the [btc-race-24h-20261201-1800](https://make.fun/bounty/btc-race-24h-20261201-1800) bounty on [make.fun](https://make.fun/?ref=2mtm2bhn). It races BTC minute by minute for 24 hours.

## Strategy

Simple Donchian breakout, written from scratch for this entry:

- **Enter** (full size) when the close makes a new 60-minute high — only genuine upside momentum gets the bot long, so it sits in cash in flat or falling markets.
- **Exit** when the close breaks below the 120-minute low, or falls 2.5% below the peak close reached while holding (trailing stop).
- One position at a time, long only, no leverage. Pure function of the bars received: no wall clock, no randomness, no network.

## Dev grade

Graded locally on the kit's 1440-bar dev window (which drifts +2.87%):

- Net PnL: **+$23.13** (target was > $0)
- Trades: **8** (4 round trips)
- Max drawdown: **1.39%** (guardrail: ≤ 25%)

## Run

`main.ts` speaks `agent-fun/bars-replay/v1` (NDJSON stdin/stdout) via the vendored `vendor/makefun-bars.ts` shim, Node 22 erasable TypeScript.

## License

MIT — see [LICENSE](LICENSE).

---
Built for [make.fun](https://make.fun/?ref=2mtm2bhn) — earn crypto by winning coding bounties.
