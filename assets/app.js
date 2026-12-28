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
  { symbol: "AAPL", name: "Apple (USA)", start: 260.0, spread: 0.05, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "USA stocks (USD)", currency: "USD", stooq: "aapl.us" },
  { symbol: "MSFT", name: "Microsoft (USA)", start: 500.0, spread: 0.06, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "USA stocks (USD)", currency: "USD", stooq: "msft.us" },
  { symbol: "NVDA", name: "NVIDIA (USA)", start: 180.0, spread: 0.05, decimals: 2, vol: 0.0015, defaultQty: 10, feed: "Stooq delayed", group: "USA stocks (USD)", currency: "USD", stooq: "nvda.us" },
  { symbol: "AMZN", name: "Amazon (USA)", start: 230.0, spread: 0.05, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "USA stocks (USD)", currency: "USD", stooq: "amzn.us" },
  { symbol: "GOOGL", name: "Alphabet (USA)", start: 300.0, spread: 0.06, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "USA stocks (USD)", currency: "USD", stooq: "googl.us" },
  { symbol: "RELIANCE", name: "Reliance Industries (India)", start: 1500.0, spread: 1.0, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "India stocks (INR)", currency: "INR", stooq: "reliance.in" },
  { symbol: "TCS", name: "Tata Consultancy (India)", start: 3200.0, spread: 2.0, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "India stocks (INR)", currency: "INR", stooq: "tcs.in" },
  { symbol: "HDFCBANK", name: "HDFC Bank (India)", start: 1700.0, spread: 1.0, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "India stocks (INR)", currency: "INR", stooq: "hdfcbank.in" },
  { symbol: "INFY", name: "Infosys (India)", start: 1600.0, spread: 1.0, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "India stocks (INR)", currency: "INR", stooq: "infy.in" },
  { symbol: "ICICIBANK", name: "ICICI Bank (India)", start: 1300.0, spread: 1.0, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "India stocks (INR)", currency: "INR", stooq: "icicibank.in" },
  { symbol: "CBA", name: "Commonwealth Bank (Australia)", start: 170.0, spread: 0.03, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "Australia stocks (AUD)", currency: "AUD", stooq: "cba.au" },
  { symbol: "BHP", name: "BHP Group (Australia)", start: 45.0, spread: 0.02, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "Australia stocks (AUD)", currency: "AUD", stooq: "bhp.au" },
  { symbol: "CSL", name: "CSL (Australia)", start: 250.0, spread: 0.05, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "Australia stocks (AUD)", currency: "AUD", stooq: "csl.au" },
  { symbol: "NAB", name: "National Australia Bank", start: 40.0, spread: 0.02, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "Australia stocks (AUD)", currency: "AUD", stooq: "nab.au" },
  { symbol: "WBC", name: "Westpac (Australia)", start: 35.0, spread: 0.02, decimals: 2, vol: 0.001, defaultQty: 10, feed: "Stooq delayed", group: "Australia stocks (AUD)", currency: "AUD", stooq: "wbc.au" },
];
const BY_SYMBOL = Object.fromEntries(INSTRUMENTS.map((i) => [i.symbol, i]));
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
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return { ...base, ...parsed, prices: { ...base.prices, ...(parsed.prices || {}) } };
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

const STOOQ_MAP = Object.fromEntries(
  INSTRUMENTS.filter((i) => i.stooq).map((i) => [i.stooq.toUpperCase(), i.symbol]));

async function fetchStooqCsv() {
  const symbols = INSTRUMENTS.filter((i) => i.stooq).map((i) => i.stooq).join(",");
  const url = "https://stooq.com/q/l/?s=" + symbols + "&f=sd2t2ohlcv&h&e=csv";
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("stooq " + res.status);
    return await res.text();
  } catch {
    const proxy = "https://api.allorigins.win/raw?url=" + encodeURIComponent(url);
    const res = await fetch(proxy);
    if (!res.ok) throw new Error("stooq proxy " + res.status);
    return await res.text();
  }
}

async function pollStocks() {
  try {
    const csv = await fetchStooqCsv();
    const lines = csv.trim().split("\n");
    const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const symIdx = header.indexOf("symbol");
    const closeIdx = header.indexOf("close");
    if (symIdx < 0 || closeIdx < 0) return;
    for (const line of lines.slice(1)) {
      const cols = line.split(",");
      const symbol = STOOQ_MAP[(cols[symIdx] || "").trim().toUpperCase()];
      const close = parseFloat(cols[closeIdx]);
      if (symbol && close > 0) setLivePrice(symbol, close);
    }
  } catch { /* keep last prices; stocks go stale */ }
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
  setInterval(pollStocks, 60000);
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

function validateOrder(order, referencePrice) {
  if (!(order.qty > 0)) return "Quantity must be greater than zero.";
  if (dayPnl() <= -DAILY_LOSS_LIMIT * START_BALANCE) {
    return "Daily loss limit hit (-2%). New orders are halted for today.";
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
    const maxRisk = MAX_RISK_FRACTION * equity();
    if (risk > maxRisk) {
      const maxQty = maxRisk / Math.abs(referencePrice - order.sl);
      return "Risk veto: this risks " + fmtMoney(risk) + " (max " +
        fmtMoney(maxRisk) + " = 1% of equity). Max quantity at this stop: " +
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
  const core = INSTRUMENTS.filter((i) => !i.stooq);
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

/* ---------- wiring ---------- */

function selectSymbol(symbol) {
  selected = symbol;
  document.getElementById("f-symbol").value = symbol;
  document.getElementById("f-qty").value = BY_SYMBOL[symbol].defaultQty;
  render();
}

function init() {
  const select = document.getElementById("f-symbol");
  for (const inst of INSTRUMENTS) {
    const option = document.createElement("option");
    option.value = inst.symbol;
    option.textContent = inst.symbol + " — " + inst.name;
    select.append(option);
  }
  select.addEventListener("change", () => selectSymbol(select.value));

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
