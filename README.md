# Yen & Dollars

A small, static USD/JPY converter and Japanese number reader. Open it in a browser or install it as a PWA. There is no build step, framework, or runtime dependency.

## Development

Serve this directory with a local HTTP server, for example:

```sh
python -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/`. The exchange-rate file is hosted at `https://djanes.xyz/exchangeRate.json` and currently has no cross-origin headers. Currency fetching therefore works when the app is hosted on `djanes.xyz`; other origins need CORS enabled at that endpoint or a development proxy. Number entry and Japanese readings work without a rate. The app never substitutes a made-up exchange rate.

Run the dependency-free regression suite with Node 20 or later:

```sh
npm test
npm run check
```

## Number entry

The Currency and Numbers fields accept ordinary and full-width digits. The Japanese input field accepts a price in digits, kanji, kana, or a mixture, plus an optional yen label. The keypad inserts at the cursor and supports both 0–9 and kanji digits. It does not disable keys based on the previous unit. Clear, backspace, selection replacement, pasting, and continued typing all work after large amounts.

| Input | Value |
| --- | ---: |
| `1,250` or `１，２５０` | 1,250 |
| `2500万` or `二千五百万` | 25,000,000 |
| `三千万円` | 30,000,000 yen |
| `1億2500万` | 125,000,000 |
| `一億三千二百万` | 132,000,000 |
| `1.2億` | 120,000,000 |
| `二〇二六` | 2,026 |
| `ろっぴゃく` | 600 |

Japanese number units group amounts by 10,000: 万 (10⁴), 億 (10⁸), 兆 (10¹²), and 京 (10¹⁶). Each group can contain its own 千, 百, and 十. Consecutive digit characters can also be positional notation: `二〇二六` means 2026. The parser checks the entire entry, rejects repeated or out-of-order units and malformed grouping, and never silently discards unknown characters. Negative numbers and expressions are not supported.

There is no single “proper versus common” split that a UI should force on users. Both `123` and full-width `１２３` are normal input forms. Japanese price interfaces often use Arabic digits with a field labelled 円 or 万円. Mixed notation such as `1億2500万円` is useful for large prices; writing every digit in kanji is not a requirement.

The app displays everyday notation, full kanji, kana reading, and romaji separately. Currency readings refer to the yen amount, even when converting from JPY to USD. Normal readings include sound changes such as 三百 / さんびゃく, 六百 / ろっぴゃく, 八千 / はっせん, 一千万 / いっせんまん, and 一兆 / いっちょう. Readings are pronunciation aids rather than an exhaustive guide to pitch accent or every regional variant.

Numbers and decimal amounts use exact BigInt fractions through values smaller than 10²⁰ (10,000京), with at most 12 decimal places. Yen conversions round to the nearest whole yen, USD to the nearest cent; ties round upward. Fractions in Numbers mode remain intact.

Research sources:

- [Unicode CLDR Japanese number formats](https://www.unicode.org/cldr/cldr-aux/charts/29/verify/numbers/ja.html) and [compact number patterns](https://cldr.unicode.org/translation/number-currency-formats/number-and-currency-patterns) distinguish ordinary digit grouping from 万/億/兆 notation.
- [Microsoft Japanese IME](https://support.microsoft.com/ja-jp/windows/hardware/input-devices/microsoft-japanese-ime) documents full-width and half-width input modes and conversion.
- [SUUMO's loan calculator](https://bridal.suumo.jp/edit/simulator/loan.html) is a practical example of digit entry in fields labelled 万円.
- [Japan Foundation number and price vocabulary](https://www.jpf.or.kr/irodori/sData/pdf/resources/wordlist_X.pdf) documents irregular hundred and thousand readings. [Sapporo's fourth-grade number guide](https://www.city.sapporo.jp/kyoiku/shido/documents/1_4_3_7.pdf) gives the reading 一兆 / いっちょう.

## Exchange rates and offline support

Rates are fetched from the existing USD-based file, validated, cached for 30 minutes, and rechecked every five minutes while the app is visible. Returning to the tab or reconnecting also triggers a check. Manual refresh bypasses the cache and recalculates the current result. Requests time out after ten seconds and concurrent requests are deduplicated.

A failed refresh retains the last valid rate and identifies it as saved. If no valid rate exists, conversion remains unavailable while number tools continue working. Corrupt storage, disabled storage, bad responses, and incorrect base currencies cannot introduce fabricated conversions. The fetched time and the source's timestamp are shown separately; the source timestamp is displayed as provided, including its timezone when supplied.

The manifest and service worker use relative URLs, so the app works at both `/` and `/currency-app/`. The worker precaches the complete app shell as one version and only activates a waiting release when the user chooses Reload. It does not cache exchange-rate requests or unrelated resources.

**For each deployment, change the release ID in `service-worker.js` whenever a shell file changes.** Publish `index.html`, `styles.css`, `numbers.js`, `rates.js`, `app.js`, `manifest.json`, `service-worker.js`, and both icons together. Avoid long HTTP caching for the worker. Existing installed apps may need to be reopened before showing the update notice.

## Files

- `numbers.js`: strict Japanese number parsing, exact arithmetic, formatting, and readings.
- `rates.js`: rate validation, caching, migration of the old cache, and network error handling.
- `app.js`: input, composition events, tabs, keypad, themes, accessibility, and service-worker updates.
- `tests/`: number/reading regressions and rate failure cases.

Originally inspired by [Greatdane/Convert-Numbers-to-Japanese](https://github.com/Greatdane/Convert-Numbers-to-Japanese).
