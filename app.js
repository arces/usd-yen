/* No build step. Number parsing and rate fetching live in testable modules. */
"use strict";
const N = JapaneseNumbers;
const R = ExchangeRates;
const $ = id => document.getElementById(id);
let storage;
try { storage = window.localStorage; } catch { storage = null; }
const getPreference = key => R.getStorage(storage, key);
const setPreference = (key, value) => R.setStorage(storage, key, value);
const modes = {
  currency: { input: "currency-amount", error: "currency-error" },
  number: { input: "number-amount", error: "number-error" },
  "kanji-input": { input: "japanese-amount", error: "japanese-error" },
};
const state = { tab: "currency", direction: "usd-jpy", rate: null, kanjiDigits: false, composing: new Set() };
const rateClient = R.createClient({ storage, fetcher: window.fetch.bind(window) });
let toastTimer, announcementTimer, registration;

function showToast(message) {
  clearTimeout(toastTimer);
  $("toast").textContent = message;
  $("toast").classList.add("show");
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2200);
}
function setResults(value, label, note, japaneseAmount, yen) {
  $("result-label").textContent = label;
  $("result-value").textContent = value;
  $("result-note").textContent = note;
  $("reading-title").textContent = yen ? "The yen amount, in Japanese" : "The number, in Japanese";
  const japanese = japaneseAmount === null ? null : N.reading(japaneseAmount, yen);
  $("result-mixed").textContent = japanese ? N.mixed(japaneseAmount) + (yen ? "円" : "") : "—";
  $("result-kanji").textContent = japanese?.kanji ?? "—";
  $("result-hiragana").textContent = japanese?.hiragana ?? "—";
  $("result-romaji").textContent = japanese?.romaji ?? "—";
  document.querySelectorAll(".copy-btn").forEach(button => { button.disabled = $(button.dataset.copy).textContent === "—"; });
}
function render() {
  const { input: inputId, error: errorId } = modes[state.tab];
  const input = $(inputId);
  if (state.composing.has(inputId)) return;
  $(errorId).textContent = "";
  input.removeAttribute("aria-invalid");
  const yen = state.tab !== "number";
  const label = state.tab === "currency"
    ? (state.direction === "usd-jpy" ? "Equivalent in Japanese yen" : "Equivalent in US dollars")
    : (yen ? "Amount in Japanese yen" : "Number");
  try {
    const value = N.parse(input.value, { currency: yen ? (state.tab === "currency" && state.direction === "usd-jpy" ? "USD" : "JPY") : undefined });
    if (value === null) setResults("—", label, "Enter an amount to get started.", null, yen);
    else if (state.tab === "number") {
      const places = N.decimalString(value).split(".")[1]?.length ?? 0;
      setResults(N.format(value, places), label, "An exact number, with Japanese notation and reading.", value, false);
    } else if (state.tab === "kanji-input") {
      const places = N.decimalString(value).split(".")[1]?.length ?? 0;
      const equivalent = state.rate?.rate ? "Approximately $" + N.format(N.divide(value, N.parse(String(state.rate.rate))), 2) + "; fees not included." : "USD equivalent is unavailable until a rate can be fetched.";
      setResults("¥" + N.format(value, places), label, equivalent, value, true);
    } else if (!state.rate?.rate) {
      setResults("—", label, "Exchange rate unavailable. Connect and select Refresh.", state.direction === "jpy-usd" ? value : null, true);
    } else {
      const rate = N.parse(String(state.rate.rate));
      if (state.direction === "usd-jpy") {
        const result = N.checkRange(N.amount(N.round(N.multiply(value, rate))));
        setResults("¥" + N.format(result), label, "Rounded to the nearest yen; fees not included.", result, true);
      } else {
        const result = N.divide(value, rate);
        setResults("$" + N.format(result, 2), label, "Rounded to the nearest cent; fees not included.", value, true);
      }
    }
  } catch (error) {
    $(errorId).textContent = error.message;
    input.setAttribute("aria-invalid", "true");
    setResults("—", label, "Check the amount above.", null, yen);
  }
  clearTimeout(announcementTimer);
  announcementTimer = setTimeout(() => {
    $("result-announcement").textContent = `${label}: ${$("result-value").textContent}. ${$("result-mixed").textContent}. ${$("result-hiragana").textContent}`;
  }, 450);
}

function switchTab(tab) {
  state.tab = Object.hasOwn(modes, tab) ? tab : "currency";
  document.querySelectorAll(".tab-btn").forEach(button => {
    const active = button.dataset.tab === state.tab;
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
    $(button.getAttribute("aria-controls")).hidden = !active;
  });
  setPreference("activeTab", state.tab);
  render();
}
function setDirection(direction) {
  state.direction = direction === "jpy-usd" ? direction : "usd-jpy";
  const usd = state.direction === "usd-jpy";
  document.querySelectorAll(".currency-btn").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.direction === state.direction)));
  $("currency-label").textContent = usd ? "Amount in US dollars" : "Amount in Japanese yen";
  $("currency-prefix").textContent = usd ? "$" : "¥";
  $("currency-amount").placeholder = usd ? "0.00" : "e.g. 25000000 or 2500万";
  $("currency-hint").textContent = usd ? "Enter an amount. Both 1250 and １，２５０ work." : "Digits, full-width digits, and units like 2500万 all work.";
  const examples = $("currency-examples").querySelectorAll("button");
  const values = usd ? [["100", "100"], ["1250.50", "1,250.50"]] : [["1250", "1,250"], ["2500万", "2500万"]];
  examples.forEach((button, i) => { button.dataset.example = values[i][0]; button.textContent = values[i][1]; });
  setPreference("currencyDirection", state.direction);
  render();
}
function applyTheme(theme) {
  const dark = theme === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("theme-toggle").textContent = dark ? "Light mode" : "Dark mode";
  $("theme-toggle").setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  document.querySelector('meta[name="theme-color"]').content = dark ? "#1b201c" : "#f4f1eb";
}
async function refreshRate(force = false) {
  const button = $("refresh-rate");
  if (button.disabled) return;
  button.disabled = true;
  button.textContent = "Fetching…";
  $("rate-status").textContent = "Fetching the latest available rate…";
  try {
    state.rate = await rateClient.load(force);
    const { rate, status, fetchedAt, sourceTime } = state.rate;
    $("exchange-rate").textContent = rate ? `1 USD = ${N.format(N.parse(String(rate)), 4)} JPY` : "Exchange rate unavailable";
    if (rate) {
      const fetched = new Date(fetchedAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
      const prefix = status === "stale" ? "Could not refresh. Using saved rate" : status === "cached" ? "Saved rate" : "Fetched";
      $("rate-status").textContent = `${prefix} · ${fetched}${sourceTime ? ". Source timestamp: " + sourceTime : ""}`;
    } else $("rate-status").textContent = "No saved rate. Connect to the internet and try Refresh.";
    render();
    if (force) showToast(status === "fresh" ? "Rate refreshed" : rate ? "Could not refresh; using saved rate" : "Could not fetch a rate");
  } finally { button.disabled = false; button.textContent = "↻ Refresh"; }
}

// Retain the selection when a keypad button takes focus. Never rewrite text during IME composition.
let japaneseSelection = { start: 0, end: 0 };
function rememberSelection() {
  const input = $("japanese-amount");
  japaneseSelection = { start: input.selectionStart ?? input.value.length, end: input.selectionEnd ?? input.value.length };
}
function editJapanese(text, backspace = false) {
  const input = $("japanese-amount");
  let { start, end } = japaneseSelection;
  start = Math.min(start, input.value.length); end = Math.min(end, input.value.length);
  if (backspace && start === end) start = Math.max(0, start - 1);
  if (input.value.length - (end - start) + text.length > input.maxLength) return;
  input.setRangeText(text, start, end, "end");
  rememberSelection(); render();
}

document.querySelectorAll(".tab-btn").forEach(button => {
  button.addEventListener("click", () => switchTab(button.dataset.tab));
  button.addEventListener("keydown", event => {
    const buttons = [...document.querySelectorAll(".tab-btn")], index = buttons.indexOf(button);
    let next;
    if (event.key === "ArrowRight") next = (index + 1) % buttons.length;
    if (event.key === "ArrowLeft") next = (index + buttons.length - 1) % buttons.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = buttons.length - 1;
    if (next === undefined) return;
    event.preventDefault(); switchTab(buttons[next].dataset.tab); buttons[next].focus();
  });
});
document.querySelectorAll(".currency-btn").forEach(button => button.addEventListener("click", () => setDirection(button.dataset.direction)));
Object.values(modes).forEach(({ input: id }) => {
  const input = $(id);
  input.addEventListener("compositionstart", () => state.composing.add(id));
  input.addEventListener("compositionend", () => { state.composing.delete(id); render(); });
  input.addEventListener("input", event => {
    if (id === "japanese-amount") rememberSelection();
    if (!event.isComposing && !state.composing.has(id)) render();
  });
});
["select", "keyup", "click", "blur"].forEach(event => $("japanese-amount").addEventListener(event, rememberSelection));
document.querySelectorAll("[data-clear]").forEach(button => button.addEventListener("click", () => {
  $(button.dataset.clear).value = "";
  if (button.dataset.clear === "japanese-amount") japaneseSelection = { start: 0, end: 0 };
  render(); $(button.dataset.clear).focus();
}));
document.querySelectorAll("[data-example]").forEach(button => button.addEventListener("click", () => {
  const input = $(button.dataset.target);
  input.value = button.dataset.example; input.focus(); input.select();
  if (input.id === "japanese-amount") rememberSelection();
  render();
}));
document.querySelectorAll("[data-insert], [data-digit]").forEach(button => button.addEventListener("click", () => {
  const digit = button.dataset.digit;
  editJapanese(digit === undefined ? button.dataset.insert : state.kanjiDigits ? "〇一二三四五六七八九"[Number(digit)] : digit);
}));
$("kanji-backspace").addEventListener("click", () => editJapanese("", true));
$("keypad-style").addEventListener("click", () => {
  state.kanjiDigits = !state.kanjiDigits;
  $("keypad-style").textContent = state.kanjiDigits ? "Use 0–9 digits" : "Use kanji digits";
  $("keypad-style").setAttribute("aria-pressed", String(state.kanjiDigits));
  document.querySelectorAll("[data-digit]").forEach(button => { button.textContent = state.kanjiDigits ? "〇一二三四五六七八九"[Number(button.dataset.digit)] : button.dataset.digit; });
});
document.querySelectorAll(".copy-btn").forEach(button => button.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($(button.dataset.copy).textContent); showToast("Copied"); }
  catch { showToast("Copy unavailable. Select the text to copy it."); }
}));
$("theme-toggle").addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setPreference("theme", theme); applyTheme(theme);
});
const themeQuery = window.matchMedia("(prefers-color-scheme: dark)");
applyTheme(getPreference("theme") || (themeQuery.matches ? "dark" : "light"));
themeQuery.addEventListener("change", event => { if (!getPreference("theme")) applyTheme(event.matches ? "dark" : "light"); });
$("refresh-rate").addEventListener("click", () => refreshRate(true));
setDirection(getPreference("currencyDirection"));
switchTab(getPreference("activeTab"));
refreshRate();
setInterval(() => { if (!document.hidden) refreshRate(); }, 5 * 60 * 1000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshRate(); });
window.addEventListener("online", () => refreshRate(true));

for (const value of [0n, 10n, 100n, 300n, 600n, 800n, 1000n, 3000n, 8000n, 10000n, 10000000n, 100000000n, 1000000000000n, 10000000000000000n]) {
  const reading = N.reading(N.amount(value)), row = document.createElement("tr");
  [N.format(N.amount(value)), reading.kanji, reading.hiragana, reading.romaji].forEach((text, index) => {
    const cell = document.createElement("td"); cell.textContent = text;
    if (index === 1 || index === 2) cell.lang = "ja";
    row.appendChild(cell);
  });
  $("number-chart-body").appendChild(row);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      registration = await navigator.serviceWorker.register("./service-worker.js", { updateViaCache: "none" });
      function notifyUpdate() { if (registration.waiting && navigator.serviceWorker.controller) $("update-banner").hidden = false; }
      notifyUpdate();
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", notifyUpdate);
      });
      $("update-btn").addEventListener("click", () => {
        const worker = registration.waiting;
        if (!worker) { window.location.reload(); return; }
        navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
        worker.postMessage({ type: "SKIP_WAITING" });
      });
      $("dismiss-update").addEventListener("click", () => { $("update-banner").hidden = true; });
    } catch (error) { console.warn("Offline support unavailable:", error.message); }
  });
}
