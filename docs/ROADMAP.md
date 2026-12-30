# Roadmap: Keuangan Pribadi

Rencana pekerjaan yang **belum selesai**, per **v1.1.225** (29 Des 2026). Yang sudah selesai ada di [ARSIP-TODOLIST.md](ARSIP-TODOLIST.md), ringkasan status di [SUMMARY.md](SUMMARY.md), riwayat per versi di [CHANGELOG.md](../CHANGELOG.md).

Tanda: `[ ]` belum, `[~]` sebagian, `[-]` sengaja ditunda/tidak dikerjakan. Kategori: **[K]** keamanan/kebenaran, **[E]** efisiensi, **[Q]** kualitas/dokumentasi, **[F]** fitur.

## Cara kerja
- Fokus pada **pengembangan fitur**; optimalisasi dan hardening Supabase sengaja dilewati sampai diminta (permintaan 2 Okt 2026).
- Tiap batch naik satu versi dan memperbarui `APP_VERSION`, `CACHE_VERSION` di `sw.js`, CHANGELOG, riwayat `?` (`js/changelog.js`), README, SUMMARY/ROADMAP, serta menambah tes.
- Tiap rilis dikirim sebagai dua zip: **full** (seluruh proyek) dan **update** (hanya berkas yang berubah).

## 1. Lanjutan tab Ringkasan (S1–S6)
Selesai semua (lihat arsip). Tidak ada item aktif; berikutnya keputusan di bagian 4 atau bagian 7.

## 2. Kualitas: perapian tes
Selesai (T7, v1.1.195, lihat arsip): `node tests/run.js` kini **377 lulus, 0 gagal**. Tidak ada item aktif.

## 3. Perlu kamu jalankan (tidak bisa saya lakukan)
- [-] [K] Kunci versi `supabase-js` + SRI (`node tools/pin-supabase.js`): sengaja dilewati dulu atas permintaanmu (2 Okt 2026); Supabase tetap `@2`. Begitu juga RLS/uji sinkron: fokus ke pengembangan fitur
- [ ] [K] Jalankan `supabase/setup.sql` di Supabase SQL Editor dan uji RLS dengan dua akun (langkah ada di akhir file SQL)
- [ ] [K] Uji sinkron sungguhan: login, push, bentrok dua perangkat, ganti akun di satu perangkat
- [ ] [E] Ukur performa di HP nyata; kalau terasa lambat, hasilnya jadi dasar memilih E2 atau E5

## 4. Butuh keputusanmu
- [ ] [K] Enkripsi data cloud. Enkripsi klien berarti lupa passphrase = data tidak bisa dipulihkan, dan data tidak bisa dibaca di dashboard Supabase
- [-] [F] Desktop tahap 3: terwujud sebagai roadmap D1–D12 (semua selesai v1.1.135)
- [ ] [F] Akun forex USD/cent dengan kurs (sekarang lewat aset + trik harga per satuan)
- [ ] [K] Sapaan: kode dan CHANGELOG mengikuti v1.1.041 (sapaan tanpa nama). Kalau ingin sapaan dengan nama, bilang saja

## 5. Ide yang belum dijadwalkan
(Akun forex USD/cent ada di bagian 4, menunggu keputusan.)
- [x] [F] Pengecekan otomatis akun pinjaman yang sisa pokoknya tidak cocok dengan jadwal: selesai v1.1.201 (lihat arsip)

### Lanjutan Analisa utang (saran, v1.1.205)
Urut dari yang paling disarankan.
- [x] [F] U1 Rasio cicilan untuk pemasukan musiman: pakai rata-rata 12 bulan sebagai pilihan
- [ ] [F] U2 Rencana dana cicilan: berapa yang perlu disisihkan saat panen untuk bulan tanpa pemasukan
- [~] [F] U3 Kartu kredit bayar minimum dan pinjaman bank bunga saja: selesai v1.1.214. Belum: skenario minimum untuk PayLater
- [x] [F] U4 Isian denda pelunasan dipercepat, dikurangkan dari bunga yang dihemat
- [x] [F] U5 Target bebas utang: pilih bulan, app hitung tambahan per bulan yang diperlukan
- [ ] [F] U6 Grafik sisa utang: sesuai jadwal vs dengan tambahan
- [~] [F] U7 Pintasan ke halaman ini: Ringkasan selesai (v1.1.210), kartu utang di Laporan belum

Saran tambahan (29 Des 2026), dikerjakan sesuai urutan ini:
- [x] [K] U8 Rasio cicilan ikut kartu kredit dan PayLater: selesai v1.1.206
- [x] [F] U9 Cek sebelum berutang lagi: selesai v1.1.207
- [x] [F] U10 Bandingkan take over: selesai v1.1.213
- [ ] [F] U11 Lunasi pakai uang panen: bayar sekaligus, sisakan uang untuk kebutuhan dan modal tanam

Selesai v1.1.225: sisa bunga pinjaman flat yang sudah berjalan diperkirakan.

Tambahan (29 Des 2026). Target bebas utang = U5, pemasukan musiman = U1, denda pelunasan = U4 (sudah ada di atas).
- [x] [K] U13 Cocokkan akun lewat ID, bukan nama: selesai v1.1.216
- [x] [F] U12 Kartu kredit dan PayLater ikut simulasi pelunasan: selesai v1.1.216
- [x] [Q] U14 Rapikan halaman jadi tiga tab: Ringkasan, Skenario, Cek pinjaman
- [x] [E] U15 Diukur 30 Des 2026: hitungan target dengan 14 utang sekitar 5 ms di komputer uji, belum perlu dioptimasi

U1 dan U5 selesai v1.1.217. U14 selesai v1.1.218. U4 selesai v1.1.221. 

## 6. Ditunda (hasil ukur: belum perlu)
- [~] [E] E2 cache hasil parse `loadData()`: `render()` sudah parse 1x (bukan 4x, v1.1.055). Cache global ditunda: ±65 pemanggil, banyak yang memodifikasi hasilnya, butuh refactor dan test lebih lengkap. Manfaat terukur ±2x di 5.000 transaksi, tidak terasa di 187
- [-] [E] E5 indeks transaksi per bulan/akun: ukur ulang 2 Okt 2026 menunjukkan `render()` 30–88 ms di 5.000 transaksi (CPU 4x), tidak perlu sekarang (lihat bagian 4 di SUMMARY.md)
- [ ] [E] E8 build minify/gabung: tidak ada minifier di lingkungan ini dan butuh keputusan alur kerja (sumber modular tetap dijaga)
- [ ] [E] E6 sinkron per-item (bukan satu blob)
- [ ] [E] Hosting sendiri Supabase JS dan font (sekarang di-cache service worker setelah pemuatan online pertama)
- [ ] [Q] Namespace / ES modules (semua berbagi scope global; perubahan besar di ratusan pemanggilan)
- [ ] [Q] Kurangi `style=""` inline dan `!important` yang tersisa. Sudah 393 → 274 inline (v1.1.052) dan 2 `!important` dihapus (v1.1.055); sisanya sengaja dibiarkan: `display:none` yang diubah JS, warna SVG grafik, `.section-title`, blok `@media print`, `[data-user-hidden]`/`[data-empty]`, aturan desktop yang menimpa inline

## 7. Lanjutan tampilan desktop (T1–T8)
Selesai semua di v1.1.195 (rincian di arsip). Tidak ada item aktif. Ide lanjutan yang belum dijadwalkan:
- [ ] [F] Terapkan bentuk pil dan kartu ikon yang sama ke tab Akun dan Titipan (kini hanya kartu dan tombol umum yang berubah)
- [x] [F] Panel "Aktivitas terbaru" di Ringkasan: selesai v1.1.196 (lihat arsip)
