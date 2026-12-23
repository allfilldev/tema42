# PRD Tuang: aplikasi kasir juice bar

23 Desember 2026 · Alan

Dokumen ini untuk developer (manusia atau Claude Code) yang membangun Tuang. Isinya apa yang dibangun, arsitektur Next.js, cara membaca canvas dan storyboard, model data, aturan hitung, perilaku tiap layar, dan kriteria selesai.

**Pembagian sumber:** tampilan ada di canvas, cerita alur ada di storyboard, perilaku dan aturan teknis ada di dokumen ini.

## 1. Ringkasan

**Tuang** adalah tema aplikasi All Fill Dev berupa kasir (POS) web untuk juice bar, dari sisi kasir dan peracik. Usaha contohnya **Tuang Juice Bar** (fiktif).

- **Gagasan utama:** satu gelas = satu baris = satu stiker. Yang ditulis hanya yang beda dari biasanya.
- **Alur:** bayar di depan, dapat nomor, diracik, dipanggil, diambil. Tidak ada meja dan tidak ada open bill.
- **Perangkat utama:** tablet landscape (desain 1280 × 800).
- **Perangkat kedua:** HP portrait (desain 390 × 844, minimal 320 × 568).
- **Layar pembeli:** `/antrian` di monitor kedua (desain 1920 × 1080), dari laptop atau PC yang sama.
- **Tanpa backend:** tidak ada server API, database, atau akun. Data disimpan di browser (IndexedDB) dengan cadangan file JSON.
- **Pembayaran:** tunai, QRIS statis yang dikonfirmasi kasir, campur, dan lewat aplikasi ojol. Tidak ada integrasi otomatis.
- **Cetak:** lewat dialog cetak browser. Stiker 40 × 30 mm adalah cetakan utama, struk 58 mm hanya bila diminta.
- **Pengecualian dari tema showcase lain:** tidak ada footer, tidak ada checkout WhatsApp, tidak ada tombol WA melayang. ShowcaseCTA hanya di Login dan Info.

### 1.1 Sumber yang harus dibaca

| Urutan | Sumber     | Isi                                                                | Lokasi                                                            |
| ------ | ---------- | ------------------------------------------------------------------ | ----------------------------------------------------------------- |
| 1      | PRD ini    | Arsitektur, data, aturan, kriteria selesai                         | `juice-bar/PRD-Tuang.md` di project Menyala                       |
| 2      | Storyboard | Adegan S1 sampai S18, aturan pencatatan, batas teknis, arah visual | `juice-bar/Storyboard-Juice-Bar.md` di project Menyala            |
| 3      | Canvas     | 64 layar: 32 tablet dan layar pembeli, 32 HP                       | https://claude.ai/artifact/YN8ucLRqZdaYVyzHDBX5gJ, page **Tuang** |
| 4      | Aset       | 26 foto menu, 20 foto bahan, logo                                  | `tuang-paket.zip`, folder `aset/`                                 |

`tuang-paket.zip` juga berisi salinan PRD, storyboard, dan semua file canvas page Tuang. Pakai zip ini bila sesi build tidak bisa membuka project Menyala atau canvas. **Canvas saat ini privat:** hanya akun Alan yang bisa membukanya.

### 1.2 Kalau sumbernya bertentangan

1. PRD ini.
2. Canvas page **Tuang**, untuk tata letak, ukuran, warna, dan teks layar.
3. Storyboard, untuk perilaku yang tidak ditulis di sini.
4. Canvas page **Arsip** (Versi 1 dan Versi 2, nama usaha "Peras"): **jangan dibaca dan jangan dibangun**.

`juice-bar/Prompt-Design-Juice-Bar-POS.md` adalah brief lama yang sudah digantikan. Jangan dipakai.

## 2. Cara membaca canvas

### 2.1 Mengambil file

**Lewat tool artifact Claude** (akun Alan):

1. `list_files` dengan slug `fdfeca5f-e619-4075-afc6-7ab8bb6802c7`.
2. `read_file` untuk `project/canvas.json`.
3. `read_file` untuk layar yang sedang dikerjakan, misalnya `project/Tuang-Pesanan.dc.html`.

PRD ini ditulis dari canvas versi `1797997547-38c9`. Bila versinya sudah lebih baru, baca ulang layar yang dikerjakan. Bila isinya bertentangan dengan PRD, tanya Alan.

**Lewat zip:** buka `tuang-paket.zip`, folder `canvas/`. Isinya sama dengan versi di atas.

**Mencoba alurnya:** buka link canvas, pilih page Tuang, lalu tekan **Play** di sebuah artboard. PIN contoh 1234.

### 2.2 Isi `canvas.json`

- `boards`: satu entri per layar. Kuncinya nama file, isinya posisi, ukuran, `title`, dan `page`. **Pakai hanya yang `page` nya `tuang`.**
- `notes`: judul tiap baris dan catatan tempel.
- File berawalan `T-`, `H-`, `V2-`, dan `Main.dc.html` adalah arsip.

### 2.3 Anatomi file `.dc.html`

```html
<x-dc>
  <helmet> font, CSS dasar, keyframes masuk dan panggil </helmet>
  <div style="width:1280px;height:800px;...">       ← satu layar, style inline = spesifikasi visual
    {{tot}}                                          ← nilai dari renderVals()
    <sc-for list="{{lines}}" as="l"> ... </sc-for>   ← perulangan
    <sc-if value="{{dStamp}}"> ... </sc-if>          ← percabangan, biasanya dialog atau sheet
    <a href="Tuang-Bayar-Tunai.dc.html">             ← pindah layar, lihat peta 2.4
    <img src="/_blob/<id>">                          ← aset canvas, lihat bagian 11
  </div>
</x-dc>
<script type="text/x-dc" data-dc-script>
const MENU=[...]; const FOTO={...}; const INIT={...};
class Component extends DCLogic { renderVals(){ ... } }
</script>
```

Aturan membaca:

- **Style inline adalah spesifikasi.** Terjemahkan ke Tailwind dan token bagian 9. Jangan menyalin hex mentah ke komponen.
- **Banyak layar memakai kode yang sama.** `Tuang-Pesanan`, `-Racik`, `-Ojol`, `-Stamp`, `-Bahan-Habis`, `-Mangga-Habis`, dan `-Pesanan-Kosong` hanya beda isi `INIT` dan ukuran foto. Begitu juga layar HP. Cukup baca satu file utuh, lalu lihat `const INIT` di file lain untuk tahu keadaan yang ditampilkan.
- **Data contoh ada di `<script>`.** Pindahkan ke `src/content/`, bukan ke komponen.
- **Handler hanya simulasi.** Logika yang benar ada di bagian 5 dan 6.
- **`hint-placeholder-val` dan `hint-placeholder-count`** hanya untuk editor canvas. Abaikan.
- **Scrollbar yang terlihat di canvas** tidak perlu ditiru. Daftar geser di HP memakai scroll tanpa scrollbar.
- **Tiga layar HP digambar sebagai halaman penuh** (Laporan 1396, Info 1500, Tutup shift 1312). Di aplikasi, halaman itu digulir dengan kepala tetap di atas.

### 2.4 Peta canvas ke rute

Semua nama di bawah berakhiran `.dc.html`. Tablet dan HP adalah file terpisah di canvas, tetapi satu rute yang sama di kode.

| Rute / UI                             | Tablet                                              | HP                                                      | Storyboard  |
| ------------------------------------- | --------------------------------------------------- | ------------------------------------------------------- | ----------- |
| `/` Login PIN                         | `Tuang-Login`                                       | `Tuang-HP-Login`                                        | S1          |
| `/kasir/buka-shift`                   | `Tuang-Buka-Shift`                                  | `Tuang-HP-Buka-Shift`                                   | S2          |
| `/kasir` Pesanan                      | `Tuang-Pesanan`                                     | `Tuang-HP-Pesanan`, `Tuang-HP-Kecil`                    | S3          |
| `/kasir`, keranjang kosong            | `Tuang-Pesanan-Kosong`                              | `Tuang-HP-Pesanan-Kosong`                               | S3          |
| `/kasir`, kustom gelas                | Panel bawah di `Tuang-Pesanan`                      | Sheet `Tuang-HP-Kustom`, `Tuang-HP-Kecil-Kustom`        | S3          |
| `/kasir`, keranjang                   | Panel kanan di `Tuang-Pesanan`                      | Sheet `Tuang-HP-Keranjang`                              | S3          |
| `/kasir`, racik sendiri               | `Tuang-Racik`                                       | `Tuang-HP-Racik`                                        | S4          |
| `/kasir`, kanal ojol                  | `Tuang-Ojol`                                        | Pilihan kanal di `Tuang-HP-Keranjang`                   | S11         |
| `/kasir`, kartu stamp                 | Dialog `Tuang-Stamp`                                | Sheet `Tuang-HP-Stamp`, `Tuang-HP-Stamp-Baru`           | S12         |
| `/kasir`, bahan habis                 | Dialog `Tuang-Bahan-Habis`                          | Layar penuh `Tuang-HP-Bahan-Habis`                      | S10         |
| `/kasir`, gelas habis di keranjang    | `Tuang-Mangga-Habis`                                | `Tuang-HP-Mangga-Habis`                                 | S10         |
| Navigasi                              | Nav atas di semua layar                             | Sheet `Tuang-HP-Menu`                                   |             |
| `/kasir/bayar`                        | `Tuang-Bayar-Tunai`, `-QRIS`, `-Campur`, `-Ojol`    | `Tuang-HP-Bayar`, `Tuang-HP-Kecil-Bayar`                | S5, S6, S11 |
| `/kasir/selesai?trx=<id>`             | `Tuang-Selesai`                                     | `Tuang-HP-Selesai`                                      | S7          |
| `/kasir/selesai?trx=<id>&lihat=struk` | `Tuang-Struk`                                       | Tidak ada mockup, lihat 8.2                             | S7          |
| `/kasir/antrian`                      | `Tuang-Antrian`                                     | `Tuang-HP-Antrian`                                      | S8          |
| `/kasir/antrian`, panggil             | Overlay `Tuang-Panggil`                             | Overlay di `Tuang-HP-Antrian`                           | S8          |
| `/kasir/antrian`, ganti menu          | Dialog `Tuang-Ganti-Menu`, `Tuang-Ganti-Menu-Ojol`  | Sheet `Tuang-HP-Ganti-Menu`, `Tuang-HP-Ganti-Menu-Ojol` | S10         |
| `/kasir/antrian`, layar terputus      | Pita di `Tuang-Antrian-Putus`                       | Tidak dibuat                                            | S18         |
| `/kasir/antrian`, kosong              | `Tuang-Antrian-Kosong`                              | `Tuang-HP-Antrian-Kosong`                               | S18         |
| `/antrian` layar pembeli              | `Tuang-Layar-Antrian`, `Tuang-Layar-Antrian-Kosong` | Tidak dibuat                                            | S9          |
| `/kasir/riwayat`                      | `Tuang-Riwayat`                                     | `Tuang-HP-Riwayat`, `Tuang-HP-Riwayat-Detail`           | S13         |
| `/kasir/riwayat`, batalkan            | Dialog `Tuang-Batalkan`                             | Sheet `Tuang-HP-Batalkan`                               | S13         |
| `/kasir/riwayat`, kosong              | `Tuang-Riwayat-Kosong`                              | `Tuang-HP-Riwayat-Kosong`                               | S18         |
| `/kasir/kas`                          | `Tuang-Kas`                                         | `Tuang-HP-Kas`                                          | S14         |
| `/kasir/tutup-shift`                  | `Tuang-Tutup-Shift`                                 | `Tuang-HP-Tutup-Shift`                                  | S15         |
| `/kasir/laporan`                      | `Tuang-Laporan`                                     | `Tuang-HP-Laporan`, `Tuang-HP-Laporan-Kosong`           | S16         |
| `/kasir/info`                         | `Tuang-Info`                                        | `Tuang-HP-Info`                                         | S17         |
| Penyimpanan penuh                     | `Tuang-Error-Penuh`                                 | `Tuang-HP-Error-Penuh`                                  | S18         |
| Penyimpanan diblokir                  | `Tuang-Error-Blokir`                                | `Tuang-HP-Error-Blokir`                                 | S18         |

### 2.5 Logika mockup ke file kode

| Di canvas                                     | Di kode                         |
| --------------------------------------------- | ------------------------------- |
| `naik`, `dasar`, `harga`                      | `lib/harga.ts`                  |
| `nama`, `kus` (ringkasan kustom), `bahan`     | `lib/gelas.ts`                  |
| `add`, `edit`, `tog`, `del`, `ganda`, `urung` | `store/keranjang.ts`            |
| `stop`, `mati`, `dampak`                      | `lib/bahan.ts`                  |
| `warna`, `gl` (warna gelas ilustrasi)         | `components/GelasIlustrasi.tsx` |
| Tombol uang, kembalian, campur                | `lib/bayar.ts`                  |
| Hitung laci                                   | `lib/shift.ts`                  |
| `GM`, daftar menu pengganti                   | `lib/gantiMenu.ts`              |

## 3. Cara membaca storyboard

| Bagian storyboard       | Dipakai untuk                           | Status                                    |
| ----------------------- | --------------------------------------- | ----------------------------------------- |
| Keputusan Alan          | Keputusan final                         | Mengikat                                  |
| 1. Gagasan utama        | Prinsip satu gelas satu baris           | Mengikat                                  |
| 2. Pola dari referensi  | Latar belakang                          | Tidak perlu untuk build                   |
| 3. Tata letak           | Sketsa awal                             | Diganti canvas                            |
| 4. Data contoh          | Menu, harga, pilihan                    | Mengikat, sama dengan bagian 7.1          |
| 5. S1 sampai S18        | Alur dan angka contoh                   | Mengikat, kecuali tabel di bawah          |
| 6. Aturan yang dipegang | Pencatatan ganti menu dan batal         | Mengikat, rumusnya di bagian 6            |
| 7. Batas teknis         | Monitor kedua, BroadcastChannel, stiker | Mengikat                                  |
| 8. Arah visual          | Token, font, bentuk, motion             | Mengikat, ringkasannya di bagian 9 dan 10 |
| 9. Hal terbuka          | Catatan                                 | Lihat bagian 15                           |

**Yang berbeda dari storyboard, ikuti kolom kanan:**

| Storyboard                                 | Build                                                                                         |
| ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| S5: "Selesai" langsung mengirim ke antrian | Sama, lalu membuka `/kasir/selesai`                                                           |
| S10: tombol "Lihat" di keranjang           | Pita di layar Antrian dengan tombol "Ganti menu", seperti di canvas                           |
| S12: tombol "Pakai sekarang"               | Tidak ada. Kasir langsung memilih gelas yang gratis di lembar stamp                           |
| S15: "Tetap tutup"                         | Tidak ada tombol khusus. Pita hanya mengingatkan, tombol Tutup shift tetap aktif              |
| 3.3: siap maksimal 6 nomor                 | 1 nomor besar dan maksimal 4 nomor siap lain, lalu "dan N lainnya". Sedang diracik maksimal 6 |

## 4. Arsitektur

### 4.1 Stack

| Bagian        | Pilihan                                          | Catatan                                                                                      |
| ------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Kerangka      | **Next.js 16** App Router, patch 16.x terbaru    | Beda dari tema lain yang memakai 15.5. Dukungan keamanan Next.js 15 berakhir 31 Januari 2027 |
| UI            | React 19, TypeScript ~5.9                        | TypeScript 7 tidak dipakai                                                                   |
| Gaya          | Tailwind 4                                       | Token di `@theme` dalam `globals.css`                                                        |
| Data          | Dexie 4 dan `dexie-react-hooks`                  | IndexedDB, `useLiveQuery`                                                                    |
| State UI      | Zustand                                          | Keranjang aktif, dialog, toast, kunci                                                        |
| Validasi      | zod                                              | File cadangan dan file konten                                                                |
| Antar jendela | BroadcastChannel                                 | Hanya kejadian "panggil" dan sinyal hidup                                                    |
| Tes           | Vitest untuk `lib/`, Playwright untuk alur utama | Playwright cukup Chromium                                                                    |
| Paket         | pnpm 10, Node 20.9 atau lebih baru               |                                                                                              |

**Tidak dipakai:** route handler, server action, middleware, cookie, `.env`, library UI, library grafik, library animasi (kecuali pemutar Lottie bila file Lottie tersedia).

**Render:** semua layar kasir adalah Client Component. Semua parameter lewat query string, tidak ada rute dinamis. Komponen yang memakai `useSearchParams` dibungkus `<Suspense>`. Build harus tetap lolos dengan `output: 'export'`, walaupun deploy memakai pm2.

### 4.2 Bentuk sistem

```text
Jendela kasir (tablet, HP, laptop)          Jendela pembeli (monitor kedua, browser yang sama)
/  dan  /kasir/*                             /antrian
      |                                            |
      |  Zustand: keranjang, dialog                |  useLiveQuery: nomor Siap dan Diracik
      v                                            v
  lib/aksi/*  ---- transaksi Dexie ---->  IndexedDB "tuang"
      |                                            ^
      +---- BroadcastChannel "tuang-antrian" ------+
            panggil, hidup, tutup
```

**Prinsip yang tidak boleh dilanggar:**

1. **IndexedDB adalah satu-satunya sumber data.** BroadcastChannel hanya memberi tahu kejadian. Bila pesannya hilang, `/antrian` tetap benar setelah dimuat ulang.
2. **Komponen tidak menulis ke Dexie langsung.** Semua penulisan lewat `lib/aksi/`, masing-masing satu transaksi Dexie. Uang, nomor, stamp, dan status harus berubah bersama atau tidak sama sekali.
3. **Fungsi hitung murni.** `lib/harga.ts`, `bayar.ts`, `shift.ts`, `laporan.ts`, `gantiMenu.ts`, dan `stamp.ts` tidak menyentuh React atau Dexie, supaya mudah diuji.
4. **Semua uang bilangan bulat rupiah.**

### 4.3 Struktur folder

```text
src/
  app/
    layout.tsx                  font, lang="id", cek penyimpanan
    page.tsx                    Login
    kasir/
      layout.tsx                penjaga rute, NavAtas atau NavHP, pita global, kunci otomatis, AreaCetak
      page.tsx                  Pesanan
      buka-shift/page.tsx
      bayar/page.tsx
      selesai/page.tsx          ?trx=<id>
      antrian/page.tsx
      riwayat/page.tsx          ?trx=<id>
      kas/page.tsx
      tutup-shift/page.tsx
      laporan/page.tsx
      info/page.tsx
    antrian/page.tsx            layar pembeli
  components/
    kasir/                      NavAtas, NavHP, GridMenu, UbinMenu, PanelKustom, PanelPesanan,
                                RacikSendiri, KartuStamp, BahanHabis, GantiMenu, DialogBatal
    cetak/                      AreaCetak, Stiker, Struk, RingkasanShift
    ui/                         Tombol, Segmen, Sheet, Dialog, Keypad, Toast, Pita, Sakelar
    GelasIlustrasi.tsx  Logo.tsx  ShowcaseCTA.tsx
  content/
    usaha.ts                    nama, alamat, kasir, PIN, modal, ambang waktu, stamp, kanal
    menu.ts                     kategori, menu, bahan, ukuran, topping, catatan, racik
    teks.ts                     tagline, pesan kosong, teks batas
    site.ts                     url dan kontak All Fill Dev
  lib/
    db.ts                       skema Dexie dan migrasi
    aksi/                       bukaShift, selesaikanPesanan, ubahAntrian, gantiMenu, batalkan,
                                catatKas, tutupShift, simpanBahan, kartuStamp
    harga.ts gelas.ts bahan.ts bayar.ts gantiMenu.ts stamp.ts shift.ts laporan.ts
    saluran.ts                  BroadcastChannel dan status tersambung
    cetak.ts cadangan.ts csv.ts demo.ts penyimpanan.ts format.ts waktu.ts
  store/                        keranjang.ts, ui.ts
  fonts/                        Gabarito
public/
  images/menu/                  26 foto
  images/bahan/                 20 foto
  brand/allfilldev-logo.png
  qris-contoh.svg
tests/                          unit/ dan e2e/
```

### 4.4 Penjaga rute

| Keadaan                                 | Hasil                                                         |
| --------------------------------------- | ------------------------------------------------------------- |
| Belum pernah dibuka                     | `/` menampilkan "Mulai dengan data contoh" dan "Mulai kosong" |
| Terkunci                                | Semua `/kasir/*` diarahkan ke `/`                             |
| PIN benar, belum ada shift              | `/kasir/buka-shift`                                           |
| PIN benar, shift terbuka                | `/kasir`                                                      |
| Belum ada shift                         | Hanya Buka shift, Laporan, dan Info yang bisa dibuka          |
| `/kasir/bayar` dengan keranjang kosong  | Kembali ke `/kasir`                                           |
| `/kasir/selesai` tanpa `trx` yang valid | Kembali ke `/kasir`                                           |
| `/antrian`                              | Tidak memerlukan PIN dan tidak punya jalan ke layar kasir     |

Status kunci disimpan di `sessionStorage`, jadi tab baru selalu terkunci.

## 5. Fitur dan perilaku

### 5.1 Login (S1)

- Keypad 4 digit. PIN dari `usaha.pin`, bawaan 1234. Salah 3 kali: keypad mati 30 detik dengan hitung mundur.
- "Mulai dengan data contoh" menjalankan `lib/demo.ts` (5.17). "Mulai kosong" hanya menandai sudah pernah dibuka. Keduanya hilang setelah dipilih.
- Jam dan tanggal berjalan, zona `Asia/Jakarta`.

### 5.2 Buka shift (S2)

- Pilih kasir, lalu modal: 100.000, 200.000, 300.000, atau Nominal lain lewat keypad. Bawaan 200.000. "Nominal lain" belum ada di canvas, lihat 5.18.
- **Bahan yang masih habis** ditampilkan satu per satu dengan tombol "Sudah ada lagi".
- **Tanggal usaha** = tanggal saat shift dibuka. Semua transaksi di shift itu memakai tanggal usaha ini, walaupun lewat tengah malam.
- **Nomor antrian** mulai dari 001 pada shift pertama di tanggal usaha baru. Shift kedua di tanggal yang sama melanjutkan.
- Hanya boleh ada satu shift terbuka. Dua tab yang membuka shift bersamaan ditolak oleh transaksi Dexie.
- Saat shift pertama dibuka, panggil `navigator.storage.persist()`.

### 5.3 Pesanan (S3)

**Grid tablet**

- Satu baris per kategori, enam kolom, semua menu terlihat tanpa gulir. Tambahan empat kolom dan lebih pendek.
- Ubin berisi nama, harga, dan foto di kanan bawah. Lencana hitam menunjukkan jumlah gelas menu itu di keranjang.
- Menu yang bahannya habis tetap di tempatnya: garis putus, tanpa foto, harga diganti "Mangga habis", tidak bisa dipilih.

**Menambah dan mengubah**

- Ketuk menu = satu gelas baru dengan pilihan bawaan. Gelas itu langsung aktif.
- Panel kustom selalu terbuka dan berlaku untuk gelas aktif. Setiap ketukan langsung tersimpan, tanpa tombol simpan.
- Pilihan bawaan yang aktif berwarna abu. Pilihan yang diubah berwarna biru es.
- Ketuk baris di keranjang untuk mengaktifkan gelas itu.
- **Gandakan** menyisipkan salinan tepat di bawahnya. **Hapus** langsung berlaku dengan toast "Urungkan" 4 detik, dan mengembalikan gelas ke posisi semula.
- Item Tambahan tidak punya kustom: "Tidak ada pilihan untuk menu ini."

**Keranjang**

- Nomor berikutnya hanya perkiraan. Nomor baru dikunci saat pembayaran selesai.
- Nama pembeli opsional, maksimal 24 huruf.
- Keranjang disalin ke `meta.draft` setiap berubah, jadi tidak hilang saat tab dimuat ulang.

**HP**

- Kategori menjadi tombol yang digeser ke samping, menu 2 kolom.
- "Ubah" membuka sheet kustom. "N gelas, lihat" membuka sheet keranjang.

### 5.4 Racik sendiri (S4)

- Grid berganti daftar buah. Pilih 2 atau 3. Setelah 3, buah lain nonaktif dan tertulis "Maksimal 3 buah."
- Harga berjalan ditulis lengkap: "Dasar 8.000 + Mangga 5.000 + Stroberi 7.000".
- Buah yang habis tidak ditampilkan.
- "Tambah gelas" mengembalikan grid menu, dan gelas racikan langsung aktif di panel kustom.
- Nama di stiker: "RACIK: Mangga + Stroberi".

### 5.5 Kanal ojol (S11)

- Kanal: Ambil, Ojol A, Ojol B. Persen, pembulatan, dan harga khusus per menu ada di `usaha.ts`.
- Mengganti kanal menghitung ulang semua harga dan menampilkan toast "Harga Ojol A dipakai. Rp88.000 menjadi Rp106.500."
- Kanal ojol menampilkan kolom "Nomor pesanan aplikasi". Kolom ini wajib sebelum Bayar.
- Kanal ojol tidak bisa memakai stamp. Bila gratis sudah dipilih, pilihannya dilepas.
- Label pesanan di antrian dan stiker: "Ojol A 4821".

### 5.6 Kartu stamp (S12)

- Ketik nomor HP di keypad. Nomor valid: 10 sampai 13 digit, diawali 08.
- **Terdaftar:** tampil nama dan saldo. **Belum terdaftar:** isi nama, lalu "Buat kartu".
- Saldo 9 atau lebih: pilih satu gelas yang gratis. Maksimal satu gelas gratis per transaksi.
- Yang gratis adalah harga menu Reguler. Ukuran Besar dan topping tetap dibayar.
- Setelah disimpan, layar kembali ke keranjang. Perubahan saldo baru ditulis saat pembayaran selesai.
- Mengganti menu pada gelas gratis di keranjang tetap mempertahankan gratisnya dengan harga menu baru. Menghapus gelas itu melepas gratisnya.

### 5.7 Bahan habis (S10)

**Menandai**

- 20 bahan. Sebelum disimpan, tampil dampaknya: "5 menu tidak bisa dipilih" dan nama menunya.
- Topping Yogurt memakai bahan yogurt. Yogurt habis juga mematikan topping itu.
- Status tetap sampai diubah, termasuk ke hari berikutnya.

**Di keranjang**

- Gelas yang bahannya habis ditandai merah. Bayar berubah menjadi "Ganti gelas yang habis" dan nonaktif.
- Ketuk gelas itu, lalu pilih menu lain di grid. Menunya berganti dan kustomnya tetap. Topping yang ikut habis dilepas.
- Di HP, mengetuk gelas itu menutup sheet dan membuka kategori asalnya.

**Di antrian**

- Bila ada pesanan **Menunggu** yang memakai bahan habis, tampil pita dengan tombol "Ganti menu". Pesanan yang sudah Diracik tidak ditandai.

### 5.8 Ganti menu setelah dibayar (S10)

- **Yang ditawarkan:** semua menu selain Tambahan dan Racik sendiri, bahannya ada, dan harga gelasnya (dengan ukuran, topping, dan kanal yang sama) tidak lebih mahal dari gelas lama. Urut dari yang termahal. Canvas hanya menampilkan 6 contoh; di aplikasi daftarnya bisa digulir.
- Topping yang bahannya habis dilepas sebelum harga dibandingkan.
- **Selisih** = yang dibayar untuk gelas lama dikurangi yang harus dibayar untuk gelas baru.
- Dibayar tunai, QRIS, atau campur: selisih dikembalikan **tunai dari laci**.
- Dibayar lewat aplikasi: tidak ada uang keluar dan penjualan tetap, jadi **jangan** membuat catatan `pengembalian`. Yang menentukan adalah cara bayarnya, bukan kanalnya: pesanan ojol yang dibayar tunai mengikuti aturan tunai.
- Bila satu pesanan punya lebih dari satu gelas yang habis, lanjut ke gelas berikutnya setelah satu selesai.
- "Ganti, cetak stiker" menyimpan lalu mencetak satu stiker baru.
- "Batalkan transaksi" membuka `/kasir/riwayat?trx=<id>` dengan dialog batal terbuka dan alasan "Bahan habis" terpilih. Di canvas tombol ini hanya menuju Riwayat atau contoh 016.

### 5.9 Bayar (S5, S6, S11)

**Tunai**

- 10.000, 20.000, 50.000, dan 100.000 selalu menambah. Uang pas mengisi tepat sejumlah tagihan. Ulang mengosongkan. Nominal lain lewat keypad.
- Kurang bayar: tertulis "Kurang RpX" dan Selesai nonaktif.

**QRIS**

- Gambar QRIS contoh, nominal besar, dan tombol "Sudah masuk Rp25.000". Tidak ada cek otomatis dan tidak ada hitung mundur.

**Campur**

- Isi bagian QRIS (minimal 1, kurang dari total), konfirmasi, lalu bayar sisanya seperti tunai.

**Lewat aplikasi**

- Bawaan untuk kanal ojol. Uangnya tidak masuk laci. Bisa diganti ke Tunai.

**Total Rp0** (satu gelas gratis tanpa tambahan): langsung tombol "Selesai", dicatat sebagai tunai 0.

**Saat selesai**, `selesaikanPesanan` menjalankan satu transaksi Dexie:

1. cek shift masih terbuka dan bahannya masih ada;
2. ambil nomor berikutnya;
3. simpan transaksi dengan status antrian Menunggu;
4. ubah saldo stamp;
5. kosongkan `meta.draft`.

Tombol Selesai dinonaktifkan sejak ketukan pertama. `id` transaksi dibuat saat layar Bayar dibuka, sehingga ketukan ganda tidak membuat dua transaksi.

### 5.10 Selesai dan cetak (S7)

- Nomor besar, nama, kembalian, dan pratinjau stiker. Tombol: "Cetak 5 stiker", "Pesanan baru", "Cetak struk".
- "Cetak stiker setelah bayar" menyala: dialog cetak langsung terbuka. "Cetak struk juga" menyala: dialog struk terbuka setelah dialog stiker ditutup.

**Cara mencetak**

- `AreaCetak` ada di `kasir/layout.tsx`, tersembunyi di layar dan satu-satunya yang tampil di `@media print`.
- `lib/cetak.ts` mengisi area itu, memasang `<style>` berisi `@page` sesuai jenis cetakan, menunggu `document.fonts.ready`, memanggil `window.print()`, lalu membersihkan saat `afterprint`.
- **Jangan mencetak lewat iframe.** Hasilnya tidak bisa diandalkan di Chrome Android.

| Cetakan         | `@page`                      | Isi                                                                                                      |
| --------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| Stiker          | `size: 40mm 30mm; margin: 0` | Satu halaman per gelas: nomor, "1 dari 5", nama, menu, kustom tebal. Item Tambahan tidak mendapat stiker |
| Struk           | `size: 58mm auto; margin: 0` | Lebar isi 48 mm: usaha, nomor, gelas, total, cara bayar, kembalian, stamp                                |
| Ringkasan shift | `size: 58mm auto; margin: 0` | Angka tutup shift                                                                                        |

- Nama panjang dipotong satu baris. **Kustom tidak boleh dipotong:** huruf mengecil sampai 7 pt, lalu lanjut ke stiker kedua bertanda "lanjutan".
- Stiker dan struk hitam putih, tanpa gambar.
- "1 dari 5" menghitung gelas yang mendapat stiker, bukan Tambahan.

### 5.11 Antrian racik (S8)

- Tiga kelompok: Menunggu, Diracik, Siap. Terlama di atas. Di HP menjadi tiga tab.
- Satu tombol utama per pesanan: "Mulai racik", "Panggil", lalu "Sudah diambil". Di kelompok Siap ada juga "Panggil lagi".
- Ketuk gelas untuk menandainya selesai. Opsional, tidak menghalangi Panggil.
- Lama tunggu dihitung sejak dibayar, diperbarui tiap 30 detik. Lebih dari `usaha.batasTungguMenit` (10) ditandai ikon jam.
- **Panggil** menampilkan nomor besar di layar kasir 5 detik dan bisa ditutup dengan ketukan.
- Pesanan yang hanya berisi Tambahan tetap masuk antrian.
- Bila semua kelompok kosong, tampil layar kosong. Bila hanya satu tab HP yang kosong, tampil satu kalimat.

### 5.12 Layar pembeli `/antrian` (S9)

- Dibuka dari Info dengan `window.open('/antrian', 'tuang-antrian')`, jadi tidak membuka dua jendela.
- **Pertama dibuka:** satu tombol "Mulai" yang menyalakan bunyi, layar penuh, dan `wakeLock`. Browser memblokir ketiganya tanpa ketukan. Tombol ini belum ada di canvas, lihat 5.18.
- **Data:** `useLiveQuery` untuk pesanan Siap dan Diracik dari shift yang terbuka. Nomor besar = yang terakhir dipanggil.
- **Panggil:** nomor lama keluar, lalu nomor baru masuk. Dua panggilan berdekatan diantre, masing-masing tampil minimal 5 detik.
- **Bunyi** dibuat dengan Web Audio, bisa dimatikan di Info. Bila layar pembeli tidak tersambung, bunyi keluar dari perangkat kasir.
- **Nama pembeli** bisa disembunyikan dari Info.
- **Ukuran** mengikuti desain 1920 × 1080 dan diperkecil atau diperbesar menurut sisi yang lebih sempit.
- **Kosong:** ilustrasi blender. File Lottie belum ada, pakai frame diam dari `Tuang-Layar-Antrian-Kosong`.

**Status tersambung**

| Kejadian                         | Aturan                                                                                                |
| -------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Sinyal hidup                     | Kedua jendela mengirim `hidup` tiap 2 detik selama terlihat                                           |
| Terputus di kasir                | Pernah tersambung di shift ini, lalu tidak ada sinyal 10 detik. Tampil pita dengan tombol "Buka lagi" |
| Ditutup                          | `/antrian` mengirim `tutup` saat `pagehide`, pita langsung tampil                                     |
| Tidak pernah dibuka              | Tidak ada pita                                                                                        |
| Terputus di `/antrian`           | Nomor terakhir tetap tampil dengan catatan kecil "Menunggu kasir"                                     |
| Jendela kasir sedang tersembunyi | Penghitungan waktu dijeda, karena browser memperlambat timer                                          |

**Batas:** hanya bekerja di browser dan profil yang sama. Tidak bisa di perangkat lain, dan tidak tersedia di mode tanpa simpan.

### 5.13 Riwayat dan batalkan (S13)

- Menampilkan transaksi dan kas pada tanggal usaha yang sedang berjalan, terbaru di atas. Bila tidak ada shift terbuka, tanggal usaha terakhir.
- Pita pengingat tampil bila belum dicadangkan lebih dari 7 hari.
- Detail: gelas (yang diganti dicoret), pembayaran, pengembalian, penjualan, "Cetak stiker", "Cetak struk", dan "Batalkan".

**Batalkan**

- Alasan wajib: Salah input, Pembeli batal, Bahan habis, Tercatat dua kali, Lainnya. "Lainnya" wajib diisi teks.
- Pengembalian: Tunai dari laci, Transfer, atau Belum. Bawaannya Tunai dari laci bila ada bagian tunai, selain itu Transfer.
- Pesanan yang dibayar lewat aplikasi tidak menampilkan pilihan pengembalian. Teksnya: "Pengembalian uang pesanan ojol diurus lewat aplikasinya."
- Nominal yang dikembalikan = penjualan saat itu, yaitu total dikurangi yang sudah dikembalikan karena ganti menu.
- Transaksi keluar dari antrian, layar pembeli, dan penjualan. Stamp-nya ditarik. Nomornya tidak dipakai ulang.
- Yang berstatus "Belum" bisa diselesaikan nanti dengan "Catat pengembalian" di detailnya. Tombol ini belum ada di canvas, lihat 5.18.

### 5.14 Kas dan tutup shift (S14, S15)

**Kas**

- Kas keluar atau masuk, nominal, lalu keterangan: Es batu, Galon, Buah dadakan, Tambah receh, atau teks sendiri. Tidak masuk penjualan.
- Kas yang salah catat bisa dibatalkan dari Riwayat dengan alasan.

**Tutup shift**

- Hitung per pecahan: 100.000 sampai 1.000, dan koin. Baris perhitungan mengikuti canvas. Rumusnya di 6.4.
- Pita "2 pesanan masih di antrian." tampil bila ada. Shift tetap bisa ditutup.
- Setelah ditutup: angka shift disimpan permanen, layar terkunci, kembali ke `/`.
- Pesanan yang tertinggal di antrian tetap ada. Pada tanggal usaha baru, nomornya diberi label "kemarin" di Antrian dan tidak ditampilkan di `/antrian`.

### 5.15 Laporan dan Info (S16, S17)

**Laporan**

- Hari ini, 7 hari, atau pilih tanggal, berdasarkan tanggal usaha. Isinya mengikuti canvas.
- Grafik per jam memakai jam bayar. Untuk 7 hari, grafiknya per hari.
- Tanggal tanpa penjualan menampilkan layar kosong dengan "Pilih tanggal lain".

**Info**

- **Unduh cadangan:** `tuang-cadangan-YYYY-MM-DD.json`. **Pulihkan:** validasi, ringkasan isi, lalu konfirmasi "Ganti semua data di perangkat ini".
- **CSV:** `tuang-transaksi-…csv` dan `tuang-gelas-…csv`, pemisah `;`, UTF-8 dengan BOM.
- **Reset data demo:** dialog, lalu ketik RESET.
- **Pengaturan:** cetak stiker setelah bayar (nyala), cetak struk juga (mati), bunyi saat dipanggil (nyala), tampilkan nama di layar antrian (nyala, tablet saja), kunci otomatis 10 menit (nyala).
- Kunci otomatis dijeda di layar Bayar dan saat nomor besar tampil.

### 5.16 Penyimpanan bermasalah (S18)

**Diblokir**

- Saat aplikasi dibuka, tulis lalu hapus satu data uji. Bila gagal, tampilkan layar diblokir.
- "Pakai tanpa simpan" memakai `fake-indexeddb` di memori (dimuat hanya saat dibutuhkan), dengan pita merah tetap: "Mode tanpa simpan. Data hilang saat tab ditutup."

**Penuh**

- `QuotaExceededError` saat menyimpan: datanya ditahan di memori, lalu tampil layar penuh sesuai canvas.
- "Hapus data lebih dari 90 hari" baru aktif setelah cadangan diunduh. Yang dihapus hanya shift yang sudah ditutup beserta transaksi dan kasnya. Kartu stamp tidak dihapus.
- Setelah ada ruang, transaksi disimpan ulang otomatis dengan `id` yang sama.
- Selama masih ada data tertahan, pasang `beforeunload`.

### 5.17 Data contoh (`lib/demo.ts`)

- RNG dengan seed tetap, sehingga hasilnya sama setiap kali.
- **14 hari sebelumnya:** satu shift per hari, 50 sampai 80 transaksi, ramai pukul 15.00 sampai 18.00, tunai sekitar 45%, QRIS 35%, aplikasi 18%, campur 2%. Selisih kas antara −5.000 dan 5.000.
- **Hari ini:** satu shift terbuka oleh Wulan dengan 24 transaksi. Nomor 016 sampai 024 mengikuti canvas, 016 dibatalkan.
- **Antrian awal:** 021, 022, 023 Menunggu, 018 dan 019 Diracik, 017 dan 020 Siap. Sisanya sudah diambil.
- **Waktu dibuat relatif terhadap sekarang**, supaya lama tunggu masuk akal kapan pun dibuka. Tanggal usahanya tetap hari ini.
- Tidak ada bahan yang ditandai habis dan 023 belum diganti, supaya skenario mangga habis bisa dicoba.
- Bu Rina, 081200000000, saldo 9 stamp. Cadangan terakhir 8 hari lalu.
- Angka Laporan di canvas (71 transaksi, Rp1.988.000) adalah contoh satu hari penuh. Data demo tidak harus menghasilkan angka itu.

### 5.18 Yang belum ada di canvas

Bangun dengan komponen yang sudah ada. Jangan membuat gaya baru.

| Hal                                          | Bentuk                                                                                                                                       |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Nominal lain di Buka shift                   | Tombol keempat, membuka keypad yang sama dengan Bayar                                                                                        |
| Stamp untuk nomor baru di tablet             | Isi kolom kanan dialog stamp dengan teks dan kolom nama dari `Tuang-HP-Stamp-Baru`                                                           |
| Laporan kosong di tablet                     | Ilustrasi dan teks dari `Tuang-HP-Laporan-Kosong`                                                                                            |
| Struk di HP                                  | Isi `Tuang-Struk` dalam sheet                                                                                                                |
| "Mulai" di `/antrian`                        | Satu tombol biru es di tengah latar putih                                                                                                    |
| Cetak ulang stiker di Antrian (S7)           | Tautan kecil di tiap pesanan. Membuka daftar gelas untuk mencetak semua atau satu stiker. Daftar yang sama dipakai "Cetak stiker" di Riwayat |
| Hitung laci dengan total langsung (S15)      | Segmen "Per pecahan" dan "Total langsung" di atas daftar pecahan, dengan keypad                                                              |
| "Catat pengembalian"                         | Tombol garis di detail transaksi berstatus Belum                                                                                             |
| Hapus kartu stamp                            | Tautan merah di lembar stamp, dengan konfirmasi. Nomor HP dan nama kartu di transaksi lama ikut dikosongkan                                  |
| Label "kemarin" di antrian                   | Teks kecil di sebelah nomor                                                                                                                  |
| Pesanan ojol tanpa nomor aplikasi            | Bayar nonaktif, tertulis "Isi nomor aplikasi"                                                                                                |
| Konfirmasi Pulihkan dan Reset                | Dialog dengan gaya `Tuang-Batalkan`                                                                                                          |
| Tablet portrait dan lebar 640 sampai 1023 px | Tata letak HP, grid menu 3 atau 4 kolom                                                                                                      |

## 6. Aturan hitung

### 6.1 Harga gelas

```ts
dasar(g)   = g.menu === 'racik' ? racik.dasar + Σ harga buah : hargaKhususKanal ?? menu.harga
sebelum(g) = dasar(g) + (tambahan ? 0 : ukuran + Σ topping)
harga(g)   = kanal.persen === 0 ? sebelum
           : Math.ceil(sebelum * (100 + persen) / (100 * 500)) * 500     // bilangan bulat, per gelas
potongan(g)= g.gratis ? dasar(g) : 0                                      // hanya kanal Ambil
dibayar(g) = harga(g) - potongan(g)
total      = Σ dibayar(g)
```

Bila menu punya harga khusus kanal, persen tidak dikenakan pada harga menu itu, hanya pada ukuran dan topping.

### 6.2 Pembayaran

```ts
bagianTunai  = { tunai: total, qris: 0, campur: total - bagianQris, aplikasi: 0 }[metode]
diterima     = Σ uang
kembalian    = diterima - bagianTunai
bisaSelesai  = diterima >= bagianTunai
```

### 6.3 Pengembalian dan penjualan

Setiap uang keluar dicatat di `transaksi.pengembalian[]`: `{ jenis: 'ganti' | 'batal', nominal, lewat: 'laci' | 'transfer' | 'belum' | 'aplikasi', shiftId, pada }`.

```ts
penjualan(t)   = t.status === 'dibatalkan' ? 0 : t.total - Σ pengembalian 'ganti'
tunaiBersih(t) = t.status === 'dibatalkan' ? 0 : bagianTunai - Σ pengembalian 'ganti' lewat 'laci'
qris(t)        = t.status === 'dibatalkan' ? 0 : bagianQris
```

`shiftId` pengembalian adalah shift saat uangnya keluar, bukan shift asal transaksi. "Catat pengembalian" mengubah `lewat`, `shiftId`, dan `pada` dari catatan yang berstatus `belum`.

### 6.4 Laci

```ts
seharusnya = modalAwal
           + Σ bagianTunai semua transaksi di shift ini      // termasuk yang kemudian dibatalkan
           - Σ pengembalian lewat 'laci' dengan shiftId = shift ini
           + Σ kas masuk aktif - Σ kas keluar aktif
selisih    = dihitung - seharusnya
```

Jangan menjumlah hanya transaksi lunas lalu mengurangi pengembalian. Uang transaksi batal akan terpotong dua kali.

### 6.5 Stamp

```ts
masuk        = jumlah gelas yang bukan Tambahan dan bukan gratis    // 0 untuk kanal ojol
saldoBaru    = saldo - (adaGratis ? 9 : 0) + masuk
saatDibatal  = max(0, saldo - masuk + (adaGratis ? 9 : 0))
```

Ganti menu setelah dibayar tidak mengubah stamp.

### 6.6 Uji wajib (Vitest)

| Kasus                             | Masukan                                                                                     | Hasil                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Pesanan S3                        | 5 gelas Dinda                                                                               | 88.000                                                          |
| Pesanan S3 di Ojol A              | Gelas yang sama                                                                             | 106.500                                                         |
| Racik                             | Mangga + Stroberi, Besar                                                                    | 25.000                                                          |
| Ojol S11                          | Jus Mangga + Jus Jeruk, Ojol A                                                              | 17.000 + 14.500 = 31.500                                        |
| Pembulatan per gelas              | Jus Mangga Besar + chia, Ojol A                                                             | 26.500                                                          |
| Tunai                             | Total 88.000, 100rb                                                                         | Kembalian 12.000                                                |
| Campur S6                         | Total 45.000, QRIS 30.000, tunai 20rb                                                       | Bagian tunai 15.000, kembalian 5.000                            |
| Stamp S12                         | Saldo 9, Alpukat gratis, Jambu 12.000                                                       | Total 12.000, saldo 1                                           |
| Stamp dibatalkan                  | Lanjutan kasus di atas                                                                      | Saldo 9                                                         |
| Gratis dengan tambahan            | Alpukat Besar + chia, gratis                                                                | Dibayar 8.000                                                   |
| Ganti menu, tunai                 | 22.000 menjadi 20.000                                                                       | Penjualan 20.000, tunai bersih 20.000, laci +20.000             |
| Ganti menu, QRIS                  | 22.000 menjadi 20.000                                                                       | Penjualan 20.000, QRIS 22.000, tunai bersih −2.000, laci −2.000 |
| Ganti menu, aplikasi              | 17.000 menjadi 14.500                                                                       | Penjualan 17.000, laci 0                                        |
| Ganti lalu batal, tunai dari laci | 22.000, ganti 20.000, batal                                                                 | Dikembalikan 20.000, penjualan 0, laci 0                        |
| Batal, belum kembali              | 27.000 tunai                                                                                | Penjualan 0, laci +27.000                                       |
| Batal transaksi shift lama        | 27.000 tunai, kembali hari ini                                                              | Laci shift ini −27.000, shift lama tidak berubah                |
| Tutup shift S15                   | Modal 200.000, tunai 771.000, kembali 29.000, masuk 50.000, keluar 77.000, dihitung 912.000 | Seharusnya 915.000, selisih −3.000                              |
| Mangga habis                      | Bahan `mangga`                                                                              | 5 menu mati                                                     |
| Yogurt habis                      | Bahan `yogurt`                                                                              | 6 smoothie mati, topping Yogurt hilang                          |
| Nomor                             | Shift kedua di tanggal sama, lalu shift di tanggal baru                                     | Melanjutkan, lalu 001                                           |
| Lewat tengah malam                | Bayar pukul 00.10, shift dibuka kemarin                                                     | Tanggal usaha kemarin, nomor melanjutkan                        |

## 7. Data

### 7.1 File konten

```ts
// src/content/usaha.ts
export const usaha = {
  nama: "Tuang Juice Bar",
  alamat: "Jl. Contoh No. 8, Semarang",
  kasir: ["Wulan", "Pemilik"],
  pin: "1234",
  modal: { bawaan: 200_000, pilihan: [100_000, 200_000, 300_000] },
  uangCepat: [10_000, 20_000, 50_000, 100_000],
  pecahan: [100_000, 50_000, 20_000, 10_000, 5_000, 2_000, 1_000],
  koin: 1_000,
  kanal: [
    { id: "ambil", nama: "Ambil", persen: 0 },
    { id: "ojolA", nama: "Ojol A", persen: 20, hargaKhusus: {} },
    { id: "ojolB", nama: "Ojol B", persen: 20, hargaKhusus: {} },
  ],
  bulatkan: 500,
  stamp: { target: 9 },
  batasTungguMenit: 10,
  kunciOtomatisMenit: 10,
  ingatkanCadanganHari: 7,
  chipKas: ["Es batu", "Galon", "Buah dadakan", "Tambah receh"],
  alasanBatal: [
    "Salah input",
    "Pembeli batal",
    "Bahan habis",
    "Tercatat dua kali",
    "Lainnya",
  ],
} as const;
```

**Menu** (urutan tabel = urutan ubin):

| Slug             | Nama             | Kategori | Harga  | Bahan                    | Id di canvas |
| ---------------- | ---------------- | -------- | ------ | ------------------------ | ------------ |
| jus-alpukat      | Alpukat          | jus      | 15.000 | alpukat                  | alpukat      |
| jus-mangga       | Mangga           | jus      | 14.000 | mangga                   | mangga       |
| jus-jambu        | Jambu            | jus      | 12.000 | jambu                    | jambu        |
| jus-jeruk        | Jeruk            | jus      | 12.000 | jeruk                    | jeruk        |
| jus-semangka     | Semangka         | jus      | 10.000 | semangka                 | semangka     |
| jus-buah-naga    | Buah Naga        | jus      | 15.000 | naga                     | naga         |
| nanas-jahe       | Nanas Jahe       | campur   | 14.000 | nanas, jahe              | nj           |
| apel-nanas       | Apel Nanas       | campur   | 14.000 | apel, nanas              | an           |
| mangga-nanas     | Mangga Nanas     | campur   | 16.000 | mangga, nanas            | mn           |
| melon-semangka   | Melon Semangka   | campur   | 13.000 | melon, semangka          | ms           |
| sirsak-mangga    | Sirsak Mangga    | campur   | 16.000 | sirsak, mangga           | sm           |
| jambu-stroberi   | Jambu Stroberi   | campur   | 17.000 | jambu, stroberi          | js           |
| stroberi-pisang  | Stroberi Pisang  | smoothie | 20.000 | stroberi, pisang, yogurt | sp           |
| mangga-yogurt    | Mangga Yogurt    | smoothie | 22.000 | mangga, yogurt           | my           |
| buah-naga-pisang | Buah Naga Pisang | smoothie | 21.000 | naga, pisang, yogurt     | np           |
| alpukat-kopi     | Alpukat Kopi     | smoothie | 23.000 | alpukat, kopi, yogurt    | ak           |
| pisang-cokelat   | Pisang Cokelat   | smoothie | 20.000 | pisang, cokelat, yogurt  | pc           |
| mangga-stroberi  | Mangga Stroberi  | smoothie | 23.000 | mangga, stroberi, yogurt | mst          |
| wortel-jeruk     | Wortel Jeruk     | sayur    | 14.000 | wortel, jeruk            | wj           |
| tomat-wortel     | Tomat Wortel     | sayur    | 13.000 | tomat, wortel            | tw           |
| apel-seledri     | Apel Seledri     | sayur    | 15.000 | apel, seledri            | as           |
| bayam-nanas      | Bayam Nanas      | sayur    | 16.000 | bayam, nanas             | bn           |
| salad-buah       | Salad Buah       | tambahan | 18.000 |                          | salad        |
| buah-potong      | Buah Potong      | tambahan | 10.000 |                          | potong       |
| kelapa-muda      | Kelapa Muda      | tambahan | 12.000 |                          | kelapa       |
| air-mineral      | Air Mineral      | tambahan | 4.000  |                          | air          |

- Menu kategori jus ditulis "Jus Alpukat" di keranjang, antrian, stiker, dan struk. Di ubin cukup "Alpukat".
- **Ukuran:** Reguler, Besar +5.000. **Gula dan es:** normal, sedikit, tanpa. **Catatan:** Es dipisah, Tanpa sedotan.
- **Topping:** Chia 3.000, Nata 3.000, Yogurt 5.000 (bahan yogurt), Selasih 2.000, Madu 3.000.
- **Racik:** dasar 8.000. Pisang 3.000, Jeruk 4.000, Nanas 4.000, Semangka 4.000, Mangga 5.000, Jambu 5.000, Buah naga 6.000, Alpukat 6.000, Apel 6.000, Stroberi 7.000.
- **Bahan (20):** alpukat, mangga, jambu, jeruk, semangka, naga, nanas, jahe, apel, melon, sirsak, stroberi, pisang, yogurt, kopi, cokelat, wortel, tomat, seledri, bayam. Nama tampil dan warna cairannya ada di `NB` dan `W` di script canvas.

### 7.2 Tipe

```ts
type Tingkat = "normal" | "sedikit" | "tanpa";
type StatusAntrian = "menunggu" | "diracik" | "siap" | "diambil";

interface Gelas {
  id: string;
  menu: string; // slug atau 'racik'
  nama: string;
  buah?: string[];
  bahan: string[];
  tambahan: boolean;
  besar: boolean;
  gula: Tingkat;
  es: Tingkat;
  topping: string[];
  catatan: string[];
  dasar: number;
  harga: number;
  dibayar: number;
  gratis: boolean;
  selesai: boolean;
  digantiOleh?: string;
  menggantikan?: string;
}
interface Pengembalian {
  id: string;
  jenis: "ganti" | "batal";
  nominal: number;
  lewat: "laci" | "transfer" | "belum" | "aplikasi";
  alasan: string;
  shiftId: string;
  pada: number;
}
interface Transaksi {
  id: string;
  nomor: number;
  tanggal: string; // tanggal usaha, YYYY-MM-DD
  shiftId: string;
  kasir: string;
  nama: string;
  kanal: "ambil" | "ojolA" | "ojolB";
  nomorAplikasi?: string;
  gelas: Gelas[];
  total: number;
  bayar: {
    metode: "tunai" | "qris" | "campur" | "aplikasi";
    tunai: number;
    qris: number;
    aplikasi: number;
    uang: number[];
    kembalian: number;
  };
  pengembalian: Pengembalian[];
  stamp?: { hp: string; nama: string; masuk: number; pakai: boolean };
  status: "lunas" | "dibatalkan";
  batal?: { alasan: string; catatan?: string; pada: number };
  antrian: StatusAntrian;
  dibayarPada: number;
  diracikPada?: number;
  dipanggilPada?: number;
  diambilPada?: number;
}
interface Shift {
  id: string;
  tanggal: string;
  urutan: number;
  kasir: string;
  modalAwal: number;
  dibukaPada: number;
  ditutupPada?: number;
  pecahan?: Record<string, number>;
  dihitung?: number;
  seharusnya?: number;
  selisih?: number;
  catatan?: string;
}
interface Kas {
  id: string;
  shiftId: string;
  tanggal: string;
  jenis: "masuk" | "keluar";
  nominal: number;
  keterangan: string;
  pada: number;
  batal?: { alasan: string; pada: number };
}
interface KartuStamp {
  hp: string;
  nama: string;
  saldo: number;
  dibuatPada: number;
}
interface BahanHabis {
  bahan: string;
  sejak: number;
}
```

### 7.3 Skema Dexie

```ts
db.version(1).stores({
  shift: "&id, tanggal, dibukaPada",
  transaksi: "&id, &[tanggal+nomor], tanggal, shiftId, antrian, dibayarPada",
  kas: "&id, tanggal, shiftId",
  stamp: "&hp",
  bahanHabis: "&bahan",
  meta: "&kunci", // sesi, pengaturan, draft, terakhirCadang, nomor
});
```

- Saat transaksi dibatalkan, `antrian` diubah menjadi `diambil` supaya tidak ikut terbaca di antrian.
- Nama, harga, dan kustom adalah salinan. Riwayat tidak berubah saat file konten diubah.
- Waktu disimpan sebagai epoch ms. Tanggal dihitung di zona `Asia/Jakarta`.
- Shift terbuka = shift tanpa `ditutupPada`.

### 7.4 File cadangan

```json
{
  "aplikasi": "tuang",
  "versi": 1,
  "dibuat": "2026-12-23T21:05:00+07:00",
  "data": {
    "shift": [],
    "transaksi": [],
    "kas": [],
    "stamp": [],
    "bahanHabis": [],
    "meta": []
  }
}
```

Impor mengganti semua data dalam satu transaksi. File dengan `versi` lebih baru atau `aplikasi` lain ditolak dengan pesan yang jelas. File ini berisi nomor HP pelanggan tanpa enkripsi, jadi tulis peringatannya di dekat tombol unduh.

## 8. Tata letak

### 8.1 Tablet dan desktop (≥ 1024 px)

- Lebar penuh sampai 1280 px, tinggi `100dvh` sampai 800 px. Di layar lebih besar, bingkai berada di tengah.
- Kolom menu menyusut lebih dulu. Panel kanan tetap 380 px.
- Halaman Pesanan tidak digulir. Bila tinggi kurang dari 800 px, grid menu yang digulir. Panel kustom dan Bayar selalu terlihat.

### 8.2 HP (< 1024 px)

- Satu kolom, aksi utama menempel di bawah, dialog menjadi sheet dari bawah.
- Di lebar 320 px ikuti `Tuang-HP-Kecil`, `-Kecil-Kustom`, dan `-Kecil-Bayar`.
- Tinggi memakai `100dvh`, dengan `env(safe-area-inset-bottom)` di bar bawah.
- Layar yang tidak punya mockup HP mengikuti pola layar HP terdekat.

### 8.3 Umum

- Target sentuh minimal 48 px.
- Hapus dan Batalkan tidak pernah bersebelahan dengan Bayar.
- Sheet dan dialog ditutup dengan tombol, ketukan di latar, Esc, atau tombol kembali HP.

## 9. Token desain

| Token                                   | Hex               | Dipakai untuk                                                     |
| --------------------------------------- | ----------------- | ----------------------------------------------------------------- |
| `--color-es`                            | #22E3EA           | Isian tombol utama dan pilihan yang diubah. **Selalu teks gelap** |
| `--color-es-tekan`                      | #0FC9D1           | Tombol utama saat ditekan                                         |
| `--color-es-gelap`                      | #00586B           | Tautan, kustom gelas, dan garis fokus                             |
| `--color-tinta`                         | #0E1B20           | Teks, panel gelap, segmen terpilih                                |
| `--color-teks-kedua`                    | #56636A           | Label dan keterangan                                              |
| `--color-permukaan`                     | #F3F5F7           | Ubin menu, tombol keypad                                          |
| `--color-bawaan`                        | #DFE5E8           | Pilihan bawaan yang aktif, tombol nonaktif                        |
| `--color-garis` / `--color-tepi`        | #E1E6E9 / #7D8990 | Pemisah / tepi tombol                                             |
| `--color-siap`                          | #1E7A45           | Lunas, siap                                                       |
| `--color-batal`                         | #C8341A           | Hapus, batal, habis. **Selalu tombol garis dengan teks**          |
| `--color-ingat` / `--color-ingat-latar` | #7A4D00 / #FFF4D6 | Peringatan                                                        |
| `--color-kurang`                        | #FFD27A           | Selisih kurang di panel gelap                                     |
| `--color-logo` / `--color-logo-light`   | #00586B / #22E3EA | Logo All Fill Dev                                                 |

- **Biru es tidak pernah menjadi warna teks di latar putih.** Di panel gelap boleh untuk kembalian dan nomor panggil.
- **Font:** Gabarito variable dari `src/fonts` lewat `next/font/local`, bobot 500 sampai 900, `tabular-nums` di seluruh aplikasi.
- **Radius:** ubin 12, tombol 10, dialog dan sheet 16.
- **Warna buah** hanya di foto dan gelas ilustrasi.
- Tanpa gradient, bayangan kartu, label kapital kecil, titik tengah penyambung meta, dan em dash. Titik tengah hanya boleh di struk dan stiker.

## 10. Motion dan aksesibilitas

| Momen                         | Gerak                       | Durasi       |
| ----------------------------- | --------------------------- | ------------ |
| Gelas masuk keranjang         | Muncul, naik 8 px           | 160 ms       |
| Kembalian muncul              | Opacity                     | 160 ms       |
| Sheet HP                      | Naik dari bawah             | 180 ms       |
| Status antrian berubah        | Keluar, lalu masuk          | 120 + 120 ms |
| Nomor dipanggil di `/antrian` | Keluar, lalu membesar masuk | 120 + 200 ms |

Hanya `transform` dan `opacity`. Pada `prefers-reduced-motion` semuanya langsung berganti.

- Semua kontrol adalah `<button>` atau `<a>` asli, dengan `aria-label` untuk tombol ikon.
- Pilihan memakai `aria-pressed`. Dialog memakai `aria-modal`, dan fokus kembali ke pemicunya.
- Total, kembalian, toast, dan nomor panggil memakai `aria-live="polite"`.
- Status tidak pernah hanya warna.
- `/` boleh diindeks. `/kasir/*` dan `/antrian` diberi `noindex`.

## 11. Aset

| Folder di zip | Tujuan                 | Isi                                                     |
| ------------- | ---------------------- | ------------------------------------------------------- |
| `aset/menu/`  | `public/images/menu/`  | 26 foto webp 512 × 512, nama file = slug menu           |
| `aset/bahan/` | `public/images/bahan/` | 20 foto webp transparan 320 × 320, nama file = id bahan |
| `aset/brand/` | `public/brand/`        | `allfilldev-logo.png`, dipakai sebagai mask             |

- `aset/peta-blob.json` mencocokkan id `/_blob/<id>` di canvas dengan nama filenya.
- Ukuran tampil di ubin: 52 px tablet, 64 px HP, 44 px Tambahan. Pakai `next/image` dengan `unoptimized`.
- **Diambil dari canvas, bukan file:** gelas ilustrasi, tiga gelas di Login dan layar kosong, blender, dan semua ikon. Salin SVG-nya menjadi komponen.
- **Dibuat saat build:** `qris-contoh.svg`, QR berisi teks CONTOH, bukan QRIS sungguhan.
- **Belum ada:** Lottie blender untuk `/antrian` kosong. Tidak menghalangi build.

**ShowcaseCTA:** pakai kartu di `Tuang-Login` dan `Tuang-Info`. Pesan prefill WhatsApp disalin dari `E-Commerce/bingkis-hampers/src/components/ShowcaseCTA.tsx`. Logo mengikuti `Logo.tsx` di `E-Commerce/kirana-parfum`.

## 12. Urutan pengerjaan

Selesaikan dan cek satu tahap sebelum lanjut.

| Tahap             | Isi                                                                    | Selesai bila                                           |
| ----------------- | ---------------------------------------------------------------------- | ------------------------------------------------------ |
| 1. Fondasi        | Project, token, font, komponen `ui/`, file konten, aset                | Halaman contoh komponen cocok dengan canvas            |
| 2. Aturan         | Semua `lib/` murni dan uji bagian 6.6                                  | Semua uji lolos sebelum ada layar                      |
| 3. Data           | Skema Dexie, `lib/aksi/`, data contoh                                  | Uji aksi lolos dengan `fake-indexeddb`                 |
| 4. Alur utama     | Login, Buka shift, Pesanan, Racik, Bayar, Selesai, untuk tablet dan HP | Pesanan S3 selesai dari awal sampai Lunas              |
| 5. Antrian        | Antrian racik, Panggil, `/antrian`, status tersambung                  | Dua jendela berjalan bersama                           |
| 6. Kasus khusus   | Bahan habis, ganti menu, ojol, stamp, batalkan                         | Skenario S10 sampai S13 lolos                          |
| 7. Kelola shift   | Riwayat, Kas, Tutup shift, Laporan                                     | Angka S15 cocok                                        |
| 8. Data dan cetak | Cadangan, CSV, error penyimpanan, stiker, struk                        | Cadangan, reset, pulihkan mengembalikan data yang sama |
| 9. Rapikan        | Aksesibilitas, 320 px, reduced motion, README                          | Kriteria bagian 14 terpenuhi                           |

**Pesan pembuka untuk Claude Code:**

```text
Bangun aplikasi Tuang sesuai PRD-Tuang.md. Baca PRD sampai selesai dulu, lalu Storyboard-Juice-Bar.md
bagian Keputusan Alan, 5, 6, dan 7. Canvas ada di folder canvas/, baca canvas.json lalu layar yang
sedang dikerjakan saja, sesuai peta di PRD bagian 2.4. Abaikan page Arsip.
Kerjakan tahap 1 di PRD bagian 12, lalu berhenti dan laporkan hasilnya.
Bila PRD dan canvas bertentangan, ikuti PRD bagian 1.2. Bila PRD tidak menjawab, tanya, jangan menebak.
```

## 13. Deploy

1. Folder kerja mengikuti pola tema lain. Nomor tema dan port belum ditentukan, lihat bagian 15.
2. Cek versi Node di VPS lebih dulu. Next.js 16 butuh 20.9 atau lebih baru. **Jangan menaikkan Node global** bila app lain memakainya; pasang versi terpisah untuk Tuang.
3. Di `/www/wwwroot/temaN.allfilldev.com`: `pnpm install --frozen-lockfile && pnpm build`.
4. `pm2 start node_modules/next/dist/bin/next --name temaN-allfilldev -- start -p <port> -H 127.0.0.1`, lalu `pm2 save`.
5. Proxy nginx dan SSL seperti tema lain. HTTPS wajib, karena penyimpanan permanen dan `wakeLock` hanya bekerja di HTTPS.
6. Tidak ada `.env`, database, atau cron. Jangan menjalankan `pm2 update` atau restart app lain.

**Risiko saat rilis:** data pengguna terikat pada domain. Mengganti domain berarti data lama tidak terbaca. Perubahan skema wajib memakai `db.version(n).upgrade()`.

## 14. Kriteria selesai

1. `pnpm build`, `pnpm test`, dan pemeriksaan tipe lolos. Tidak ada error di console.
2. Pesanan S3 selesai dalam 12 ketukan di tablet dengan total Rp88.000 dan kembalian Rp12.000.
3. Semua uji 6.6 lolos.
4. Ketukan ganda di "Selesai" hanya membuat satu transaksi dan satu nomor.
5. Muat ulang tab di tengah pesanan tidak menghilangkan keranjang. Muat ulang `/antrian` menampilkan nomor yang benar.
6. Panggil di jendela kasir muncul di `/antrian` dalam 1 detik. Menutup `/antrian` memunculkan pita di kasir.
7. Mangga habis: 5 menu mati, gelas di keranjang menahan Bayar, pesanan 021 dan 023 bisa diganti, dan laci berubah sesuai cara bayarnya.
8. Batalkan mengeluarkan transaksi dari penjualan, antrian, dan stamp sekaligus.
9. Tutup shift, Laporan, dan CSV menghasilkan angka yang sama untuk hari yang sama.
10. Unduh cadangan, Reset, lalu Pulihkan mengembalikan jumlah transaksi, kas, dan kartu stamp yang sama.
11. Mode penyamaran yang memblokir penyimpanan menampilkan layar diblokir. Simulasi penyimpanan penuh tidak menghilangkan transaksi terakhir.
12. Stiker keluar satu halaman per gelas berukuran 40 × 30 mm di pratinjau cetak Chrome. **Uji di printer label sungguhan sebelum diklaim bisa mencetak.**
13. Tampilan 1280 × 800, 390 × 844, dan 320 × 568 cocok dengan canvas, tanpa teks terpotong.
14. Lighthouse aksesibilitas minimal 90 di `/` dan `/kasir`.
15. Tidak ada em dash, klaim kesehatan, logo bank, atau logo aplikasi ojol.

## 15. Perlu keputusan Alan

| No  | Hal                                                     | Dipakai bila tidak ada jawaban |
| --- | ------------------------------------------------------- | ------------------------------ |
| 1   | Next.js 16 atau tetap 15.5 seperti tema lain            | Next.js 16                     |
| 2   | Nomor tema, port, dan folder kerja                      | Harus dijawab sebelum deploy   |
| 3   | Pesanan ojol wajib mengisi nomor aplikasi               | Wajib                          |
| 4   | Gelas pengganti tidak boleh Racik sendiri atau Tambahan | Tidak boleh                    |
| 5   | Tahan pesanan saat pembeli belum siap bayar             | Tidak dibuat di versi pertama  |
| 6   | Bisa dibuka tanpa internet (service worker)             | Tidak dibuat di versi pertama  |
| 7   | Lottie blender                                          | Frame diam                     |
