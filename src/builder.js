const { calculateCrc16 } = require('./crc16');
const { parseTlv } = require('./parser');

// Panjang maksimum nilai pada format TLV EMVCo (kolom Length hanya 2 digit → maks 99)
const MAX_VALUE_LENGTH = 99;

function formatTlvItem(tag, value) {
  const strVal = String(value);
  if (strVal.length > MAX_VALUE_LENGTH) {
    throw new Error(`Nilai untuk tag "${tag}" terlalu panjang (${strVal.length} karakter, maksimal ${MAX_VALUE_LENGTH}).`);
  }
  const len = String(strVal.length).padStart(2, '0');
  return `${tag}${len}${strVal}`;
}

/**
 * Normalisasi nominal menjadi string bilangan bulat positif.
 * Menerima: 20000, "20000", "20.000" / "20,000" (pemisah ribuan gaya Indonesia).
 * Menolak pecahan (12.5 / "12.5") supaya nominal tak pernah salah diam-diam.
 * @param {number|string} amount
 * @returns {string}
 */
function formatAmount(amount) {
  if (typeof amount === 'number') {
    if (!Number.isInteger(amount)) {
      throw new Error(`Nominal harus bilangan bulat (ditemukan ${amount}). Contoh: 20000`);
    }
    if (amount <= 0) throw new Error('Amount must be a positive number.');
    return String(amount);
  }

  if (typeof amount === 'string') {
    const raw = amount.trim();
    // Pemisah ribuan gaya Indonesia: "20.000" / "20,000" → 20000
    if (/^\d{1,3}([.,]\d{3})+$/.test(raw)) return raw.replace(/[.,]/g, '');
    if (/^\d+$/.test(raw)) {
      if (Number(raw) <= 0) throw new Error('Amount must be a positive number.');
      return raw.replace(/^0+(?=\d)/, ''); // buang nol di depan: "007000" → "7000"
    }
    throw new Error(`Nominal tidak valid: "${amount}". Pakai bilangan bulat, contoh: 20000 atau "20.000".`);
  }

  throw new Error('Amount must be a positive number.');
}

/**
 * Builds a dynamic QRIS string from an existing static/dynamic QRIS payload.
 * Perbaikan (2026-12-20):
 *  - tag 54 (nominal) disisipkan tepat SETELAH tag 53 sesuai urutan baku EMVCo,
 *    bukan ditumpuk di ekor payload;
 *  - tag 01 ditambahkan bila payload asli tidak memilikinya (dulu hilang diam-diam);
 *  - nominal dinormalisasi & divalidasi (dulu "20.000" diam-diam jadi 20);
 *  - tag duplikat disatukan, nilainya memakai yang terakhir.
 * @param {string} basePayload
 * @param {{ amount: number|string, pointOfInitiation?: '12'|'01' }} options
 * @returns {string}
 */
function buildDynamicQris(basePayload, options = {}) {
  const { amount, pointOfInitiation = '12' } = options;
  if (pointOfInitiation !== '12' && pointOfInitiation !== '01') {
    throw new Error(`pointOfInitiation harus "12" (dinamis) atau "01" (statis), ditemukan "${pointOfInitiation}".`);
  }
  const amountStr = formatAmount(amount);

  // Buang CRC lama dan nominal lama; tag duplikat disatukan (nilai terakhir menang)
  const items = parseTlv(basePayload).filter((item) => item.tag !== '63' && item.tag !== '54');
  const map = new Map();
  for (const item of items) map.set(item.tag, item.value);

  map.set('01', pointOfInitiation);
  map.set('54', amountStr);

  // Susun urutan tag: pakai urutan kemunculan dari payload asli, tanpa duplikat
  const orderedTags = [];
  const seen = new Set();
  for (const item of items) {
    if (seen.has(item.tag)) continue;
    seen.add(item.tag);
    orderedTags.push(item.tag);
  }

  // Tag 01 wajib ada — kalau payload asli tidak memilikinya, sisipkan setelah 00
  // (atau di depan kalau 00 pun tidak ada)
  if (!seen.has('01')) {
    const idx = orderedTags.indexOf('00');
    orderedTags.splice(idx + 1, 0, '01');
    seen.add('01');
  }

  // Nominal (54) harus berada tepat setelah mata uang (53) menurut urutan EMVCo;
  // kalau 53 tidak ada, jatuhkan setelah 01.
  const anchor = orderedTags.indexOf('53') !== -1 ? orderedTags.indexOf('53') : orderedTags.indexOf('01');
  orderedTags.splice(anchor + 1, 0, '54');

  const bodyWithoutCrc = `${orderedTags.map((tag) => formatTlvItem(tag, map.get(tag))).join('')}6304`;
  const crc = calculateCrc16(bodyWithoutCrc);

  return `${bodyWithoutCrc}${crc}`;
}

module.exports = {
  formatTlvItem,
  buildDynamicQris
};
