"use strict";

/* Paper Trading Portal v2 — live price feed, simulated fills.
   Feeds (free, no key): gold-api.com for XAUUSD, Binance Vision
   websocket for BTC/ETH, fxratesapi.com for EUR/GBP/JPY.
   Account persists in localStorage; fills are simulated with
   spread + slippage. If a feed is unreachable the last price is
   kept and the symbol is marked stale — never silently simulated. */

const INSTRUMENTS = [
  { symbol: "XAUUSD", name: "Gold", start: 3619.0, spread: 0.35, decimals: 2, vol: 0.00045, defaultQty: 1, feed: "gold-api", group: "Gold / FX / Crypto", currency: "USD" },
  { symbol: "EURUSD", name: "Euro / USD", start: 1.0700, spread: 0.00012, decimals: 5, vol: 0.00025, defaultQty: 10000, feed: "fxratesapi", group: "Gold / FX / Crypto", currency: "USD" },
  { symbol: "GBPUSD", name: "Pound / USD", start: 1.2788, spread: 0.00015, decimals: 5, vol: 0.00028, defaultQty: 10000, feed: "fxratesapi", group: "Gold / FX / Crypto", currency: "USD" },
  { symbol: "USDJPY", name: "USD / Yen", start: 161.99, spread: 0.015, decimals: 3, vol: 0.00025, defaultQty: 10000, feed: "fxratesapi", group: "Gold / FX / Crypto", currency: "USD" },
  { symbol: "BTCUSD", name: "Bitcoin", start: 49181.0, spread: 25.0, decimals: 1, vol: 0.0009, defaultQty: 0.05, feed: "Binance", group: "Gold / FX / Crypto", currency: "USD" },
  { symbol: "ETHUSD", name: "Ethereum", start: 1577.0, spread: 2.5, decimals: 2, vol: 0.0011, defaultQty: 0.5, feed: "Binance", group: "Gold / FX / Crypto", currency: "USD" },
  { symbol: "AAPL", yahoo: "AAPL", name: "Apple (USA)", start: 260.0, spread: 0.05, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "USA stocks (USD)", currency: "USD", stooq: "aapl.us" },
  { symbol: "MSFT", yahoo: "MSFT", name: "Microsoft (USA)", start: 500.0, spread: 0.06, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "USA stocks (USD)", currency: "USD", stooq: "msft.us" },
  { symbol: "NVDA", yahoo: "NVDA", name: "NVIDIA (USA)", start: 180.0, spread: 0.05, decimals: 2, vol: 0.0015, defaultQty: 10, feed: "Yahoo delayed", group: "USA stocks (USD)", currency: "USD", stooq: "nvda.us" },
  { symbol: "AMZN", yahoo: "AMZN", name: "Amazon (USA)", start: 230.0, spread: 0.05, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "USA stocks (USD)", currency: "USD", stooq: "amzn.us" },
  { symbol: "GOOGL", yahoo: "GOOGL", name: "Alphabet (USA)", start: 300.0, spread: 0.06, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "USA stocks (USD)", currency: "USD", stooq: "googl.us" },
  { symbol: "RELIANCE", yahoo: "RELIANCE.NS", name: "Reliance Industries (India)", start: 1500.0, spread: 1.0, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "India stocks (INR)", currency: "INR", stooq: "reliance.in" },
  { symbol: "TCS", yahoo: "TCS.NS", name: "Tata Consultancy (India)", start: 3200.0, spread: 2.0, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "India stocks (INR)", currency: "INR", stooq: "tcs.in" },
  { symbol: "HDFCBANK", yahoo: "HDFCBANK.NS", name: "HDFC Bank (India)", start: 1700.0, spread: 1.0, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "India stocks (INR)", currency: "INR", stooq: "hdfcbank.in" },
  { symbol: "INFY", yahoo: "INFY.NS", name: "Infosys (India)", start: 1600.0, spread: 1.0, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "India stocks (INR)", currency: "INR", stooq: "infy.in" },
  { symbol: "ICICIBANK", yahoo: "ICICIBANK.NS", name: "ICICI Bank (India)", start: 1300.0, spread: 1.0, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "India stocks (INR)", currency: "INR", stooq: "icicibank.in" },
  { symbol: "CBA", yahoo: "CBA.AX", name: "Commonwealth Bank (Australia)", start: 170.0, spread: 0.03, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "Australia stocks (AUD)", currency: "AUD", stooq: "cba.au" },
  { symbol: "BHP", yahoo: "BHP.AX", name: "BHP Group (Australia)", start: 45.0, spread: 0.02, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "Australia stocks (AUD)", currency: "AUD", stooq: "bhp.au" },
  { symbol: "CSL", yahoo: "CSL.AX", name: "CSL (Australia)", start: 250.0, spread: 0.05, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "Australia stocks (AUD)", currency: "AUD", stooq: "csl.au" },
  { symbol: "NAB", yahoo: "NAB.AX", name: "National Australia Bank", start: 40.0, spread: 0.02, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "Australia stocks (AUD)", currency: "AUD", stooq: "nab.au" },
  { symbol: "WBC", yahoo: "WBC.AX", name: "Westpac (Australia)", start: 35.0, spread: 0.02, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Yahoo delayed", group: "Australia stocks (AUD)", currency: "AUD", stooq: "wbc.au" },
];
const BY_SYMBOL = Object.fromEntries(INSTRUMENTS.map((i) => [i.symbol, i]));

const COUNTRIES = {
  USA: { suffix: "", currency: "USD", group: "USA stocks (USD)", spread: 0.05 },
  India: { suffix: ".NS", currency: "INR", group: "India stocks (INR)", spread: 1.0 },
  Australia: { suffix: ".AX", currency: "AUD", group: "Australia stocks (AUD)", spread: 0.03 },
};
const CUSTOM_KEY = "tsl-custom-symbols";

function registerInstrument(inst) {
  let insertAt = INSTRUMENTS.length;
  for (let i = INSTRUMENTS.length - 1; i >= 0; i--) {
    if (INSTRUMENTS[i].group === inst.group) { insertAt = i + 1; break; }
  }
  INSTRUMENTS.splice(insertAt, 0, inst);
  BY_SYMBOL[inst.symbol] = inst;
}

function makeCustomInstrument(ticker, country) {
  const cfg = COUNTRIES[country];
  const base = ticker.toUpperCase().replace(/[^A-Z0-9&-]/g, "");
  return {
    symbol: BY_SYMBOL[base] ? base + "." + country.slice(0, 2).toUpperCase() : base,
    yahoo: base + cfg.suffix,
    name: base + " (" + country + ", added)",
    start: 100.0, spread: cfg.spread, decimals: 2, vol: 0.001,
    defaultQty: 10, feed: "Yahoo delayed", group: cfg.group,
    currency: cfg.currency, custom: true,
  };
}

try {
  for (const entry of JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]")) {
    if (COUNTRIES[entry.country]) {
      registerInstrument(makeCustomInstrument(entry.ticker, entry.country));
    }
  }
} catch { /* no custom symbols */ }

function populateSymbolSelect() {
  const select = document.getElementById("f-symbol");
  const current = select.value;
  select.innerHTML = "";
  for (const inst of INSTRUMENTS) {
    const option = document.createElement("option");
    option.value = inst.symbol;
    option.textContent = inst.symbol + " — " + inst.name;
    select.append(option);
  }
  if (current && BY_SYMBOL[current]) select.value = current;
}

function addCustomSymbol() {
  const input = document.getElementById("add-symbol-input");
  const country = document.getElementById("add-symbol-country").value;
  const msg = document.getElementById("add-symbol-msg");
  const ticker = input.value.trim().toUpperCase().replace(/\.(NS|AX)$/, "");
  if (!/^[A-Z0-9&-]{1,15}$/.test(ticker)) {
    msg.textContent = "Enter a ticker like TSLA (USA), SBIN (India) or WOW (Australia).";
    return;
  }
  const yahoo = ticker + COUNTRIES[country].suffix;
  if (INSTRUMENTS.some((i) => i.yahoo === yahoo)) {
    msg.textContent = ticker + " (" + country + ") is already in the watchlist.";
    return;
  }
  const inst = makeCustomInstrument(ticker, country);
  registerInstrument(inst);
  state.prices[inst.symbol] = inst.start;
  try {
    const saved = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]");
    saved.push({ ticker, country });
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(saved));
  } catch { /* storage unavailable */ }
  saveState();
  populateSymbolSelect();
  render();
  pollStocks();
  input.value = "";
  msg.textContent = "Added " + inst.symbol + " (" + country + "). Quote loading — " +
    "it shows ○ stale until Yahoo returns a price (market hours only).";
}

const START_BALANCE = 100000;
const LEVERAGE = 20;
const MAX_RISK_FRACTION = 0.01;   // 1% of equity per trade when a stop is set
const DAILY_LOSS_LIMIT = 0.02;    // halt new orders at -2% day P&L
const SLIPPAGE_FRACTION = 0.25;   // adverse slippage = 25% of spread
const STORE_KEY = "tsl-portal-v1";

let state = loadState();
let selected = "XAUUSD";
let side = "buy";
let timeframe = 5;
const sessionOpen = {};   // symbol -> first live mid, for change %
const candleCache = {};   // symbol|tf -> candles
const feedSeen = {};      // symbol -> epoch ms of last live update
const fxPerUsd = { USD: 1, AUD: 1.54, INR: 92.9 };  // refreshed by fxratesapi poll
const STALE_MS = 180000;  // 3 minutes without an update = stale

function defaultState() {
  const prices = {};
  for (const inst of INSTRUMENTS) prices[inst.symbol] = inst.start;
  return {
    balance: START_BALANCE,
    positions: [],
    orders: [],
    history: [],
    nextId: 1,
    prices,
    dayKey: todayKey(),
    dayStartEquity: START_BALANCE,
    guardrails: { halted: false, maxRiskPct: 1, maxOpen: 5, dailyLossPct: 2, cooldownMin: 60 },
    simLog: [],
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return { ...base, ...parsed,
      prices: { ...base.prices, ...(parsed.prices || {}) },
      guardrails: { ...base.guardrails, ...(parsed.guardrails || {}) },
      simLog: parsed.simLog || [] };
  } catch {
    return defaultState();
  }
}

function saveState() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function mid(symbol) { return state.prices[symbol]; }  // native currency
function toUsd(symbol, nativePrice) {
  const ccy = BY_SYMBOL[symbol].currency || "USD";
  return nativePrice / (fxPerUsd[ccy] || 1);
}
function midUsd(symbol) { return toUsd(symbol, mid(symbol)); }
function spreadUsd(symbol) { return toUsd(symbol, BY_SYMBOL[symbol].spread); }
function bid(symbol) { return midUsd(symbol) - spreadUsd(symbol) / 2; }
function ask(symbol) { return midUsd(symbol) + spreadUsd(symbol) / 2; }
function fmtPrice(symbol, value) {
  return value == null ? "—" : value.toFixed(BY_SYMBOL[symbol].decimals);
}
function fmtMoney(value) {
  const sign = value < 0 ? "-" : "";
  return sign + "$" + Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
}
function pnlClass(value) { return value > 0 ? "pos" : value < 0 ? "neg" : ""; }

function positionPnl(pos) {
  const exit = pos.side === "buy" ? bid(pos.symbol) : ask(pos.symbol);
  const dir = pos.side === "buy" ? 1 : -1;
  return (exit - pos.entry) * pos.qty * dir;
}
function openPnl() { return state.positions.reduce((sum, p) => sum + positionPnl(p), 0); }
function equity() { return state.balance + openPnl(); }
function marginUsed() {
  return state.positions.reduce(
    (sum, p) => sum + (p.entry * p.qty) / LEVERAGE, 0);
}
function dayPnl() { return equity() - state.dayStartEquity; }

function rollDayIfNeeded() {
  if (state.dayKey !== todayKey()) {
    state.dayKey = todayKey();
    state.dayStartEquity = equity();
  }
}

/* ---------- simulated feed ---------- */

function tick() {
  rollDayIfNeeded();
  checkPendingOrders();
  checkStopsAndTargets();
  saveState();
  render();
}

function setLivePrice(symbol, price) {
  if (!(price > 0) || !BY_SYMBOL[symbol]) return;
  state.prices[symbol] = price;
  feedSeen[symbol] = Date.now();
  if (sessionOpen[symbol] == null) sessionOpen[symbol] = price;
  updateLiveCandle(symbol, price);
  checkPendingOrders();
  checkStopsAndTargets();
  saveState();
  render();
}

function isLive(symbol) {
  return feedSeen[symbol] != null && Date.now() - feedSeen[symbol] < STALE_MS;
}

async function pollGold() {
  try {
    const res = await fetch("https://api.gold-api.com/price/XAU");
    if (!res.ok) throw new Error("gold-api " + res.status);
    const data = await res.json();
    setLivePrice("XAUUSD", parseFloat(data.price));
  } catch { /* keep last price; symbol goes stale */ }
}

async function pollFx() {
  try {
    const res = await fetch("https://api.fxratesapi.com/latest?base=USD");
    if (!res.ok) throw new Error("fxratesapi " + res.status);
    const data = await res.json();
    if (data.rates) {
      if (data.rates.EUR) setLivePrice("EURUSD", 1 / data.rates.EUR);
      if (data.rates.GBP) setLivePrice("GBPUSD", 1 / data.rates.GBP);
      if (data.rates.JPY) setLivePrice("USDJPY", data.rates.JPY);
      if (data.rates.AUD) fxPerUsd.AUD = data.rates.AUD;
      if (data.rates.INR) fxPerUsd.INR = data.rates.INR;
    }
  } catch { /* keep last prices; symbols go stale */ }
}

async function pollCryptoRest() {
  try {
    const res = await fetch(
      "https://data-api.binance.vision/api/v3/ticker/price?symbols=" +
      encodeURIComponent('["BTCUSDT","ETHUSDT"]'));
    if (!res.ok) throw new Error("binance " + res.status);
    const data = await res.json();
    for (const row of data) {
      if (row.symbol === "BTCUSDT") setLivePrice("BTCUSD", parseFloat(row.price));
      if (row.symbol === "ETHUSDT") setLivePrice("ETHUSD", parseFloat(row.price));
    }
  } catch { /* websocket may still be live */ }
}

function connectCryptoSocket() {
  let socket;
  try {
    socket = new WebSocket(
      "wss://data-stream.binance.vision/stream?streams=" +
      "btcusdt@miniTicker/ethusdt@miniTicker");
  } catch {
    return;
  }
  socket.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      const data = msg.data || msg;
      if (data.s === "BTCUSDT") setLivePrice("BTCUSD", parseFloat(data.c));
      if (data.s === "ETHUSDT") setLivePrice("ETHUSD", parseFloat(data.c));
    } catch { /* ignore malformed frames */ }
  };
  socket.onclose = () => setTimeout(connectCryptoSocket, 10000);
  socket.onerror = () => { try { socket.close(); } catch { /* noop */ } };
}

let yahooRoute = 1;  // remember the proxy route that works; skip dead ones

async function fetchYahooPrice(yahooSymbol) {
  const url = "https://query1.finance.yahoo.com/v8/finance/chart/" +
    encodeURIComponent(yahooSymbol) + "?interval=1d&range=5d";
  const attempts = [
    url,
    "https://api.allorigins.win/raw?url=" + encodeURIComponent(url),
    "https://api.codetabs.com/v1/proxy?quest=" + encodeURIComponent(url),
    "https://corsproxy.io/?url=" + encodeURIComponent(url),
  ];
  const order = [yahooRoute, ...attempts.keys()].filter(
    (v, i, a) => a.indexOf(v) === i);
  for (const idx of order) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(attempts[idx], { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const meta = data && data.chart && data.chart.result &&
        data.chart.result[0] && data.chart.result[0].meta;
      if (meta && meta.regularMarketPrice > 0) {
        yahooRoute = idx;
        return meta.regularMarketPrice;
      }
    } catch { /* try next route */ }
  }
  return null;
}

async function pollStocks() {
  await Promise.all(INSTRUMENTS.filter((i) => i.yahoo).map(async (inst) => {
    const price = await fetchYahooPrice(inst.yahoo);
    if (price) setLivePrice(inst.symbol, price);
  }));
}

function startFeeds() {
  pollGold();
  pollFx();
  pollCryptoRest();
  pollStocks();
  connectCryptoSocket();
  setInterval(pollGold, 5000);
  setInterval(pollFx, 30000);
  setInterval(pollCryptoRest, 30000);
  setInterval(pollStocks, 300000);
}

function updateLiveCandle(symbol, price) {
  for (const tf of [1, 5, 60, 1440]) {
    const candles = candleCache[symbol + "|" + tf];
    if (!candles || candles.length === 0) continue;
    const bucket = Math.floor(Date.now() / (tf * 60000));
    const last = candles[candles.length - 1];
    if (last.bucket != null && bucket > last.bucket) {
      candles.push({ open: price, high: price, low: price, close: price, bucket });
      if (candles.length > 140) candles.shift();
    } else {
      last.bucket = bucket;
      last.close = price;
      last.high = Math.max(last.high, price);
      last.low = Math.min(last.low, price);
    }
  }
}

function candlesFor(symbol, tf) {
  const key = symbol + "|" + tf;
  if (!candleCache[key]) {
    const inst = BY_SYMBOL[symbol];
    const candles = [];
    let price = mid(symbol);
    const stepVol = inst.vol * Math.sqrt(tf) * 6;
    for (let i = 0; i < 110; i++) {
      const open = price;
      const close = open * (1 + (Math.random() - 0.5) * 2 * stepVol);
      const high = Math.max(open, close) * (1 + Math.random() * stepVol * 0.6);
      const low = Math.min(open, close) * (1 - Math.random() * stepVol * 0.6);
      candles.unshift({ open, high, low, close });
      price = open / (1 + (Math.random() - 0.5) * 2 * stepVol);
    }
    candleCache[key] = candles;
  }
  const candles = candleCache[key];
  const last = candles[candles.length - 1];
  last.close = mid(symbol);
  last.high = Math.max(last.high, last.close);
  last.low = Math.min(last.low, last.close);
  return candles;
}

/* ---------- trading logic ---------- */

function fillPrice(symbol, orderSide) {
  const slip = spreadUsd(symbol) * SLIPPAGE_FRACTION;
  return orderSide === "buy" ? ask(symbol) + slip : bid(symbol) - slip;
}

function guardrails() { return state.guardrails; }

function validateOrder(order, referencePrice) {
  const g = guardrails();
  if (g.halted) return "Kill switch is ON — trading halted by guardrail.";
  if (!(order.qty > 0)) return "Quantity must be greater than zero.";
  if (state.positions.length >= g.maxOpen) {
    return "Guardrail: max " + g.maxOpen + " open positions reached.";
  }
  if (dayPnl() <= -(g.dailyLossPct / 100) * START_BALANCE) {
    return "Daily loss limit hit (-" + g.dailyLossPct + "%). New orders halted for today.";
  }
  const margin = (referencePrice * order.qty) / LEVERAGE;
  if (margin > equity() - marginUsed()) {
    return "Not enough free margin: needs " + fmtMoney(margin) +
      ", free is " + fmtMoney(equity() - marginUsed()) + ".";
  }
  if (order.sl != null) {
    if (order.side === "buy" && order.sl >= referencePrice) {
      return "Stop loss for a BUY must be below the entry price.";
    }
    if (order.side === "sell" && order.sl <= referencePrice) {
      return "Stop loss for a SELL must be above the entry price.";
    }
    const risk = Math.abs(referencePrice - order.sl) * order.qty;
    const maxRisk = (guardrails().maxRiskPct / 100) * equity();
    if (risk > maxRisk) {
      const maxQty = maxRisk / Math.abs(referencePrice - order.sl);
      return "Risk veto: this risks " + fmtMoney(risk) + " (max " +
        fmtMoney(maxRisk) + " = " + guardrails().maxRiskPct + "% of equity). Max quantity at this stop: " +
        maxQty.toPrecision(3) + ".";
    }
  }
  if (order.tp != null) {
    if (order.side === "buy" && order.tp <= referencePrice) {
      return "Take profit for a BUY must be above the entry price.";
    }
    if (order.side === "sell" && order.tp >= referencePrice) {
      return "Take profit for a SELL must be below the entry price.";
    }
  }
  return null;
}

function openPosition(order, entry) {
  state.positions.push({
    id: state.nextId++,
    symbol: order.symbol,
    side: order.side,
    qty: order.qty,
    entry,
    sl: order.sl,
    tp: order.tp,
    tag: order.tag || "manual",
    openedAt: new Date().toISOString(),
  });
}

function closePosition(pos, exit, reason) {
  const dir = pos.side === "buy" ? 1 : -1;
  const pnl = (exit - pos.entry) * pos.qty * dir;
  state.balance += pnl;
  state.history.unshift({
    id: pos.id, symbol: pos.symbol, side: pos.side, qty: pos.qty,
    entry: pos.entry, exit, pnl, reason, tag: pos.tag,
    closedAt: new Date().toISOString(),
  });
  state.positions = state.positions.filter((p) => p.id !== pos.id);
}

function checkPendingOrders() {
  for (const order of [...state.orders]) {
    let triggered = false;
    if (order.type === "limit") {
      triggered = order.side === "buy"
        ? ask(order.symbol) <= order.price
        : bid(order.symbol) >= order.price;
    } else if (order.type === "stop") {
      triggered = order.side === "buy"
        ? ask(order.symbol) >= order.price
        : bid(order.symbol) <= order.price;
    }
    if (triggered) {
      state.orders = state.orders.filter((o) => o.id !== order.id);
      openPosition(order, fillPrice(order.symbol, order.side));
    }
  }
}

function checkStopsAndTargets() {
  for (const pos of [...state.positions]) {
    const slip = spreadUsd(pos.symbol) * SLIPPAGE_FRACTION;
    if (pos.side === "buy") {
      if (pos.sl != null && bid(pos.symbol) <= pos.sl) {
        closePosition(pos, bid(pos.symbol) - slip, "stop loss");
      } else if (pos.tp != null && bid(pos.symbol) >= pos.tp) {
        closePosition(pos, bid(pos.symbol) - slip, "take profit");
      }
    } else {
      if (pos.sl != null && ask(pos.symbol) >= pos.sl) {
        closePosition(pos, ask(pos.symbol) + slip, "stop loss");
      } else if (pos.tp != null && ask(pos.symbol) <= pos.tp) {
        closePosition(pos, ask(pos.symbol) + slip, "take profit");
      }
    }
  }
}

function placeOrder(event) {
  event.preventDefault();
  const symbol = document.getElementById("f-symbol").value;
  const type = document.getElementById("f-type").value;
  const qty = parseFloat(document.getElementById("f-qty").value);
  const priceRaw = document.getElementById("f-price").value;
  const slRaw = document.getElementById("f-sl").value;
  const tpRaw = document.getElementById("f-tp").value;
  const order = {
    symbol, side, type, qty,
    price: priceRaw === "" ? null : parseFloat(priceRaw),
    sl: slRaw === "" ? null : parseFloat(slRaw),
    tp: tpRaw === "" ? null : parseFloat(tpRaw),
    tag: document.getElementById("f-tag").value.trim(),
  };
  const errorBox = document.getElementById("ticket-error");
  if (type !== "market" && !(order.price > 0)) {
    errorBox.textContent = "Enter a price for limit/stop orders.";
    return;
  }
  const reference = type === "market"
    ? fillPrice(symbol, side)
    : order.price;
  const problem = validateOrder(order, reference);
  if (problem) {
    errorBox.textContent = problem;
    return;
  }
  errorBox.textContent = "";
  if (type === "market") {
    openPosition(order, reference);
  } else {
    state.orders.push({ ...order, id: state.nextId++ });
  }
  saveState();
  render();
}

/* ---------- rendering ---------- */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function renderAccount() {
  const eq = equity();
  const open = openPnl();
  const margin = marginUsed();
  const day = dayPnl();
  document.getElementById("stat-balance").textContent = fmtMoney(state.balance);
  document.getElementById("stat-equity").textContent = fmtMoney(eq);
  const openEl = document.getElementById("stat-open-pnl");
  openEl.textContent = fmtMoney(open);
  openEl.className = pnlClass(open);
  document.getElementById("stat-margin").textContent = fmtMoney(margin);
  document.getElementById("stat-free").textContent = fmtMoney(eq - margin);
  const dayEl = document.getElementById("stat-day");
  dayEl.textContent = fmtMoney(day);
  dayEl.className = pnlClass(day);
  document.getElementById("clock").textContent =
    new Date().toLocaleTimeString("en-AU") + " AEDT";
}

function renderWatchlist() {
  const body = document.getElementById("watchlist-body");
  body.replaceChildren();
  let lastGroup = null;
  for (const inst of INSTRUMENTS) {
    if (inst.group !== lastGroup) {
      lastGroup = inst.group;
      const groupRow = document.createElement("tr");
      groupRow.className = "group-row";
      const cell = el("td", null, inst.group);
      cell.colSpan = 5;
      groupRow.append(cell);
      body.append(groupRow);
    }
    const row = document.createElement("tr");
    if (inst.symbol === selected) row.className = "selected";
    const base = sessionOpen[inst.symbol] || mid(inst.symbol);
    const chg = ((mid(inst.symbol) / base) - 1) * 100;
    const dot = isLive(inst.symbol) ? "● " : "○ ";
    const nameCell = el("td", isLive(inst.symbol) ? "pos" : "neg", dot + inst.symbol);
    nameCell.title = inst.name + " · " + inst.feed +
      (isLive(inst.symbol) ? " live" : " stale");
    row.append(nameCell);
    const half = inst.spread / 2;
    row.append(el("td", null, fmtPrice(inst.symbol, mid(inst.symbol) - half)));
    row.append(el("td", null, fmtPrice(inst.symbol, mid(inst.symbol) + half)));
    row.append(el("td", pnlClass(chg), chg.toFixed(2) + "%"));
    const age = feedSeen[inst.symbol] == null
      ? "—"
      : Math.max(0, Math.round((Date.now() - feedSeen[inst.symbol]) / 1000)) + "s ago";
    row.append(el("td", "muted", age));
    row.addEventListener("click", () => selectSymbol(inst.symbol));
    body.append(row);
  }
}

function renderChart() {
  document.getElementById("chart-title").textContent =
    selected + " · " + BY_SYMBOL[selected].name + " · " +
    fmtPrice(selected, mid(selected)) + " " + (BY_SYMBOL[selected].currency || "USD");
  document.getElementById("chart-note").textContent =
    (isLive(selected)
      ? "Live via " + BY_SYMBOL[selected].feed + ". "
      : "Feed stale — showing last known price. ") +
    "Bid " + fmtPrice(selected, mid(selected) - BY_SYMBOL[selected].spread / 2) +
    " / Ask " + fmtPrice(selected, mid(selected) + BY_SYMBOL[selected].spread / 2) +
    " " + (BY_SYMBOL[selected].currency || "USD") +
    (BY_SYMBOL[selected].currency !== "USD"
      ? " (≈ " + fmtMoney(midUsd(selected)) + " in account USD)"
      : "") +
    " · spread " + BY_SYMBOL[selected].spread +
    " · history before page load is illustrative, live ticks build candles from here.";
  const canvas = document.getElementById("chart");
  const width = canvas.clientWidth || 640;
  canvas.width = width;
  const ctx = canvas.getContext("2d");
  const candles = candlesFor(selected, timeframe);
  const highs = candles.map((c) => c.high);
  const lows = candles.map((c) => c.low);
  let max = Math.max(...highs);
  let min = Math.min(...lows);
  const pad = (max - min) * 0.08 || 1;
  max += pad; min -= pad;
  const y = (v) => 10 + (1 - (v - min) / (max - min)) * (canvas.height - 30);
  ctx.clearRect(0, 0, width, canvas.height);
  ctx.strokeStyle = "#24334d";
  ctx.fillStyle = "#9db0c9";
  ctx.font = "11px system-ui";
  for (let i = 0; i <= 4; i++) {
    const value = min + ((max - min) * i) / 4;
    ctx.beginPath();
    ctx.moveTo(0, y(value));
    ctx.lineTo(width - 64, y(value));
    ctx.stroke();
    ctx.fillText(fmtPrice(selected, value), width - 60, y(value) + 3);
  }
  const slot = (width - 70) / candles.length;
  candles.forEach((c, i) => {
    const x = i * slot + slot / 2;
    const up = c.close >= c.open;
    ctx.strokeStyle = up ? "#4cc38a" : "#e5534b";
    ctx.fillStyle = up ? "#4cc38a" : "#e5534b";
    ctx.beginPath();
    ctx.moveTo(x, y(c.high));
    ctx.lineTo(x, y(c.low));
    ctx.stroke();
    const top = y(Math.max(c.open, c.close));
    const height = Math.max(1, Math.abs(y(c.open) - y(c.close)));
    ctx.fillRect(x - slot * 0.32, top, slot * 0.64, height);
  });
}

function renderTicketSummary() {
  const symbol = document.getElementById("f-symbol").value || selected;
  const qty = parseFloat(document.getElementById("f-qty").value) || 0;
  const entry = fillPrice(symbol, side);
  const notional = entry * qty;
  const margin = notional / LEVERAGE;
  const slRaw = document.getElementById("f-sl").value;
  let riskText = "no stop set";
  if (slRaw !== "") {
    riskText = "risk at stop " + fmtMoney(Math.abs(entry - parseFloat(slRaw)) * qty);
  }
  document.getElementById("ticket-summary").textContent =
    side.toUpperCase() + " " + qty + " " + symbol + " @ ~" +
    fmtPrice(symbol, entry) + " · notional " + fmtMoney(notional) +
    " · margin " + fmtMoney(margin) + " · " + riskText;
}

function renderPositions() {
  const body = document.getElementById("positions-body");
  body.replaceChildren();
  document.getElementById("positions-empty").hidden = state.positions.length > 0;
  for (const pos of state.positions) {
    const pnl = positionPnl(pos);
    const current = pos.side === "buy" ? bid(pos.symbol) : ask(pos.symbol);
    const row = document.createElement("tr");
    row.append(el("td", null, String(pos.id)));
    row.append(el("td", null, pos.symbol));
    row.append(el("td", pos.side === "buy" ? "pos" : "neg", pos.side.toUpperCase()));
    row.append(el("td", null, String(pos.qty)));
    row.append(el("td", null, fmtPrice(pos.symbol, pos.entry)));
    row.append(el("td", null, fmtPrice(pos.symbol, current)));
    row.append(el("td", null, fmtPrice(pos.symbol, pos.sl)));
    row.append(el("td", null, fmtPrice(pos.symbol, pos.tp)));
    row.append(el("td", null, pos.tag));
    row.append(el("td", pnlClass(pnl), fmtMoney(pnl)));
    const closeBtn = el("button", null, "Close");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", () => {
      const slip = spreadUsd(pos.symbol) * SLIPPAGE_FRACTION;
      const exit = pos.side === "buy"
        ? bid(pos.symbol) - slip
        : ask(pos.symbol) + slip;
      closePosition(pos, exit, "manual");
      saveState();
      render();
    });
    const cell = document.createElement("td");
    cell.append(closeBtn);
    row.append(cell);
    body.append(row);
  }
}

function renderOrders() {
  const body = document.getElementById("orders-body");
  body.replaceChildren();
  document.getElementById("orders-empty").hidden = state.orders.length > 0;
  for (const order of state.orders) {
    const row = document.createElement("tr");
    row.append(el("td", null, String(order.id)));
    row.append(el("td", null, order.symbol));
    row.append(el("td", order.side === "buy" ? "pos" : "neg", order.side.toUpperCase()));
    row.append(el("td", null, order.type));
    row.append(el("td", null, String(order.qty)));
    row.append(el("td", null, fmtPrice(order.symbol, order.price)));
    row.append(el("td", null, fmtPrice(order.symbol, order.sl)));
    row.append(el("td", null, fmtPrice(order.symbol, order.tp)));
    row.append(el("td", null, order.tag || "manual"));
    const cancelBtn = el("button", null, "Cancel");
    cancelBtn.type = "button";
    cancelBtn.addEventListener("click", () => {
      state.orders = state.orders.filter((o) => o.id !== order.id);
      saveState();
      render();
    });
    const cell = document.createElement("td");
    cell.append(cancelBtn);
    row.append(cell);
    body.append(row);
  }
}

function renderHistory() {
  const body = document.getElementById("history-body");
  body.replaceChildren();
  document.getElementById("history-empty").hidden = state.history.length > 0;
  for (const trade of state.history.slice(0, 100)) {
    const row = document.createElement("tr");
    row.append(el("td", null, new Date(trade.closedAt).toLocaleString("en-AU")));
    row.append(el("td", null, trade.symbol));
    row.append(el("td", trade.side === "buy" ? "pos" : "neg", trade.side.toUpperCase()));
    row.append(el("td", null, String(trade.qty)));
    row.append(el("td", null, fmtPrice(trade.symbol, trade.entry)));
    row.append(el("td", null, fmtPrice(trade.symbol, trade.exit)));
    row.append(el("td", null, trade.reason));
    row.append(el("td", null, trade.tag));
    row.append(el("td", pnlClass(trade.pnl), fmtMoney(trade.pnl)));
    body.append(row);
  }
}

function renderFeedBadge() {
  const core = INSTRUMENTS.filter((i) => !i.yahoo);
  const liveCount = core.filter((i) => isLive(i.symbol)).length;
  const badge = document.getElementById("feed-badge");
  if (liveCount === core.length) {
    badge.textContent = "LIVE FEED";
    badge.className = "badge live";
  } else if (liveCount > 0) {
    badge.textContent = "LIVE " + liveCount + "/" + core.length;
    badge.className = "badge warn";
  } else {
    badge.textContent = "FEED DOWN — LAST PRICES";
    badge.className = "badge warn";
  }
}

function render() {
  renderFeedBadge();
  renderAccount();
  renderWatchlist();
  renderChart();
  renderTicketSummary();
  renderPositions();
  renderOrders();
  renderHistory();
}


/* ---------- technique simulator ----------
   Each technique is a precise, codable version of a playlist teaching.
   Evaluate returns a checklist; Simulate trades only if every check passes. */

const TECHNIQUES = {
  fractal: "Fractal Model",
  crt: "CRT — Candle Range Theory",
  equilibrium: "Equilibrium CISD",
  smt: "SMT + MSS + Breaker Block",
  ma: "Moving Average trend",
  volume: "Volume Divergence",
};
const BINANCE_SYMBOL = { BTCUSD: "BTCUSDT", ETHUSD: "ETHUSDT" };

async function fetchKlines(symbol, interval, limit) {
  const pair = BINANCE_SYMBOL[symbol];
  const url = "https://data-api.binance.vision/api/v3/klines?symbol=" + pair +
    "&interval=" + interval + "&limit=" + limit;
  const res = await fetch(url);
  if (!res.ok) throw new Error("klines " + res.status);
  const rows = await res.json();
  // drop the still-forming last candle: rules fire on closed candles only
  return rows.slice(0, -1).map((r) => ({
    open: parseFloat(r[1]), high: parseFloat(r[2]),
    low: parseFloat(r[3]), close: parseFloat(r[4]),
    volume: parseFloat(r[5]),
  }));
}

function swingPoints(candles, n) {
  const highs = [], lows = [];
  for (let i = n; i < candles.length - n; i++) {
    const window = candles.slice(i - n, i + n + 1);
    if (candles[i].high === Math.max(...window.map((c) => c.high))) {
      highs.push({ index: i, price: candles[i].high });
    }
    if (candles[i].low === Math.min(...window.map((c) => c.low))) {
      lows.push({ index: i, price: candles[i].low });
    }
  }
  return { highs, lows };
}

function dailyBias(daily) {
  const { highs, lows } = swingPoints(daily, 2);
  if (highs.length < 2 || lows.length < 2) return "neutral";
  const hh = highs[highs.length - 1].price > highs[highs.length - 2].price;
  const hl = lows[lows.length - 1].price > lows[lows.length - 2].price;
  const lh = highs[highs.length - 1].price < highs[highs.length - 2].price;
  const ll = lows[lows.length - 1].price < lows[lows.length - 2].price;
  if (hh && hl) return "buy";
  if (lh && ll) return "sell";
  return "neutral";
}

function recentSweep(candles, side, lookback) {
  // bullish setup: wick below prior range low, close back above it
  const recent = candles.slice(-lookback);
  for (let i = 0; i < recent.length; i++) {
    const idx = candles.length - lookback + i;
    const prior = candles.slice(Math.max(0, idx - 20), idx);
    if (prior.length < 10) continue;
    if (side === "buy") {
      const priorLow = Math.min(...prior.map((c) => c.low));
      if (recent[i].low < priorLow && recent[i].close > priorLow) {
        return { extreme: recent[i].low, level: priorLow, index: idx };
      }
    } else {
      const priorHigh = Math.max(...prior.map((c) => c.high));
      if (recent[i].high > priorHigh && recent[i].close < priorHigh) {
        return { extreme: recent[i].high, level: priorHigh, index: idx };
      }
    }
  }
  return null;
}

function cisd(candles, side, lookback) {
  // Change in State of Delivery: a closed candle closes through the open
  // of the opposing candle sequence that preceded it.
  const recent = candles.slice(-lookback);
  for (let i = recent.length - 1; i >= 1; i--) {
    const c = recent[i];
    if (side === "buy" && c.close > c.open) {
      for (let j = i - 1; j >= Math.max(0, i - 4); j--) {
        if (recent[j].close < recent[j].open && c.close > recent[j].open) return true;
      }
    }
    if (side === "sell" && c.close < c.open) {
      for (let j = i - 1; j >= Math.max(0, i - 4); j--) {
        if (recent[j].close > recent[j].open && c.close < recent[j].open) return true;
      }
    }
  }
  return false;
}

function ema(values, period) {
  const k = 2 / (period + 1);
  let out = values[0];
  for (let i = 1; i < values.length; i++) out = values[i] * k + out * (1 - k);
  return out;
}

function check(label, pass, detail) {
  return { label, pass: !!pass, detail: detail || "" };
}

function evaluateFractal(data) {
  const bias = dailyBias(data.daily);
  const side = bias === "neutral" ? null : bias;
  const checks = [check("Daily bias is clear (HH/HL or LH/LL)",
    side, side ? "bias: " + side.toUpperCase() : "daily structure is ranging/choppy")];
  let sweep = null, zoneOk = false;
  if (side) {
    sweep = recentSweep(data.hourly, side, 8);
    checks.push(check("1H liquidity sweep against the bias", sweep,
      sweep ? "swept " + sweep.level.toFixed(2) : "no sweep of prior 1H range in last 8 candles"));
    checks.push(check("1H CISD confirmation (close through opposing candles)",
      cisd(data.hourly, side, 6)));
    if (sweep) {
      const price = data.hourly[data.hourly.length - 1].close;
      zoneOk = Math.abs(price - sweep.level) / price < 0.01;
      checks.push(check("Price retraced near the sweep/FVG zone (within 1%)", zoneOk,
        "price " + price.toFixed(2) + ", zone " + sweep.level.toFixed(2)));
    }
    checks.push(check("5m CISD entry trigger in bias direction",
      cisd(data.five, side, 4)));
  }
  const entry = data.five[data.five.length - 1].close;
  const sl = sweep ? sweep.extreme : null;
  return finishEval("fractal", side, checks, entry, sl, 2);
}

function evaluateCrt(data) {
  const hourly = data.hourly;
  const range = hourly[hourly.length - 2];
  const last = hourly[hourly.length - 1];
  let side = null;
  if (last.low < range.low && last.close > range.low) side = "buy";
  if (last.high > range.high && last.close < range.high) side = "sell";
  const checks = [
    check("Prior 1H candle range defined", true,
      range.low.toFixed(2) + " – " + range.high.toFixed(2)),
    check("Latest 1H candle swept one side and closed back inside", side,
      side ? "swept " + (side === "buy" ? "below range low" : "above range high")
           : "no sweep-and-reclaim on the latest closed 1H candle"),
  ];
  const entry = last.close;
  const sl = side === "buy" ? last.low : side === "sell" ? last.high : null;
  const tp = side === "buy" ? range.high : side === "sell" ? range.low : null;
  const result = finishEval("crt", side, checks, entry, sl, null);
  if (result.suitable && tp != null) {
    const reward = Math.abs(tp - entry), risk = Math.abs(entry - sl);
    if (reward < risk) {
      result.suitable = false;
      result.checks.push(check("Target (opposite range edge) pays at least 1R", false,
        "reward " + reward.toFixed(2) + " vs risk " + risk.toFixed(2)));
    } else {
      result.tp = tp;
      result.checks.push(check("Target (opposite range edge) pays at least 1R", true));
    }
  }
  return result;
}

function evaluateEquilibrium(data) {
  const bias = dailyBias(data.daily);
  const side = bias === "neutral" ? null : bias;
  const window = data.hourly.slice(-50);
  const high = Math.max(...window.map((c) => c.high));
  const low = Math.min(...window.map((c) => c.low));
  const eq = (high + low) / 2;
  const price = data.hourly[data.hourly.length - 1].close;
  const nearEq = Math.abs(price - eq) / price < 0.003;
  const checks = [
    check("Daily bias is clear", side, side ? "bias: " + side.toUpperCase() : "ranging"),
    check("Price at equilibrium (50% of 1H range, within 0.3%)", nearEq,
      "price " + price.toFixed(2) + ", equilibrium " + eq.toFixed(2)),
    check("5m CISD entry trigger in bias direction", side && cisd(data.five, side, 4)),
  ];
  const sweep = side ? recentSweep(data.hourly, side, 8) : null;
  const sl = sweep ? sweep.extreme : (side === "buy" ? low : high);
  return finishEval("equilibrium", side, checks, price, sl, 2);
}

function evaluateMa(data) {
  const closes = data.hourly.map((c) => c.close);
  const fast = ema(closes, 20), slow = ema(closes, 50);
  const price = closes[closes.length - 1];
  const side = fast > slow && price > slow ? "buy"
    : fast < slow && price < slow ? "sell" : null;
  const nearFast = Math.abs(price - fast) / price < 0.004;
  const last = data.hourly[data.hourly.length - 1];
  const confirm = side === "buy" ? last.close > last.open
    : side === "sell" ? last.close < last.open : false;
  const checks = [
    check("EMA20/EMA50 trend aligned with price", side,
      "EMA20 " + fast.toFixed(2) + ", EMA50 " + slow.toFixed(2)),
    check("Price pulled back near EMA20 (within 0.4%)", nearFast,
      "price " + price.toFixed(2)),
    check("Latest 1H candle closes in trend direction", confirm),
  ];
  const sl = side === "buy" ? Math.min(...data.hourly.slice(-6).map((c) => c.low))
    : side === "sell" ? Math.max(...data.hourly.slice(-6).map((c) => c.high)) : null;
  return finishEval("ma", side, checks, price, sl, 2);
}

function evaluateVolume(data) {
  const hourly = data.hourly;
  const last = hourly[hourly.length - 1];
  const prior = hourly.slice(-25, -1);
  const priorLow = Math.min(...prior.map((c) => c.low));
  const priorHigh = Math.max(...prior.map((c) => c.high));
  const avgVol = prior.reduce((sum, c) => sum + c.volume, 0) / prior.length;
  let side = null;
  if (last.low < priorLow && last.volume < avgVol) side = "buy";
  if (last.high > priorHigh && last.volume < avgVol) side = "sell";
  const checks = [
    check("Price pushed to a new extreme on below-average volume (divergence)", side,
      "volume " + last.volume.toFixed(1) + " vs average " + avgVol.toFixed(1)),
    check("5m CISD reversal confirmation", side && cisd(data.five, side, 4)),
  ];
  const sl = side === "buy" ? last.low : side === "sell" ? last.high : null;
  return finishEval("volume", side, checks, last.close, sl, 2);
}

function evaluateSmt(data, other) {
  const a = data.hourly, b = other.hourly;
  const aLow = Math.min(...a.slice(-12).map((c) => c.low));
  const bLow = Math.min(...b.slice(-12).map((c) => c.low));
  const aPrevLow = Math.min(...a.slice(-36, -12).map((c) => c.low));
  const bPrevLow = Math.min(...b.slice(-36, -12).map((c) => c.low));
  const aHigh = Math.max(...a.slice(-12).map((c) => c.high));
  const bHigh = Math.max(...b.slice(-12).map((c) => c.high));
  const aPrevHigh = Math.max(...a.slice(-36, -12).map((c) => c.high));
  const bPrevHigh = Math.max(...b.slice(-36, -12).map((c) => c.high));
  let side = null;
  if ((aLow < aPrevLow) !== (bLow < bPrevLow)) side = "buy";
  if ((aHigh > aPrevHigh) !== (bHigh > bPrevHigh)) side = side || "sell";
  const { highs, lows } = swingPoints(a, 2);
  const last = a[a.length - 1];
  const mss = side === "buy" && highs.length > 0 &&
      last.close > highs[highs.length - 1].price
    ? true
    : side === "sell" && lows.length > 0 &&
      last.close < lows[lows.length - 1].price;
  const checks = [
    check("SMT divergence vs the correlated pair (BTC/ETH)", side,
      side ? "one pair swept, the other refused" : "both pairs moved together"),
    check("MSS — close through the last swing (market structure shift)", mss),
    check("5m CISD entry trigger", side && cisd(data.five, side, 4)),
  ];
  const sl = side === "buy" ? aLow : side === "sell" ? aHigh : null;
  return finishEval("smt", side, checks, last.close, sl, 2);
}

function finishEval(technique, side, checks, entry, sl, rewardMultiple) {
  const suitable = !!side && checks.every((c) => c.pass) && sl != null &&
    Math.abs(entry - sl) > 0;
  const tp = suitable && rewardMultiple
    ? entry + (side === "buy" ? 1 : -1) * Math.abs(entry - sl) * rewardMultiple
    : null;
  return { technique, side, checks, suitable, entry, sl, tp };
}

async function simulateTechnique() {
  const technique = document.getElementById("tech-select").value;
  const name = TECHNIQUES[technique];
  const box = document.getElementById("sim-verdict");
  const symbol = selected;
  box.replaceChildren(el("p", "note", "Checking " + name + " on " + symbol + "…"));

  if (!BINANCE_SYMBOL[symbol]) {
    renderVerdict(box, name, symbol, {
      suitable: false, side: null,
      checks: [check("Real candle history connected for " + symbol, false,
        "history feed is live for BTC/ETH first; gold/FX/stocks next")],
    }, null);
    return;
  }
  const alreadyOpen = state.positions.some(
    (p) => p.symbol === symbol && p.tag === name);
  if (alreadyOpen) {
    renderVerdict(box, name, symbol, {
      suitable: false, side: null,
      checks: [check("No open " + name + " position on " + symbol, false,
        "one position per technique per symbol — close it first")],
    }, null);
    return;
  }

  let result;
  try {
    const [daily, hourly, five] = await Promise.all([
      fetchKlines(symbol, "1d", 90),
      fetchKlines(symbol, "1h", 140),
      fetchKlines(symbol, "5m", 140),
    ]);
    const data = { daily, hourly, five };
    if (technique === "fractal") result = evaluateFractal(data);
    else if (technique === "crt") result = evaluateCrt(data);
    else if (technique === "equilibrium") result = evaluateEquilibrium(data);
    else if (technique === "ma") result = evaluateMa(data);
    else if (technique === "volume") result = evaluateVolume(data);
    else if (technique === "smt") {
      const otherSymbol = symbol === "BTCUSD" ? "ETHUSD" : "BTCUSD";
      const otherHourly = await fetchKlines(otherSymbol, "1h", 140);
      result = evaluateSmt(data, { hourly: otherHourly });
    }
  } catch (err) {
    renderVerdict(box, name, symbol, {
      suitable: false, side: null,
      checks: [check("Candle history fetched", false, String(err.message || err))],
    }, null);
    return;
  }

  // guardrails on top of the technique checks
  const g = guardrails();
  result.checks.push(check("Kill switch off", !g.halted));
  result.checks.push(check("Live feed fresh for " + symbol, isLive(symbol),
    isLive(symbol) ? "last tick seconds ago" : "feed stale — no trading on old prices"));
  const lastSim = state.simLog.find((e) => e.technique === name && e.symbol === symbol && e.placed);
  const cooldownOk = !lastSim ||
    Date.now() - new Date(lastSim.at).getTime() > g.cooldownMin * 60000;
  result.checks.push(check("Cooldown since last " + name + " trade on " + symbol +
    " (" + g.cooldownMin + "m)", cooldownOk));
  if (result.suitable && result.tp != null) {
    const rr = Math.abs(result.tp - result.entry) / Math.abs(result.entry - result.sl);
    result.checks.push(check("Reward:risk at least 1.5", rr >= 1.5, "R:R " + rr.toFixed(2)));
  }
  if (!result.checks.every((c) => c.pass)) result.suitable = false;

  let placed = null;
  if (result.suitable) {
    const entry = fillPrice(symbol, result.side);
    const riskBudget = (guardrails().maxRiskPct / 100) * equity();
    const qty = riskBudget / Math.abs(entry - result.sl);
    const order = {
      symbol, side: result.side, type: "market", qty,
      price: null, sl: result.sl, tp: result.tp, tag: name,
    };
    const problem = validateOrder(order, entry);
    if (problem) {
      result.suitable = false;
      result.checks.push(check("Risk veto", false, problem));
    } else {
      openPosition(order, entry);
      placed = { ...order, entry };
      saveState();
      render();
    }
  }
  state.simLog.unshift({
    at: new Date().toISOString(), technique: name, symbol,
    suitable: result.suitable, placed: !!placed,
    failed: result.checks.filter((c) => !c.pass).map((c) => c.label),
  });
  state.simLog = state.simLog.slice(0, 100);
  saveState();
  renderVerdict(box, name, symbol, result, placed);
  renderSimLog();
}

function renderVerdict(box, name, symbol, result, placed) {
  box.replaceChildren();
  const head = el("p", "verdict-head");
  if (placed) {
    head.textContent = "✅ Situation suitable — " + name + " executed on " + symbol;
    head.className += " pos";
  } else {
    head.textContent = "⛔ Situation not suitable for executing " + name +
      " on " + symbol + " right now";
    head.className += " neg";
  }
  box.append(head);
  const list = document.createElement("ul");
  for (const c of result.checks) {
    list.append(el("li", c.pass ? "pass" : "fail",
      (c.pass ? "✓ " : "✗ ") + c.label + (c.detail ? " — " + c.detail : "")));
  }
  box.append(list);
  if (placed) {
    box.append(el("p", "note",
      "Paper trade placed: " + placed.side.toUpperCase() + " " +
      placed.qty.toPrecision(4) + " " + symbol + " @ " +
      fmtPrice(symbol, placed.entry) + ", stop " + fmtPrice(symbol, placed.sl) +
      ", target " + fmtPrice(symbol, placed.tp) +
      " (1% risk). It is in Open positions, tagged \"" + name + "\"."));
  } else {
    box.append(el("p", "note",
      "No trade placed. The failed conditions above are what to wait for — " +
      "forcing it now would not be testing the technique as taught."));
  }
}

function renderGuardrails() {
  const g = guardrails();
  document.getElementById("g-risk").value = String(g.maxRiskPct);
  document.getElementById("g-maxopen").value = String(g.maxOpen);
  document.getElementById("g-dailyloss").value = String(g.dailyLossPct);
  const btn = document.getElementById("kill-switch");
  btn.textContent = g.halted ? "▶ Resume trading" : "⛔ Kill switch — halt trading";
  btn.className = g.halted ? "place" : "danger";
  document.getElementById("guardrail-status").textContent = g.halted
    ? "HALTED: no new orders (manual or simulated) until you resume."
    : "Active: max " + g.maxRiskPct + "% risk/trade · max " + g.maxOpen +
      " open positions · halt at -" + g.dailyLossPct + "% day P&L · " +
      g.cooldownMin + "m cooldown per technique+symbol · stale-feed block · " +
      "min R:R 1.5 · 20:1 margin cap · closed candles only · spread+slippage on fills.";
}

function renderSimLog() {
  const list = document.getElementById("sim-log");
  if (!list) return;
  list.replaceChildren();
  for (const entry of state.simLog.slice(0, 10)) {
    list.append(el("li", entry.placed ? "pass" : "fail",
      new Date(entry.at).toLocaleTimeString("en-AU") + " · " + entry.technique +
      " on " + entry.symbol + " — " +
      (entry.placed ? "executed" : "not suitable" +
        (entry.failed.length ? " (" + entry.failed[0] + ")" : ""))));
  }
  if (state.simLog.length === 0) {
    list.append(el("li", "muted", "No simulations yet."));
  }
}

/* ---------- wiring ---------- */

function selectSymbol(symbol) {
  selected = symbol;
  document.getElementById("f-symbol").value = symbol;
  document.getElementById("f-qty").value = BY_SYMBOL[symbol].defaultQty;
  render();
}

function init() {
  populateSymbolSelect();
  const select = document.getElementById("f-symbol");
  select.addEventListener("change", () => selectSymbol(select.value));
  document.getElementById("add-symbol-btn").addEventListener("click", addCustomSymbol);
  document.getElementById("add-symbol-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") addCustomSymbol();
  });

  const buyBtn = document.getElementById("side-buy");
  const sellBtn = document.getElementById("side-sell");
  buyBtn.addEventListener("click", () => {
    side = "buy";
    buyBtn.classList.add("active");
    sellBtn.classList.remove("active");
    renderTicketSummary();
  });
  sellBtn.addEventListener("click", () => {
    side = "sell";
    sellBtn.classList.add("active");
    buyBtn.classList.remove("active");
    renderTicketSummary();
  });

  document.getElementById("f-type").addEventListener("change", (event) => {
    document.getElementById("price-row").hidden = event.target.value === "market";
  });
  for (const id of ["f-qty", "f-sl", "f-price"]) {
    document.getElementById(id).addEventListener("input", renderTicketSummary);
  }
  document.getElementById("order-form").addEventListener("submit", placeOrder);
  document.getElementById("simulate-btn").addEventListener("click", simulateTechnique);
  document.getElementById("kill-switch").addEventListener("click", () => {
    state.guardrails.halted = !state.guardrails.halted;
    saveState();
    renderGuardrails();
  });
  for (const [id, key] of [["g-risk", "maxRiskPct"], ["g-maxopen", "maxOpen"], ["g-dailyloss", "dailyLossPct"]]) {
    document.getElementById(id).addEventListener("change", (event) => {
      state.guardrails[key] = parseFloat(event.target.value);
      saveState();
      renderGuardrails();
    });
  }
  renderGuardrails();
  renderSimLog();

  document.querySelectorAll("[data-tf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      timeframe = parseInt(btn.dataset.tf, 10);
      document.querySelectorAll("[data-tf]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderChart();
    });
  });

  document.getElementById("export-btn").addEventListener("click", () => {
    const rows = [["closed_at", "symbol", "side", "qty", "entry", "exit", "reason", "tag", "pnl"]];
    for (const t of state.history) {
      rows.push([t.closedAt, t.symbol, t.side, t.qty, t.entry, t.exit, t.reason, t.tag, t.pnl.toFixed(2)]);
    }
    const csv = rows.map((r) => r.join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "paper-trades.csv";
    link.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("reset-btn").addEventListener("click", () => {
    if (confirm("Reset the paper account to $100,000 and clear all positions, orders and history?")) {
      const prices = state.prices;
      state = defaultState();
      state.prices = prices;
      saveState();
      render();
    }
  });

  window.addEventListener("resize", renderChart);
  selectSymbol(selected);
  startFeeds();
  setInterval(tick, 2000);
}

init();
