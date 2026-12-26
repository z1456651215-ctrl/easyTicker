const assert = require("node:assert/strict");
const test = require("node:test");

const premiumModule = import("../premium.mjs");

function quoteLine(symbol, rate, iopv = "1.5", type = "ETF") {
  const fields = Array(82).fill("");
  fields[30] = "20261225161448";
  fields[61] = type;
  fields[77] = rate;
  fields[78] = iopv;
  return `v_${symbol}="${fields.join("~")}";`;
}

test("requests mainland ETF symbols without including the futures or stock rows", async () => {
  const { getEtfQuoteSymbol } = await premiumModule;
  assert.equal(getEtfQuoteSymbol({ market: 0, code: "159509" }), "sz159509");
  assert.equal(getEtfQuoteSymbol({ market: "1", code: "513390" }), "sh513390");
  assert.equal(getEtfQuoteSymbol({ market: 103, code: "NQ00Y" }), null);
  assert.equal(getEtfQuoteSymbol({ market: 1, code: "600519" }), null);
});

test("reads signed ETF premiums and skips unavailable and non-ETF quotes", async () => {
  const { parseEtfPremiums } = await premiumModule;
  const quotes = [
    quoteLine("sz159509", "40.56"),
    quoteLine("sh513390", "-1.32"),
    quoteLine("sz159632", "0"),
    quoteLine("sh513850", ""),
    quoteLine("sz159577", "--"),
    quoteLine("sz159655", "5.00", "0"),
    quoteLine("sh513650", "9.15", "1.5", "LOF"),
    'v_sh510300="";',
  ].join("\r\n");
  const premiums = parseEtfPremiums(quotes);
  assert.deepEqual([...premiums], [
    ["sz159509", { rate: 40.56, time: "2026-12-25 16:14:48" }],
    ["sh513390", { rate: -1.32, time: "2026-12-25 16:14:48" }],
    ["sz159632", { rate: 0, time: "2026-12-25 16:14:48" }],
  ]);
});
