# RazoQRIS

> 🇮🇩 **Bahasa Indonesia:** Read the step-by-step learning guide in **[README.id.md](./README.id.md)**.

A lightweight, zero-dependency Node.js utility to parse EMVCo QRIS TLV payloads, validate and calculate **CRC16-CCITT** (`6304`) checksums, and build dynamic QRIS payloads with a specified transaction amount.

---

## Key Features

- **Zero Dependencies:** Uses pure Node.js built-in capabilities (`String`, `Number`, `Map`) with no external runtime dependencies.
- **EMVCo TLV Parser (`parseTlv` & `parseQris`):** Splits Tag-Length-Value strings into ordered segments and extracts key fields such as initiation method (`01`), currency (`53`), transaction amount (`54`), merchant name (`59`), merchant city (`60`), and CRC (`63`).
- **CRC16-CCITT Checksum (`calculateCrc16` & `verifyCrc16`):** Computes CRC16-CCITT (`0x1021`, initial value `0xFFFF`) and verifies payload integrity.
- **Dynamic QRIS Builder (`buildDynamicQris`):** Updates point of initiation (`01` -> `12`), injects transaction amount (`54`), removes stale CRC data, and appends a freshly calculated `6304<CRC>` suffix.
- **Runnable Demo Test (`npm test`):** Includes `test/demo.js` using Node's built-in `assert` module.

---

## Project Structure

```text
razoqris/
├── .gitignore
├── package.json
├── README.md
├── README.id.md
├── src/
│   ├── crc16.js      # CRC16-CCITT calculation & verification
│   ├── parser.js     # TLV & EMVCo QRIS string parser
│   ├── builder.js    # Dynamic QRIS payload builder
│   └── index.js      # Public exports
└── test/
    └── demo.js       # Sample test & verification script
```

---

## Quick Start

```bash
git clone https://github.com/adakahroti-hue/razoqris.git
cd razoqris
npm test
```

### Usage Example

```javascript
const {
  calculateCrc16,
  verifyCrc16,
  parseQris,
  buildDynamicQris
} = require('./src');

const prefix = '00020101021153033605802ID5909WARUNG KOPI6011TULUNGAGUNG6304';
const staticQris = `${prefix}${calculateCrc16(prefix)}`;

console.log('Valid CRC:', verifyCrc16(staticQris)); // true
console.log('Parsed type:', parseQris(staticQris).type); // 'static'

const dynamicQris = buildDynamicQris(staticQris, {
  amount: 20000,
  pointOfInitiation: '12'
});

console.log('Dynamic QRIS:', dynamicQris);
console.log('Dynamic CRC valid:', verifyCrc16(dynamicQris)); // true
```

---

## Notes

- Always test generated dynamic QRIS strings with real payment/acquiring flows in your target environment before production use.
- Existing merchant/acquirer/additional data tags are preserved during parsing and dynamic payload generation.

---

## License

MIT — Created by **Aldy Razor ([razoqris](https://github.com/adakahroti-hue/razoqris))**, based on the original work by **Chevy Tafsir Alamsyach ([PoietesDev](https://github.com/PoietesDev))**.