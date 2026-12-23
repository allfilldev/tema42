# Storyboard Tuang: kasir juice bar

23 Desember 2026 · Alan

Storyboard alur kasir sebelum mockup. Semua nama, harga, dan angka adalah contoh yang nanti diambil dari file konten. Dokumen ini menggantikan arah desain di `juice-bar/Prompt-Design-Juice-Bar-POS.md`. Dokumen itu memakai ulang kerangka Pentol, sedangkan brief terbaru meminta tema yang terasa beda.

Mockup: https://claude.ai/artifact/YN8ucLRqZdaYVyzHDBX5gJ, page **Tuang** (64 layar, 32 di antaranya HP). Versi 1 dan 2 ada di page **Arsip** dan tidak dibangun. Bila berbeda, tampilan mengikuti mockup dan perilaku mengikuti dokumen ini.

### Keputusan Alan (23 Desember 2026)

| Hal | Keputusan |
| --- | --- |
| Nama | **Tuang** |
| Palet | **Es Batu**, digeser ke #22E3EA. Hanya untuk isian tombol dengan teks gelap. Tautan dan teks di atas putih memakai #00586B. Magenta tidak dipakai |
| Font | **Gabarito**, angka tabular |
| Pesanan | Satu gelas satu baris dengan panel kustom selalu terbuka di tablet. Di HP memakai sheet |
| Bahan habis, sudah dibayar | Ganti ke menu seharga sama atau lebih murah, atau batalkan. Selisih dikembalikan tunai dan tercatat di transaksi, bukan kas keluar |
| Cetak | Stiker adalah cetakan utama. Struk hanya bila diminta, bawaan mati |
| /antrian | Untuk laptop atau PC dengan dua monitor. Di tablet, nomor besar saat Panggil |
| Teks UI | Meta tidak disambung titik tengah. Struk dan stiker boleh |
| Gambar | **Foto** untuk menu, daftar pesanan, buah di Racik sendiri, dan Bahan habis. **Ilustrasi** untuk gelas yang sedang dikustom, hasil racikan, Login, dan layar kosong |

## 1. Gagasan utama

**Satu gelas = satu baris = satu stiker.** Setiap ketukan menu membuat satu gelas. Gelas itu punya pilihannya sendiri di keranjang, di antrian racik, dan di stiker. Tidak ada baris "4x" yang harus dipecah dulu, jadi peracik tidak perlu menebak gelas mana yang tanpa gula.

**Yang ditulis hanya yang beda dari biasanya.** Gula normal dan es normal tidak ditampilkan. "Tanpa gula" tampil tebal. Aturan ini sama di keranjang, antrian, dan stiker.

### Beda dengan Pentol

| Hal | Pentol | Juice bar |
| --- | --- | --- |
| Pusat alur | Meja dan open bill | Nomor panggil, bayar di depan |
| Isi keranjang | Baris dengan jumlah, bisa "Pisah 1 porsi" | Satu baris per gelas, bisa "Gandakan" |
| Pilihan detail | Sheet yang dibuka dan ditutup | Panel kustom selalu terbuka di bawah grid |
| Grid tablet | Satu kolom per kategori, foto kecil, 4 kolom | Satu baris per kategori, 6 kolom |
| Panel kanan | Gelap | Putih, tanpa kartu |
| Setelah bayar | Selesai | Masuk antrian, diracik, dipanggil |
| Kertas | Struk dan tiket dapur | Struk dan stiker gelas |
| Layar pembeli | Tidak ada | /antrian |
| Habis | Per menu | Per bahan |

## 2. Pola dari referensi

| Referensi | Yang dipelajari | Dipakai sebagai |
| --- | --- | --- |
| Loyverse | Layar dapur menampilkan item, pilihan, catatan, dan warna menurut lama tunggu. Layar pelanggan menampilkan total dan kembalian. Loyalty bisa dicari dengan nomor telepon | Penanda lama tunggu di antrian, stamp lewat nomor HP |
| Boost Juice | "Build your own juice" berdiri sebagai pilihan sendiri, bukan tersembunyi di menu lain | Ubin Racik sendiri sejajar dengan menu |
| Youtap | Riwayat, ringkasan harian, dan pesanan online dalam satu aplikasi kasir | Kanal ojol masuk ke laporan yang sama |
| Re.juve | Nama paketnya banyak memakai janji kesehatan | Contoh yang dihindari. Menu diberi nama sesuai buahnya |

Batas riset: beranda Boost Juice, Youtap, dan Re.juve tidak memuat alur kasir atau rincian kustomisasi. Kolom Loyverse dan Boost dilengkapi dari halaman produk dan toko aplikasi mereka. Tampilan aplikasi kasirnya tidak dilihat langsung.

## 3. Tata letak

### 3.1 Tablet landscape 1280 × 800

```text
+--------------------------------------------------------------------------------+
| Tuang Juice Bar      Pesanan  Antrian 4  Riwayat  Laporan  Info     Kas  Bahan habis |  64
+-------------------------------------------------------------+------------------+
| Jus      [Alpukat][Mangga ][Jambu  ][Jeruk  ][Semangka][B.naga] | Berikutnya  018 |
| Buah                                                        | [Dinda         ] |
| Campur   [Nanas J][Apel N ][Mangga N][Melon S][Sirsak M][Jambu S]| [Ambil][Ojol A][B]|
| Smoothie [Strob P][Mangga Y][B.naga P][Alp Kopi][Pis Cok][Mangga S]|------------------|
| Sayur    [Wortel J][Tomat W][Apel S ][Bayam N ][ RACIK SENDIRI ]| 1 Jus Mangga Besar|
| Tambahan [Salad ][Potongan][Kelapa ][Air    ]                |   gula sedikit   |
|-------------------------------------------------------------| 2 Jus Alpukat    |
| Jus Mangga, gelas 1                  [Gandakan]  [Hapus]    |   TANPA ES       |
| [Reguler][Besar] [Gula normal][Sedikit][Tanpa] [Es normal][Sedikit][Tanpa]     |
| [Chia][Nata][Yogurt][Selasih][Madu]  [Es dipisah][Tanpa sedotan]| 5 gelas          |
|                                                             | Rp88.000 [BAYAR] |
+-------------------------------------------------------------+------------------+
                          900 px                                      380 px
```

- **Grid:** satu baris per kategori, enam kolom, semua menu terlihat tanpa tab dan tanpa gulir. Tinggi ubin menu sekitar 96 px, ubin Tambahan 56 px.
- **Panel kustom** selalu ada di bawah grid dan berlaku untuk gelas yang sedang aktif. Gelas yang baru ditambah otomatis aktif. Tidak ada yang perlu dibuka atau ditutup.
- **Panel kanan:** nomor berikutnya, nama, kanal, daftar gelas, total, Bayar.
- **Tutup shift dan Kunci** ada di Info supaya tidak tersentuh saat ramai.

### 3.2 HP portrait (320 sampai 414 px)

```text
+------------------------------+
| 018  [Dinda        ]  [menu] |
| [Jus Buah][Campur][Smoothie] |  digulir ke samping
| [Alpukat 15.000][Mangga 14.000]
| [Jambu  12.000][Jeruk 12.000]|  2 kolom
| ...                          |
| Jus Mangga, gelas 1  [Ubah]  |  gelas aktif
| 5 gelas  Rp88.000   [BAYAR]  |
+------------------------------+
```

"Ubah" membuka panel kustom dari bawah dengan isi yang sama seperti di tablet. Di lebar 320 px, kelompok Gula dan Es masing-masing satu baris penuh.

### 3.3 Layar antrian 1920 × 1080 (/antrian)

```text
+----------------------------------+-----------------------------+
| Silakan ambil                    | Sedang diracik              |
|                                  |                             |
|   018                            |  019     020     021        |
|   Dinda                          |                             |
|                                  |                             |
|   016      015                   |                             |
+----------------------------------+-----------------------------+
```

- Nomor yang baru dipanggil berukuran sekitar 420 px, nomor lain minimal 160 px. Di monitor 24 inci, tinggi angka 160 px kira-kira 3 cm. Ini perkiraan dan perlu dicek di monitor sungguhan dari jarak 3 meter.
- Pesanan yang masih Menunggu tidak ditampilkan, sesuai brief.
- Maksimal 6 nomor per sisi. Sisanya ditulis "dan 3 lainnya".

## 4. Data contoh

Usaha contoh: **Tuang Juice Bar** (fiktif), 1 kasir (Wulan) dan 1 peracik (Raka), ramai pukul 15.00 sampai 18.00.

| Kategori | Menu | Bahan |
| --- | --- | --- |
| Jus Buah | Alpukat 15.000, Mangga 14.000, Jambu 12.000, Jeruk 12.000, Semangka 10.000, Buah Naga 15.000 | sesuai nama |
| Campur | Nanas Jahe 14.000, Apel Nanas 14.000, Mangga Nanas 16.000, Melon Semangka 13.000, Sirsak Mangga 16.000, Jambu Stroberi 17.000 | sesuai nama |
| Smoothie | Stroberi Pisang 20.000, Mangga Yogurt 22.000, Buah Naga Pisang 21.000, Alpukat Kopi 23.000, Pisang Cokelat 20.000, Mangga Stroberi 23.000 | sesuai nama + yogurt |
| Sayur | Wortel Jeruk 14.000, Tomat Wortel 13.000, Apel Seledri 15.000, Bayam Nanas 16.000 | sesuai nama |
| Tambahan | Salad Buah 18.000, Buah Potong 10.000, Kelapa Muda 12.000, Air Mineral 4.000 | diisi di file konten |

- **Ukuran:** Reguler (bawaan), Besar +5.000.
- **Gula dan es:** normal (bawaan), sedikit, tanpa. Harga tetap.
- **Catatan cepat:** Es dipisah, Tanpa sedotan. Menggantikan catatan bebas supaya kasir tidak perlu mengetik.
- **Topping:** Chia +3.000, Nata +3.000, Yogurt +5.000, Selasih +2.000, Madu +3.000.
- **Racik sendiri:** dasar 8.000 + harga tiap buah + ukuran. Contoh harga buah: Pisang 3.000, Jeruk 4.000, Mangga 5.000, Alpukat 6.000, Stroberi 7.000.
- **Kanal:** Ambil langsung, Ojol A (+20%), Ojol B (+20%). Hasil dibulatkan ke atas ke Rp500. Persen, pembulatan, dan harga khusus per menu diatur di file konten.

## 5. Storyboard adegan

### S1 · Layar awal dan PIN
- **Layar:** nama usaha, jam, keypad 4 digit (tombol 72 px), "PIN demo: 1234".
- **Pertama kali dibuka:** "Mulai dengan data contoh" atau "Mulai kosong".
- **Teks:** "PIN hanya mengunci layar, bukan pengaman data."
- ShowcaseCTA hanya ada di sini dan di Info.

### S2 · Buka shift
- **Isi:** tagline "Buah sudah dicuci, blender siap.", pilih kasir, modal Rp200.000 dengan tombol 100rb, 200rb, 300rb, dan Nominal lain.
- **Bahan yang masih habis dari kemarin** tampil sebagai daftar dengan tombol "Sudah ada lagi" per bahan.
- **Nomor antrian** mulai lagi dari 001 pada shift pertama di tanggal baru. Shift kedua di hari yang sama melanjutkan nomor. Shift yang lewat tengah malam tidak mengubah nomor di tengah jalan.

### S3 · Pesanan cepat, 5 gelas dengan kustom berbeda
Dinda memesan untuk teman kantornya. Nama diketik sekali di panel kanan.

| Gelas | Ketukan | Hasil | Harga |
| --- | --- | --- | --- |
| 1 | Mangga, Besar, Gula sedikit | Jus Mangga Besar, gula sedikit | 19.000 |
| 2 | Alpukat, Tanpa es | Jus Alpukat, tanpa es | 15.000 |
| 3 | Stroberi Pisang, Chia | Stroberi Pisang + chia | 23.000 |
| 4 | Jambu, Tanpa gula, Es sedikit | Jus Jambu, tanpa gula, es sedikit | 12.000 |
| 5 | Wortel Jeruk, Besar | Wortel Jeruk Besar | 19.000 |

- **Total Rp88.000 dalam 12 ketukan**, tanpa satu pun sheet dibuka.
- **Gelas yang sama:** ketuk menu lagi, atau "Gandakan" untuk menyalin gelas beserta kustomnya.
- **Mengubah gelas lama:** ketuk barisnya di panel kanan. Panel kustom pindah ke gelas itu dan judulnya ikut berganti ("Jus Alpukat, gelas 2").
- **Hapus** langsung berlaku, dengan toast "Jus Alpukat dihapus. Urungkan" selama 4 detik.
- **Warna pilihan:** pilihan bawaan yang aktif berwarna abu, pilihan yang diubah berwarna biru es. Sekali lirik terlihat apa yang beda.
- **Motion:** baris baru muncul di keranjang, 160 ms. Tidak ada animasi terbang dari grid.
- **Keranjang kosong:** "Blender siap. Ketuk menu untuk mulai."

### S4 · Racik sendiri
- **Ketuk "Racik sendiri".** Grid berganti menjadi daftar buah dengan harga per buah. Panel kanan tetap di tempat.
- **Pilih 2 atau 3 buah.** Harga berjalan ditulis lengkap: "Dasar 8.000 + Mangga 5.000 + Stroberi 7.000".
- Setelah 3 buah, buah lain tidak bisa dipilih dan muncul teks "Maksimal 3 buah."
- **"Tambah gelas"** aktif mulai 2 buah. Grid menu kembali dan gelas baru langsung aktif di panel kustom.
- **Contoh:** Mangga + Stroberi, Besar: 8.000 + 5.000 + 7.000 + 5.000 = **Rp25.000**. Di stiker tertulis "RACIK: Mangga + Stroberi".
- Buah yang habis tidak muncul di daftar.

### S5 · Bayar tunai
- **Contoh:** nomor 018, Rp88.000.
- **Tombol cepat** Uang pas, 10rb, 20rb, 50rb, 100rb. Tiap ketukan menambah dan rinciannya tampil. "Ulang" mengosongkan.
- **100rb** diketuk. **Kembalian Rp12.000** tampil 88 px.
- **"Selesai"** mengunci nomor 018, menyimpan transaksi, dan mengirim 5 gelas ke antrian. Nomor baru dikunci di titik ini, jadi pesanan yang batal di depan kasir tidak membuat nomor melompat.
- **Motion:** angka kembalian muncul, 160 ms.

### S6 · Bayar QRIS dan campur
- **QRIS, nomor 019 (Racik sendiri, Rp25.000):** gambar QRIS statis dan nominal besar. Teks: "Cek notifikasi masuk di HP usaha dulu. Aplikasi ini tidak bisa mengecek pembayaran QRIS." Tombol **"Sudah masuk Rp25.000"** dan "Belum masuk, kembali".
- **Campur, nomor 020 (Mangga Yogurt 22.000 + Alpukat Kopi 23.000 = Rp45.000):** bagian QRIS Rp30.000 dikonfirmasi lebih dulu, sisa tunai Rp15.000. Diterima 20rb, kembalian **Rp5.000**.

### S7 · Struk dan stiker gelas
- **Setelah bayar:** nomor besar "018 Dinda", dengan tombol "Cetak 5 stiker" (utama), "Pesanan baru", dan "Cetak struk" (kecil, bila pembeli minta).
- **Stiker 40 × 30 mm:**

```text
+-----------------------------+
| 018               1 dari 5  |
| Dinda                       |
| JUS MANGGA BESAR            |
| GULA SEDIKIT                |
+-----------------------------+
```

- **Struk 58 mm:** nama usaha, nomor antrian besar, gelas dengan kustom dan harga, total, cara bayar, kembalian, stamp (bila ada).
- **Biasanya cukup satu dialog cetak**, yaitu stiker. Struk memakai dialog kedua karena satu dialog hanya untuk satu printer. "Cetak struk juga" di Info mati secara bawaan.
- **Gagal cetak:** "Cetak ulang stiker" tersedia per pesanan dan per gelas di Antrian dan Riwayat.
- **Nama panjang** dipotong satu baris. **Kustom tidak pernah dipotong:** ukuran hurufnya mengecil sampai batas minimum, lalu lanjut ke stiker kedua bertanda "lanjutan".

### S8 · Antrian racik sampai Panggil
- **Tiga kelompok:** Menunggu, Diracik, Siap. Pesanan terlama di atas.
- **Isi pesanan:** nomor besar, nama, lama tunggu, dan daftar gelas. Kustom ditulis tebal. Ketuk gelas untuk menandainya selesai (opsional).
- **Tombolnya selalu satu per pesanan:** "Mulai racik", lalu "Panggil", lalu "Sudah diambil".
- **"Panggil"** mengubah status menjadi Siap dan mengirim nomor ke layar antrian sekaligus. Tablet kasir menampilkan nomor besar selama 5 detik dan bisa ditutup dengan ketukan.
- **"Panggil lagi"** tersedia di kelompok Siap.
- **Lama tunggu** lebih dari 10 menit ditandai ikon jam dan teks "12 menit". Batasnya diatur di file konten.
- **Tambahan yang tidak ada di brief:** "Sudah diambil". Tanpa aksi ini, nomor Siap menumpuk di layar pembeli.

### S9 · Layar antrian pembeli
- **Dibuka** dari Info lewat "Buka layar antrian", lalu digeser ke monitor kedua dan dibuat layar penuh.
- **Saat dipanggil:** nomor lama keluar dulu, lalu 018 masuk besar (transform dan opacity, 200 ms). Ini satu-satunya momen gerak yang menonjol di tema ini.
- **Dua panggilan berdekatan** diantre, masing-masing tampil minimal 5 detik.
- **Nama pembeli** bisa disembunyikan dari pengaturan.
- **Kosong:** satu Lottie dan teks "Belum ada antrian. Pesan dulu, yuk."
- **Lottie yang dibutuhkan:** blender transparan dari depan, isi berputar pelan, loop 3 sampai 4 detik tanpa sambungan yang terlihat, latar transparan, tanpa wajah atau teks, di bawah 100 KB. Untuk reduced motion dipakai satu frame diam.

### S10 · Mangga habis di jam ramai
- **Ketuk "Bahan habis"**, lalu "Mangga". Sebelum disimpan, tampil dampaknya: "5 menu tidak bisa dipilih: Jus Mangga, Mangga Nanas, Sirsak Mangga, Mangga Yogurt, Mangga Stroberi."
- **Grid:** ubin kelima menu tetap di posisinya, abu, bertuliskan "Mangga habis". Di Racik sendiri, mangga hilang dari daftar.
- **Keranjang yang sedang diisi:** gelas mangga ditandai "Mangga habis, ganti menu". Bayar tidak aktif sampai gelas itu diganti atau dihapus.
- **Pesanan yang sudah dibayar dan belum diracik:** muncul "2 pesanan di antrian memakai mangga: 021 dan 023" dengan tombol "Lihat".
- **Pilihan 1, "Ganti menu":** hanya menu dengan harga gelas sama atau lebih murah. Kustom dipertahankan. Contoh 023: Mangga Yogurt 22.000 menjadi Stroberi Pisang 20.000, kembali tunai **Rp2.000**. Stiker dicetak ulang.
- **Pencatatan:** gelas lama, gelas baru, jam, alasan, dan selisih disimpan di transaksi 023. Penjualan menjadi 20.000. Tidak muncul di Kas.
- **Pilihan 2, "Batalkan transaksi":** seperti S13 dengan alasan Bahan habis.
- **Pesanan ojol:** selisih tidak dikembalikan tunai karena uangnya dibayar lewat aplikasi. Penjualan tetap sebesar yang dibayar di aplikasi.
- **Topping juga bahan.** Yogurt habis mematikan topping Yogurt dan semua smoothie yang memakainya.

### S11 · Pesanan ojol
- **Pilih kanal "Ojol A".** Harga di grid langsung berganti ke harga kanal. Label kanal tampil jelas di panel kanan.
- **Isi nomor pesanan aplikasi:** 4821. Kolom nama menjadi opsional.
- **Contoh, nomor 021:** Jus Mangga 14.000 menjadi 17.000, Jus Jeruk 12.000 menjadi 14.500. Total **Rp31.500**.
- **Bayar:** bawaan "Dibayar lewat aplikasi", tidak masuk laci. Bisa diganti ke Tunai bila pengemudi membayar di tempat.
- **Stiker dan antrian** menampilkan 021 dan "Ojol A 4821", karena pengemudi menyebut nomor aplikasinya.
- **Kanal diganti di tengah pesanan:** harga dihitung ulang dan perubahan totalnya ditulis.

### S12 · Kartu stamp sampai gratis
- **Tombol "Stamp"** di panel kanan, lalu ketik nomor HP. Belum terdaftar: isi nama dan simpan.
- **Contoh:** Bu Rina punya 9 stamp. Pesanannya Jus Alpukat 15.000 dan Jus Jambu 12.000. Muncul "1 gelas gratis bisa dipakai".
- **"Pakai sekarang"**, lalu pilih gelas alpukat. Total menjadi **Rp12.000**. Setelah bayar: 9 dipakai, 1 stamp baru, saldo **1**.
- **Aturan bawaan:** 1 stamp per gelas yang dibayar. Gelas gratis, Tambahan, dan pesanan ojol tidak mendapat stamp. Yang gratis adalah harga menu Reguler; ukuran Besar dan topping tetap dibayar.
- **Pesanan 5 gelas yang melewati angka 9:** jatah gratis dipakai pada pesanan berikutnya.
- **Teks:** "Data stamp hanya ada di perangkat ini. Nomor HP ikut tersimpan di file cadangan." Data pelanggan bisa dihapus satu per satu.

### S13 · Batalkan transaksi
- **Riwayat**, pilih 016 (Rp27.000, tunai), lalu "Batalkan".
- **Alasan wajib:** Salah input, Pembeli batal, Bahan habis, Tercatat dua kali, Lainnya (wajib diisi).
- **"Uangnya dikembalikan lewat":** Tunai dari laci, Transfer, atau Belum. Hanya "Tunai dari laci" yang mengurangi laci.
- **Hasil:** transaksi tetap ada dengan label "Dibatalkan", hilang dari antrian dan layar pembeli, dan stamp-nya ditarik. Nomor 016 tidak dipakai ulang.
- **Tombol konfirmasi** bergaya garis dengan ikon dan teks "Batalkan Rp27.000". Letaknya jauh dari Bayar.

### S14 · Kas keluar dan masuk
- **Pilih** Kas keluar atau Kas masuk, isi nominal, lalu chip Es batu, Galon, Buah dadakan, Tambah receh, atau tulis sendiri.
- **Contoh hari ini:** Es batu 20.000, Galon 22.000, Buah dadakan 35.000 (keluar **77.000**). Tambah receh 50.000 (masuk).

### S15 · Tutup shift dengan selisih
- **Cek dulu:** "2 pesanan masih di antrian." dengan "Lihat antrian" atau "Tetap tutup".
- **Hitung laci** per pecahan atau total langsung.

| Baris | Rp |
| --- | --- |
| Modal awal | 200.000 |
| Tunai diterima dari pembayaran | 771.000 |
| Dikembalikan, batal 016 | −27.000 |
| Dikembalikan, ganti menu 023 | −2.000 |
| Kas masuk | 50.000 |
| Kas keluar | −77.000 |
| **Seharusnya di laci** | **915.000** |
| Dihitung | 912.000 |
| **Selisih** | **Kurang 3.000** |

- **Ringkasan:** penjualan Rp1.988.000, 71 transaksi, 1 dibatalkan. Tunai 742.000, QRIS 868.000, lewat aplikasi ojol 378.000. Menu terlaris dan jumlah gelas per ukuran.
- **Penutup:** "Blender istirahat. Sampai besok."

### S16 · Laporan per kanal
- **Rentang:** Hari ini, 7 hari, atau pilih tanggal.
- **Isi:** penjualan, jumlah gelas, penjualan per jam, terlaris, Reguler vs Besar, cara bayar.

| Kanal | Transaksi | Penjualan |
| --- | --- | --- |
| Ambil langsung | 53 | 1.610.000 |
| Ojol A | 11 | 245.000 |
| Ojol B | 7 | 133.000 |
| **Total** | **71** | **1.988.000** |

- **Catatan di layar:** "Penjualan ojol belum dipotong komisi aplikasi."

### S17 · Ekspor, impor, reset
- **Cadangkan:** satu file JSON berisi semua data. **Pulihkan:** ringkasan isi file tampil dulu, lalu konfirmasi "Ganti semua data di perangkat ini".
- **CSV:** Transaksi, dan Gelas terjual.
- **Pengingat** muncul bila belum dicadangkan lebih dari 7 hari.
- **Reset data demo:** konfirmasi dua langkah.

### S18 · Kosong dan error

| Keadaan | Teks | Aksi |
| --- | --- | --- |
| Antrian kosong | Semua gelas sudah diambil. | Ke Pesanan |
| Riwayat kosong | Belum ada transaksi di shift ini. | Ke Pesanan |
| Laporan kosong | Belum ada penjualan di tanggal ini. | Pilih tanggal lain |
| Penyimpanan penuh | Transaksi terakhir belum tersimpan. Datanya masih ditahan di layar ini. | Unduh cadangan, Hapus data lama, lalu simpan ulang otomatis |
| Penyimpanan diblokir | Browser ini tidak mengizinkan aplikasi menyimpan data. | Coba lagi, Pakai tanpa simpan (pita peringatan tetap) |
| Layar antrian terputus (di kasir) | Layar antrian tidak tersambung. Panggil nomor secara lisan dulu. | Buka lagi |
| Kasir terputus (di /antrian) | Nomor terakhir tetap tampil dengan catatan kecil "Menunggu kasir". | Tersambung sendiri |

## 6. Aturan yang dipegang

- **Harga gelas** = harga menu (atau aturan racik) + ukuran + topping, lalu penyesuaian kanal, lalu pembulatan.
- **Laci** dihitung dari uang yang benar-benar bergerak di shift itu: modal + tunai diterima (termasuk transaksi yang kemudian dibatalkan) − tunai dikembalikan + kas masuk − kas keluar. Transaksi batal yang uangnya belum dikembalikan tetap dihitung ada di laci.
- **Laporan setelah ganti menu:** penjualan = total baru. Menu terlaris menghitung gelas baru. Cara bayar memakai uang bersih.
- **Laporan setelah batal:** transaksi keluar dari penjualan, gelas, kanal, dan cara bayar, lalu muncul di hitungan "dibatalkan".

| Kasus | Dibayar | Penjualan | Tunai bersih | QRIS | Laci |
| --- | --- | --- | --- | --- | --- |
| Ganti menu, tunai | 22.000 tunai | 20.000 | 20.000 | 0 | +22.000 lalu −2.000 |
| Ganti menu, QRIS | 22.000 QRIS | 20.000 | −2.000 | 22.000 | −2.000 |
| Ganti menu, ojol | 17.000 aplikasi | 17.000 | 0 | 0 | 0 |
| Batal, kembali tunai | 27.000 tunai | 0 | 0 | 0 | +27.000 lalu −27.000 |
| Batal, belum kembali | 27.000 tunai | 0 | 0 | 0 | +27.000 |

- **Baris "Dikembalikan"** di tutup shift memakai shift saat uang keluar, bukan shift saat transaksi dibuat.
- **Status pesanan:** Menunggu, Diracik, Siap, lalu Diambil (keluar dari antrian). Dibatalkan bisa terjadi dari status mana pun.
- **Snapshot:** nama, harga, dan kustom disimpan di transaksi, jadi riwayat tidak berubah saat file konten diubah.

## 7. Batas teknis yang memengaruhi desain

1. **Monitor kedua dari tablet Android belum tentu bisa.** Banyak tablet hanya menampilkan salinan layar di monitor luar, bukan jendela kedua. Layar antrian paling aman di laptop atau PC dengan dua monitor, atau tablet yang punya mode desktop. Cadangannya adalah nomor besar di tablet kasir saat "Panggil" ditekan.
2. **BroadcastChannel tidak menyimpan pesan.** Saat dibuka atau dimuat ulang, /antrian membaca keadaan terakhir dari penyimpanan, lalu mendengarkan perubahan. Status tersambung diketahui dari sinyal berkala antara dua jendela.
3. **Ukuran stiker** diatur lewat `@page { size: 40mm 30mm; margin: 0 }`. Margin 0 wajib, karena Chrome bisa kembali ke ukuran kertas bawaan bila area isi habis dimakan margin. Hasil akhirnya tetap bergantung pada driver dan layanan cetak, jadi harus dites di printer label sungguhan.
4. **Nomor HP pelanggan** tersimpan tanpa enkripsi di browser dan di file cadangan.

Teks batas lain mengikuti brief: data hanya di perangkat ini, QRIS dikonfirmasi manual, ojol diinput manual, habis bukan hitungan gram, stamp tidak lintas cabang, PIN bukan pengaman, dan tidak ada klaim kesehatan.

## 8. Arah visual

**Warna buah hanya ada di foto dan gambar gelas.** Warna itu membantu mengenali menu dan tidak pernah dipakai untuk tombol atau status. Warna brand dipilih di luar warna buah.

### Palet: Es Batu

| Token | Hex | Dipakai untuk | Kontras |
| --- | --- | --- | --- |
| `es` | #22E3EA | Isian tombol utama dan pilihan yang diubah, selalu teks gelap | tinta di atasnya 11,07:1 |
| `es-tekan` | #0FC9D1 | Tombol utama saat ditekan | |
| `es-gelap` | #00586B | Tautan dan kustom gelas di latar terang | 8,05:1 di putih |
| `tinta` | #0E1B20 | Teks utama, panel gelap, segmen terpilih | 17,55:1 di putih |
| `teks-kedua` | #56636A | Label, harga satuan | di atas 5,5:1 di putih |
| `permukaan` | #F3F5F7 | Ubin menu, tombol keypad | |
| `garis` / `tepi` | #E1E6E9 / #7D8990 | Pemisah / tepi tombol | |

**Uji berdampingan (CIEDE2000):** #1FD6E8 berjarak 15,8 dari biru muda Haluan #4FB0E3 dan 30,4 dari teal Bulu #0B7A6E. Setelah digeser ke #22E3EA jaraknya 20,1 dan 31,9.

**Pengecualian yang perlu disetujui:** angka kembalian dan nomor panggil memakai `es` di atas `tinta` (11,07:1). Bukan isian tombol, tetapi juga bukan di atas putih.

Warna bersama:

| Dipakai untuk | Hex | Kontras |
| --- | --- | --- |
| Siap | #1E7A45 | 5,35:1 di putih, selalu dengan centang dan teks |
| Batalkan, Hapus | #C8341A | 5,30:1 di putih, selalu tombol garis dengan ikon |
| Menunggu, peringatan | #7A4D00 di #FFF4D6 | 6,63:1 |

### Font: Gabarito

Satu keluarga untuk semuanya, bobot 500, 700, 800, 900. Fitur `tnum` ada di file font, dan `font-variant-numeric: tabular-nums` dipakai di seluruh aplikasi. Font di-host sendiri di `src/fonts`.

### Bentuk

- **Ubin menu** radius 12. **Tombol** radius 10. **Panel pesanan dan daftar antrian** tanpa sudut membulat dan tanpa kartu, dipisah garis tipis.
- **Foto menu** (26) dipakai di ubin dan daftar pesanan, dengan gelas, sudut, dan cahaya yang sama. Latarnya abu #F4F4F6 supaya menyatu dengan ubin. Menu yang bahannya habis tampil tanpa foto.
- **Foto bahan** (20) berlatar transparan. Sepuluh buah dipakai di Racik sendiri, semuanya dipakai di Bahan habis. Bahan yang ditandai habis tampil tanpa foto. Tombol Racik sendiri memakai mangga, stroberi, dan buah naga.
- **Gelas ilustrasi** dipakai di panel kustom, bar gelas aktif di HP, dan hasil Racik sendiri. Satu bentuk untuk semua minuman, warna cairan mengikuti buahnya, dan gelas ikut berubah saat ukuran, es, atau topping dipilih. Item Tambahan memakai fotonya.
- **Prompt foto** ada di `juice-bar/Prompt-Generate-Gambar-Juice-Bar.md`, `Prompt-Gambar-Tuang-Tambahan.md`, `Prompt-Gambar-Tuang-Racik.md`, dan `Prompt-Gambar-Tuang-Bahan.md`.
- Tanpa gradient, tanpa bayangan kartu, tanpa label kapital kecil, tanpa titik tengah sebagai penyambung meta.

### Tagline

- Buka: "Buah sudah dicuci, blender siap." atau "Es penuh, gelas rapi, ayo buka."
- Kosong: "Blender siap. Ketuk menu untuk mulai."
- Tutup: "Blender istirahat. Sampai besok."

### Motion

| Momen | Gerak | Durasi |
| --- | --- | --- |
| Gelas masuk keranjang | Baris muncul | 160 ms |
| Kembalian | Angka muncul | 160 ms |
| Status antrian berubah | Pesanan keluar dari kelompok lama, lalu masuk ke yang baru | 120 + 120 ms |
| Nomor dipanggil (/antrian) | Nomor lama keluar, lalu nomor baru membesar masuk | 120 + 200 ms |

Hanya transform dan opacity. Pada reduced motion semuanya langsung berganti.

## 9. Hal terbuka

| No | Hal | Bawaan di mockup |
| --- | --- | --- |
| 1 | Biru es sebagai warna angka di panel gelap | Dipakai |
| 2 | Bunyi saat nomor dipanggil | Nyala, bisa dimatikan di Info |
| 3 | Tahan pesanan saat pembeli belum siap bayar | Belum ada |
| 4 | Tablet: kartu stamp untuk nomor baru (isi nama) dan Laporan kosong | Baru digambar di HP |
| 5 | Nomor tema dan port | Belum ditentukan |
