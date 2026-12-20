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
assert.strictEqual(parsedDynamic.transactionAmount, '35000', 'Nominal hasil build harus terbaca');

// ===== Regresi perbaikan 2026-12-20 =====

// 5. Nominal format Indonesia "20.000" harus dibaca 20000 (dulu diam-diam jadi 20)
const nominalIndo = parseQris(buildDynamicQris(staticQris, { amount: '20.000' })).transactionAmount;
assert.strictEqual(nominalIndo, '20000', 'Nominal "20.000" harus menjadi 20000');

// 6. Nominal pecahan harus ditolak, bukan diterima diam-diam
assert.throws(() => buildDynamicQris(staticQris, { amount: 12.5 }), /bilangan bulat/, 'Nominal pecahan (angka) harus ditolak');
assert.throws(() => buildDynamicQris(staticQris, { amount: '12.5' }), /tidak valid/, 'Nominal pecahan (string) harus ditolak');
assert.throws(() => buildDynamicQris(staticQris, { amount: 0 }), /positive number/, 'Nominal nol harus ditolak');

// 7. Urutan tag: nominal (54) harus setelah mata uang (53) dan sebelum kota (58/59/60)
const tagsUrut = parseTlv(buildDynamicQris(staticQris, { amount: 25000 })).map((i) => i.tag);
assert.ok(tagsUrut.indexOf('54') > tagsUrut.indexOf('53'), 'Tag 54 wajib setelah tag 53');
assert.ok(tagsUrut.indexOf('54') < tagsUrut.indexOf('60'), 'Tag 54 wajib sebelum tag 60');

// 8. Payload tanpa tag 01 tetap menghasilkan penanda dinamis (dulu 01 hilang diam-diam)
const tanpa01Base = '00020153033606011TULUNGAGUNG6304';
const tanpa01Payload = `${tanpa01Base}${calculateCrc16(tanpa01Base)}`;
const hasilTanpa01 = buildDynamicQris(tanpa01Payload, { amount: 5000 });
assert.ok(hasilTanpa01.includes('010212'), 'Tag 01=12 wajib ditambahkan ke payload tanpa tag 01');
assert.strictEqual(parseQris(hasilTanpa01).type, 'dynamic', 'Payload tanpa tag 01 harus terbaca dynamic');
assert.strictEqual(verifyCrc16(hasilTanpa01), true, 'CRC payload tanpa tag 01 harus valid');

// 9. Payload yang CRC-nya kebetulan "6304" tetap lolos verifikasi (dulu false negative)
//    Catatan: CRC dihitung atas isi sampai "6304", jadi suffix harus di SEBELUM tag 6304.
let payloadCrc6304 = null;
const prefixTanpaCrc = baseWithoutCrc.slice(0, -4);
for (let i = 0; i < 500000 && !payloadCrc6304; i += 1) {
  const body = `${prefixTanpaCrc}${i.toString(36)}6304`;
  if (calculateCrc16(body) === '6304') payloadCrc6304 = `${body}6304`;
}
assert.ok(payloadCrc6304, 'Harus ketemu payload dengan nilai CRC 6304');
assert.strictEqual(verifyCrc16(payloadCrc6304), true, 'Payload valid dengan CRC 6304 tidak boleh ditolak');

// 10. Sisa karakter di ekor payload harus error, bukan diabaikan diam-diam
assert.throws(() => parseTlv('000201010211XYZ'), /tersisa/, 'Sisa karakter TLV harus memicu error');

console.log('Semua assertion qris-payload-kit lulus!');
console.log('Static QRIS :', staticQris);
console.log('Dynamic QRIS:', dynamicQris);