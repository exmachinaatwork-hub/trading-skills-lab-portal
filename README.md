# Trading Skills Lab — Paper Trading Portal

A paper trading terminal on GitHub Pages (free):
https://exmachinaatwork-hub.github.io/trading-skills-lab-portal/

- Simulated $100,000 paper account, saved in your browser
- Watchlist (gold, FX majors, BTC, S&P 500), candlestick chart
- Order ticket: market / limit / stop, long and short, stop loss,
  take profit, strategy tag
- Open positions with live P&L, pending orders, trade history, CSV export
- Risk veto: max 1% of equity at risk per trade, 20:1 margin cap,
  -2% daily loss halt; fills include spread plus slippage

**Feed status:** prices are simulated in v1 so the terminal can be used
and tested end to end. Phase 2 connects a live/delayed data feed and
synced account storage. The strategy engine and research live in a
separate private repository; this repo is only the public portal.

Paper only. No real money, no broker, no live orders.
Educational experiment only — not financial advice.
