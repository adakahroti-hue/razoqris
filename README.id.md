# RazoQRIS (Panduan Belajar Bahasa Indonesia)

> 🇬🇧 **English Version:** Read the English documentation in **[README.md](./README.md)**.

Repositori ini adalah *library* kecil berbasis **Node.js** (tanpa dependensi eksternal) untuk memahami dan mempraktikkan cara kerja data di balik **QRIS** berstandar **EMVCo**—mulai dari membaca struktur **TLV**, menghitung & mengecek **CRC16**, hingga mengubah QRIS statis menjadi **QRIS dinamis** dengan nominal tertentu.

Cocok buat kamu yang ingin belajar bagaimana *barcode* QRIS sebenarnya tersusun sebagai teks berpola, bukan sekadar gambar.

---

## Konsep Dasar yang Akan Kamu Pelajari

### 1. Format TLV (`Tag - Length - Value`)
Di dalam standar EMVCo QRIS, seluruh data disusun berurutan dengan pola:
* **2 karakter pertama (`Tag`):** Kode identitas data, misalnya:
  * `00` = *Payload Format Indicator*
  * `01` = *Point of Initiation Method* (`11` = statis, `12` = dinamis)
  * `53` = *Transaction Currency* (`360` = IDR / Rupiah)
  * `54` = *Transaction Amount* (nominal transaksi)
  * `59` = *Merchant Name* (nama merchant)
  * `60` = *Merchant City* (kota merchant)
  * `63` = *CRC* (*Cyclic Redundancy Check*)
* **2 karakter berikutnya (`Length`):** Panjang karakter dari `Value` (selalu 2 digit, misal `09` berarti 9 karakter).
* **N karakter berikutnya (`Value`):** Isi data sesuai panjang pada `Length`.

Contoh potongan: `5909WARUNG KOPI`
* Tag: `59` (Merchant Name)
* Length: `09` (9 karakter)
* Value: `WARUNG KOPI` (hitung huruf & spasi: `W-A-R-U-N-G- -K-O-P-I` -> `WARUNG KOPI` sebenarnya 11 karakter, makanya di kode penting menjaga `Length` selalu sinkron dengan panjang `Value`!).

### 2. Kenapa Ada `CRC16` (`6304...`) di Bagian Paling Akhir?
Bagian `6304` diikuti **4 karakter heksadesimal** di ujung string QRIS adalah **checksum CRC16-CCITT** (`poly: 0x1021`, `init: 0xFFFF`).
* Fungsinya untuk mendeteksi apakah teks QRIS rusak, terpotong, atau berubah (misalnya ada karakter yang salah ketik atau nominal diubah tanpa menghitung ulang CRC).
* Jika 1 karakter saja berubah sementara nilai CRC di belakang tidak dihitung ulang, `verifyCrc16()` akan mengembalikan `false`.

### 3. Perbedaan QRIS Statis vs QRIS Dinamis
* **QRIS Statis (`01` = `11`):** Biasanya tidak menyertakan tag nominal (`54`), sehingga pembeli mengetik nominal sendiri di aplikasi pembayaran.
* **QRIS Dinamis (`01` = `12`):** Menyertakan tag nominal (`54`, misalnya `540525000` untuk nominal `25000`) dan mengubah penanda inisiasi menjadi `12`, lalu **menghitung ulang CRC (`6304`)** dari awal sampai `6304`.

---

## Struktur File di Repositori Ini

```text
razoqris/
├── .gitignore
├── package.json
├── README.md
├── README.id.md
├── src/
│   ├── crc16.js      # Rumus hitung CRC16-CCITT & fungsi validasi CRC
│   ├── parser.js     # Memecah string TLV menjadi array & objek field utama
│   ├── builder.js    # Menyisipkan nominal (tag 54), ubah tag 01, & hitung ulang CRC
│   └── index.js      # Titik ekspor utama agar mudah di-require
└── test/
    └── demo.js       # Skrip latihan & pengujian otomatis dengan Node assert
```

---

## Cara Menjalankan & Latihan Langsung

1. **Clone proyek dan masuk ke foldernya:**
   ```bash
   git clone https://github.com/adakahroti-hue/razoqris.git
   cd razoqris
   ```

2. **Jalankan skrip uji coba (`test/demo.js`):**
   ```bash
   npm test
   ```
   Skrip tersebut akan menguji:
   * Perhitungan dan validasi CRC16
   * Deteksi saat payload diubah/dirusak (`tamperedQris` -> gagal validasi CRC)
   * Parsing field QRIS
   * Pembuatan payload dinamis dengan nominal tertentu

3. **Coba Eksperimen Sendiri:**
   Buka `test/demo.js` atau buat file latihan kecil sendiri, lalu coba:
   * Ubah nilai `amount` di `buildDynamicQris` (misalnya dari `35000` menjadi `125000`), lalu cek `parseQris(dynamicQris).transactionAmount`.
   * Coba ubah 1 huruf pada `merchantName` secara manual setelah string terbentuk tanpa memanggil `buildDynamicQris`, lalu lihat bagaimana `verifyCrc16` menolaknya.

---

## Catatan Penting

* Materi di repositori ini fokus pada **struktur format data dan logika teknis** (TLV, CRC16, dan pembentukan payload).
* Untuk implementasi pembayaran sungguhan di aplikasi kasir, toko, atau sistem keuangan, selalu uji coba alurnya bersama penyedia layanan / *acquirer* yang digunakan.

---

## Lisensi

MIT — Dibuat oleh **Aldy Razor ([razoqris](https://github.com/adakahroti-hue/razoqris))**, berdasarkan karya asli **Chevy Tafsir Alamsyach ([PoietesDev](https://github.com/PoietesDev))**.