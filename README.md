# Trading Skills Lab — Paper Trading Portal

A paper trading terminal on GitHub Pages (free):
https://exmachinaatwork-hub.github.io/trading-skills-lab-portal/

- Simulated $100,000 paper account, saved in your browser
- Watchlist (gold, FX majors, BTC, ETH), candlestick chart
- Order ticket: market / limit / stop, long and short, stop loss,
  take profit, strategy tag
- Open positions with live P&L, pending orders, trade history, CSV export
- Risk veto: max 1% of equity at risk per trade, 20:1 margin cap,
  -2% daily loss halt; fills include spread plus slippage

**Feed status:** live prices from free public sources — gold via
gold-api.com (15s poll), BTC/ETH via Binance Vision websocket, EUR/GBP/JPY
via fxratesapi.com (60s poll). Each symbol shows live/stale state; if a
feed drops, the last price is kept and marked stale, never simulated.
Fills remain simulated (spread + slippage) and the account still lives
in your browser; synced account storage is the next phase. The strategy
engine and research live in a separate private repository; this repo is
only the public portal.

Paper only. No real money, no broker, no live orders.
Educational experiment only — not financial advice.
