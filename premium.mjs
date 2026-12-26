export const ETF_QUOTE_URL = "https://qt.gtimg.cn/q=";

export function getEtfQuoteSymbol({ market, code }) {
  if (String(market) === "0" && /^15\d{4}$/.test(code)) return `sz${code}`;
  if (String(market) === "1" && /^5\d{5}$/.test(code)) return `sh${code}`;
  return null;
}

/** 解析腾讯行情的 ETF 折溢价率，并保留报价时间。 */
export function parseEtfPremiums(body) {
  const premiums = new Map();
  for (const [, symbol, record] of body.matchAll(/^v_((?:sh|sz)\d{6})="([^"\r\n]*)";/gm)) {
    const fields = record.split("~");
    const rate = fields[77]?.trim();
    const iopv = Number(fields[78]);
    if (fields[61] !== "ETF" || !rate || !Number.isFinite(Number(rate)) || !Number.isFinite(iopv) || iopv <= 0) continue;

    const time = fields[30]?.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/);
    premiums.set(symbol, {
      rate: Number(rate),
      time: time ? `${time[1]}-${time[2]}-${time[3]} ${time[4]}:${time[5]}:${time[6]}` : "",
    });
  }
  return premiums;
}
