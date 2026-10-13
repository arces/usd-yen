/* Exact decimal arithmetic and Japanese number notation, shared by the UI and tests. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.JapaneseNumbers = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const LIMIT = 10n ** 20n; // Through 9,999 京, without floating-point rounding.
  const digits = [
    ["零", "ゼロ", "zero"], ["一", "いち", "ichi"], ["二", "に", "ni"],
    ["三", "さん", "san"], ["四", "よん", "yon"], ["五", "ご", "go"],
    ["六", "ろく", "roku"], ["七", "なな", "nana"], ["八", "はち", "hachi"],
    ["九", "きゅう", "kyū"],
  ];
  const digitValues = Object.fromEntries(digits.map((d, i) => [d[0], String(i)]));
  digitValues["〇"] = "0";
  const largeUnits = [
    ["", "", ""], ["万", "まん", "man"], ["億", "おく", "oku"],
    ["兆", "ちょう", "chō"], ["京", "けい", "kei"],
  ];
  const unitValues = { 十: 10n, 百: 100n, 千: 1000n, 万: 10000n,
    億: 100000000n, 兆: 1000000000000n, 京: 10000000000000000n };
  const kanaTokens = Object.entries({
    さんびゃく: "三百", ろっぴゃく: "六百", はっぴゃく: "八百",
    さんぜん: "三千", はっせん: "八千", いっせん: "一千",
    いっちょう: "一兆", はっちょう: "八兆", じゅっちょう: "十兆",
    じっちょう: "十兆", いっけい: "一京", ろっけい: "六京",
    はっけい: "八京", じゅっけい: "十京", じっけい: "十京",
    ゼロ: "零", ぜろ: "零", れい: "零", いち: "一", に: "二", さん: "三",
    よん: "四", し: "四", ご: "五", ろく: "六", なな: "七", しち: "七",
    はち: "八", きゅう: "九", く: "九", じゅう: "十", ひゃく: "百",
    せん: "千", まん: "万", おく: "億", ちょう: "兆", けい: "京", てん: ".",
  }).sort((a, b) => b[0].length - a[0].length);

  function amount(n, d = 1n) {
    let a = n, b = d;
    while (b) [a, b] = [b, a % b];
    return { n: n / a, d: d / a };
  }
  function add(a, b) { return amount(a.n * b.d + b.n * a.d, a.d * b.d); }
  function multiply(a, b) { return amount(a.n * b.n, a.d * b.d); }
  function divide(a, b) {
    if (b.n <= 0n) throw new Error("The exchange rate must be greater than zero.");
    return amount(a.n * b.d, a.d * b.n);
  }
  function checkRange(value) {
    if (value.n < 0n || value.n >= LIMIT * value.d) {
      throw new Error("Enter a non-negative number smaller than 10,000京 (10²⁰).");
    }
    return value;
  }
  function round(value, places = 0) {
    const scale = 10n ** BigInt(places);
    return (value.n * scale * 2n + value.d) / (2n * value.d);
  }
  function format(value, places = 0, grouping = true) {
    const scaled = round(value, places).toString().padStart(places + 1, "0");
    let integer = places ? scaled.slice(0, -places) : scaled;
    if (grouping) integer = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return integer + (places ? "." + scaled.slice(-places) : "");
  }
  function decimalString(value) {
    // Parsed amounts have terminating decimals. Conversion ratios use format() instead.
    let integer = value.n / value.d, remainder = value.n % value.d, fraction = "";
    while (remainder && fraction.length < 12) {
      remainder *= 10n;
      fraction += String(remainder / value.d);
      remainder %= value.d;
    }
    return String(integer) + (fraction ? "." + fraction : "");
  }

  function normalize(text, currency) {
    let value = String(text).normalize("NFKC").trim();
    if (value.length > 256) throw new Error("This entry is too long.");
    const yen = /^(?:¥|JPY\s*)|(?:円|えん|エン|JPY)$/gi;
    const dollar = /^(?:\$|USD\s*)|(?:ドル|どる|USD)$/gi;
    if (currency === "USD") value = value.replace(dollar, "");
    else if (currency === "JPY") value = value.replace(yen, "");
    // Spaces are allowed around units and as groups of three digits, never silently joined.
    value = value.trim().replace(/(?<=\d)\s+(?=\d)/g, ",");
    value = value.replace(/\s+/g, "");
    value = value.replace(/[点・]/g, ".");
    value = value.replace(/[壱弐参拾萬]/g, c => ({ 壱: "一", 弐: "二", 参: "三", 拾: "十", 萬: "万" })[c]);
    value = value.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
    let result = "";
    for (let i = 0; i < value.length;) {
      if (/[ぁ-ん]/.test(value[i])) {
        const token = kanaTokens.find(([kana]) => value.startsWith(kana, i));
        if (!token) throw new Error("Use digits, Japanese number units, or a complete Japanese number reading.");
        result += token[1];
        i += token[0].length;
      } else result += value[i++];
    }
    return result;
  }
  function parseDigits(text) {
    let value = text.replace(/[零〇一二三四五六七八九]/g, c => digitValues[c]);
    if (value.includes(",")) {
      if (!/^\d{1,3}(?:,\d{3})+(?:\.\d*)?$/.test(value)) {
        throw new Error("Group digits in threes, for example 1,234,567; use a dot for decimals.");
      }
      value = value.replace(/,/g, "");
    }
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) {
      throw new Error("Enter a complete number, for example 1250, １，２５０, or 2500万.");
    }
    const [whole = "0", fraction = ""] = value.split(".");
    if (fraction.length > 12) throw new Error("Use at most 12 decimal places.");
    return amount(BigInt((whole || "0") + fraction), 10n ** BigInt(fraction.length));
  }
  function parseSmall(text) {
    if (!/[千百十]/.test(text)) return parseDigits(text);
    let total = amount(0n), start = 0, lastUnit = 10000n;
    for (let i = 0; i < text.length; i++) {
      const unit = unitValues[text[i]];
      if (!unit) continue;
      if (unit >= lastUnit) throw new Error("Use 千, 百, 十 in that order within each 万 or 億 group.");
      const coefficient = i > start ? parseDigits(text.slice(start, i)) : amount(1n);
      total = add(total, multiply(coefficient, amount(unit)));
      lastUnit = unit;
      start = i + 1;
    }
    if (start < text.length) total = add(total, parseDigits(text.slice(start)));
    return total;
  }
  function parse(text, options = {}) {
    const value = normalize(text, options.currency);
    if (!value) return null;
    if (!/^[0-9零〇一二三四五六七八九十百千万億兆京.,]+$/.test(value)) {
      throw new Error("Use digits or Japanese number units. Signs, letters, and expressions are not supported.");
    }
    let total = amount(0n), start = 0, lastUnit = LIMIT;
    for (let i = 0; i < value.length; i++) {
      const unit = unitValues[value[i]];
      if (!unit || unit < 10000n) continue;
      if (unit >= lastUnit) throw new Error("Use large units once each, in the order 京, 兆, 億, 万.");
      const coefficient = i > start ? parseSmall(value.slice(start, i)) : amount(1n);
      total = add(total, multiply(coefficient, amount(unit)));
      lastUnit = unit;
      start = i + 1;
    }
    if (start < value.length) total = add(total, parseSmall(value.slice(start)));
    return checkRange(total);
  }

  function smallReading(value, inLargeGroup = false) {
    const result = { kanji: "", hiragana: "", romaji: [] };
    function append(kanji, hiragana, romaji) {
      result.kanji += kanji; result.hiragana += hiragana; result.romaji.push(romaji);
    }
    for (const [unit, kanji, hiragana, romaji] of [
      [1000, "千", "せん", "sen"], [100, "百", "ひゃく", "hyaku"], [10, "十", "じゅう", "jū"],
    ]) {
      const count = Math.floor(value / unit);
      value %= unit;
      if (!count) continue;
      const digit = digits[count];
      let prefix = count === 1 ? "" : digit[0];
      let kana = count === 1 ? hiragana : digit[1] + hiragana;
      let latin = count === 1 ? romaji : digit[2] + romaji;
      if (unit === 100 && count === 3) [kana, latin] = ["さんびゃく", "sanbyaku"];
      if (unit === 100 && count === 6) [kana, latin] = ["ろっぴゃく", "roppyaku"];
      if (unit === 100 && count === 8) [kana, latin] = ["はっぴゃく", "happyaku"];
      if (unit === 1000 && count === 3) [kana, latin] = ["さんぜん", "sanzen"];
      if (unit === 1000 && count === 8) [kana, latin] = ["はっせん", "hassen"];
      if (unit === 1000 && count === 1 && inLargeGroup) [prefix, kana, latin] = ["一", "いっせん", "issen"];
      append(prefix + kanji, kana, latin);
    }
    if (value) append(...digits[value]);
    return { ...result, romaji: result.romaji.join(" ") };
  }
  function integerReading(value) {
    checkRange(amount(value));
    if (!value) return { kanji: "零", hiragana: "ゼロ", romaji: "zero" };
    const result = { kanji: "", hiragana: "", romaji: [] };
    for (let index = 4; index >= 0; index--) {
      const power = 10000n ** BigInt(index), count = Number(value / power);
      value %= power;
      if (!count) continue;
      const small = smallReading(count, index > 0), unit = largeUnits[index];
      let kana = small.hiragana, latin = small.romaji;
      // Sound changes at 兆 and 京 depend on the final part of the coefficient.
      if (index === 3 || index === 4) {
        const endings = index === 3
          ? [["いち", "ichi", "いっ", "it"], ["はち", "hachi", "はっ", "hat"], ["じゅう", "jū", "じゅっ", "jut"]]
          : [["いち", "ichi", "いっ", "ik"], ["ろく", "roku", "ろっ", "rok"], ["はち", "hachi", "はっ", "hak"], ["じゅう", "jū", "じゅっ", "juk"]];
        for (const [ending, roman, contracted, romanContracted] of endings) {
          if (kana.endsWith(ending)) {
            kana = kana.slice(0, -ending.length) + contracted;
            latin = latin.slice(0, -roman.length) + romanContracted;
            break;
          }
        }
      }
      result.kanji += small.kanji + unit[0];
      result.hiragana += kana + unit[1];
      result.romaji.push(latin + unit[2]);
    }
    return { ...result, romaji: result.romaji.join(" ") };
  }
  function mixed(value) {
    const plain = decimalString(value), [whole, fraction] = plain.split(".");
    if (BigInt(whole) < 10000n) return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (fraction ? "." + fraction : "");
    let integer = BigInt(whole), result = "";
    for (let index = 4; index >= 0; index--) {
      const power = 10000n ** BigInt(index), group = integer / power;
      integer %= power;
      if (group) result += group.toString() + largeUnits[index][0];
    }
    if (fraction && result && !/[0-9]$/.test(result)) result += "0";
    return (result || "0") + (fraction ? "." + fraction : "");
  }
  function reading(value, yen = false) {
    const [integer, fraction] = decimalString(value).split(".");
    const result = integerReading(BigInt(integer));
    if (fraction) {
      result.kanji += "点";
      result.hiragana += "てん";
      result.romaji += " ten";
      for (const digit of fraction) {
        const d = digits[Number(digit)];
        result.kanji += d[0]; result.hiragana += d[1]; result.romaji += " " + d[2];
      }
    }
    if (yen) {
      if (!fraction && BigInt(integer) % 10n === 4n) {
        result.hiragana = result.hiragana.slice(0, -2) + "よ";
        result.romaji = result.romaji.slice(0, -3) + "yo";
      }
      result.kanji += "円"; result.hiragana += "えん"; result.romaji += " en";
    }
    return result;
  }
  return { LIMIT, amount, add, multiply, divide, checkRange, round, format, decimalString, parse, mixed, reading };
});
