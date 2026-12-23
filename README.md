# Braga Juice

Tema kasir (POS) web All Fill Dev untuk juice bar. Aplikasi ini tidak punya backend: semua data tersimpan di IndexedDB browser, layar pembeli `/antrian` tersambung lewat BroadcastChannel, dan cetak memakai dialog cetak browser.

Spesifikasi lengkap ada di [`docs/PRD.md`](docs/PRD.md). Canvas dan storyboard ada di `docs/paket/`. Dokumen sumber itu masih memakai nama lama "Tuang"; nama tampil aplikasi sekarang "Braga Juice".

## Fitur

- **Pesanan:** grid menu, kustom per gelas, racik sendiri, kanal ojol, dan kartu stamp "beli 9, gratis 1".
- **Bayar:** tunai, QRIS (dikonfirmasi manual), campur, dan lewat aplikasi. Stiker gelas 40 × 30 mm tercetak otomatis.
- **Antrian racik:** Menunggu, Diracik, dan Siap, dengan Panggil yang tampil di layar pembeli `/antrian`.
- **Kasus khusus:** bahan habis, ganti menu setelah bayar, dan batalkan dengan pengembalian uang.
- **Kelola shift:** Riwayat, Kas, Tutup shift (hitung per pecahan atau total langsung), Laporan, dan Info.
- **Data:** cadangan JSON, pulihkan, CSV, reset data demo, dan penanganan penyimpanan diblokir atau penuh.
- **Tata letak:** tablet dan desktop (1024 px ke atas, mengisi layar), serta HP (320 sampai 1023 px).

## Menjalankan

Butuh Node 20.9 atau lebih baru dan pnpm.

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

PIN demo: kasir `1234` (Wulan), owner `4321` (Pemilik). Saat pertama dibuka, pilih "Mulai dengan data contoh" atau "Mulai kosong".

### Role dan panel owner

- **Kasir**: Pesanan, Antrian, Riwayat hari ini, Kas, Bahan habis, Tutup shift, Kunci, dan Buka layar antrian.
- **Owner**: semua halaman kasir, ditambah Laporan dan panel `/owner`:

  | Halaman | Isi |
  | --- | --- |
  | `/owner` | Ringkasan hari ini dan status shift |
  | `/owner/menu` | Menu, harga, kategori, bahan menu, foto, urutan, dan Kembalikan menu bawaan |
  | `/owner/pilihan` | Harga ukuran Besar, topping, catatan gelas, dan aturan Racik sendiri |
  | `/owner/bahan` | Bahan, warna cairan, foto, dan status aktif |
  | `/owner/usaha` | Nama dan alamat usaha, kanal ojol (persen dan harga khusus), modal, uang cepat, pembulatan, target stamp, dan aturan lain |
  | `/owner/akun` | Akun kasir dan owner, PIN, dan status aktif |
  | `/owner/data` | Cadangan, pulihkan, CSV, reset data demo, dan pengaturan cetak dan layar |

- Setiap akun punya PIN sendiri, disimpan sebagai hash SHA-256 bergaram.
- Menu, bahan, topping, catatan, dan kanal yang pernah dipakai transaksi hanya bisa dinonaktifkan, tidak dihapus. Transaksi lama menyimpan nama dan harga saat dijual.
- Perubahan dari owner langsung berlaku di semua tab kasir di browser yang sama, tanpa muat ulang.
- Foto unggahan dipotong persegi, diperkecil ke 512 px, dan disimpan di IndexedDB.
- Tanpa backend, pemisahan role hanya berlaku di aplikasi. Data tetap bisa dibaca dari DevTools browser, jadi PIN tidak bisa dijadikan pengaman data.

| Perintah | Isi |
| --- | --- |
| `pnpm dev` | Server pengembangan |
| `pnpm build` lalu `pnpm start` | Build dan server produksi |
| `pnpm build:export` | Ekspor statis ke `out/` (`output: 'export'`) |
| `pnpm typecheck` | Pemeriksaan tipe |
| `pnpm lint` | ESLint |
| `pnpm test` | Uji unit Vitest: aturan hitung PRD 6.6, aksi Dexie, cadangan, CSV, stiker |
| `pnpm test:e2e` | Uji e2e Playwright di build produksi (port 3200) |
| `pnpm qris` | Buat ulang `public/qris-contoh.svg` (QR berisi teks CONTOH) |

### Uji e2e

```bash
pnpm exec playwright install chromium   # sekali saja
pnpm build
pnpm test:e2e
```

Uji e2e menyalakan `pnpm start` di port 3200 bila belum ada server di sana. Untuk memakai server lain, isi `E2E_URL=http://127.0.0.1:3100`. Setiap uji gagal bila ada error di console. Cakupannya:

- Pesanan S3 sampai Rp88.000 dengan kembalian Rp12.000, ketukan ganda di Selesai, dan muat ulang keranjang.
- Stiker satu halaman per gelas 40 × 30 mm di PDF pratinjau cetak.
- Dua jendela: Panggil muncul di `/antrian` dalam 1 detik, dan menutup `/antrian` memunculkan pita di kasir.
- Mangga habis dan ganti menu, serta batalkan.
- Tutup shift dengan selisih, dengan Laporan dan CSV yang cocok.
- Cadangan, reset, dan pulihkan.
- Penyimpanan penuh dan penyimpanan diblokir.
- Aksesibilitas dengan axe-core di semua halaman, tablet dan HP.

### Mencoba keadaan khusus

- **Penyimpanan penuh:** jalankan `sessionStorage.setItem('braga-simulasi-penuh', '1')` di console, lalu bayar satu pesanan. Simulasi ini hilang setelah "Hapus data lebih dari 90 hari".
- **Layar pembeli:** buka Info, lalu "Buka layar antrian". Layar ini berjalan di browser dan profil yang sama, idealnya di monitor kedua.
- **Cetak:** stiker memakai `@page 40mm 30mm`, sedangkan struk dan ringkasan shift memakai `@page 58mm auto`. Pilih printer yang sesuai di dialog cetak. **Uji di printer label sungguhan sebelum diklaim bisa mencetak.**

## Struktur

```text
src/
  app/            rute: / (Login), /kasir/*, /antrian
  components/     layar per fitur (kasir, antrian, riwayat, kas, shift, laporan, info, cetak) dan ui/
  content/        usaha.ts, menu.ts, teks.ts, site.ts: data usaha dan teks, ubah di sini
  lib/            aturan murni (harga, bayar, shift, laporan, stiker, csv) dan db.ts (Dexie)
  lib/aksi/       semua penulisan data, satu transaksi Dexie per aksi
  store/          keranjang dan ui (zustand)
tests/unit/       Vitest
tests/e2e/        Playwright
```

Uang selalu bilangan bulat rupiah. Tanggal usaha dihitung di zona Asia/Jakarta.

Menu, harga, bahan, kanal, dan aturan usaha dibaca dari katalog aktif (`src/lib/katalog.ts`), yang disimpan di `meta.katalog`. File di `src/content/` hanya berisi nilai bawaan dan data contoh.

## Deploy (aaPanel, pm2)

Nomor tema, port, dan folder kerja belum ditentukan (PRD 15.2). Ganti `N` dan `<port>` di bawah.

1. **Cek versi Node di VPS.** Next.js 16 butuh 20.9 atau lebih baru. Jangan menaikkan Node global bila app lain memakainya; pasang versi terpisah untuk tema ini.
2. **Build:** di `/www/wwwroot/temaN.allfilldev.com`, jalankan:

   ```bash
   pnpm install --frozen-lockfile && pnpm build
   ```

3. **Jalankan:**

   ```bash
   pm2 start node_modules/next/dist/bin/next --name temaN-allfilldev -- start -p <port> -H 127.0.0.1
   pm2 save
   ```

4. **Proxy dan SSL:** pasang proxy nginx dan SSL seperti tema lain. HTTPS wajib, karena penyimpanan permanen dan `wakeLock` hanya bekerja di HTTPS.
5. **Tanpa infrastruktur tambahan:** tidak ada `.env`, database, atau cron. Jangan menjalankan `pm2 update` atau me-restart app lain.

**Risiko saat rilis:**

- Data pengguna terikat pada domain dan nama database (`braga-juice`). Mengganti domain berarti data lama tidak terbaca.
- Perubahan skema wajib memakai `db.version(n).upgrade()`.
- File cadangan (versi 2) berisi nomor HP pelanggan, akun (PIN dalam bentuk hash), katalog, dan foto, semuanya tanpa enkripsi. File cadangan versi 1 tetap bisa dipulihkan; akun di perangkat dipertahankan dan katalog kembali ke bawaan.
- Reset data demo hanya mengganti transaksi, shift, kas, stamp, dan bahan habis. Menu dan akun tidak berubah.

## Batasan yang disengaja

- QRIS dikonfirmasi kasir, bukan otomatis. QR di aplikasi hanya contoh.
- Data hanya ada di satu browser. Tidak ada sinkron, dan tidak ada cadangan otomatis.
- PIN hanya mengunci layar, bukan pengaman data.
- Layar pembeli hanya bekerja di browser dan profil yang sama dengan kasir.
- Belum ada mode tanpa internet (service worker) dan belum ada Lottie blender (dipakai frame diam).
