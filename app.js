/* ========================================
   Japanese Number Data with Rendaku Support
   ======================================== */
const japaneseNumbers = {
  0: { kanji: "零", hiragana: "れい", romaji: "rei" },
  1: { kanji: "一", hiragana: "いち", romaji: "ichi" },
  2: { kanji: "二", hiragana: "に", romaji: "ni" },
  3: { kanji: "三", hiragana: "さん", romaji: "san" },
  4: { kanji: "四", hiragana: "よん", romaji: "yon" },
  5: { kanji: "五", hiragana: "ご", romaji: "go" },
  6: { kanji: "六", hiragana: "ろく", romaji: "roku" },
  7: { kanji: "七", hiragana: "なな", romaji: "nana" },
  8: { kanji: "八", hiragana: "はち", romaji: "hachi" },
  9: { kanji: "九", hiragana: "きゅう", romaji: "kyū" },
};

const units = [
  { value: 10000000000000000, kanji: "京", hiragana: "けい", romaji: "kei" },
  { value: 1000000000000, kanji: "兆", hiragana: "ちょう", romaji: "chō" },
  { value: 100000000, kanji: "億", hiragana: "おく", romaji: "oku" },
  { value: 10000, kanji: "万", hiragana: "まん", romaji: "man" },
  { value: 1000, kanji: "千", hiragana: "せん", romaji: "sen" },
  { value: 100, kanji: "百", hiragana: "ひゃく", romaji: "hyaku" },
  { value: 10, kanji: "十", hiragana: "じゅう", romaji: "jū" },
];

// Special readings (rendaku) for 百 (hyaku)
const hyakuSpecial = {
  3: { hiragana: "びゃく", romaji: "byaku" }, // 300 = sanbyaku
  6: {
    hiragana: "ぴゃく",
    romaji: "ppyaku",
    digitHiragana: "ろっ",
    digitRomaji: "ro",
  }, // 600 = roppyaku
  8: {
    hiragana: "ぴゃく",
    romaji: "ppyaku",
    digitHiragana: "はっ",
    digitRomaji: "ha",
  }, // 800 = happyaku
};

// Special readings (rendaku) for 千 (sen)
const senSpecial = {
  3: { hiragana: "ぜん", romaji: "zen" }, // 3000 = sanzen
  8: {
    hiragana: "せん",
    romaji: "ssen",
    digitHiragana: "はっ",
    digitRomaji: "ha",
  }, // 8000 = hassen
};

/* ========================================
     Number to Japanese Conversion (with Rendaku)
     ======================================== */
function convertToJapanese(num) {
  if (num === 0) return japaneseNumbers[0];
  if (num < 0) return { kanji: "", hiragana: "", romaji: "" };

  let result = { kanji: "", hiragana: "", romaji: "" };

  for (const unit of units) {
    const count = Math.floor(num / unit.value);
    if (count > 0) {
      // Handle the multiplier (count) for this unit
      if (count > 1 || unit.value >= 10000) {
        // For 万 and above, always show the number
        // For 十, 百, 千, show only if > 1
        if (count > 1 || unit.value >= 10000) {
          const countResult = convertSmallNumber(count, unit);
          result.kanji += countResult.kanji;
          result.hiragana += countResult.hiragana;
          result.romaji += countResult.romaji;
        }
      }

      // Add the unit itself
      result.kanji += unit.kanji;
      result.hiragana += unit.hiragana;
      result.romaji += unit.romaji + " ";

      num %= unit.value;
    }
  }

  // Handle remaining single digits (1-9)
  if (num > 0 && num < 10) {
    const digit = japaneseNumbers[num];
    result.kanji += digit.kanji;
    result.hiragana += digit.hiragana;
    result.romaji += digit.romaji;
  }

  return {
    kanji: result.kanji.trim(),
    hiragana: result.hiragana.trim(),
    romaji: result.romaji.trim(),
  };
}

// Convert small numbers (1-9999) with rendaku support
function convertSmallNumber(num, parentUnit = null) {
  let result = { kanji: "", hiragana: "", romaji: "" };

  // Thousands
  const thousands = Math.floor(num / 1000);
  if (thousands > 0) {
    if (thousands > 1) {
      const digit = japaneseNumbers[thousands];
      // Check for special 千 readings
      if (senSpecial[thousands]) {
        const special = senSpecial[thousands];
        if (special.digitHiragana) {
          result.kanji += digit.kanji;
          result.hiragana += special.digitHiragana;
          result.romaji += special.digitRomaji;
        } else {
          result.kanji += digit.kanji;
          result.hiragana += digit.hiragana;
          result.romaji += digit.romaji + " ";
        }
        result.kanji += "千";
        result.hiragana += special.hiragana;
        result.romaji += special.romaji + " ";
      } else {
        result.kanji += digit.kanji + "千";
        result.hiragana += digit.hiragana + "せん";
        result.romaji += digit.romaji + " sen ";
      }
    } else {
      result.kanji += "千";
      result.hiragana += "せん";
      result.romaji += "sen ";
    }
    num %= 1000;
  }

  // Hundreds
  const hundreds = Math.floor(num / 100);
  if (hundreds > 0) {
    if (hundreds > 1) {
      const digit = japaneseNumbers[hundreds];
      // Check for special 百 readings
      if (hyakuSpecial[hundreds]) {
        const special = hyakuSpecial[hundreds];
        if (special.digitHiragana) {
          result.kanji += digit.kanji;
          result.hiragana += special.digitHiragana;
          result.romaji += special.digitRomaji;
        } else {
          result.kanji += digit.kanji;
          result.hiragana += digit.hiragana;
          result.romaji += digit.romaji + " ";
        }
        result.kanji += "百";
        result.hiragana += special.hiragana;
        result.romaji += special.romaji + " ";
      } else {
        result.kanji += digit.kanji + "百";
        result.hiragana += digit.hiragana + "ひゃく";
        result.romaji += digit.romaji + " hyaku ";
      }
    } else {
      result.kanji += "百";
      result.hiragana += "ひゃく";
      result.romaji += "hyaku ";
    }
    num %= 100;
  }

  // Tens
  const tens = Math.floor(num / 10);
  if (tens > 0) {
    if (tens > 1) {
      const digit = japaneseNumbers[tens];
      result.kanji += digit.kanji;
      result.hiragana += digit.hiragana;
      result.romaji += digit.romaji + " ";
    }
    result.kanji += "十";
    result.hiragana += "じゅう";
    result.romaji += "jū ";
    num %= 10;
  }

  // Ones
  if (num > 0) {
    const digit = japaneseNumbers[num];
    result.kanji += digit.kanji;
    result.hiragana += digit.hiragana;
    result.romaji += digit.romaji + " ";
  }

  return result;
}

/* ========================================
     Kanji to Number Conversion (Reverse)
     ======================================== */
const kanjiToValue = {
  零: 0,
  〇: 0,
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
  十: 10,
  百: 100,
  千: 1000,
  万: 10000,
  億: 100000000,
  兆: 1000000000000,
  京: 10000000000000000,
};

const hiraganaToValue = {
  れい: 0,
  ぜろ: 0,
  いち: 1,
  に: 2,
  さん: 3,
  よん: 4,
  し: 4,
  ご: 5,
  ろく: 6,
  なな: 7,
  しち: 7,
  はち: 8,
  きゅう: 9,
  く: 9,
  じゅう: 10,
  ひゃく: 100,
  びゃく: 100,
  ぴゃく: 100,
  せん: 1000,
  ぜん: 1000,
  まん: 10000,
  おく: 100000000,
  ちょう: 1000000000000,
  けい: 10000000000000000,
};

function parseJapaneseNumber(text) {
  // Remove spaces and normalize
  text = text.replace(/\s+/g, "").trim();

  if (!text) return null;

  // Try kanji parsing first
  if (/[一二三四五六七八九十百千万億兆京零〇]/.test(text)) {
    return parseKanjiNumber(text);
  }

  // Try hiragana parsing
  if (/[ぁ-ん]/.test(text)) {
    return parseHiraganaNumber(text);
  }

  return null;
}

function parseKanjiNumber(text) {
  let total = 0;
  let current = 0;
  let largeUnit = 0;

  // Process large units (京, 兆, 億, 万) separately
  const largeUnits = [
    { char: "京", value: 10000000000000000 },
    { char: "兆", value: 1000000000000 },
    { char: "億", value: 100000000 },
    { char: "万", value: 10000 },
  ];

  let remaining = text;

  for (const unit of largeUnits) {
    const idx = remaining.indexOf(unit.char);
    if (idx !== -1) {
      const before = remaining.substring(0, idx);
      const smallNum = before ? parseSmallKanji(before) : 1;
      total += smallNum * unit.value;
      remaining = remaining.substring(idx + 1);
    }
  }

  // Parse remaining small number
  if (remaining) {
    total += parseSmallKanji(remaining);
  }

  return total;
}

function parseSmallKanji(text) {
  let total = 0;
  let current = 0;

  for (const char of text) {
    const value = kanjiToValue[char];

    if (value === undefined) continue;

    if (value === 10 || value === 100 || value === 1000) {
      // It's a unit (十, 百, 千)
      if (current === 0) current = 1;
      total += current * value;
      current = 0;
    } else {
      // It's a digit (一-九 or 零)
      current = value;
    }
  }

  // Add any remaining digit
  total += current;

  return total;
}

function parseHiraganaNumber(text) {
  // This is a simplified parser - full hiragana parsing would need more work
  // For now, convert common hiragana patterns to values
  let total = 0;
  let buffer = "";

  const patterns = Object.keys(hiraganaToValue).sort(
    (a, b) => b.length - a.length
  );

  let i = 0;
  let current = 0;

  while (i < text.length) {
    let matched = false;

    for (const pattern of patterns) {
      if (text.substring(i).startsWith(pattern)) {
        const value = hiraganaToValue[pattern];

        if (value >= 10000) {
          // Large unit
          if (current === 0) current = 1;
          total += current * value;
          current = 0;
        } else if (value === 10 || value === 100 || value === 1000) {
          // Small unit
          if (current === 0) current = 1;
          total += current * value;
          current = 0;
        } else {
          // Digit
          current = value;
        }

        i += pattern.length;
        matched = true;
        break;
      }
    }

    if (!matched) i++;
  }

  total += current;
  return total;
}

/* ========================================
     Kanji Input Keypad Logic
     ======================================== */
class KanjiKeypad {
  constructor() {
    this.input = [];
    this.lastUnitValue = Infinity;
  }

  clear() {
    this.input = [];
    this.lastUnitValue = Infinity;
    this.updateDisplay();
    this.updateKeyStates();
  }

  backspace() {
    if (this.input.length > 0) {
      this.input.pop();
      this.recalculateLastUnit();
      this.updateDisplay();
      this.updateKeyStates();
    }
  }

  addKanji(kanji, type, value) {
    if (type === "digit") {
      this.input.push({ kanji, type, value: kanjiToValue[kanji] });
    } else {
      this.input.push({ kanji, type, value: parseInt(value) });
      this.lastUnitValue = parseInt(value);
    }
    this.updateDisplay();
    this.updateKeyStates();
  }

  recalculateLastUnit() {
    this.lastUnitValue = Infinity;
    for (let i = this.input.length - 1; i >= 0; i--) {
      if (this.input[i].type === "unit") {
        this.lastUnitValue = this.input[i].value;
        break;
      }
    }
  }

  isValidNext(type, value) {
    if (this.input.length === 0) return true;

    const lastItem = this.input[this.input.length - 1];

    if (type === "digit") {
      // Can add digit if last was a unit, or if building a coefficient
      // But typically only one digit before a unit
      if (lastItem.type === "digit") return false; // No consecutive digits
      return true;
    }

    if (type === "unit") {
      const unitValue = parseInt(value);
      // Unit must be smaller than the smallest unit used so far in current "section"
      // For simplicity: can't add larger or equal units
      if (unitValue >= this.lastUnitValue) return false;

      // Check if we're in a valid position (after digit or after smaller large unit)
      return true;
    }

    return true;
  }

  getValue() {
    const kanjiStr = this.input.map((i) => i.kanji).join("");
    return parseJapaneseNumber(kanjiStr);
  }

  getDisplayText() {
    if (this.input.length === 0) return "—";
    return this.input.map((i) => i.kanji).join("");
  }

  updateDisplay() {
    const textEl = document.getElementById("kanji-input-text");
    const numberEl = document.getElementById("kanji-input-number");

    textEl.textContent = this.getDisplayText();

    const value = this.getValue();
    if (value !== null && value > 0) {
      numberEl.textContent = "= " + formatNumberWithCommas(value);
      updateResults(value, "kanji-input");
    } else {
      numberEl.textContent = "";
      clearResults();
    }
  }

  updateKeyStates() {
    const keys = document.querySelectorAll(".kanji-key");
    keys.forEach((key) => {
      const type = key.dataset.type;
      const value = key.dataset.value;
      const isValid = this.isValidNext(type, value);
      key.disabled = !isValid;
    });
  }
}

const kanjiKeypad = new KanjiKeypad();

/* ========================================
   Exchange Rate
   ======================================== */
let exchangeRates = null;
let rateRefreshInterval = null;
const RATE_CACHE_DURATION = 30 * 60 * 1000; // 30 minutes
const RATE_CHECK_INTERVAL = 5 * 60 * 1000; // Check every 5 minutes

async function fetchExchangeRate(forceRefresh = false) {
  const storedRate = localStorage.getItem("exchangeRate");
  const storedTime = localStorage.getItem("exchangeRateTime");

  // Check if cached rate is still valid (less than 30 minutes old)
  if (
    !forceRefresh &&
    storedRate &&
    storedTime &&
    new Date().getTime() - new Date(storedTime).getTime() < RATE_CACHE_DURATION
  ) {
    return JSON.parse(storedRate);
  }

  try {
    const response = await fetch("https://djanes.xyz/exchangeRate.json");
    if (!response.ok) throw new Error("Network response was not ok");

    const data = await response.json();
    if (data && data.rates && data.rates.JPY) {
      localStorage.setItem("exchangeRate", JSON.stringify(data.rates));
      localStorage.setItem("exchangeRateTime", new Date().toISOString());
      return data.rates;
    }
    throw new Error("Invalid data format");
  } catch (error) {
    console.error("Failed to fetch exchange rate:", error);
    // If we have a cached rate, use it even if expired
    if (storedRate) {
      return JSON.parse(storedRate);
    }
    // Only use default if we have nothing
    const defaultRate = { JPY: 150 };
    return defaultRate;
  }
}

async function displayExchangeRate() {
  exchangeRates = await fetchExchangeRate();
  updateExchangeRateDisplay();
}

function updateExchangeRateDisplay() {
  const rateEl = document.getElementById("exchange-rate");
  if (exchangeRates && exchangeRates.JPY) {
    rateEl.textContent = `1 USD = ${exchangeRates.JPY.toFixed(2)} JPY`;
  }
}

// Manual refresh when user taps the exchange rate banner
async function manualRefreshRate() {
  const banner = document.getElementById("exchange-rate-banner");
  const rateEl = document.getElementById("exchange-rate");
  
  // Prevent multiple simultaneous refreshes
  if (banner.classList.contains("loading")) {
    return;
  }
  
  // Add loading state
  banner.classList.add("loading");
  rateEl.textContent = "Updating...";
  
  try {
    // Force refresh from server
    const newRates = await fetchExchangeRate(true);
    
    if (newRates && newRates.JPY) {
      exchangeRates = newRates;
      updateExchangeRateDisplay();
      showToast("Rate updated!");
    } else {
      showToast("Could not update rate");
    }
  } catch (error) {
    console.error("[Rates] Manual refresh failed:", error);
    showToast("Update failed");
    // Restore previous rate display
    updateExchangeRateDisplay();
  } finally {
    // Remove loading state
    banner.classList.remove("loading");
  }
}

// Check if rates need refreshing and update if stale
async function checkAndRefreshRates() {
  const storedTime = localStorage.getItem("exchangeRateTime");
  
  if (!storedTime) {
    await displayExchangeRate();
    return;
  }
  
  const age = new Date().getTime() - new Date(storedTime).getTime();
  
  if (age >= RATE_CACHE_DURATION) {
    console.log("[Rates] Cached rates are stale, refreshing...");
    const newRates = await fetchExchangeRate(true);
    if (newRates) {
      exchangeRates = newRates;
      updateExchangeRateDisplay();
      showToast("Exchange rates updated");
    }
  }
}

// Start periodic rate checking
function startRateRefreshInterval() {
  // Clear any existing interval
  if (rateRefreshInterval) {
    clearInterval(rateRefreshInterval);
  }
  
  // Check for stale rates every 5 minutes
  rateRefreshInterval = setInterval(checkAndRefreshRates, RATE_CHECK_INTERVAL);
  
  // Also check on visibility change (when user returns to tab)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      checkAndRefreshRates();
    }
  });
}

/* ========================================
     Utility Functions
     ======================================== */
function formatNumberWithCommas(number) {
  return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function parseFormattedNumber(str) {
  return parseFloat(str.replace(/,/g, ""));
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/* ========================================
     Theme Management
     ======================================== */
function initTheme() {
  const savedTheme = localStorage.getItem("theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = savedTheme || (prefersDark ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const newTheme = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", newTheme);
  localStorage.setItem("theme", newTheme);
}

/* ========================================
     Tab Management
     ======================================== */
function initTabs() {
  const savedTab = localStorage.getItem("activeTab") || "currency";
  switchTab(savedTab);
}

function switchTab(tabId) {
  // Update tab buttons
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
    btn.setAttribute("aria-selected", btn.dataset.tab === tabId);
  });

  // Update tab panels
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `${tabId}-panel`);
  });

  // Show/hide exchange rate banner
  const banner = document.getElementById("exchange-rate-banner");
  banner.style.display = tabId === "currency" ? "flex" : "none";

  // Save preference
  localStorage.setItem("activeTab", tabId);

  // Clear results when switching tabs
  clearResults();

  // Reset kanji keypad when switching to it
  if (tabId === "kanji-input") {
    kanjiKeypad.clear();
  }
}

/* ========================================
     Currency Direction
     ======================================== */
let currencyDirection = "usd-jpy";

function initCurrencyDirection() {
  const saved = localStorage.getItem("currencyDirection") || "usd-jpy";
  setCurrencyDirection(saved);
}

function setCurrencyDirection(direction) {
  currencyDirection = direction;

  document.querySelectorAll(".currency-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.direction === direction);
  });

  const prefix = document.getElementById("currency-prefix");
  prefix.textContent = direction === "usd-jpy" ? "$" : "¥";

  localStorage.setItem("currencyDirection", direction);

  // Reconvert if there's a value
  const input = document.getElementById("currency-amount");
  if (input.value) {
    handleCurrencyInput();
  }
}

/* ========================================
     Conversion & Results
     ======================================== */
function updateResults(number, source) {
  const resultValue = document.getElementById("result-value");
  const resultKanji = document.getElementById("result-kanji");
  const resultHiragana = document.getElementById("result-hiragana");
  const resultRomaji = document.getElementById("result-romaji");

  if (source === "currency") {
    const amount = parseFormattedNumber(number);
    if (isNaN(amount) || amount <= 0) {
      clearResults();
      return;
    }

    let convertedAmount;
    if (currencyDirection === "usd-jpy") {
      convertedAmount = Math.ceil(amount * exchangeRates.JPY);
      resultValue.textContent = "¥" + formatNumberWithCommas(convertedAmount);
    } else {
      convertedAmount = amount / exchangeRates.JPY;
      resultValue.textContent =
        "$" + formatNumberWithCommas(convertedAmount.toFixed(2));
    }

    const japanese = convertToJapanese(
      Math.floor(currencyDirection === "usd-jpy" ? convertedAmount : amount)
    );
    resultKanji.textContent = japanese.kanji || "—";
    resultHiragana.textContent = japanese.hiragana || "—";
    resultRomaji.textContent = japanese.romaji || "—";
  } else if (source === "number") {
    const num = parseFormattedNumber(number);
    if (isNaN(num) || num < 0) {
      clearResults();
      return;
    }

    resultValue.textContent = formatNumberWithCommas(Math.floor(num));

    const japanese = convertToJapanese(Math.floor(num));
    resultKanji.textContent = japanese.kanji || "—";
    resultHiragana.textContent = japanese.hiragana || "—";
    resultRomaji.textContent = japanese.romaji || "—";
  } else if (source === "kanji-input") {
    if (typeof number === "number" && number > 0) {
      resultValue.textContent = formatNumberWithCommas(number);

      // Also show USD equivalent
      if (exchangeRates) {
        const usdValue = (number / exchangeRates.JPY).toFixed(2);
        resultValue.textContent += ` (≈ $${formatNumberWithCommas(usdValue)})`;
      }

      const japanese = convertToJapanese(number);
      resultKanji.textContent = japanese.kanji || "—";
      resultHiragana.textContent = japanese.hiragana || "—";
      resultRomaji.textContent = japanese.romaji || "—";
    } else {
      clearResults();
    }
  }
}

function clearResults() {
  document.getElementById("result-value").textContent = "—";
  document.getElementById("result-kanji").textContent = "—";
  document.getElementById("result-hiragana").textContent = "—";
  document.getElementById("result-romaji").textContent = "—";
}

/* ========================================
     Input Handlers
     ======================================== */
function handleCurrencyInput() {
  const input = document.getElementById("currency-amount");
  const value = input.value.replace(/,/g, "");

  if (value && !isNaN(value)) {
    input.value = formatNumberWithCommas(value);
    updateResults(value, "currency");
  } else if (!value) {
    clearResults();
  }
}

function handleNumberInput() {
  const input = document.getElementById("number-amount");
  const value = input.value.replace(/,/g, "");

  if (value && !isNaN(value)) {
    input.value = formatNumberWithCommas(value);
    updateResults(value, "number");
  } else if (!value) {
    clearResults();
  }
}

const debouncedCurrencyInput = debounce(handleCurrencyInput, 150);
const debouncedNumberInput = debounce(handleNumberInput, 150);

/* ========================================
     Copy to Clipboard
     ======================================== */
function copyToClipboard(elementId) {
  const element = document.getElementById(elementId);
  const text = element.textContent;

  if (text && text !== "—") {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        showToast("Copied!");
      })
      .catch((err) => {
        console.error("Failed to copy:", err);
      });
  }
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2000);
}

/* ========================================
     Modal Management
     ======================================== */
function openModal() {
  document.getElementById("chart-modal").classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  document.getElementById("chart-modal").classList.remove("open");
  document.body.style.overflow = "";
}

/* ========================================
   Service Worker Update Handler
   ======================================== */
let updateAvailable = false;

function initServiceWorkerListener() {
  if ('serviceWorker' in navigator) {
    // Listen for messages from service worker
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data.type === 'SW_UPDATED' || event.data.type === 'CONTENT_UPDATED') {
        console.log('[App] Update available:', event.data);
        showUpdateNotification();
      }
    });
    
    // Also check for updates when SW is registered
    navigator.serviceWorker.ready.then((registration) => {
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // New content is available
            showUpdateNotification();
          }
        });
      });
    });
  }
}

function showUpdateNotification() {
  if (updateAvailable) return; // Don't show multiple times
  updateAvailable = true;
  
  // Create update banner if it doesn't exist
  let banner = document.getElementById('update-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'update-banner';
    banner.innerHTML = `
      <span>🔄 New version available</span>
      <button id="update-btn">Refresh</button>
      <button id="dismiss-update" aria-label="Dismiss">✕</button>
    `;
    document.body.appendChild(banner);
    
    // Add click handlers
    document.getElementById('update-btn').addEventListener('click', () => {
      window.location.reload();
    });
    
    document.getElementById('dismiss-update').addEventListener('click', () => {
      banner.classList.remove('show');
      // Reset after hiding so it can show again later
      setTimeout(() => { updateAvailable = false; }, 60000);
    });
  }
  
  // Show the banner
  requestAnimationFrame(() => {
    banner.classList.add('show');
  });
}

/* ========================================
     Event Listeners
     ======================================== */
document.addEventListener("DOMContentLoaded", async () => {
  // Initialize service worker listener
  initServiceWorkerListener();

  // Initialize theme
  initTheme();

  // Initialize tabs
  initTabs();

  // Initialize currency direction
  initCurrencyDirection();

  // Fetch exchange rate
  await displayExchangeRate();
  
  // Start periodic rate refresh
  startRateRefreshInterval();

  // Manual rate refresh on tap/click
  document
    .getElementById("exchange-rate-banner")
    .addEventListener("click", manualRefreshRate);

  // Theme toggle
  document
    .getElementById("theme-toggle")
    .addEventListener("click", toggleTheme);

  // Tab navigation
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // Currency direction toggle
  document.querySelectorAll(".currency-btn").forEach((btn) => {
    btn.addEventListener("click", () =>
      setCurrencyDirection(btn.dataset.direction)
    );
  });

  // Input handlers with real-time conversion
  document
    .getElementById("currency-amount")
    .addEventListener("input", debouncedCurrencyInput);
  document
    .getElementById("number-amount")
    .addEventListener("input", debouncedNumberInput);

  // Kanji keypad
  document.querySelectorAll(".kanji-key").forEach((key) => {
    key.addEventListener("click", () => {
      if (!key.disabled) {
        kanjiKeypad.addKanji(
          key.dataset.kanji,
          key.dataset.type,
          key.dataset.value
        );
      }
    });
  });

  document.getElementById("kanji-backspace").addEventListener("click", () => {
    kanjiKeypad.backspace();
  });

  document.getElementById("kanji-clear").addEventListener("click", () => {
    kanjiKeypad.clear();
  });

  // Copy buttons
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", () => copyToClipboard(btn.dataset.copy));
  });

  // Modal
  document.getElementById("chart-fab").addEventListener("click", openModal);
  document.getElementById("modal-close").addEventListener("click", closeModal);
  document.getElementById("chart-modal").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeModal();
  });

  // Keyboard shortcut to close modal
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  // Initialize kanji keypad state
  kanjiKeypad.updateKeyStates();
});

// Listen for system theme changes
window
  .matchMedia("(prefers-color-scheme: dark)")
  .addEventListener("change", (e) => {
    if (!localStorage.getItem("theme")) {
      document.documentElement.setAttribute(
        "data-theme",
        e.matches ? "dark" : "light"
      );
    }
  });
