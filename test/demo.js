const assert = require('assert');
const {
  calculateCrc16,
  verifyCrc16,
  parseTlv,
  parseQris,
  buildDynamicQris
} = require('../src');

// 1. Susun payload statis contoh berformat TLV EMVCo
const baseWithoutCrc =
  '000201' +          // Tag 00: Payload Format Indicator
  '010211' +          // Tag 01: Point of Initiation Method (11 = static)
  '5303360' +         // Tag 53: Transaction Currency (360 = IDR)
  '5802ID' +          // Tag 58: Country Code (ID)
  '5911ARCA KOPI01' +  // Tag 59: Merchant Name (11 chars)
  '6011TULUNGAGUNG' +  // Tag 60: Merchant City (11 chars)
  '6304';             // Tag 63: CRC placeholder (len 04)

const crc = calculateCrc16(baseWithoutCrc);
const staticQris = `${baseWithoutCrc}${crc}`;

assert.strictEqual(crc.length, 4, 'CRC harus 4 karakter hex');
assert.strictEqual(verifyCrc16(staticQris), true, 'CRC payload statis harus valid');

// 2. Uji deteksi manipulasi data (CRC harus gagal)
const tamperedQris = staticQris.replace('ARCA KOPI01', 'ARCA KOPI02');
assert.strictEqual(verifyCrc16(tamperedQris), false, 'Payload yang diubah harus gagal verifikasi CRC');

// 3. Uji parser QRIS
const parsed = parseQris(staticQris);
assert.strictEqual(parsed.type, 'static');
assert.strictEqual(parsed.merchantName, 'ARCA KOPI01');
assert.strictEqual(parsed.merchantCity, 'TULUNGAGUNG');
assert.strictEqual(parsed.currencyCode, '360');
assert.ok(Array.isArray(parsed.tlv) && parsed.tlv.length > 0);

// 4. Uji builder QRIS dinamis dengan nominal
const dynamicQris = buildDynamicQris(staticQris, {
  amount: 35000,
  pointOfInitiation: '12'
});

assert.strictEqual(verifyCrc16(dynamicQris), true, 'CRC QRIS dinamis harus valid');

const parsedDynamic = parseQris(dynamicQris);
assert.strictEqual(parsedDynamic.type, 'dynamic');
assert.strictEqual(parsedDynamic.pointOfInitiationMethod, '12');
assert.strictEqual(parsedDynamic.transactionAmount, '35000');

console.log('Semua assertion qris-payload-kit lulus!');
console.log('Static QRIS :', staticQris);
console.log('Dynamic QRIS:', dynamicQris);