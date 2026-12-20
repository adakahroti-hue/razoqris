/**
 * Calculates CRC16-CCITT (0x1021, initial value 0xFFFF) uppercase 4-char hex.
 * @param {string} input
 * @returns {string}
 */
function calculateCrc16(input) {
  let crc = 0xffff;
  const data = String(input);

  for (let i = 0; i < data.length; i += 1) {
    crc ^= data.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Validates EMVCo QRIS payload ending with tag "6304" + 4 hex characters.
 *
 * Perbaikan (2026-12-20): dulu memakai lastIndexOf('6304') — kalau nilai CRC
 * kebetulan "6304", posisi tag jadi salah dan payload VALID ditolak (false negative).
 * Sekarang field CRC selalu dibaca dari 8 karakter terakhir, tanpa pencarian.
 * @param {string} payload
 * @returns {boolean}
 */
function verifyCrc16(payload) {
  const str = String(payload || '').trim();
  if (str.length < 8) return false;

  // 8 karakter terakhir = tag "63" + length "04" + 4 karakter CRC
  if (str.slice(-8, -4) !== '6304') return false;

  const providedCrc = str.slice(-4).toUpperCase();
  const expectedCrc = calculateCrc16(str.slice(0, -4));

  return providedCrc === expectedCrc;
}

module.exports = {
  calculateCrc16,
  verifyCrc16
};