const { test } = require("node:test");
const assert = require("node:assert/strict");
const R = require("../rates.js");
const NOW = 1791890000000;
function storage(entries = {}) { return { getItem: key => entries[key] ?? null, setItem: (key, value) => { entries[key] = value; } }; }
const response = data => ({ ok: true, json: async () => data });
const cached = (age = 0) => ({ [R.KEY]: JSON.stringify({ rate: 155, fetchedAt: NOW - age, sourceTime: null }) });

test("A successful fetch validates and saves the USD-based rate", async () => {
  const saved = storage();
  const client = R.createClient({ storage: saved, now: () => NOW, fetcher: async () => response({ rates: { USD: 1, JPY: 158.5441 }, time: "source time" }) });
  const rate = await client.load();
  assert.equal(rate.status, "fresh"); assert.equal(rate.rate, 158.5441); assert.equal(rate.sourceTime, "source time");
  assert.equal(JSON.parse(saved.getItem(R.KEY)).fetchedAt, NOW);
});
test("Recent cache avoids fetching; a forced refresh recalculates from a new rate", async () => {
  let calls = 0;
  const client = R.createClient({ storage: storage(cached()), now: () => NOW, fetcher: async () => { calls++; return response({ rates: { JPY: 160 } }); } });
  assert.equal((await client.load()).status, "cached"); assert.equal(calls, 0);
  assert.equal((await client.load(true)).rate, 160); assert.equal(calls, 1);
});
test("Failed refresh is explicitly stale and never claims a successful update", async () => {
  const client = R.createClient({ storage: storage(cached(R.CACHE_DURATION + 1)), now: () => NOW, fetcher: async () => { throw new Error("offline"); } });
  const rate = await client.load(); assert.equal(rate.status, "stale"); assert.equal(rate.rate, 155);
});
test("No cache plus a failure leaves the rate unavailable, without inventing a fallback", async () => {
  const client = R.createClient({ storage: storage(), now: () => NOW, fetcher: async () => { throw new Error("offline"); } });
  assert.deepEqual(await client.load(), { status: "unavailable", rate: null });
});
test("Malformed or future cache is ignored and blocked storage is optional", async () => {
  for (const saved of [storage({ [R.KEY]: "broken" }), storage({ [R.KEY]: JSON.stringify({ rate: 155, fetchedAt: NOW + 1 }) }), { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } }, null]) {
    const client = R.createClient({ storage: saved, now: () => NOW, fetcher: async () => response({ rates: { JPY: 160 } }) });
    assert.equal((await client.load()).status, "fresh");
  }
});
test("Invalid rates and incorrect base currencies cannot replace a valid saved rate", async () => {
  for (const data of [{ rates: { JPY: 0 } }, { rates: { JPY: -1 } }, { rates: { JPY: "155" } }, { rates: { JPY: Infinity } }, { rates: { JPY: NaN } }, { rates: { JPY: 160, USD: 0.9 } }, { rates: { JPY: 160 }, base: "EUR" }]) {
    const client = R.createClient({ storage: storage(cached()), now: () => NOW, fetcher: async () => response(data) });
    const result = await client.load(true); assert.equal(result.status, "stale"); assert.equal(result.rate, 155);
  }
});
test("Existing installations retain their original saved rate offline", async () => {
  const saved = storage({ exchangeRate: JSON.stringify({ JPY: 152 }), exchangeRateTime: new Date(NOW - R.CACHE_DURATION - 1).toISOString() });
  const client = R.createClient({ storage: saved, now: () => NOW, fetcher: async () => { throw new Error("offline"); } });
  assert.equal((await client.load()).rate, 152);
});
test("Concurrent refresh requests share a single network request", async () => {
  let calls = 0, resolve;
  const client = R.createClient({ storage: storage(), now: () => NOW, fetcher: () => { calls++; return new Promise(done => { resolve = done; }); } });
  const first = client.load(true), second = client.load(true);
  resolve(response({ rates: { JPY: 160 } }));
  assert.equal((await first).rate, 160); assert.equal((await second).rate, 160); assert.equal(calls, 1);
});
test("A hanging network request is aborted", async () => {
  const client = R.createClient({ storage: storage(), timeout: 5, fetcher: (_, { signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(new Error("timeout")))) });
  assert.equal((await client.load()).status, "unavailable");
});
test("A session keeps its last valid rate when persistent storage is blocked", async () => {
  let offline = false;
  const client = R.createClient({ storage: null, fetcher: async () => { if (offline) throw new Error("offline"); return response({ rates: { JPY: 160 } }); } });
  assert.equal((await client.load()).status, "fresh");
  offline = true;
  const saved = await client.load(true);
  assert.equal(saved.status, "stale"); assert.equal(saved.rate, 160);
});
