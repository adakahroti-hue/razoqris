const { calculateCrc16 } = require('./crc16');
const { parseTlv } = require('./parser');

function formatTlvItem(tag, value) {
  const strVal = String(value);
  const len = String(strVal.length).padStart(2, '0');
  return `${tag}${len}${strVal}`;
}

function formatAmount(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error('Amount must be a positive number.');
  }
  return Number.isInteger(num) ? String(num) : String(num);
}

/**
 * Builds a dynamic QRIS string from an existing static/dynamic QRIS payload.
 * @param {string} basePayload
 * @param {{ amount: number|string, pointOfInitiation?: '12'|'01' }} options
 * @returns {string}
 */
function buildDynamicQris(basePayload, options = {}) {
  const { amount, pointOfInitiation = '12' } = options;
  const amountStr = formatAmount(amount);

  const items = parseTlv(basePayload).filter((item) => item.tag !== '63');
  const map = new Map();

  for (const item of items) {
    map.set(item.tag, item.value);
  }

  map.set('01', pointOfInitiation);
  map.set('54', amountStr);

  // Rebuild in deterministic order: existing tags (except 54 & 63), then 54, then 6304 + CRC
  const ordered = [];
  for (const item of items) {
    if (item.tag === '54') continue;
    ordered.push(formatTlvItem(item.tag, map.get(item.tag)));
  }
  ordered.push(formatTlvItem('54', amountStr));

  const bodyWithoutCrc = `${ordered.join('')}6304`;
  const crc = calculateCrc16(bodyWithoutCrc);

  return `${bodyWithoutCrc}${crc}`;
}

module.exports = {
  formatTlvItem,
  buildDynamicQris
};