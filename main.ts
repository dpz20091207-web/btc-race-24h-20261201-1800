// Donchian breakout bot for the btc-race-24h-20261201-1800 bounty.
//
// Strategy (written from scratch for this entry):
//   - Long only, one position, full size on entry.
//   - ENTER when the latest close makes a new 60-minute high (above the max
//     close of the previous 60 bars). This only fires on genuine upside
//     momentum, so in a flat or falling market the bot sits in cash.
//   - EXIT when the close breaks below the 120-minute low (the min close of
//     the last 120 bars, current bar included) or falls 2.5% below the peak
//     close reached while holding (trailing stop). The slow exit keeps the
//     bot in the drift and out of the worst drops.
//   - No wall clock, no randomness, no network: a pure function of the bars
//     received. All comparisons in integer (raw) price units.
//
// Dev-window behaviour (kit data, 1440 bars): the window drifts +2.87% with
// a 6.17% range; this bot rides the drift, exits on breakdowns and re-enters
// on fresh highs. Round-trip cost is ~35-40 bps at this window's depth, so
// entries are deliberately infrequent (new 60-min highs only).

import { runBars } from './vendor/makefun-bars.ts';
import type { BarsState, Batch, OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const HI_N = 60; // entry: new high over the previous 60 closes
const LO_N = 120; // exit: close at/below the low of the last 120 closes
const TRAIL_BPS = 250; // exit: 2.5% below the peak close while holding (looser than 2%: rides the drift longer, fewer whipsaw exits on pullbacks)
const MAX_SLIP_BPS = 300; // generous: 1-min moves are tiny vs this

// Raw close prices (bigint, exact) in bar order.
const closes: bigint[] = [];
let peakClose = 0n; // highest close seen while holding; 0 when flat

function maxPrev(n: number): bigint | null {
  // Max close of the n bars before the latest one; null when not enough history.
  if (closes.length <= n) return null;
  let m = closes[closes.length - 1 - n];
  for (let i = closes.length - n; i < closes.length - 1; i++) {
    if (closes[i] > m) m = closes[i];
  }
  return m;
}

function minLast(n: number): bigint {
  // Min close of the last n bars including the latest one.
  const start = Math.max(0, closes.length - n);
  let m = closes[closes.length - 1];
  for (let i = start; i < closes.length; i++) {
    if (closes[i] < m) m = closes[i];
  }
  return m;
}

await runBars({
  onBatch(state: BarsState, _batch: Batch): OrderInput[] {
    if (state.warmingUp) return [];
    const bar = state.latest.get(SYMBOL);
    if (bar === undefined) return [];
    const close = BigInt(bar.c);
    closes.push(close);

    const held = state.positions.get(SYMBOL)?.qty ?? 0n;

    if (held > 0n) {
      if (close > peakClose) peakClose = close;
      // Trailing stop: 2% below the peak close while holding.
      const trailHit = close * 10000n < peakClose * BigInt(10000 - TRAIL_BPS);
      // Donchian exit: close at or below the 120-bar low.
      const lowBreak = close <= minLast(LO_N);
      if (trailHit || lowBreak) {
        peakClose = 0n;
        return [{ side: 'sell', symbol: SYMBOL, qty: held, max_slippage_bps: MAX_SLIP_BPS }];
      }
      return [];
    }

    // Flat: enter only on a genuine new 60-minute high.
    peakClose = 0n;
    if (state.cash <= 1000000n) return []; // below the $1 minimum notional
    const prevHigh = maxPrev(HI_N);
    if (prevHigh !== null && close > prevHigh) {
      peakClose = close;
      return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash, max_slippage_bps: MAX_SLIP_BPS }];
    }
    return [];
  },
});
