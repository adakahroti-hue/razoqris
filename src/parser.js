const { verifyCrc16 } = require('./crc16');

/**
 * Parses TLV (Tag-Length-Value) EMVCo string into an ordered array of segments.
 * @param {string} raw
 * @returns {Array<{ tag: string, length: number, value: string }>}
 */
function parseTlv(raw) {
  const str = String(raw || '').trim();
  const items = [];
  let cursor = 0;

  while (cursor + 4 <= str.length) {
    const tag = str.slice(cursor, cursor + 2);
    const len = Number(str.slice(cursor + 2, cursor + 4));
    const valueStart = cursor + 4;
    const valueEnd = valueStart + len;

    if (!Number.isInteger(len) || len < 0 || valueEnd > str.length) {
      throw new Error(`Invalid TLV length at tag "${tag}" (index ${cursor}).`);
    }

    const value = str.slice(valueStart, valueEnd);
    items.push({ tag, length: len, value });
    cursor = valueEnd;
  }

  // Perbaikan (2026-12-20): sisa karakter di ekor dulu diabaikan diam-diam.
  // Payload TLV yang benar harus terbaca habis, jadi sisa = error.
  if (cursor !== str.length) {
    throw new Error(`Invalid TLV: ${str.length - cursor} karakter tersisa di posisi ${cursor} (tag "${str.slice(cursor, cursor + 2)}").`);
  }

  return items;
}

/**
 * Parses a QRIS payload string into structured fields and raw tag map.
 * @param {string} payload
 */
function parseQris(payload) {
  const normalized = String(payload || '').trim();
  const tlv = parseTlv(normalized);
  const tags = {};

  for (const item of tlv) {
    tags[item.tag] = item.value;
  }

  const pointOfInitiation = tags['01'] || null;
  const isDynamic = pointOfInitiation === '12';

  return {
    raw: normalized,
    isValidCrc: verifyCrc16(normalized),
    payloadFormatIndicator: tags['00'] || null,
    pointOfInitiationMethod: pointOfInitiation,
    type: isDynamic ? 'dynamic' : 'static',
    merchantName: tags['59'] || null,
    merchantCity: tags['60'] || null,
    postalCode: tags['61'] || null,
    transactionAmount: tags['54'] || null,
    currencyCode: tags['53'] || null,
    crc: tags['63'] || null,
    tags,
    tlv
  };
}

module.exports = {
  parseTlv,
  parseQris
};