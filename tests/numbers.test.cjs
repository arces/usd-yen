const { test } = require("node:test");
const assert = require("node:assert/strict");
const N = require("../numbers.js");

const examples = [
  ["0", "0"], ["１２３４５", "12345"], ["１，２５０．５０", "1250.5"],
  ["1 234 567", "1234567"], ["2500万", "25000000"], ["2,500万", "25000000"],
  ["1億2500万", "125000000"], ["1億2千5百万", "125000000"],
  ["1.2億", "120000000"], ["1億2345万6789", "123456789"],
  ["三千万円", "30000000"], ["一億三千二百万", "132000000"],
  ["二〇二六", "2026"], ["壱億弐千参百萬円", "123000000"],
  ["さんぜんにひゃくまんえん", "32000000"], ["ろっぴゃく", "600"],
  ["はっぴゃく", "800"], ["ハッセン", "8000"], ["いっせんまん", "10000000"],
  ["いっちょう", "1000000000000"], ["いっけい", "10000000000000000"],
  ["￥１２，３４５円", "12345"], ["JPY 1,250", "1250"],
  ["9007199254740993", "9007199254740993"], ["99999999999999999999", "99999999999999999999"],
  ["0.000000000001", "0.000000000001"], ["1万0.5", "10000.5"],
  ["〇", "0"], ["0万", "0"], ["万", "10000"], [".5", "0.5"], ["1.", "1"], ["三点一四", "3.14"], ["一・二", "1.2"],
];
for (const [input, expected] of examples) test(`Parse ${input}`, () => {
  assert.equal(N.decimalString(N.parse(input, { currency: "JPY" })), expected);
});
test("USD labels and decimal cents", () => {
  assert.equal(N.decimalString(N.parse("$１，２５０．５５", { currency: "USD" })), "1250.55");
  assert.equal(N.decimalString(N.parse("1250.55ドル", { currency: "USD" })), "1250.55");
  assert.throws(() => N.parse("1250円", { currency: "USD" }));
  assert.throws(() => N.parse("$1250", { currency: "JPY" }));
});
test("Blank input is distinct from zero", () => { assert.equal(N.parse("　"), null); assert.equal(N.parse("0").n, 0n); });
test("Reject invalid text without partial parsing or silent character removal", () => {
  for (const input of ["abc", "三abc万", "さんこんにちは", "一万二万", "一万一億", "百百", "十百", "1,23", "1,0000", "1 2", "1.2.3", "-1", "Infinity", "NaN", "1e3", "1+2", "100000000000000000000", "0.1234567890123", "3".repeat(257)]) assert.throws(() => N.parse(input), input);
});
test("Japanese readings include sound changes in small and large groups", () => {
  for (const [number, kana] of [[300n, "さんびゃく"], [600n, "ろっぴゃく"], [800n, "はっぴゃく"], [3000n, "さんぜん"], [8000n, "はっせん"], [1000n, "せん"], [10000000n, "いっせんまん"], [1000000000000n, "いっちょう"], [8000000000000n, "はっちょう"]]) assert.equal(N.reading(N.amount(number)).hiragana, kana);
  assert.equal(N.reading(N.amount(4n), true).hiragana, "よえん");
  assert.equal(N.reading(N.amount(14n), true).hiragana, "じゅうよえん");
  assert.equal(N.reading(N.amount(400n), true).hiragana, "よんひゃくえん");
});
test("Large-number representations round trip without losing digits", () => {
  const values = [0n, 1000n, 10000n, 10000000n, 100010001n, 132000000n, 9007199254740993n, 99999999999999999999n];
  for (let i = 0n; i < 10000n; i += 137n) values.push(i);
  for (const number of values) {
    const reading = N.reading(N.amount(number));
    assert.equal(N.parse(reading.kanji).n, number, reading.kanji);
    assert.equal(N.parse(reading.hiragana).n, number, reading.hiragana);
    assert.equal(N.parse(N.mixed(N.amount(number))).n, number);
  }
});
test("Decimal numbers retain fractions in notation and reading", () => {
  assert.equal(N.mixed(N.parse("1万0.5")), "1万0.5");
  assert.equal(N.mixed(N.parse("1250")), "1,250");
  assert.equal(N.reading(N.parse("12.05")).hiragana, "じゅうにてんゼロご");
  assert.equal(N.decimalString(N.parse(N.reading(N.parse("12.05")).hiragana)), "12.05");
  assert.equal(N.decimalString(N.parse(N.reading(N.parse("12.05")).kanji)), "12.05");
});
test("Currency arithmetic rounds normally and retains large integer precision", () => {
  assert.equal(N.format(N.multiply(N.parse("1"), N.parse("150.1"))), "150");
  assert.equal(N.format(N.multiply(N.parse("1"), N.parse("150.5"))), "151");
  assert.equal(N.format(N.divide(N.parse("1000"), N.parse("150")), 2), "6.67");
  assert.equal(N.format(N.divide(N.parse("9007199254740993"), N.parse("100")), 2), "90,071,992,547,409.93");
  assert.equal(N.format(N.multiply(N.parse("1.23"), N.parse("150"))), "185");
  assert.equal(N.format(N.parse("1234.567891"), 6), "1,234.567891");
  assert.throws(() => N.divide(N.parse("1"), N.parse("0")));
});
