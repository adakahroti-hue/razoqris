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
 * @param {string} payload
 * @returns {boolean}
 */
function verifyCrc16(payload) {
  const str = String(payload || '').trim();
  if (str.length < 8) return false;

  const crcTagIndex = str.lastIndexOf('6304');
  if (crcTagIndex === -1 || crcTagIndex + 8 !== str.length) {
    return false;
  }

  const withoutCrcValue = str.slice(0, crcTagIndex + 4);
  const providedCrc = str.slice(crcTagIndex + 4).toUpperCase();
  const expectedCrc = calculateCrc16(withoutCrcValue);

  return providedCrc === expectedCrc;
}

module.exports = {
  calculateCrc16,
  verifyCrc16
};