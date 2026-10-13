(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ExchangeRates = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const CACHE_DURATION = 30 * 60 * 1000;
  const KEY = "usd-yen-rate-v1";
  function getStorage(storage, key) { try { return storage.getItem(key); } catch { return null; } }
  function setStorage(storage, key, value) { try { storage.setItem(key, value); } catch { /* Storage is optional. */ } }
  function validRate(value) { return typeof value === "number" && Number.isFinite(value) && value >= 0.000001 && value < 1000000; }
  function readCache(storage, now) {
    try {
      const cached = JSON.parse(getStorage(storage, KEY));
      if (cached && validRate(cached.rate) && Number.isFinite(cached.fetchedAt) && cached.fetchedAt > 0 && cached.fetchedAt <= now) return cached;
    } catch { /* An invalid cache must not prevent a network fetch. */ }
    // Migrate the original app's cache so existing installations retain offline rates.
    try {
      const old = JSON.parse(getStorage(storage, "exchangeRate"));
      const fetchedAt = Date.parse(getStorage(storage, "exchangeRateTime"));
      if (old && validRate(old.JPY) && fetchedAt > 0 && fetchedAt <= now) return { rate: old.JPY, fetchedAt, sourceTime: null };
    } catch { /* No usable old cache. */ }
    return null;
  }
  function createClient({ storage, fetcher, now = Date.now, timeout = 10000 }) {
    let pending = null, lastRecord = null;
    async function load(force = false) {
      if (pending) return pending;
      const cached = readCache(storage, now()) || lastRecord;
      if (!force && cached && now() - cached.fetchedAt < CACHE_DURATION) return { ...cached, status: "cached" };
      pending = (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);
        try {
          const response = await fetcher("https://djanes.xyz/exchangeRate.json", { cache: "no-store", signal: controller.signal });
          if (!response.ok) throw new Error("Rate request failed.");
          const data = await response.json();
          if (!validRate(data?.rates?.JPY) || (data.rates.USD !== undefined && data.rates.USD !== 1)
              || (data.base && data.base !== "USD") || (data.base_code && data.base_code !== "USD")) throw new Error("Invalid USD exchange-rate data.");
          const record = { rate: data.rates.JPY, fetchedAt: now(), sourceTime: typeof data.time === "string" ? data.time : null };
          lastRecord = record;
          setStorage(storage, KEY, JSON.stringify(record));
          return { ...record, status: "fresh" };
        } catch {
          return cached ? { ...cached, status: "stale" } : { rate: null, status: "unavailable" };
        } finally { clearTimeout(timer); }
      })();
      try { return await pending; } finally { pending = null; }
    }
    return { load };
  }
  return { CACHE_DURATION, KEY, getStorage, setStorage, readCache, createClient };
});
