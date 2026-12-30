  // ============================================================
  // RIWAYAT PERUBAHAN (v1.1.058): tombol "?" di tab Profil membuka sheet ini.
  // Isinya ringkasan versi terbaru saja; riwayat lengkap ada di CHANGELOG.md.
  // Tiap rilis: tambahkan entri paling atas di CHANGELOG_ENTRIES (samakan dengan APP_VERSION).
  // Tampilan di app hanya memuat entri TERBARU untuk tiap tanggal (changelogLatestPerDate): kalau satu hari ada beberapa
  // rilis, yang tampil hanya yang paling baru. Jadi tulis entri terbaru itu sudah mencakup hal penting hari itu.
  // Tulis dengan bahasa awam untuk pengguna akhir: apa yang berubah bagi mereka, tanpa nama file, fungsi, atau istilah teknis.
  // ============================================================
  const CHANGELOG_ENTRIES = [
    { v: 'v1.1.232', d: '30 Des 2026', items: [
      'Tab Titipan kini bergaya sama dengan Transaksi: daftar orang dikelompokkan per status dalam kartu yang bisa dilipat.',
      'Tab Transaksi berpenampilan baru, dengan ringkasan Pemasukan, Pengeluaran, dan Transfer.'] },
    { v: 'v1.1.231', d: '30 Des 2026', items: [
      'Tab Transaksi berpenampilan baru di HP dan desktop: kartu per hari yang bisa dilipat, di desktop lengkap dengan jumlah transaksi.',
      'Ringkasan Pemasukan, Pengeluaran, dan Transfer di atas daftar.'] },
    { v: 'v1.1.230', d: '30 Des 2026', items: [
      'Tab Transaksi berpenampilan baru: kartu per hari yang bisa dilipat, ikon tiap transaksi, pemilih bulan di atas, dan tombol untuk menyembunyikan filter.',
      'Ringkasan Pemasukan, Pengeluaran, dan Transfer di atas daftar.'] },
    { v: 'v1.1.229', d: '30 Des 2026', items: [
      'Tab Transaksi: kartu ringkasan baru di atas daftar berisi total Pemasukan, Pengeluaran, Transfer, dan selisihnya.',
      'Halaman Akun berpenampilan baru, dan tampilan desktop Analisa utang dirapikan.'] },
    { v: 'v1.1.228', d: '30 Des 2026', items: [
      'Halaman Akun berpenampilan baru: kartu ringkasan berikon dengan tanda naik/turun, dan tiap akun punya ikon sesuai jenisnya.',
      'Tampilan desktop Analisa utang dirapikan.'] },
    { v: 'v1.1.227', d: '30 Des 2026', items: [
      'Tampilan desktop Analisa utang dirapikan: kartu muncul lagi saat efek kaca aktif, dan disusun dua kolom tanpa celah kosong.',
      'Analisa utang: kartu Tunggakan untuk angsuran pinjaman yang lewat jatuh tempo.'] },
    { v: 'v1.1.226', d: '30 Des 2026', items: [
      'Analisa utang: kartu Tunggakan untuk angsuran pinjaman yang lewat jatuh tempo, ikut dihitung di bulan pertama simulasi dan target.'] },
    { v: 'v1.1.225', d: '30 Des 2026', items: [
      'Pinjaman bunga flat yang dicatat saat sudah berjalan kini menampilkan perkiraan sisa bunga, tidak lagi Rp0. Kekayaan bersih tidak berubah.'] },
    { v: 'v1.1.224', d: '30 Des 2026', items: [
      'Diperbaiki: di HP berlayar sempit sapaan tidak lagi terpotong, dan titik Aset/Utang di kartu kekayaan bersih terlihat jelas.'] },
    { v: 'v1.1.223', d: '30 Des 2026', items: [
      'Analisa utang: kartu baru Kapan cicilan berkurang, dan urutan lunas di simulasi kini daftar bernomor dengan bulannya.',
      'Tampilan Ringkasan baru.'] },
    { v: 'v1.1.222', d: '30 Des 2026', items: [
      'Tampilan Ringkasan baru: kartu kekayaan bersih dengan perubahan dari bulan lalu, Perlu perhatian dengan tombol status, dan kartu arus kas berwarna.'] },
    { v: 'v1.1.221', d: '29 Des 2026', items: [
      'Akun pinjaman bisa diisi denda pelunasan dipercepat (persen atau rupiah). Simulasi pelunasan memotongnya dari penghematan.',
      'Target bebas utang menampilkan cicilan rata dan rincian bayar wajib.'] },
    { v: 'v1.1.220', d: '29 Des 2026', items: [
      'Target bebas utang: tampil perkiraan cicilan bila semua utang dicicil rata sesuai target, dan rincian bayar wajib bulan pertama.',
      'Analisa utang dibagi tab Ringkasan, Skenario, dan Cek pinjaman.'] },
    { v: 'v1.1.219', d: '29 Des 2026', items: [
      'Target bebas utang kini menjelaskan kenapa nominal bayar tidak turun untuk target yang panjang, dan kapan utang sebenarnya lunas.',
      'Analisa utang dibagi tab Ringkasan, Skenario, dan Cek pinjaman.'] },
    { v: 'v1.1.218', d: '29 Des 2026', items: [
      'Analisa utang lebih ringkas: dibagi tab Ringkasan, Skenario, dan Cek pinjaman.',
      'Ada target bebas utang, pemasukan 3 atau 12 bulan, simulasi semua utang, serta skenario bayar minimum, nominal, dan bunga saja.'] },
    { v: 'v1.1.217', d: '29 Des 2026', items: [
      'Analisa utang: target bebas utang. Pilih ingin lunas berapa bulan, lalu lihat tambahan bayar yang diperlukan.',
      'Pemasukan bisa dihitung dari 3 atau 12 bulan, cocok untuk pemasukan musiman.',
      'Simulasi pelunasan menghitung semua utang, ada skenario bayar minimum atau nominal kartu dan bunga saja.'] },
    { v: 'v1.1.216', d: '29 Des 2026', items: [
      'Analisa utang: simulasi pelunasan kini menghitung semua utang, termasuk kartu kredit dan PayLater.',
      'Akun dengan nama sama tidak lagi tertukar angkanya.',
      'Ada skenario bayar minimum atau nominal untuk kartu kredit, dan bunga saja untuk pinjaman bank.'] },
    { v: 'v1.1.215', d: '29 Des 2026', items: [
      'Analisa utang: coba isi nominal bayar kartu kredit per bulan, lalu bandingkan dengan bayar minimum (kapan lunas, total bunga, penghematan).',
      'Ada juga skenario bunga saja untuk pinjaman bank. Tagihan kartu dan PayLater tidak lagi hilang di akhir Desember.'] },
    { v: 'v1.1.214', d: '29 Des 2026', items: [
      'Baru di Analisa utang: lihat akibatnya bila kartu kredit hanya dibayar minimum, atau pinjaman bank hanya dibayar bunganya (1, 3, 6, atau 12 bulan): uang yang longgar, tambahan bunga, dan kapan lunas.',
      'Diperbaiki: tagihan kartu kredit dan PayLater tidak lagi hilang di akhir Desember.',
      'Halaman itu juga punya Bandingkan take over, dan mengikuti tombol sembunyikan saldo.'] },
    { v: 'v1.1.213', d: '29 Des 2026', items: [
      'Baru di Analisa utang: "Bandingkan take over". Isi tawaran pinjaman baru, lalu lihat angsuran baru dan hemat atau rugi setelah biaya admin dan denda.',
      'Tombol mata kini juga berlaku di halaman itu.'] },
    { v: 'v1.1.212', d: '29 Des 2026', items: [
      'Tombol mata (sembunyikan saldo) kini juga berlaku di Analisa utang, dan tombolnya ada di halaman itu.',
      'Analisa utang menampilkan kondisi utang, langkah yang perlu dilakukan, rincian tiap utang, dan simulasi pelunasan. Bisa dibuka dari Menu pintas di Ringkasan.'] },
    { v: 'v1.1.211', d: '29 Des 2026', items: [
      'Analisa utang lebih jelas: status kondisi utang, perkiraan bulan lunas, sisa bunga, dan daftar langkah yang perlu dilakukan.',
      'Rincian tiap utang bisa diketuk untuk membuka akunnya. Simulasi pelunasan punya pilihan cepat dan menampilkan bulan lunas.',
      'Ringkasan juga punya Menu pintas untuk membuka halaman ini.'] },
    { v: 'v1.1.210', d: '29 Des 2026', items: [
      'Ringkasan punya Menu pintas berbentuk grid: Analisa utang, Anggaran, Langganan, Dana darurat, Target, Kategori, Ekspor & impor, dan Preferensi.'] },
    { v: 'v1.1.209', d: '29 Des 2026', items: [
      'Analisa utang kini bisa dibuka langsung dari Ringkasan: ketuk angka Utang di kartu saldo, atau tombol di kartu Total utang dan Tren total utang. Tombol Kembali membawamu balik ke Ringkasan.',
      'Di halaman itu ada rasio bayar utang, simulasi pelunasan, dan cek sebelum berutang.'] },
    { v: 'v1.1.208', d: '29 Des 2026', items: [
      'Halaman \"Analisa utang\" (tab Profil): rasio bayar utang, pinjaman dari bunga termahal, simulasi pelunasan, dan cek sebelum berutang.',
      'Kartu di halaman itu kini terpisah rapi, dan nominal pinjaman diberi titik ribuan.'] },
    { v: 'v1.1.207', d: '29 Des 2026', items: [
      'Halaman \"Analisa utang\" di tab Profil: ringkasan, rasio bayar utang, daftar pinjaman dari bunga termahal, simulasi pelunasan.',
      'Baru: \"Cek sebelum berutang\" untuk melihat angsuran, total bunga, dan rasio sebelum mengambil pinjaman.'] },
    { v: 'v1.1.206', d: '29 Des 2026', items: [
      'Halaman baru \"Analisa utang\" di tab Profil: ringkasan utang dan simulasi urutan pelunasan.',
      'Rasio bayar utang di halaman itu kini ikut menghitung tagihan kartu kredit dan PayLater.'] },
    { v: 'v1.1.205', d: '29 Des 2026', items: [
      'Halaman baru \"Analisa utang\" di tab Profil: total utang, rasio cicilan terhadap pemasukan, dan simulasi urutan pelunasan bila kamu membayar lebih tiap bulan.',
      'Detail akun pinjaman punya \"Simulasi bayar lebih\".'] },
    { v: 'v1.1.204', d: '29 Des 2026', items: [
      'Detail akun pinjaman kini punya "Simulasi bayar lebih": pilih atau ketik tambahan per bulan, lalu lihat kapan pinjaman lunas, berapa bulan lebih cepat dari jadwal, dan perkiraan bunga yang dihemat.'] },
    { v: 'v1.1.203', d: '26 Nov 2026', items: [
      'Kotak cari di bagian atas (tampilan komputer) kini lebih lebar dan lebih pintar. Bisa disaring langsung: ketik misalnya "keluar >50k akun:bca" untuk pengeluaran di atas Rp50.000 dari akun BCA (k = ribu, jt = juta). Ketik nama tab (mis. "laporan") atau "catat" untuk melompat atau membuka form transaksi. Pencarian terakhir tersimpan dan muncul saat kotak dibuka, bisa dihapus kapan saja.'] },
    { v: 'v1.1.202', d: '26 Nov 2026', items: [
      'Kotak cari di bagian atas (tampilan komputer) kini menampilkan hasil langsung saat kamu mengetik: transaksi dan akun yang cocok, dengan kata yang dicari ditebalkan. Pilih dengan panah dan Enter atau klik; Esc menutup. Nominal juga bisa dicari (mis. 150000). Ctrl+K atau tombol / langsung membuka kotak cari. Enter tanpa memilih tetap membuka daftar lengkap di tab Transaksi.'] },
    { v: 'v1.1.201', d: '26 Nov 2026', items: [
      'App kini memeriksa pinjaman yang sisa pokoknya tidak pas dengan jadwal angsuran, misalnya karena bayar sebagian atau salah catat nominal. Bila ada, muncul catatan kuning di jadwal angsuran akun itu dan satu baris di "Perlu perhatian" di Ringkasan, lengkap dengan selisihnya.'] },
    { v: 'v1.1.200', d: '26 Nov 2026', items: [
      'Di desktop, saat menu samping diciutkan, nama menu kini muncul sebagai tooltip gelap yang rapi di sebelah ikon (menggantikan kotak tooltip bawaan browser). Tombol Catat transaksi dan tombol ciutkan juga memakai tooltip yang sama.'] },
    { v: 'v1.1.199', d: '26 Nov 2026', items: [
      'Di layar desktop sangat lebar (1680 px ke atas), isi halaman kini memakai lebih banyak lebar, jadi ruang kosong di kiri dan kanan jauh berkurang. Panel Akun di kanan juga dirapatkan dan hanya menampilkan 5 akun teratas per kelompok (sisanya lewat "akun lagi"), sehingga Aktivitas terbaru langsung terlihat tanpa menggulir.'] },
    { v: 'v1.1.198', d: '26 Nov 2026', items: [
      'Perbaikan efek kaca di tampilan desktop: latar bergradasi kembali muncul di belakang kartu, menu samping berwarna kaca dengan tulisan yang terbaca, kotak cari kembali berbentuk pil, baris akun tidak lagi berkotak, pita putih di bar atas hilang, dan tombol Catat transaksi tidak lagi menempel ke tepi menu samping.'] },
    { v: 'v1.1.197', d: '26 Nov 2026', items: [
      'Perbaikan tampilan desktop: saat menu samping diciutkan, kini benar-benar menyempit menjadi kapsul kecil berisi ikon dan isi halaman bergeser mengikutinya (sebelumnya lebarnya tidak berubah).',
      'Chip pilihan periode kurva (1H, 7H, 30H, 180H, 360H) dirapikan: ukurannya ringkas dan rata kiri, dan pita putih di belakangnya hilang.'] },
    { v: 'v1.1.196', d: '26 Nov 2026', items: [
      'Di layar lebar (komputer), panel Akun di Ringkasan kini punya bagian baru "Aktivitas terbaru": enam transaksi terakhir lengkap dengan akun dan tanggalnya. Ketuk satu baris untuk membuka rinciannya, atau "Lihat semua" untuk ke daftar Transaksi. Nominalnya ikut tersamar saat tombol mata (sembunyikan saldo) dinyalakan.'] },
    { v: 'v1.1.195', d: '26 Nov 2026', items: [
      'Tampilan desktop dibuat lebih modern: menu samping melayang berbentuk kapsul, kartu lebih membulat dengan bayangan lembut, tombol grafik berbentuk pil, dan kartu angka diberi ikon. Warna tidak berubah, tampilan HP juga tidak berubah. Bisa dimatikan di Profil > Preferensi > Tampilan ("Gaya dasbor melayang").',
      'Perbaikan: di layar lebar 1024 sampai 1279 px, kartu Kekayaan bersih, Total aset, dan Total utang tidak lagi menampilkan Rp0.'] },
    { v: 'v1.1.194', d: '26 Nov 2026', items: [
      'Tampilan desktop dibuat lebih modern: menu samping kini melayang berbentuk kapsul, kartu lebih membulat dengan bayangan lembut, dan kartu Kekayaan bersih tampil sebagai kartu utama. Warna tidak berubah; tampilan HP juga tidak berubah.'] },
    { v: 'v1.1.193', d: '25 Nov 2026', items: [
      'Sakelar baru di Profil > Preferensi > Tampilan: "Label bulan di kurva". Bila dinyalakan, kurva Pemasukan vs pengeluaran dan Tren total utang menulis bulan atau tanggal di bawah kurva (maksimal 6 label). Bawaannya mati, dan pilihan ini ikut tersinkron bersama pengaturan lain.'] },
    { v: 'v1.1.192', d: '25 Nov 2026', items: [
      'Kartu Tren total utang kini menuliskan perkiraan bulan lunas, misalnya "Perkiraan lunas: Juni 2027 (9 bulan lagi)", dihitung dari jadwal pinjaman dan cicilan PayLater bila angsuran dibayar sesuai jadwal. Akun tanpa jadwal, seperti kartu kredit, disebut terpisah karena belum bisa diperkirakan.'] },
    { v: 'v1.1.191', d: '25 Nov 2026', items: [
      'Kartu Kategori bulan ini kini menandai kategori yang bergerak dibanding bulan lalu (sampai tanggal yang sama): ▲ naik, ▼ turun, atau baru. Untuk pengeluaran, naik berwarna merah dan turun hijau; untuk pemasukan sebaliknya. Ambangnya sama dengan catatan di Laporan dan bisa diatur di sana.'] },
    { v: 'v1.1.190', d: '25 Nov 2026', items: [
      'Kurva Cashflow dan Pemasukan vs pengeluaran kini punya garis putus-putus tipis untuk periode sebelumnya (jumlah hari yang sama), dan angkanya ikut tertulis di ringkasan serta tooltip, jadi mudah melihat apakah bulan ini lebih baik.'] },
    { v: 'v1.1.189', d: '25 Nov 2026', items: [
      'Kartu Bulan ini kini menampilkan Rasio tabungan: berapa persen pemasukan yang tersisa setelah pengeluaran, lengkap dengan naik atau turunnya dibanding bulan lalu.'] },
    { v: 'v1.1.188', d: '25 Nov 2026', items: [
      'Tombol mata (sembunyikan saldo) kini juga menyamarkan angka di kurva Pemasukan vs pengeluaran dan Tren total utang, termasuk saat kurva disentuh.'] },
    { v: 'v1.1.187', d: '25 Nov 2026', items: [
      'Kurva Pemasukan vs pengeluaran dan Tren total utang kini tampil sama seperti kurva Kekayaan bersih dan Cashflow: garis memenuhi lebar kartu, hanya titik terakhir yang bertanda, nilai akhir tertulis di pojok kanan, dan nama bulan di bawah kurva dihilangkan (ketuk atau arahkan kurva untuk melihat periodenya).'] },
    { v: 'v1.1.186', d: '25 Nov 2026', items: [
      'Muncul banner "Versi baru tersedia" dengan tombol Muat ulang saat ada pembaruan aplikasi, jadi tidak perlu menutup dan membuka app berulang kali.'] },
    { v: 'v1.1.185', d: '25 Nov 2026', items: [
      'Saklar Sinkron otomatis di Profil (bagian Akun sinkron): bisa dimatikan, lalu kirim sendiri lewat tombol Sinkron sekarang.'] },
    { v: 'v1.1.184', d: '25 Nov 2026', items: [
      'Header di layar lebar tidak lagi berupa kotak: kini bar penuh selebar layar, rapi juga di efek kaca. Di lebar 1024 sampai 1279 px kartu saldo hijau tidak lagi masuk ke header; diganti tiga kartu angka.'] },
    { v: 'v1.1.183', d: '25 Nov 2026', items: [
      'Ikon aplikasi baru (dompet hijau) untuk pintasan saat dipasang dari browser, termasuk ikon layar utama Android dan iPhone.'] },
    { v: 'v1.1.182', d: '25 Nov 2026', items: [
      'Penataan berkas: tampilan app tidak berubah.'] },
    { v: 'v1.1.181', d: '25 Nov 2026', items: [
      'Header di layar lebar kini rapi sejak lebar 1024px: judul, kotak cari, tanggal, dan profil satu baris dan menempel saat gulir.'] },
    { v: 'v1.1.180', d: '29 Okt 2026', items: [
      'Pengaturan (tema, palet, nama, kata kunci, kartu Ringkasan, dll.) kini ikut tersinkron ke Supabase.'] },
    { v: 'v1.1.179', d: '29 Okt 2026', items: [
      'Preferensi dan Alat kini halaman sendiri di Profil, alurnya seperti Kelola kategori & label.'] },
    { v: 'v1.1.178', d: '29 Okt 2026', items: [
      'Halaman baru Kelola kategori & label: tambah, ubah nama, gabung, sembunyikan, hapus, dengan Urungkan.'] },
    { v: 'v1.1.177', d: '29 Okt 2026', items: [
      'Detail akun kini halaman penuh di tab Akun: dua kolom di layar lebar, dan Kembali mengembalikan posisi daftar.'] },
    { v: 'v1.1.176', d: '23 Okt 2026', items: [
      'Efek kaca kini sakelar di Profil, Tampilan, bisa dinyalakan di semua palet dan mode Terang atau Gelap.'] },
    { v: 'v1.1.175', d: '23 Okt 2026', items: [
      'Tampilan Kaca lebih rapi: tidak ada lagi kotak yang menimpa sudut kartu, angka Aset/Utang di kartu saldo terbaca di mode Terang, dan menu bawah tidak tembus teks.'] },
    { v: 'v1.1.174', d: '23 Okt 2026', items: [
      'Palet Kaca sekarang punya mode Terang dan Gelap.'] },
    { v: 'v1.1.173', d: '23 Okt 2026', items: [
      'Palet baru Kaca (glass): latar gradasi, kartu tembus pandang berblur.'] },
    { v: 'v1.1.172', d: '23 Okt 2026', items: [
      'Pesan hasil Import/Export JSON kini selalu terlihat (tidak lagi tersembunyi di grup tertutup).'] },
    { v: 'v1.1.171', d: '23 Okt 2026', items: [
      'Impor JSON memetakan akun tujuan transfer berulang dengan benar.'] },
    { v: 'v1.1.170', d: '23 Okt 2026', items: [
      'Biaya admin persen di atas 100% ditolak dan tidak pernah dikenakan.'] },
    { v: 'v1.1.169', d: '23 Okt 2026', items: [
      'Struktur folder dirapikan: src/js (core + fitur per domain), src/css, docs.'] },
    { v: 'v1.1.168', d: '23 Okt 2026', items: [
      'Transaksi berulang (langganan, gaji, transfer) bisa diubah lewat tombol Ubah.'] },
    { v: 'v1.1.167', d: '23 Okt 2026', items: [
      'Foto bisa dipulihkan setelah Import JSON; chip filter akun tidak terpotong; tes CSV dan impor.'] },
    { v: 'v1.1.166', d: '23 Okt 2026', items: [
      'Transaksi pecahan bisa diedit sekaligus (seluruh struk) dari detail.'] },
    { v: 'v1.1.165', d: '23 Okt 2026', items: [
      'Foto struk bisa dicadangkan ke berkas terpisah dan dipulihkan dari Profil.'] },
    { v: 'v1.1.164', d: '23 Okt 2026', items: [
      'Grafik mini di tab Akun bisa dipilih 7, 30, atau 90 hari.'] },
    { v: 'v1.1.163', d: '23 Okt 2026', items: [
      'Kata kunci kategori otomatis bisa ditambah sendiri di Profil.'] },
    { v: 'v1.1.162', d: '23 Okt 2026', items: [
      'Transaksi berulang kini bisa berupa transfer antar akun (mis. tabung otomatis) dan berfrekuensi mingguan atau tahunan, selain bulanan'] },
    { v: 'v1.1.161', d: '23 Okt 2026', items: [
      'Di Ringkasan, bagian Perlu perhatian kini juga mengingatkan target tabungan yang tenggatnya tinggal 30 hari atau sudah lewat. Di Profil, jarak hari pengingat cadangan bisa dipilih 7, 14, atau 30 hari'] },
    { v: 'v1.1.160', d: '22 Okt 2026', items: [
      'Ada pilihan Palet warna di Profil (Preferensi, Tampilan): Hutan, Laut, Senja, Anggur, Kopi, dan Grafit. Palet mengganti warna latar, kartu, dan teks sekaligus, masing-masing punya versi terang dan gelap. Warna aksen tetap bisa dipilih terpisah. Cetak laporan tetap putih'] },
    { v: 'v1.1.159', d: '22 Okt 2026', items: [
      'Di Profil, bagian Preferensi, kini ada pilihan Tampilan: mode Sistem, Terang, atau Gelap, dan warna aksen Hijau, Biru, Ungu, Oranye, atau Mawar. Pilihanmu tersimpan di perangkat ini'] },
    { v: 'v1.1.158', d: '22 Okt 2026', items: [
      'Cetak atau PDF Laporan kini polos hitam putih: tanpa warna merah hijau dan tanpa batang warna, jadi lebih hemat tinta dan jelas di printer hitam putih. Angka dan isinya tetap sama'] },
    { v: 'v1.1.157', d: '22 Okt 2026', items: [
      'Halaman Profil dirapikan: di atas ada kartu status (cadangan terakhir, sinkron, kunci app) dengan tombol Cadangkan sekarang. Pengaturan dikelompokkan jadi Keamanan & data, Preferensi, Alat, dan Zona berbahaya yang bisa dilipat, dengan saklar yang seragam. Daftar kartu Ringkasan kini dilipat supaya halaman tidak sepanjang dulu'] },
    { v: 'v1.1.156', d: '22 Okt 2026', items: [
      'Pencegah saldo minus kini juga berlaku saat mencatat pembayaran pinjaman dan saat membelanjakan uang titipan, jadi saldo kas, bank, atau e-wallet tidak bisa terpotong sampai minus lewat jalur itu'] },
    { v: 'v1.1.155', d: '22 Okt 2026', items: [
      'Pengeluaran atau transfer yang membuat saldo kas, bank, atau e-wallet jadi minus kini ditolak, dengan pesan berapa kekurangannya. Kartu kredit, PayLater, dan pinjaman tetap boleh minus. Bisa dimatikan lewat Profil, Cegah saldo minus'] },
    { v: 'v1.1.154', d: '16 Okt 2026', items: [
      'Saat memecah struk, kategori tiap baris kini terisi otomatis dari keterangannya (misalnya bensin jadi Transportasi, makan siang jadi Makan & minum). Kamu tetap bisa mengganti kategori baris kapan saja, dan pilihanmu tidak akan ditimpa'] },
    { v: 'v1.1.153', d: '16 Okt 2026', items: [
      'Saat memecah struk, tiap baris kini bisa punya kategori sendiri (misalnya pakan ternak dan sabun dalam satu struk). Biarkan "sama dengan di atas" bila semua baris satu kategori'] },
    { v: 'v1.1.152', d: '14 Okt 2026', items: [
      'Catatan otomatis di kartu Perubahan per kategori (Laporan) kini bisa diatur: buka Atur ambang catatan untuk menentukan kenaikan/penurunan minimal dalam persen dan selisih minimal dalam rupiah. Ada tombol Kembalikan bawaan'] },
    { v: 'v1.1.151', d: '14 Okt 2026', items: [
      'Foto struk kini bisa ditambahkan langsung saat mencatat transaksi baru: di form Tambah transaksi ketuk Tambah foto di baris Foto struk, tanpa perlu membuka detail setelahnya. Untuk struk yang dipecah, satu foto berlaku untuk seluruh struk'] },
    { v: 'v1.1.150', d: '14 Okt 2026', items: [
      'Struk yang dipecah per keterangan kini bisa dihapus sekaligus: buka salah satu barisnya lalu ketuk Hapus seluruh struk. Tombol Hapus biasa tetap hanya menghapus satu baris'] },
    { v: 'v1.1.149', d: '14 Okt 2026', items: [
      'Target tabungan kini bisa diubah: buka kelola target lalu ketuk Ubah untuk mengganti nama, nominal, tenggat, atau sumber dananya, tanpa perlu menghapus dan membuat ulang'] },
    { v: 'v1.1.148', d: '14 Okt 2026', items: [
      'Transaksi berulang (langganan dan gaji) kini bisa diberi label. Setiap transaksi yang tercatat otomatis tiap bulan membawa label itu, dan Kelola label ikut mengubah nama atau menghapusnya di transaksi berulang'] },
    { v: 'v1.1.147', d: '14 Okt 2026', items: [
      'Label kini bisa dikelola: di tab Transaksi ketuk Kelola label untuk mengganti nama label di semua transaksi sekaligus, menggabungkan dua label (cukup ganti namanya jadi nama label lain), atau menghapus label tanpa menghapus transaksinya'] },
    { v: 'v1.1.146', d: '14 Okt 2026', items: [
      'Ada pengingat cadangan lewat notifikasi: di tab Profil ketuk Aktifkan notifikasi. Kalau sudah 14 hari tanpa cadangan JSON, browser akan mengingatkanmu walau aplikasi sedang tertutup (paling andal bila aplikasi dipasang ke layar utama di Chrome atau Edge; di browser lain pengingat tetap muncul sebagai kartu di Ringkasan)'] },
    { v: 'v1.1.145', d: '14 Okt 2026', items: [
      'Menu samping di layar lebar tampil lebih modern: ada logo dan nama aplikasi di atas, menu aktif ditandai garis hijau, dan Ciutkan kini berupa tombol bulat melayang di tepi menu'] },
    { v: 'v1.1.144', d: '14 Okt 2026', items: [
      'Sekarang bisa menempelkan foto struk ke transaksi: buka detail transaksi lalu ketuk Tambah foto struk. Foto dikecilkan otomatis dan disimpan di perangkat ini saja, jadi tidak ikut backup atau sinkron ke perangkat lain'] },
    { v: 'v1.1.143', d: '14 Okt 2026', items: [
      'Laporan kini punya kartu Perubahan per kategori: pengeluaran tiap kategori dibanding bulan lalu (atau periode sebelumnya), lengkap dengan catatan otomatis seperti Makan & minum naik 32%. Kalau bulan ini belum selesai, dibandingkan dengan jumlah hari yang sama di bulan lalu supaya adil'] },
    { v: 'v1.1.142', d: '14 Okt 2026', items: [
      'Kategori kini terpilih otomatis sesuai keterangan yang diketik: aplikasi belajar dari transaksimu sebelumnya (mis. keterangan Telur biasanya masuk Belanja harian) dan mengenali kata umum seperti bensin, listrik, atau gaji. Kamu tetap bisa mengganti kategori sendiri, dan pilihanmu yang dipakai'] },
    { v: 'v1.1.141', d: '14 Okt 2026', items: [
      'Pecah transaksi diubah sesuai maksudnya: sekarang yang dipecah adalah keterangan (barang) dalam satu struk, misalnya telur, sabun, gula, dengan satu kategori yang sama. Isi keterangan dan jumlah tiap baris, dan Total struk terhitung otomatis'] },
    { v: 'v1.1.140', d: '14 Okt 2026', items: [
      'Saat memecah transaksi ke beberapa kategori, Total struk kini terisi otomatis dari jumlah semua bagian, jadi tidak perlu mengetik total lebih dulu dan tidak mungkin tidak pas'] },
    { v: 'v1.1.139', d: '13 Okt 2026', items: [
      'Satu struk belanja kini bisa dipecah ke beberapa kategori: di form Tambah transaksi (pemasukan atau pengeluaran) ketuk Pecah ke beberapa kategori, isi jumlah tiap kategori sampai pas dengan total struk. Tiap bagian tercatat sebagai transaksi sendiri, jadi anggaran, laporan, dan grafik kategori otomatis ikut benar'] },
    { v: 'v1.1.138', d: '13 Okt 2026', items: [
      'Kartu Total aset, Total utang, Kekayaan bersih, dan Limit kartu terpakai di halaman Akun kini juga punya grafik garis kecil untuk 30 hari terakhir, sama seperti kartu tiap akun'] },
    { v: 'v1.1.137', d: '13 Okt 2026', items: [
      'Setiap kartu akun di halaman Akun kini punya grafik garis kecil yang menunjukkan naik turunnya saldo (atau jumlah utang) selama 30 hari terakhir. Akun yang saldonya tidak berubah tidak digambar, dan grafik ikut tersembunyi saat saldo disembunyikan'] },
    { v: 'v1.1.136', d: '13 Okt 2026', items: [
      'Hasil cetak / PDF laporan lebih rapi: semua bagian (ringkasan, daftar kategori, posisi akun, dan analisis) kini lurus dengan kepala laporan, tidak lagi menjorok ke dalam. Tanda panah buka-tutup dan tulisan "Tampilkan N lagi" yang tidak berguna di kertas juga tidak ikut tercetak'] },
    { v: 'v1.1.135', d: '12 Okt 2026', items: [
      'Di tabel Transaksi (layar lebar), nama kategori atau keterangan yang panjang dan terpotong sekarang bisa dilihat utuh dengan mengarahkan kursor (atau tekan-tahan di layar sentuh) ke tulisannya'] },
    { v: 'v1.1.134', d: '12 Okt 2026', items: [
      'Di layar lebar, kartu-kartu di bawah grafik Ringkasan kini tersusun dua kolom mulai lebar 1440 px, dan kartu Nilai akun disembunyikan karena isinya sudah ada di daftar Akun di kanan. Kalender di tab Tagihan juga dua kolom',
      'Memperbaiki keterangan "Rata-rata harian × sisa hari" di kartu Bulan ini yang menimpa garis pemisah, dan tanggal build di tab Profil kini ikut rilis'] },
    { v: 'v1.1.133', d: '12 Okt 2026', items: [
      'Di layar lebar, daftar Akun di Ringkasan kini dibagi jadi Aset dan Utang lengkap dengan subtotalnya, tiap akun punya ikon sesuai jenisnya, dan kartu kredit atau PayLater berlimit menampilkan bar pemakaian limit (kuning mulai 70%, merah mulai 90%)',
      'Bar di bagian atas kini menempel saat halaman digulir, dan judul halaman, kotak cari, tanggal, tema, serta profil berada dalam satu baris',
      'Form Catat transaksi dan form akun kini meluncur dari sisi kanan layar, bukan lagi kotak di tengah',
      'Pintasan keyboard: tekan / untuk mencari, N untuk mencatat transaksi, dan [ untuk membuka atau menciutkan menu samping (tidak aktif saat sedang mengetik). Tampilan gelap di layar lebar juga sudah diperiksa. Tampilan di HP tidak berubah'] },
    { v: 'v1.1.132', d: '12 Okt 2026', items: [
      'Di layar lebar, daftar di tab Transaksi kini berbentuk tabel dengan kolom Tanggal, Keterangan, Kategori, dan Jumlah (plus Akun di layar yang sangat lebar). Klik judul kolom untuk mengurutkan, klik lagi untuk membalik arah. Tampilan di HP tidak berubah'] },
    { v: 'v1.1.131', d: '12 Okt 2026', items: [
      'Di layar lebar, grafik di Ringkasan kini memenuhi lebar kartunya dan sedikit lebih tinggi. Tiga kartu angka di atas juga menampilkan perubahan 30 hari terakhir (persen) dan garis mini. Tampilan di HP tidak berubah'] },
    { v: 'v1.1.130', d: '12 Okt 2026', items: [
      'Di layar lebar, menu samping kini bisa diciutkan jadi deretan ikon lewat tombol di bagian atasnya, dan dibuka lagi dengan tombol yang sama. Pilihanmu diingat di perangkat itu'] },
    { v: 'v1.1.129', d: '12 Okt 2026', items: [
      'Di layar lebar (laptop dan komputer), halaman Ringkasan kini berupa dasbor: ada kotak cari di bagian atas, tiga kartu angka (Kekayaan bersih, Total aset, Total utang), grafik yang lebih lebar, dan daftar Akun di sisi kanan. Ketuk akun untuk membuka detailnya. Tampilan di HP dan tablet tidak berubah'] },
    { v: 'v1.1.128', d: '12 Okt 2026', items: [
      'Tampilan di layar lebar (laptop dan komputer) dirapikan: tombol Catat transaksi pindah ke bagian bawah menu samping sehingga tidak lagi menutupi angka, dan halaman Tagihan memakai dua kolom'] },
    { v: 'v1.1.127', d: '12 Okt 2026', items: [
      'Daftar di tab Tagihan kini ikut berubah setelah kartu kredit dibayar: jumlahnya turun sesuai pembayaran minimum, sebagian, atau penuh, dan hilang kalau sudah lunas. Kartu yang belum diisi tanggal cetaknya juga sekarang muncul di tab Tagihan'] },
    { v: 'v1.1.126', d: '11 Okt 2026', items: [
      'Kartu kredit yang tagihannya sudah dibayar sebesar minimum tidak lagi menampilkan peringatan telat atau jatuh tempo. Sisa tagihan tetap terlihat, tetapi tanpa warna merah atau kuning'] },
    { v: 'v1.1.125', d: '11 Okt 2026', items: [
      'Kategori kini punya kartu sendiri, dan ada kartu Label baru yang menunjukkan pengeluaran atau pemasukan per label bulan ini; ketuk label untuk melihat transaksinya. Grafik Tren dan Utang sekarang mengikuti pilihan periode 1H sampai 360H seperti grafik lain'] },
    { v: 'v1.1.124', d: '11 Okt 2026', items: [
      'Grafik Tren dan Tren utang sekarang berupa garis seperti kurva Cashflow, dengan ringkasan di atasnya. Kartu Nilai akun juga dirapikan agar tampilannya sama dengan kartu Transaksi terbaru'] },
    { v: 'v1.1.123', d: '11 Okt 2026', items: [
      'Memperbaiki Edit transaksi: formnya tidak lagi menutup sendiri, dan transaksi berkategori Lainnya bisa disimpan lagi setelah diubah'] },
    { v: 'v1.1.122', d: '11 Okt 2026', items: [
      'Kalkulator kini punya ikon tetap di sisi kanan setiap kolom nominal, jadi tidak perlu mencarinya lagi. Ketuk ikonnya, hitung, lalu tekan Pakai hasil'] },
    { v: 'v1.1.121', d: '9 Okt 2026', items: [
      'Transaksi kini bisa diberi label, misalnya kebun atau lebaran, selain kategori. Ketik di kolom Label atau ketuk saran. Label bisa dipakai untuk menyaring dan mencari di tab Transaksi, ada ringkasannya di Laporan, dan ikut di file CSV'] },
    { v: 'v1.1.120', d: '9 Okt 2026', items: [
      'Ada Target tabungan di Ringkasan: isi nama, nominal, dan tenggat (boleh kosong), lalu pilih akun yang saldonya dihitung atau catat setoran sendiri. Aplikasi menunjukkan progres dan berapa yang perlu disisihkan tiap bulan'] },
    { v: 'v1.1.119', d: '8 Okt 2026', items: [
      'Kolom nominal kini bisa menghitung: ketik misalnya 25000+15000*2 lalu Enter. Ada juga tombol Kalkulator di bawah kolom yang sedang diisi, berisi papan hitung di layar, lalu tekan Pakai hasil untuk mengisi kolomnya'] },
    { v: 'v1.1.118', d: '8 Okt 2026', items: [
      'Ekspor CSV disempurnakan: file kini langsung rapi (berkolom) saat dibuka di Excel atau Google Sheets Indonesia. Di tab Laporan ada tombol Unduh CSV untuk periode yang sedang dilihat, dan di Profil ada Export CSV akun berisi saldo tiap akun'] },
    { v: 'v1.1.117', d: '8 Okt 2026', items: [
      'Langganan berulang kini juga bisa untuk pemasukan, misalnya gaji atau sewa yang diterima tiap bulan: pilih Jenis Pemasukan, tentukan tanggal dan akun, lalu tercatat otomatis setiap bulan'] },
    { v: 'v1.1.116', d: '8 Okt 2026', items: [
      'Baru: Kunci app dengan PIN 6 angka. Aktifkan di tab Profil. App terkunci saat dibuka dan setelah ditinggal lebih dari 1 menit, dan salah PIN berulang membuat jeda. PIN hanya tersimpan di perangkat ini. Kalau lupa PIN, data di perangkat harus direset, jadi simpan backup'] },
    { v: 'v1.1.115', d: '8 Okt 2026', items: [
      'Tombol Kembali di browser atau HP kini menutup form yang sedang terbuka (catat transaksi, tambah akun, dll.) tanpa keluar dari app'] },
    { v: 'v1.1.114', d: '8 Okt 2026', items: [
      'Setiap halaman kini punya alamat sendiri (mis. ...#/laporan, ...#/akun). Tombol Kembali di browser atau HP sekarang pindah ke halaman sebelumnya atau menutup detail akun, dan halaman bisa disimpan sebagai bookmark atau dibagikan lewat tautan'] },
    { v: 'v1.1.113', d: '7 Okt 2026', items: [
      'Teks berwarna (merah, hijau, biru, kuning, menu aktif) di mode terang dibuat sedikit lebih pekat agar lebih mudah dibaca, terutama di bawah sinar matahari. Mode gelap tidak berubah'] },
    { v: 'v1.1.112', d: '7 Okt 2026', items: [
      'Tombol teks kecil seperti Atur urutan dibuat sedikit lebih tinggi agar lebih mudah disentuh dengan jari'] },
    { v: 'v1.1.111', d: '7 Okt 2026', items: [
      'Disiapkan versi ringkas untuk dipasang di hosting (file digabung agar app terbuka lebih cepat). Tampilan dan isi app tidak berubah'] },
    { v: 'v1.1.110', d: '7 Okt 2026', items: [
      'Perapian di balik layar pada warna grafik agar app lebih mudah dirawat. Tampilan tidak berubah'] },
    { v: 'v1.1.109', d: '7 Okt 2026', items: [
      'Kurva tren alur kas tidak lagi ikut tercetak di laporan; kurva tetap tampil di layar. Hasil cetak jadi lebih ringkas'] },
    { v: 'v1.1.108', d: '7 Okt 2026', items: [
      'Tombol di bawah laporan kini bernama Cetak / simpan PDF dengan ikon printer dan petunjuk singkat cara menyimpannya sebagai PDF. Kalau periode yang dipilih belum punya transaksi, kamu diberi tahu dulu, dan nama berkas PDF otomatis memuat periode laporan'] },
    { v: 'v1.1.107', d: '7 Okt 2026', items: [
      'Hasil cetak laporan kini polos tanpa kotak kartu: tiap bagian punya judul bergaris dan daftar dipisah garis tipis, sehingga lebih hemat tinta dan terlihat seperti dokumen laporan'] },
    { v: 'v1.1.106', d: '7 Okt 2026', items: [
      'Cetak laporan lebih rapi: ada kepala laporan berisi periode, filter, dan tanggal cetak, lalu ringkasan, grafik tren, dan daftar kategori ada di halaman pertama. Kertas selalu terang walau app mode gelap, ada nomor halaman, dan semua bagian yang terlipat ikut tercetak'] },
    { v: 'v1.1.105', d: '7 Okt 2026', items: [
      'Perapian tampilan: tombol naik-turun bawaan browser di kolom angka dihilangkan dan roda mouse tidak lagi mengubah angka secara tidak sengaja. Kotak centang di pengaturan kartu Ringkasan kini bergaya senada dengan app. Sebagian kode lama yang sudah tidak terpakai juga dibersihkan'] },
    { v: 'v1.1.104', d: '3 Okt 2026', items: [
      'Kolom nominal Rupiah kini otomatis diberi titik pemisah ribuan saat kamu mengetik, misalnya 1500000 langsung tampil 1.500.000. Berlaku di form transaksi, akun, pinjaman, titipan, langganan, anggaran, dan lainnya. Kolom persen, tanggal, dan tenor tidak berubah'] },
    { v: 'v1.1.103', d: '3 Okt 2026', items: [
      'Tab Laporan: pemasukan dan pengeluaran masing-masing tampil dalam satu kartu, berisi daftar kategorinya lengkap dengan total di bagian atas kartu. Ketuk satu kategori untuk melihat hanya kategori itu'] },
    { v: 'v1.1.102', d: '3 Okt 2026', items: [
      'Tab Laporan: pemasukan dan pengeluaran per kategori kini jadi satu daftar. Setiap kategori punya satu kartu yang memuat angka pemasukan dan pengeluarannya, jadi kategori seperti Lainnya tidak muncul dua kali'] },
    { v: 'v1.1.101', d: '3 Okt 2026', items: [
      'Tab Laporan: daftar pemasukan dan pengeluaran per kategori kini lebih ringkas dalam satu kartu, lengkap dengan jumlah transaksi dan persen (porsi sangat kecil tampil <1%). Kalau kategorinya banyak, sisanya dilipat dan bisa dibuka dengan satu ketukan',
      'Ketuk salah satu kategori untuk melihat hanya kategori itu di laporan, ketuk lagi untuk kembali ke semua'] },
    { v: 'v1.1.100', d: '2 Okt 2026', items: [
      'Semua kolom tanggal kini memakai kalender bawaan app yang tampilannya senada, bukan kalender bawaan browser. Ada tombol Hari ini, dan tanggal yang belum boleh dipilih (misalnya tanggal di masa depan saat catat pembayaran) tampil redup'] },
    { v: 'v1.1.099', d: '2 Okt 2026', items: [
      'Perapian di balik layar supaya app lebih mudah dirawat. Tampilan dan cara pakai tidak berubah'] },
    { v: 'v1.1.098', d: '2 Okt 2026', items: [
      'Rincian jadwal angsuran pinjaman kini menampilkan bulan yang hanya dibayar bunganya sebagai baris tersendiri, jadi terlihat jelas bulan mana yang bunganya sudah dibayar dan pokoknya digeser'] },
    { v: 'v1.1.097', d: '2 Okt 2026', items: [
      'Di detail akun pinjaman, tombol cepat kini bernama Catat pembayaran dan langsung membawa ke kolom pembayaran (bunga saja, pokok + bunga, atau nominal bebas), bukan membuka form pengeluaran. Pinjaman yang sudah lunas tetap memakai Catat transaksi'] },
    { v: 'v1.1.096', d: '2 Okt 2026', items: [
      'Pinjaman bank: kalau bulan ini kamu hanya membayar bunga, jadwal lanjut ke bulan berikutnya dan sisa pokok tetap. Angsuran pokok tidak lagi dianggap telat, jatuh temponya bergeser sebanyak bulan yang hanya bayar bunga, dan ada catatannya di kartu serta jadwal pinjaman'] },
    { v: 'v1.1.095', d: '2 Okt 2026', items: [
      'Pilihan akun di form tambah langganan kini tampil dengan gaya yang sama seperti pilihan akun di form lain, bukan lagi tampilan bawaan browser'] },
    { v: 'v1.1.094', d: '2 Okt 2026', items: [
      'Form catat titipan, tambah langganan, dan bayar pinjaman kini juga punya judul yang terlihat di atas tiap kolom. Pada titipan, judul akun menyesuaikan mode: Dibayar dari akun saat belanjakan dan Diterima ke akun saat terima bayar'] },
    { v: 'v1.1.093', d: '2 Okt 2026', items: [
      'Form tambah transaksi kini punya judul yang terlihat di atas tiap kolom (Tanggal, Kategori, Keterangan, Akun, Jumlah), tidak lagi hanya tulisan samar di dalam kolom',
      'Judul akun menyesuaikan jenis transaksi: Masuk ke akun untuk pemasukan, Dibayar dari akun untuk pengeluaran, dan Dari akun serta Ke akun untuk transfer, sehingga tidak tertukar. Kolom cicilan PayLater juga berjudul jelas'] },
    { v: 'v1.1.092', d: '2 Okt 2026', items: [
      'Data contoh (tombol Isi data contoh di tab Data) diperluas supaya semua fitur terbaru bisa dicoba: akun Emas 10 gram, Forex cent dengan equity USD dan kurs yang berubah tiap bulan, Motor (nilai menyusut), Kredit Motor bertenor 12 bulan dengan angsuran dan jatuh tempo, Rekening Lama yang sudah diarsipkan, dua langganan, dan anggaran per kategori',
      'Saldo awal Kas dan Gopay pada data contoh dinaikkan supaya tidak jadi minus'] },
    { v: 'v1.1.091', d: '2 Okt 2026', items: [
      'Aset yang punya jumlah dan satuan (misalnya akun forex/cent dengan equity dalam USD, atau emas dalam gram) kini bisa memperbarui jumlahnya sekaligus nilainya. Di Perbarui nilai ada kolom Jumlah sekarang: isi jumlah terbaru dan harga per satuan (kurs), nilai totalnya terhitung otomatis',
      'Jumlah terbaru tampil di kartu dan detail akun, dan riwayat nilai mencatat jumlah serta harga pada tiap tanggal. Aset lama tanpa pembaruan jumlah tidak berubah'] },
    { v: 'v1.1.090', d: '2 Okt 2026', items: [
      'Pemeriksaan otomatis di balik layar diperluas supaya kesalahan seperti tombol tanpa fungsi atau berkas yang lupa dimasukkan ke cache offline cepat ketahuan. Tidak ada perubahan tampilan'] },
    { v: 'v1.1.089', d: '2 Okt 2026', items: [
      'Perbaikan penting impor data: di HP atau komputer dengan zona waktu di timur Greenwich (termasuk WIB, WITA, WIT), tanggal transaksi dari file cadangan salah dibaca sebagai tidak valid, sehingga semua transaksi yang diimpor tercatat bertanggal hari ini. Sekarang tanggalnya dibaca benar di zona waktu mana pun',
      'Nominal transaksi di file impor yang bukan angka kini dibaca sebagai 0, tidak lagi merusak saldo'] },
    { v: 'v1.1.088', d: '2 Okt 2026', items: [
      'Tombol mata (sembunyikan saldo) kini juga berlaku di tab Akun: total aset, utang, kekayaan bersih, pemakaian limit, total tiap kelompok, dan nominal di kartu akun ikut tertutup. Sebelumnya hanya kartu saldo di Ringkasan dan grafik kekayaan yang tertutup'] },
    { v: 'v1.1.087', d: '2 Okt 2026', items: [
      'Form pinjaman: pilihan satuan suku bunga (/thn atau /bln) tidak lagi terpotong di layar HP, dan tulisan contoh "tanpa batas" pada maksimal denda muat penuh',
      'Sudah diperiksa di tema gelap, layar lebar, dan mode atur urutan akun lewat keyboard; tampilan dan tombolnya berfungsi normal'] },
    { v: 'v1.1.086', d: '2 Okt 2026', items: [
      'Form pinjaman lebih pendek: biaya admin, materai, tabungan wajib, dan denda telat kini ada di bagian Lainnya (opsional) yang terlipat. Bagian ini terbuka sendiri kalau sudah ada isinya, untuk pinjaman online, atau kalau ada isian di dalamnya yang perlu diperbaiki',
      'Teks bantuan di form pinjaman diringkas supaya tidak memenuhi layar'] },
    { v: 'v1.1.085', d: '2 Okt 2026', items: [
      'Form tambah/edit akun lebih jelas: kolom Nama akun, Jenis akun, dan Saldo awal kini punya judul yang terlihat, tidak lagi hanya tulisan samar di dalam kolom',
      'Saldo awal dipindah tepat di bawah Jenis akun, jadi tidak perlu menggulir ke bawah dulu. Judulnya menyesuaikan jenis akun (misalnya Sisa pokok sekarang untuk pinjaman, Sudah terpakai saat ini untuk kartu kredit)',
      'Tulisan contoh di dalam kolom dipendekkan supaya tidak terpotong di layar HP'] },
    { v: 'v1.1.084', d: '2 Okt 2026', items: [
      'Perbaikan: pesan kesalahan saat menyimpan akun (misalnya nama sudah dipakai, limit kosong, atau tanggal jatuh tempo belum diisi) sebelumnya tidak terlihat sama sekali. Sekarang pesannya muncul di dalam form, tepat di atas tombol Simpan, dan tetap terlihat walau formnya panjang. Nama akun yang kosong juga diberi pesan',
      'Biaya admin kartu yang diisi tanpa tanggal jatuh tempo, dan batas maksimal denda tanpa persen denda, tidak lagi hilang diam-diam; kamu diminta melengkapinya dulu',
      'Pesan hasil aksi yang tampil di tempat yang sedang tidak terlihat (misalnya "hapus transaksinya dulu" saat menghapus akun, atau galat dari form transaksi) kini muncul sebagai pesan kecil di bagian bawah layar'] },
    { v: 'v1.1.083', d: '2 Okt 2026', items: [
      'Di tab Akun ada tombol Atur urutan. Di mode ini setiap akun punya tombol ▲ ▼ untuk menggeser posisinya di kelompoknya, dan tombol Sematkan supaya akun selalu berada di puncak kelompok (diberi label Disematkan). Ketuk Selesai untuk kembali',
      'Akun yang disematkan tetap di atas akun lain, dan urutan geseranmu dipakai menggantikan urutan otomatis (nilai terbesar). Pengaturan ini tersimpan per perangkat, jadi tidak ikut terkirim ke cloud atau file ekspor'] },
    { v: 'v1.1.082', d: '2 Okt 2026', items: [
      'Di tab Akun ada kotak pencarian dan pilihan filter: Semua, Ada tagihan, Lunas, dan Diarsipkan, masing-masing dengan jumlah akunnya. Pencarian cocok ke nama atau jenis akun (misalnya "bca" atau "kartu kredit")',
      'Kotak pencarian dan filter muncul kalau kamu punya 5 akun atau lebih. Saat memfilter, semua kelompok akun otomatis terbuka, dan tombol Reset filter muncul kalau tidak ada akun yang cocok'] },
    { v: 'v1.1.081', d: '2 Okt 2026', items: [
      'Di tab Ringkasan, kartu Grafik (pilihan jenis dan periode) dan kartu grafiknya kini menjadi satu kartu. Pilih jenis grafik di bagian atas, grafiknya tampil tepat di bawahnya dalam kartu yang sama, jadi tidak perlu lagi menggulir antara dua kartu'] },
    { v: 'v1.1.080', d: '2 Okt 2026', items: [
      'Akun yang sudah tidak dipakai kini bisa diarsipkan, tanpa perlu menghapus semua transaksinya dulu. Buka akunnya lalu pilih Arsipkan akun. Syaratnya saldo Rp0 atau utang sudah lunas, dan tidak ada langganan aktif di akun itu',
      'Akun arsip hilang dari daftar utama dan dari pilihan akun saat mencatat transaksi baru. Ia pindah ke bagian Diarsipkan di bawah daftar akun (terlipat, ketuk untuk membuka). Riwayat transaksi, laporan, dan saldo lama tetap utuh',
      'Akun arsip bisa dipulihkan kapan saja lewat tombol Pulihkan akun di halamannya. Kartu yang diarsipkan tidak lagi dikenai biaya bulanan dan tidak dihitung di Limit kartu terpakai'] },
    { v: 'v1.1.079', d: '2 Okt 2026', items: [
      'Perlindungan keamanan tambahan: app kini membatasi dari mana saja skrip dan sambungan data boleh dimuat (hanya app ini, penyedia pustaka sinkron, font, dan server sinkron). Cara kerja dan tampilan app tidak berubah',
      'Penanda internal di daftar akun, transaksi, dan titipan kini diamankan, jadi data yang aneh dari cloud atau file impor tidak bisa merusak tampilan'] },
    { v: 'v1.1.078', d: '29 Sep 2026', items: [
      'Bagian atas tab Akun kini menampilkan juga Kekayaan bersih (aset dikurangi utang) dan Limit kartu terpakai: total pemakaian semua kartu kredit dan PayLater yang punya limit dibagi total limitnya. Angka limit menjadi merah dengan tanda ▲ kalau sudah 90% ke atas',
      'Tombol Bayar kini ada di kartu PayLater (Bayar tagihan) dan kartu pinjaman (Bayar angsuran), tidak hanya di kartu kredit. Bayar angsuran membuka panel pembayaran dengan nominal angsuran terisi',
      'Di halaman detail akun ada dua tombol cepat: Catat transaksi (akun sudah terpilih) dan Transfer dari sini (akun ini jadi sumber). Tombol yang tidak berlaku disembunyikan: akun utang tidak bisa jadi sumber transfer, aset hanya bisa Transfer, titipan memakai form sendiri'] },
    { v: 'v1.1.077', d: '29 Sep 2026', items: [
      'Kartu di tab Akun kini ringkas: paling banyak dua baris yang paling penting. Kartu kredit menampilkan sisa tagihan cetak dan jatuh temponya, lalu pemakaian limit; pinjaman menampilkan angsuran berikutnya beserta tanggalnya, lalu kemajuan pembayaran; PayLater menampilkan pemakaian limit dan jatuh tempo',
      'Yang telat tampil merah dan diawali tanda ▲ beserta jumlah hari telatnya, jadi tidak hanya dibedakan lewat warna. Limit terpakai 90% ke atas juga diberi ▲ merah',
      'Keterangan lengkap (bunga, biaya, skema kartu, jumlah transaksi) tetap ada di halaman detail akun yang terbuka saat kartu diketuk'] },
    { v: 'v1.1.076', d: '29 Sep 2026', items: [
      'Kartu akun dan halaman detail akun kini memakai satu sumber untuk nilai dan keterangan, jadi angka dan tulisan keduanya tidak akan berbeda lagi. Tampilanmu hampir tidak berubah; ini perapian di balik layar yang jadi dasar perbaikan kartu akun berikutnya'] },
    { v: 'v1.1.075', d: '29 Sep 2026', items: [
      'Angka utang di tab Akun kini konsisten: total di atas, total per kelompok, dan kartu pinjaman semuanya memakai sisa pokok, jadi tidak ada lagi selisih antara header dan kartu',
      'Bunga kontrak pinjaman yang belum jatuh tempo tidak dihitung sebagai utang saat ini; ia tampil sebagai keterangan \"+ bunga terjadwal\" di kartu, dan di detail akun ada total sampai lunas. Tulisan \"Sisa hutang\" pada kartu pinjaman berubah menjadi \"Sisa pokok\"',
      'Di tab Laporan, total utang tetap menyertakan bunga terjadwal (seperti total sisa pinjaman di bank) dan kini diberi label yang jelas'] },
    { v: 'v1.1.074', d: '29 Sep 2026', items: [
      'Grafik \"Tren total utang\" kini dihitung lebih cepat (hasilnya tetap sama), terutama terasa kalau kamu punya banyak akun utang dan ribuan transaksi'] },
    { v: 'v1.1.073', d: '29 Sep 2026', items: [
      'Kartu "Bulan ini" kini menampilkan Proyeksi akhir bulan: perkiraan total pengeluaran sampai akhir bulan kalau kebiasaan belanjamu sama seperti hari-hari yang sudah lewat',
      'Kalau kamu punya anggaran, di bawahnya tertulis apakah kategori beranggaran diperkirakan melewati batas (▲) atau masih tersisa (▼). Di awal bulan angkanya masih perkiraan kasar, dan proyeksi tidak tampil di hari terakhir bulan'] },
    { v: 'v1.1.072', d: '29 Sep 2026', items: [
      'Grafik kini bisa dibaca pembaca layar: tiap grafik punya deskripsi singkat (judul, rentang, nilai terakhir), dan lingkaran kategori dibacakan beserta persentasenya',
      'Grafik bisa dijelajahi dengan keyboard: fokus ke grafik lalu tekan panah kiri atau kanan untuk berpindah titik, Home dan End untuk ke ujung, Esc untuk menutup',
      'Naik dan turun tidak lagi hanya dibedakan warna: ringkasan grafik dan legenda memakai tanda ▲ dan ▼. Baris kategori di bawah lingkaran juga bisa dibuka dengan keyboard'] },
    { v: 'v1.1.071', d: '29 Sep 2026', items: [
      'Anggaran, Langganan, dan Dana darurat yang belum kamu pakai tidak lagi tampil sebagai kartu kosong yang panjang; diganti satu kartu "Atur rencana keuanganmu" dengan satu baris dan tombol Atur untuk tiap fitur yang belum dipakai',
      'Begitu sebuah fitur diatur, kartunya muncul otomatis dan barisnya hilang dari kartu ajakan; kalau semuanya sudah dipakai, kartu ajakan menghilang sendiri. Kartu ajakan juga bisa disembunyikan lewat Profil'] },
    { v: 'v1.1.070', d: '29 Sep 2026', items: [
      'Rata-rata pengeluaran harian, pengeluaran terbesar, dan beban cicilan & bunga kini menyatu di kartu "Bulan ini", jadi Ringkasan lebih ringkas',
      'Urutan kartu di Ringkasan bisa diatur sendiri: buka Profil > Tampilan Ringkasan lalu pakai tombol naik/turun (▲ ▼). Grafik bergerak sebagai satu kelompok',
      'Anggaran bulan ini dan Langganan berulang kini juga bisa disembunyikan lewat Profil'] },
    { v: 'v1.1.069', d: '29 Sep 2026', items: [
      'Lima grafik di Ringkasan digabung jadi satu kartu "Grafik" dengan pilihan Kekayaan, Cashflow, Kategori, Tren, dan Utang; halaman jadi jauh lebih pendek dan pilihan terakhirmu diingat',
      'Pemilih periode (1H sampai 360H) ikut di kartu ini dan hanya muncul untuk Kekayaan dan Cashflow',
      'Kartu yang kamu sembunyikan atau yang masih kosong tidak lagi dihitung, jadi Ringkasan terbuka lebih ringan'] },
    { v: 'v1.1.068', d: '29 Sep 2026', items: [
      'Di puncak Ringkasan ada kotak "Perlu perhatian" (maksimal 3 baris): tagihan yang telat atau jatuh tempo 7 hari ke depan, anggaran yang hampir habis atau terlampaui, dan dana darurat yang masih kurang. Ketuk barisnya untuk membuka akun atau bagian terkait; kotak hilang sendiri kalau semuanya aman'] },
    { v: 'v1.1.067', d: '29 Sep 2026', items: [
      'Di detail akun kas, bank, dan e-wallet ada bagian "Cocokkan saldo": isi saldo asli, lihat selisihnya dengan saldo di app, lalu catat sebagai penyesuaian kalau perlu',
      'Penyesuaian saldo tidak dihitung sebagai pemasukan atau pengeluaran di Ringkasan, grafik, anggaran, maupun Laporan',
      'Di tab Tagihan ada tombol "Ekspor ke kalender (.ics)" untuk memasukkan tagihan ke Google Calendar atau Kalender di HP'] },
    { v: 'v1.1.066', d: '29 Sep 2026', items: [
      'Di tab Tagihan ada tombol "Ekspor ke kalender (.ics)": semua tagihan 12 bulan ke depan bisa dimasukkan ke Google Calendar atau Kalender di HP, lengkap dengan pengingat sehari sebelum jatuh tempo'] },
    { v: 'v1.1.065', d: '29 Sep 2026', items: [
      'Pinjaman kini bisa diisi denda telat (persen per hari) dan batas maksimalnya; app menampilkan perkiraan denda untuk angsuran yang telat, di detail akun dan di Laporan',
      'Ini hanya perkiraan dan tidak mengubah saldo; catat sebagai pengeluaran kalau denda benar-benar ditagih'] },
    { v: 'v1.1.064', d: '29 Sep 2026', items: [
      'Grafik baru "Tren total utang" di Ringkasan: lihat total utang kartu kredit, PayLater, dan pinjaman di akhir tiap bulan, beserta naik atau turunnya dibanding bulan lalu',
      'Grafik bisa disembunyikan lewat Profil, dan tidak muncul kalau kamu belum punya akun utang'] },
    { v: 'v1.1.063', d: '29 Sep 2026', items: [
      'Tombol tampilan terang/gelap/otomatis kembali ke bagian atas, di samping ikon Profil; ikonnya berubah sesuai mode yang dipilih'] },
    { v: 'v1.1.062', d: '29 Sep 2026', items: [
      'Riwayat perubahan kini hanya menampilkan pembaruan terbaru untuk tiap tanggal'] },
    { v: 'v1.1.061', d: '29 Sep 2026', items: [
      'Nomor versi di halaman Profil kini hanya tampil sekali, di kartu paling atas'] },
    { v: 'v1.1.060', d: '29 Sep 2026', items: [
      'Riwayat perubahan ini ditulis ulang dengan bahasa yang lebih mudah dipahami'] },
    { v: 'v1.1.059', d: '29 Sep 2026', items: [
      'Kartu baru "Dana darurat" di Ringkasan: atur target berapa bulan pengeluaran yang ingin kamu cadangkan, lalu pantau progres dan kekurangannya',
      'Kartu bisa disembunyikan lewat Profil, dan target ikut tersimpan di cadangan serta tersinkron ke perangkat lain'] },
    { v: 'v1.1.058', d: '29 Sep 2026', items: [
      'Tombol ? di halaman Profil untuk melihat riwayat perubahan',
      'Halaman Profil dirapikan; tekan Enter untuk menyimpan nama, mengubah email, atau mengubah password'] },
    { v: 'v1.1.057', d: '29 Sep 2026', items: [
      'Fitur baru "Langganan berulang": tagihan rutin seperti Netflix atau internet dicatat otomatis tiap bulan pada tanggalnya',
      'Tidak akan tercatat dobel walau app dibuka di dua perangkat; langganan bisa dijeda atau dihapus kapan saja'] },
    { v: 'v1.1.056', d: '29 Sep 2026', items: [
      'Fitur baru "Anggaran": tentukan batas pengeluaran bulanan per kategori',
      'Bar menunjukkan pemakaian, berubah kuning saat mencapai 80% dan merah saat melewati batas'] },
    { v: 'v1.1.055', d: '29 Sep 2026', items: [
      'Aplikasi sedikit lebih cepat saat menampilkan data',
      'Tombol hapus di daftar transaksi lebih andal'] },
    { v: 'v1.1.054', d: '29 Sep 2026', items: [
      'Perbaikan: transaksi pada data contoh kini bisa dibuka detailnya',
      'Tombol dan jendela lebih konsisten saat diketuk'] }
  ];

  // Fungsi murni: entri diasumsikan urut terbaru dulu; ambil yang pertama untuk tiap tanggal.
  function changelogLatestPerDate(entries) {
    const seen = new Set();
    return entries.filter(e => { if (seen.has(e.d)) return false; seen.add(e.d); return true; });
  }

  function renderChangelogList() {
    const el = $('changelog-list');
    if (!el) return;
    el.innerHTML = changelogLatestPerDate(CHANGELOG_ENTRIES).map((e, i) => `<div class="cl-entry">
        <div class="cl-head"><b>${escapeHtml(e.v)}</b>${i === 0 ? '<span class="cl-badge">Terbaru</span>' : ''}<span class="acc-sub">${escapeHtml(e.d)}</span></div>
        <ul class="cl-list">${e.items.map(t => '<li>' + escapeHtml(t) + '</li>').join('')}</ul></div>`).join('');
  }
  function openChangelog() {
    renderChangelogList();
    const s = $('changelog-sheet');
    if (s) { s.classList.add('open'); const p = s.querySelector('.sheet-panel'); if (p) p.scrollTop = 0; }
  }
  function closeChangelog() { const s = $('changelog-sheet'); if (s) s.classList.remove('open'); }
