// Runs inside GitHub Actions (Node 20+). Writes data/prices.json.
import { writeFileSync, mkdirSync } from "node:fs";

const HEADERS = { "User-Agent": "Mozilla/5.0 (fc-coin-calc)" };

const SOURCES = {
  dollar: "https://www.tgju.org/profile/price_dollar_rl",
  coins: "https://www.mydgn.com/fa/auctions",
};

// تبدیل ارقام فارسی/عربی به انگلیسی
function normalizeDigits(s) {
  return s
    .replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}

async function getHtml(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

function parseNumber(raw) {
  return Number(normalizeDigits(raw).replace(/[,٬\s]/g, ""));
}

// ---- دلار (tgju) ----
// tgju قیمت لحظه‌ای را داخل data-col="info_price" می‌گذارد.
// اگر ساختار صفحه تغییر کرد، این الگو را به‌روز کنید.
function parseDollar(html) {
  const m = html.match(/data-col="info_price"[^>]*>\s*([\d,٬۰-۹٠-٩]+)/);
  if (!m) throw new Error("قیمت دلار در صفحه tgju پیدا نشد");
  return parseNumber(m[1]);
}

// ---- قیمت کوین (mydgn) ----
// TODO: الگوی زیر باید با ساختار واقعی صفحه mydgn تنظیم شود.
// قبل از اجرا صفحه را باز کنید، عدد قیمت ۱۰۰٬۰۰۰ کوین را پیدا کنید
// و کلمه/برچسب اطراف آن را جایگزین کنید.
function parseCoinPrice(html) {
  const m = html.match(/۱۰۰٬۰۰۰[\s\S]{0,200}?([\d,٬۰-۹٠-٩.]+)/);
  if (!m) throw new Error("قیمت کوین در صفحه mydgn پیدا نشد");
  return parseNumber(m[1]);
}

const [usdRial, coinPriceRaw] = await Promise.all([
  getHtml(SOURCES.dollar).then(parseDollar),
  getHtml(SOURCES.coins).then(parseCoinPrice),
]);

const data = {
  updatedAt: new Date().toISOString(),
  usdRial,
  // قیمت ۱۰۰٬۰۰۰ کوین بر حسب دلار (اگر mydgn به ریال است، واحد را اصلاح کنید)
  coinPricePer100kUSD: coinPriceRaw,
  sources: SOURCES,
};

mkdirSync("data", { recursive: true });
writeFileSync("data/prices.json", JSON.stringify(data, null, 2) + "\n");
console.log("prices.json updated:", data);
