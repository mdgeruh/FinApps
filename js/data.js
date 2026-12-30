  /*
   * STRUKTUR FILE INI (cari komentar "====" untuk lompat ke tiap bagian):
   *  1. Konfigurasi & state terpusat (state{}, konstanta, cache DOM $())
   *  2. Lapisan data (load/save, kalkulasi saldo)
   *  3. Navigasi, header & aksi cepat
   *  4. Form transaksi
   *  5. Akun (rekening/kas/kartu)
   *  6. Titipan / piutang
   *  7. Util UI (modal, toast, format tanggal)
   *  8. Render: ringkasan akun & daftar transaksi
   *  9. Render: titipan/piutang
   *  10. Grafik (SVG): tren, net worth, cashflow, kategori
   *  11. Render: beranda
   *  12. Tab laporan
   *  13. Render utama (entry point)
   *  14. Import / export / reset data
   */
  const STORAGE_KEY = 'keuangan-app-data-v2';
  const OLD_STORAGE_KEY = 'keuangan-harian-txns';
  // '1' kalau isi STORAGE_KEY sekarang persis data contoh bawaan (defaultData()), belum pernah
  // diubah sama sekali oleh user. Dipakai saat sinkron pertama ke akun cloud yang baru dibuat
  // (lihat syncReconcile di js/sync.js) supaya data contoh itu tidak ikut dikirim jadi "isi awal"
  // akun baru tersebut. Dihapus otomatis oleh saveData() begitu ada perubahan sungguhan.
  const SEED_DEMO_KEY = 'kp_seed_demo';
  // Virtualisasi ringan daftar transaksi: daripada bangun SEMUA baris transaksi yang lolos filter
  // (bisa ribuan kalau jurnal sudah lama jalan), render() hanya menggambar TXN_PAGE_SIZE transaksi
  // dulu lalu ada tombol "Muat lebih banyak" (lihat loadMoreTxns() di js/render-utama.js).
  const TXN_PAGE_SIZE = 80;

  let idCounter = 0;

  // ============================================================
  // LAPISAN DATA: penyimpanan (load/save), generate ID, kalkulasi saldo
  // ============================================================
  function generateId(prefix) {
    idCounter += 1;
    return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + idCounter.toString(36);
  }
  const TYPE_LABELS = { kas: 'Kas / Dompet', bank: 'Bank', ewallet: 'E-wallet', aset: 'Aset', kartu_kredit: 'Kartu Kredit', paylater: 'PayLater', pinjaman: 'Pinjaman Bank', pinjaman_online: 'Pinjaman Online', titipan: 'Titipan / Piutang' };
  const TYPE_DEBT = { kartu_kredit: true, paylater: true, pinjaman: true, pinjaman_online: true };
  const TYPE_LOAN = { pinjaman: true, pinjaman_online: true };
  const TYPE_COLOR_VAR = { kas: '--teal', bank: '--blue', ewallet: '--purple', aset: '--amber', kartu_kredit: '--rust', paylater: '--amber', pinjaman: '--blue', pinjaman_online: '--purple', titipan: '--green' };
  const CATEGORIES = {
    masuk: ['Gaji', 'Bonus/THR', 'Hasil usaha', 'Hadiah', 'Cashback/bunga', 'Jual barang', 'Penyesuaian saldo', 'Lainnya'],
    keluar: ['Makan & minum', 'Transportasi', 'Belanja harian', 'Tagihan & langganan', 'Hiburan', 'Kesehatan', 'Pendidikan', 'Upacara/Ibadah', 'Cicilan/utang', 'Bunga & biaya bank', 'Biaya admin & materai pinjaman', 'Penyesuaian saldo', 'Lainnya'],
    transfer: ['Top up saldo', 'Tarik tunai', 'Bayar tagihan/utang', 'Pindah dana antar akun', 'Beli/jual aset', 'Titipan/piutang', 'Lainnya']
  };
  const CATEGORY_CUSTOM = 'Lainnya';

  // Cache elemen DOM: hindari query berulang ke elemen yang sama (sebelumnya
  // beberapa id di-getElementById() ulang sampai 4-5x di fungsi berbeda).
  const _domCache = new Map();
  function $(id) {
    if (!_domCache.has(id)) _domCache.set(id, document.getElementById(id));
    return _domCache.get(id);
  }

  const PIE_COLOR_VARS = ['--teal', '--rust', '--blue', '--purple', '--amber', '--green', '--red', '--ink-soft'];

  // Semua referensi "hari ini"/"sekarang" pakai GMT+8 tetap (bukan timezone lokal perangkat),
  // supaya konsisten di HP/laptop manapun. Pakai nowGmt8() lalu getUTC*() untuk baca komponen tanggalnya.
  // Sengaja pakai `function` (bukan `const`) supaya di-hoist penuh dan aman dipanggil dari mana saja,
  // termasuk saat inisialisasi objek `state` di bawah ini.
  function nowGmt8() {
    return new Date(Date.now() + 8 * 60 * 60 * 1000);
  }
  function todayStr() {
    return nowGmt8().toISOString().slice(0,10);
  }
  // Tanggal "hari ini" GMT+8, dibungkus jadi objek Date lokal jam 00:00 -
  // supaya bisa dipakai bareng .getDate()/.setDate()/.getMonth() dst seperti kode lain di file ini.
  function todayGmt8() {
    const [y, m, d] = todayStr().split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  // Jam:menit GMT+8 sekarang, format "HHmm" (mis. "2127"). Dipakai buat nama file export JSON
  // supaya beberapa kali export di hari yang sama tidak saling timpa/susah dibedakan.
  function nowTimeStr() {
    const d = nowGmt8();
    return String(d.getUTCHours()).padStart(2, '0') + String(d.getUTCMinutes()).padStart(2, '0');
  }

  // Semua state UI terpusat di satu objek (sebelumnya ~20 variabel let terpisah).
  // Memudahkan debug (console.log(state)), reset, dan nanti sinkronisasi ke backend.
  let state = {
    currentType: 'masuk',
    pendingTransferLabel: null,
    activeFilter: 'all',
    activeTypeFilter: 'all',
    sortMode: 'date-desc',
    titipanMode: 'belanja',
    activeTitipanFilter: 'all',
    titipanSortMode: 'balance',
    titipanSearchQuery: '',
    categoryChartType: 'keluar',
    tagChartType: 'keluar',
    editingTxnId: null,
    detailTxnId: null,
    detailTitipanId: null,
    txnSearchQuery: '',
    activeTagFilter: 'all',   // v1.1.121: kunci label (huruf kecil) atau 'all'
    accQuery: '',          // A7: pencarian di tab Akun (huruf kecil)
    accOrderMode: false,   // A8: mode atur urutan/sematkan di tab Akun
    accFilter: 'all',      // A7: 'all' | 'tagihan' | 'lunas' | 'arsip'
    txnMonth: 'cur', // 'cur' = bulan berjalan (otomatis ikut ganti bulan), 'YYYY-MM', atau 'all'
    balanceHidden: false,
    collapsedDays: {},
    txnRenderLimit: TXN_PAGE_SIZE, // di-reset ke TXN_PAGE_SIZE tiap ganti filter/urutan/cari/bulan (lihat refreshTxnList)
    // Laporan tab state
    laporanPeriod: 'harian',
    laporanProjDays: 30,
    laporanSimExtra: null,
    laporanRefDate: todayGmt8(),
    laporanCustomStart: null,
    laporanCustomEnd: null,
    laporanAccFilter: 'all',
    laporanCatMasukFilter: 'all',
    laporanCatKeluarFilter: 'all',
    laporanCatExpanded: {}
  };

  // Nama pemilik: SEKARANG cuma dipakai sebagai prefix nama file export/backup saat belum login
  // akun sinkron (lihat exportUserPrefix() di js/import-export.js — kalau sudah login, prefix
  // file pakai email akun, bukan nama ini). Diedit lewat tab Profil (bagian Export & import) dan
  // disimpan di localStorage (seperti tema), bukan bagian dari data.accounts/txns -> tidak ikut
  // ekspor JSON. TIDAK dipakai di sapaan tab Ringkasan (sapaan cuma "Selamat pagi/siang/..." saja,
  // lihat updateGreeting() di js/navigasi.js) dan TIDAK disinkronkan ke akun cloud.
  const OWNER_NAME_KEY = 'kp_owner_name';
  const OWNER_NAME_DEFAULT = 'User';
  function getOwnerName() {
    try { return localStorage.getItem(OWNER_NAME_KEY) || OWNER_NAME_DEFAULT; } catch (e) { return OWNER_NAME_DEFAULT; }
  }
  function setOwnerName(name) {
    const v = (name || '').trim() || OWNER_NAME_DEFAULT;
    try { settingSet(OWNER_NAME_KEY, v); } catch (e) { /* tidak kritis */ }
    return v;
  }

  function defaultData() {
    const accId = 'kas-default';
    return {
      accounts: [{ id: accId, name: 'Kas / Dompet', type: 'kas', initialBalance: 0 }],
      txns: [
        { id: 'contoh-1', date: todayStr(), type: 'masuk', desc: 'Bawa kas', amount: 100000, accountId: accId, category: 'Lainnya' },
        { id: 'contoh-2', date: todayStr(), type: 'masuk', desc: 'Benerin laptop', amount: 300000, accountId: accId, category: 'Hasil usaha' },
        { id: 'contoh-3', date: todayStr(), type: 'keluar', desc: 'Belanja telor', amount: 20000, accountId: accId, category: 'Belanja harian' },
        { id: 'contoh-4', date: todayStr(), type: 'keluar', desc: 'Belanja bahan banten', amount: 25000, accountId: accId, category: 'Upacara/Ibadah' },
        { id: 'contoh-5', date: todayStr(), type: 'keluar', desc: 'Makan di luar', amount: 35000, accountId: accId, category: 'Makan & minum' },
        { id: 'contoh-6', date: todayStr(), type: 'keluar', desc: 'Take away makanan', amount: 30000, accountId: accId, category: 'Makan & minum' },
        { id: 'contoh-7', date: todayStr(), type: 'keluar', desc: 'Bensin', amount: 30000, accountId: accId, category: 'Transportasi' }
      ]
    };
  }

  // Data benar-benar kosong: satu akun Kas bawaan (supaya form transaksi tetap punya akun untuk
  // dipilih), tanpa transaksi contoh. Dipakai untuk akun cloud yang baru pertama kali dipakai
  // (lihat loadData() & syncReconcile di js/sync.js) -- beda dengan defaultData() yang isinya
  // transaksi contoh untuk pengalaman awal mode lokal (belum masuk akun sama sekali).
  function emptyData() {
    return { accounts: [{ id: 'kas-default', name: 'Kas / Dompet', type: 'kas', initialBalance: 0 }], txns: [] };
  }

  const CORRUPT_BACKUP_KEY = 'keuangan-app-data-v2-corrupt';
  // Data di localStorage ada tapi tidak bisa dibaca (JSON rusak / bentuk salah): jangan ditimpa data contoh.
  // Salinan mentahnya disimpan di key terpisah dan pengguna diberi peringatan. Data contoh yang dikembalikan
  // hanya ada di memori (tidak disimpan) sampai pengguna sendiri mengubah sesuatu, supaya tidak terkirim ke cloud.
  function handleCorruptData(raw, reason) {
    try {
      if (localStorage.getItem(CORRUPT_BACKUP_KEY) !== raw) localStorage.setItem(CORRUPT_BACKUP_KEY, raw);
    } catch (e) { console.error('backup data rusak gagal', e); }
    console.error('data lokal tidak bisa dibaca:', reason);
    showCorruptWarning();
    return defaultData();
  }
  function showCorruptWarning() {
    if (typeof document === 'undefined' || !document.body || document.getElementById('corrupt-data-toast')) return;
    const el = document.createElement('div');
    el.id = 'corrupt-data-toast';
    el.setAttribute('role', 'alert');
    el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:88px;z-index:9999;background:#A13B2E;color:#fff;padding:12px 14px;border-radius:12px;font:600 13px/1.4 Inter,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3);';
    el.textContent = 'Data di perangkat ini tidak bisa dibaca. Salinannya diamankan (key keuangan-app-data-v2-corrupt). Yang tampil sekarang hanya data contoh: jangan ubah apa pun sebelum memulihkan dari backup JSON.';
    el.onclick = () => el.remove();
    document.body.appendChild(el);
  }

  function loadData() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.accounts) && Array.isArray(parsed.txns)) return parsed;
        return handleCorruptData(raw, 'bentuk data tidak valid');
      }
    } catch (e) {
      if (raw) return handleCorruptData(raw, e);
      console.error('load failed', e);
    }

    // migrate from old flat-txn format if present
    try {
      const oldRaw = localStorage.getItem(OLD_STORAGE_KEY);
      if (oldRaw) {
        const oldTxns = JSON.parse(oldRaw);
        const accId = 'kas-default';
        const migrated = {
          accounts: [{ id: accId, name: 'Kas / Dompet', type: 'kas', initialBalance: 0 }],
          txns: oldTxns.map(t => ({ ...t, accountId: accId }))
        };
        saveData(migrated);
        return migrated;
      }
    } catch (e) { console.error('migration failed', e); }

    // Belum ada data sama sekali di perangkat ini. Kalau saat ini sedang masuk ke akun cloud
    // (sync.ready), akun cloud itu jelas baru pertama kali dipakai -> mulai dari benar-benar
    // kosong, BUKAN data contoh (biar akun baru tidak muncul seolah sudah ada transaksi).
    // Data contoh cuma untuk pengalaman awal mode lokal (belum pernah masuk akun sama sekali).
    const startingFresh = (typeof sync !== 'undefined' && sync.ready);
    const seed = startingFresh ? emptyData() : defaultData();
    saveData(seed);                                    // saveData() menghapus SEED_DEMO_KEY, jadi ditandai lagi setelahnya
    if (!startingFresh) { try { localStorage.setItem(SEED_DEMO_KEY, '1'); } catch (e) { /* tidak kritis */ } }
    return seed;
  }

  // Nominal transaksi boleh pecahan (mis. bunga bank Rp9.363,98), tapi dirapikan ke 2 desimal
  // supaya tidak ada sisa artefak floating point (0.1+0.2) yang menumpuk di penjumlahan.
  function roundMoney(n) { return Math.round(n * 100) / 100; }
  function normalizeMoney(data) {
    if (!data || !Array.isArray(data.txns)) return;
    data.txns.forEach(t => {
      if (t && typeof t.amount === 'number' && !Number.isInteger(t.amount)) t.amount = roundMoney(t.amount);
    });
  }

  function saveData(data) {
    try {
      normalizeMoney(data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      try { localStorage.removeItem(SEED_DEMO_KEY); } catch (e) { /* tidak kritis */ }
      if (typeof syncAfterSave === 'function') syncAfterSave();
      return true;
    }
    catch (e) {
      console.error('save failed', e);
      showSaveError();
      return false;
    }
  }
  // Peringatan terlihat kalau penyimpanan gagal (kuota penuh / mode privat / penyimpanan diblokir),
  // supaya kamu tidak mengira data sudah tersimpan. Segera ekspor JSON sebagai cadangan.
  function showSaveError() {
    if (typeof document === 'undefined' || !document.body || document.getElementById('save-error-toast')) return;
    const el = document.createElement('div');
    el.id = 'save-error-toast';
    el.setAttribute('role', 'alert');
    el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:88px;z-index:9999;background:#A13B2E;color:#fff;padding:12px 14px;border-radius:12px;font:600 13px/1.4 Inter,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3);';
    el.textContent = 'Data GAGAL disimpan di browser ini (penyimpanan penuh atau diblokir). Ekspor JSON sekarang sebagai cadangan.';
    el.onclick = () => el.remove();
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 12000);
  }

  function formatRp(n) {
    const sign = n < 0 ? '−' : '';
    return sign + 'Rp' + Math.abs(Math.round(n)).toLocaleString('id-ID');
  }

  // ---------- ASET ----------
  // Nilai aset = penilaian TERBARU (acc.valuations, tanggal <= hari ini) + transaksi sesudah tanggal penilaian itu
  // (beli tambahan = transfer masuk, jual = transfer keluar). Tanpa penilaian: saldo awal + semua transaksi.
  // Jadi memperbarui nilai tidak dihitung sebagai pemasukan/pengeluaran; hanya mengubah kekayaan bersih.
  function assetBalance(acc, txns, asOf) {
    const limit = asOf || todayStr();
    const vals = (acc.valuations || []).filter(v => v && typeof v.date === 'string' && v.date <= limit && typeof v.value === 'number')
      .sort((a, b) => a.date.localeCompare(b.date));
    const cp = vals.length ? vals[vals.length - 1] : null;
    let bal = cp ? cp.value : (acc.initialBalance || 0);
    txns.forEach(t => {
      if (cp && t.date <= cp.date) return;
      if (asOf && t.date > asOf) return;
      if (t.type === 'masuk' && t.accountId === acc.id) bal += t.amount;
      else if (t.type === 'keluar' && t.accountId === acc.id) bal -= t.amount;
      else if (t.type === 'transfer') {
        if (t.accountId === acc.id) bal -= t.amount;
        if (t.toAccountId === acc.id) bal += t.amount;
      }
    });
    return bal;
  }
  // Jumlah (mis. equity USD, gram) saat ini: jumlah pada penilaian terbaru yang mencatat jumlah, kalau tidak ada pakai jumlah awal akun.
  function assetQtyNow(acc, asOf) {
    const limit = asOf || todayStr();
    const vals = (acc.valuations || []).filter(v => v && typeof v.date === 'string' && v.date <= limit && typeof v.qty === 'number' && v.qty > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
    return vals.length ? vals[vals.length - 1].qty : (acc.assetQty > 0 ? acc.assetQty : 0);
  }
  function hasValuations(acc) { return acc.type === 'aset' && Array.isArray(acc.valuations) && acc.valuations.length > 0; }

  // Kelompokkan transaksi per akun SEKALI SAJA (satu pass atas semua transaksi), lalu tiap akun
  // aset tinggal pakai daftar transaksinya sendiri di assetBalance() -- bukan scan ulang SELURUH
  // data.txns dari nol untuk tiap akun aset seperti sebelumnya (O(akun aset x transaksi) -> O(transaksi)).
  // Satu transaksi bisa masuk ke 2 akun sekaligus kalau transfer (accountId & toAccountId beda).
  function groupTxnsByAccount(txns) {
    const idx = {};
    txns.forEach(t => {
      if (t.accountId) (idx[t.accountId] || (idx[t.accountId] = [])).push(t);
      if (t.type === 'transfer' && t.toAccountId && t.toAccountId !== t.accountId) {
        (idx[t.toAccountId] || (idx[t.toAccountId] = [])).push(t);
      }
    });
    return idx;
  }
  function assetMetaText(acc) {
    if (acc.type !== 'aset') return '';
    let t = '';
    if (acc.assetKind) t += ' · ' + acc.assetKind;
    const qNow = assetQtyNow(acc);
    if (qNow > 0) t += ' · ' + (Math.round(qNow * 1000) / 1000).toLocaleString('id-ID') + (acc.assetUnit ? ' ' + acc.assetUnit : '');
    return t;
  }

  // ---- Cegah saldo minus (v1.1.155) ----
  // Akun kas, bank, dan e-wallet tidak boleh jadi minus lewat pencatatan manual (kartu kredit, PayLater, pinjaman memang berutang;
  // aset dan titipan punya aturan sendiri). Murni: kembalikan daftar akun yang saldonya TERTURUN ke bawah nol oleh `addTxns`
  // (setelah membuang transaksi berid `removeIds`, untuk Edit). Akun yang sudah minus dari data lama tidak diblokir kecuali makin dalam.
  const OVERDRAFT_GUARD_TYPES = { kas: true, bank: true, ewallet: true };
  const OVERDRAFT_GUARD_KEY = 'keuangan-cegah-minus-v1';
  function overdraftCheck(data, addTxns, removeIds) {
    const rm = new Set(removeIds || []);
    const before = computeAllBalances(data);
    const after = computeAllBalances({ accounts: data.accounts, txns: data.txns.filter(t => !rm.has(t.id)).concat(addTxns || []) });
    const out = [];
    data.accounts.forEach(a => {
      if (!OVERDRAFT_GUARD_TYPES[a.type]) return;
      const b = before[a.id] || 0, n = after[a.id] || 0;
      if (n < -0.5 && n < b - 0.5) out.push({ accountId: a.id, name: a.name, before: b, after: n });
    });
    return out;
  }
  function overdraftGuardOn() {
    try { return localStorage.getItem(OVERDRAFT_GUARD_KEY) !== '0'; } catch (e) { return true; }
  }
  // Pesan kesalahan siap tampil, atau '' bila aman / pengaman dimatikan.
  function overdraftMessage(data, addTxns, removeIds) {
    if (!overdraftGuardOn()) return '';
    const bad = overdraftCheck(data, addTxns, removeIds);
    if (!bad.length) return '';
    const b = bad[0];
    return 'Saldo ' + b.name + ' tidak cukup (' + formatRp(Math.max(0, b.before)) + ', kurang ' + formatRp(Math.abs(b.after)) + '). Catat pemasukan atau transfer ke akun ini dulu, atau matikan "Cegah saldo minus" di Profil.';
  }

  function accountBalance(data, accId) {
    const acc = data.accounts.find(a => a.id === accId);
    if (!acc) return 0;
    if (hasValuations(acc)) return assetBalance(acc, data.txns);
    let bal = acc.initialBalance || 0;
    data.txns.forEach(t => {
      if (t.type === 'masuk' && t.accountId === accId) bal += t.amount;
      else if (t.type === 'keluar' && t.accountId === accId) bal -= t.amount;
      else if (t.type === 'transfer') {
        if (t.accountId === accId) bal -= t.amount;
        if (t.toAccountId === accId) bal += t.amount;
      }
    });
    return bal;
  }

  // Hitung saldo SEMUA akun dalam satu kali pass atas txns (bukan sekali per akun
  // seperti accountBalance()). render() memanggil ini sekali lalu membagikan hasilnya
  // ke renderBalanceHeader/renderAccountsSummary/renderAccounts/renderTitipanSummary/
  // renderAccountValues, yang sebelumnya masing-masing loop accountBalance() sendiri.
  function computeAllBalances(data) {
    const balances = {};
    data.accounts.forEach(a => { balances[a.id] = a.initialBalance || 0; });
    data.txns.forEach(t => {
      if (t.type === 'masuk') { if (t.accountId in balances) balances[t.accountId] += t.amount; }
      else if (t.type === 'keluar') { if (t.accountId in balances) balances[t.accountId] -= t.amount; }
      else if (t.type === 'transfer') {
        if (t.accountId in balances) balances[t.accountId] -= t.amount;
        if (t.toAccountId in balances) balances[t.toAccountId] += t.amount;
      }
    });
    const assetAccs = data.accounts.filter(hasValuations);
    if (assetAccs.length) {
      // Index dibangun cuma kalau memang ada akun aset -- akun biasa tidak kena biaya tambahan ini.
      const txnIndex = groupTxnsByAccount(data.txns);
      assetAccs.forEach(a => { balances[a.id] = assetBalance(a, txnIndex[a.id] || []); });
    }
    return balances;
  }

  // Grafik kecil di kartu akun (v1.1.137): saldo tiap akun pada `points` tanggal berjarak sama dalam `days` hari terakhir
  // (tanggal terakhir = today). Satu pass atas transaksi; akun aset berpenilaian memakai assetBalance. Akun titipan dan arsip dilewati.
  // Return { [accId]: number[] } (saldo apa adanya; akun utang bernilai negatif). Fungsi murni: today dioper dari luar.
  function sparkDates(today, days, points) {
    const base = new Date(today + 'T00:00:00Z').getTime(), out = [];
    for (let i = 0; i < points; i++) out.push(new Date(base - Math.round(days * (points - 1 - i) / (points - 1)) * 86400000).toISOString().slice(0, 10));
    return out;
  }
  function accountBalanceSeries(acc, list, dates) {
      if (hasValuations(acc)) return dates.map(d => assetBalance(acc, list, d));
      const deltas = list.map(t => {
        let d = 0;
        if (t.type === 'masuk' && t.accountId === acc.id) d = t.amount;
        else if (t.type === 'keluar' && t.accountId === acc.id) d = -t.amount;
        else if (t.type === 'transfer') { if (t.accountId === acc.id) d -= t.amount; if (t.toAccountId === acc.id) d += t.amount; }
        return { date: t.date || '', d };
      }).sort((a, b) => a.date < b.date ? -1 : (a.date > b.date ? 1 : 0));
      let bal = acc.initialBalance || 0, k = 0;
      return dates.map(dt => { while (k < deltas.length && deltas[k].date <= dt) bal += deltas[k++].d; return roundMoney(bal); });
  }
  function computeAccountSparklines(data, today, days, points) {
    const dates = sparkDates(today, days, points), idx = groupTxnsByAccount(data.txns), out = {};
    data.accounts.forEach(acc => {
      if (acc.archived || acc.type === 'titipan') return;
      out[acc.id] = accountBalanceSeries(acc, idx[acc.id] || [], dates);
    });
    return out;
  }
  // Grafik kecil kartu ringkasan tab Akun: { aset, utang, net, limit } masing-masing array `points` nilai.
  // Semua akun ikut (termasuk arsip dan titipan) dengan pembagian aset/utang yang sama dengan computeAssetDebt.
  // limit = persen pemakaian limit kartu kredit + PayLater (null bila tidak ada limit): dihitung dari saldo utang tiap tanggal,
  // lalu diskalakan agar titik terakhir sama dengan pemakaian sekarang (PayLater memakai pokok kredit yang tidak bisa dihitung mundur).
  function computeSummarySparklines(data, today, days, points) {
    const dates = sparkDates(today, days, points), idx = groupTxnsByAccount(data.txns);
    const aset = dates.map(() => 0), utang = dates.map(() => 0), rawUsed = dates.map(() => 0);
    let limit = 0, hasLimit = false;
    data.accounts.forEach(acc => {
      const ser = accountBalanceSeries(acc, idx[acc.id] || [], dates);
      const lim = !acc.archived && (acc.type === 'kartu_kredit' || acc.type === 'paylater') && acc.limit > 0;
      if (lim) { limit += acc.limit; hasLimit = true; }
      ser.forEach((b, i) => { const p = assetDebtOf(acc, b); aset[i] += p.aset; utang[i] += p.utang; if (lim && b < 0) rawUsed[i] += Math.abs(b); });
    });
    let limitPct = null;
    if (hasLimit) {
      const now = computeLimitUsage(data, computeAllBalances(data)), rawNow = rawUsed[rawUsed.length - 1];
      const k = now && rawNow > 0 ? now.used / rawNow : 1;
      limitPct = rawUsed.map(u => Math.round(u * k / limit * 1000) / 10);
    }
    return { aset: aset.map(roundMoney), utang: utang.map(roundMoney), net: aset.map((a, i) => roundMoney(a - utang[i])), limit: limitPct };
  }

  // Hitung jumlah transaksi & tanggal transaksi terakhir untuk SEMUA akun dalam
  // satu kali pass atas txns (bukan sekali per akun via data.txns.filter() di
  // dalam .map()). Dipakai oleh renderAccounts() & renderTitipanList() yang
  // sebelumnya masing-masing filter data.txns per akun (O(akun x transaksi)).
  function computeAccountTxnStats(data) {
    const stats = {};
    data.accounts.forEach(a => { stats[a.id] = { count: 0, lastDate: null }; });
    const touch = (accId, date) => {
      const s = stats[accId];
      if (!s) return;
      s.count++;
      if (!s.lastDate || date > s.lastDate) s.lastDate = date;
    };
    data.txns.forEach(t => {
      touch(t.accountId, t.date);
      if (t.type === 'transfer' && t.toAccountId) touch(t.toAccountId, t.date);
      if (t.loanId) touch(t.loanId, t.date);
    });
    return stats;
  }

  // Perkiraan bunga bulan ini untuk akun pinjaman, berdasarkan jenis bunganya:
  // - tetap: dihitung dari pokok AWAL (originalPrincipal kalau diisi — misal pinjaman yang sudah
  //   berjalan saat dimasukkan ke app — atau initialBalance kalau tidak), sama tiap bulan sepanjang tenor.
  // - menurun: dihitung dari SISA pokok saat ini (accountBalance), jadi makin lama makin kecil.
  // loanRatePercent disimpan sesuai loanRateUnit ('tahun' = perlu dibagi 12 dulu, 'bulan' = dipakai langsung).
  // Biaya bulanan pinjol yang ikut di dalam tiap angsuran (selain pokok & bunga):
  // - asuransi/proteksi: persen per bulan dari pokok awal (loanInsurancePercent), opsional
  // - admin yang dicicil (loanAdminMode === 'cicil'): persen admin dari pokok awal, dibagi tenor
  // Diperlakukan sama seperti bunga (kategori 'Bunga & biaya bank'), jadi ikut sisa hutang, jadwal, dan rincian bayar.
  function loanMonthlyFees(acc) {
    if (acc.type !== 'pinjaman_online') return 0;
    const pokokAwal = Math.abs(acc.originalPrincipal || acc.initialBalance || 0);
    const tenor = acc.loanTenorMonths || 0;
    let f = 0;
    if ((acc.loanInsurancePercent || 0) > 0) f += pokokAwal * acc.loanInsurancePercent / 100;
    if (acc.loanAdminMode === 'cicil' && (acc.loanAdminPercent || 0) > 0 && tenor > 0) f += pokokAwal * acc.loanAdminPercent / 100 / tenor;
    return f;
  }
  // `bal` opsional: kalau pemanggil sudah punya saldo akun ini (dari computeAllBalances()
  // atau parameter yang diteruskan), kirim ke sini supaya tidak scan ulang SELURUH data.txns
  // lewat accountBalance() -- terutama sia-sia untuk pinjaman bunga TETAP, yang sebenarnya
  // tidak butuh sisaPokok sama sekali (base-nya pokokAwal, bukan sisaPokok).
  function computeLoanMonthlyInterest(data, acc, bal) {
    const rate = acc.loanRatePercent || 0;
    const fees = loanMonthlyFees(acc);
    if (rate <= 0 && fees <= 0) return 0;
    const rateMonthly = acc.loanRateUnit === 'bulan' ? (rate / 100) : (rate / 100 / 12);
    const pokokAwal = Math.abs(acc.originalPrincipal || acc.initialBalance || 0);
    // sisaPokok cuma dipakai untuk bunga menurun -- jangan hitung (apalagi scan penuh
    // via accountBalance) kalau jenisnya bukan itu.
    const sisaPokok = acc.loanInterestType === 'menurun'
      ? Math.max(0, -(bal === undefined ? accountBalance(data, acc.id) : bal))
      : 0;
    const base = acc.loanInterestType === 'menurun' ? sisaPokok : pokokAwal;
    return Math.round((rate > 0 ? base * rateMonthly : 0) + fees);
  }

  // Bunga EFEKTIF per bulan (%) dari pinjaman, untuk perbandingan yang adil antar jenis pinjaman.
  // - menurun: bunga sudah dihitung dari sisa pokok, jadi sama dengan suku bunga bulanannya.
  // - flat bertenor: dicari lewat IRR dari arus kas nyata: dana bersih yang diterima (pokok - admin/materai
  //   di depan) dibanding angsuran tetap (pokok per bulan + bunga & biaya bulanan) selama tenor.
  //   Bunga flat 1%/bln dari pokok awal setara ±1,8%/bln efektif untuk tenor 12 bulan.
  // Mengembalikan null kalau datanya belum cukup (mis. pinjaman flat tanpa tenor).
  function loanEffectiveMonthlyRate(data, acc) {
    if (!TYPE_LOAN[acc.type]) return null;
    const P = Math.abs(acc.originalPrincipal || acc.initialBalance || 0);
    if (P <= 0) return null;
    if (acc.loanInterestType === 'menurun') {
      const r = acc.loanRatePercent || 0;
      return r > 0 ? (acc.loanRateUnit === 'bulan' ? r : r / 12) : null;
    }
    const tenor = acc.loanTenorMonths || 0;
    const monthly = computeLoanMonthlyInterest(data, acc);
    if (tenor <= 0 || monthly <= 0) return null;
    const upfront = (acc.loanAdminMode === 'cicil' ? 0 : (acc.loanAdminFee || 0)) + (acc.loanStampFee || 0);
    const net = P - upfront;
    if (net <= 0) return null;
    const pay = Math.floor(P / tenor) + monthly;
    if (pay * tenor <= net) return 0;
    let lo = 0, hi = 1;
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2;
      const pv = pay * (1 - Math.pow(1 + m, -tenor)) / m;
      if (pv > net) lo = m; else hi = m;
    }
    return lo * 100;
  }

  // Total sisa hutang pinjaman bunga TETAP (flat) yang bertenor = sisa pokok + sisa bunga kontrak yang belum dibayar
  // (sama seperti "Total Sisa Pinjaman" di aplikasi bank). Saldo akun tetap = sisa pokok (pembukuan tidak berubah).
  // Hanya berlaku kalau pinjaman dimulai dari nol di app (pokok awal = saldo awal); pinjaman yang sudah berjalan
  // saat dimasukkan tidak diketahui bunga terbayarnya, jadi memakai sisa pokok saja.
  function computeLoanRemaining(data, acc, bal) {
    const sisaPokok = Math.max(0, -(bal === undefined ? accountBalance(data, acc.id) : bal));
    const res = { sisaPokok, sisaBunga: 0, total: sisaPokok, flat: false };
    if (!TYPE_LOAN[acc.type]) return res;
    if (acc.loanInterestType === 'menurun') {
      // Bunga menurun: "sisa bunga" hanya bisa diketahui kalau jadwal anuitasnya bisa dibuat
      // (tenor + tanggal pencairan + suku bunga, atau angsuran manual). res.flat tetap false —
      // jangan dipakai splitLoanPayment untuk memecah bunga multi-angsuran seperti pinjaman flat,
      // karena porsi bunga tiap angsuran menurun tidak sama besar.
      const sch = computeLoanSchedule(data, acc, bal);
      if (sch) {
        res.sisaBunga = sch.rows.slice(sch.paid).reduce((sum, r) => sum + r.bunga, 0);
        res.total = sisaPokok + res.sisaBunga;
      }
      return res;
    }
    const tenor = acc.loanTenorMonths || 0;
    const monthly = computeLoanMonthlyInterest(data, acc, sisaPokok);
    if (tenor <= 0 || monthly <= 0) return res;
    const init = Math.abs(acc.initialBalance || 0);
    const orig = Math.abs(acc.originalPrincipal || 0);
    if (orig && init && orig !== init) {
      // Dicatat saat sudah berjalan: bunga yang sudah dibayar tidak diketahui, jadi sisa bunga diperkirakan dari
      // sisa angsuran (pokok per angsuran = pokok awal / tenor). res.flat tetap false: pencatatan bayar tidak berubah.
      if (orig > init && sisaPokok > 0) {
        res.sisaBunga = monthly * Math.min(tenor, Math.ceil(sisaPokok * tenor / orig - 0.01));
        res.total = sisaPokok + res.sisaBunga;
        res.perkiraan = true;
      }
      return res;
    }
    const paid = data.txns
      .filter(t => t.loanId === acc.id && t.type === 'keluar' && t.category === 'Bunga & biaya bank')
      .reduce((sum, t) => sum + t.amount, 0);
    res.sisaBunga = sisaPokok > 0 ? Math.max(0, monthly * tenor - paid) : 0;
    res.total = sisaPokok + res.sisaBunga;
    res.flat = true;
    return res;
  }

  // Jadwal angsuran pinjaman bunga flat bertenor. Butuh tenor + tanggal pencairan (loanStartDate).
  // Jatuh tempo ke-1 = sebulan setelah pencairan, tanggal = loanDueDay (kalau kosong: tanggal pencairan).
  // Angsuran yang sudah dibayar = pokok terbayar / pokok per angsuran (tiap angsuran memuat 1 bunga + 1 pokok).
  // Angsuran anuitas (PMT) bunga menurun: sama tiap bulan, porsi bunga (dari sisa pokok) makin kecil dan
  // porsi pokok makin besar tiap periode. Kalau bunga 0%, angsuran = pokok/tenor.
  function loanAnnuityPMT(principal, monthlyRatePct, tenor) {
    if (!(principal > 0) || !(tenor > 0)) return 0;
    const r = (monthlyRatePct || 0) / 100;
    if (!(r > 0)) return Math.round(principal / tenor);
    return Math.round(principal * r / (1 - Math.pow(1 + r, -tenor)));
  }
  function fmtTgl(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  // Kalau tanggal pencairan belum diisi, tebak dari transaksi "Pencairan ..." yang menyebut nama akun pinjaman
  // (mis. hasil impor JSON lama). Yang diisi manual di Edit akun selalu didahulukan.
  function inferLoanStartDate(data, acc) {
    const name = (acc.name || '').toLowerCase();
    const dates = data.txns
      .filter(t => t.type === 'masuk' && /pencairan|cair/i.test(t.desc || '') && ((t.desc || '').toLowerCase().includes(name) || t.loanId === acc.id))
      .map(t => t.date).sort();
    return dates[0] || '';
  }
  // Bayar bunga saja (v1.1.096): beberapa pinjaman bank membolehkan bulan tertentu hanya bayar bunga; pokok tidak
  // berkurang dan angsuran pokok yang tertunda bergeser ke bulan berikutnya. Sebuah bulan dihitung "bunga saja" kalau
  // bunga pinjaman yang dibayar di bulan itu >= 90% bunga bulanan dan TIDAK ada pembayaran pokok (transfer ke akun
  // pinjaman) di bulan yang sama. Dihitung dari bulan sesudah pencairan sampai bulan ini; kalau pokok dibayar belakangan
  // di bulan yang sama, bulan itu otomatis tidak lagi dianggap ditunda. Mengembalikan daftar 'YYYY-MM'.
  function loanInterestOnlyMonths(data, acc, startDate, today) {
    const monthly = computeLoanMonthlyInterest(data, acc);
    if (!(monthly > 0) || !startDate) return [];
    const startYm = startDate.slice(0, 7), nowYm = (today || todayStr()).slice(0, 7);
    const bunga = {}, pokok = {};
    (data.txns || []).forEach(t => {
      const ym = (t.date || '').slice(0, 7);
      if (!ym || ym <= startYm || ym > nowYm) return;
      if (t.loanId === acc.id && t.type === 'keluar' && t.category === 'Bunga & biaya bank') bunga[ym] = (bunga[ym] || 0) + t.amount;
      else if (t.type === 'transfer' && t.toAccountId === acc.id) pokok[ym] = (pokok[ym] || 0) + t.amount;
    });
    return Object.keys(bunga).filter(ym => bunga[ym] >= monthly * 0.9 && !(pokok[ym] > 0)).sort();
  }

  function computeLoanSchedule(data, acc, bal) {
    if (!TYPE_LOAN[acc.type]) return null;
    const tenor = acc.loanTenorMonths || 0;
    const startDate = acc.loanStartDate || inferLoanStartDate(data, acc);
    if (tenor <= 0 || !startDate) return null;
    const pokokAwal = Math.abs(acc.originalPrincipal || acc.initialBalance || 0);
    if (pokokAwal <= 0) return null;
    const sisaPokok = Math.max(0, -(bal === undefined ? accountBalance(data, acc.id) : bal));
    const parts = startDate.split('-').map(Number);
    const y = parts[0], m = parts[1], startDay = parts[2];
    const day = acc.loanDueDay || startDay;
    const today = todayStr();
    const dueDateOf = (i) => {
      const d = new Date(y, m - 1 + i, 1);
      const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      return d.getFullYear() + '-' + padMonth(d.getMonth() + 1) + '-' + padMonth(Math.min(day, dim));
    };

    if (acc.loanInterestType === 'menurun') {
      // Bunga menurun (anuitas): bunga tiap bulan = sisa pokok x suku bunga bulanan, jadi turun tiap
      // bulan sementara angsuran tetap. Butuh suku bunga (untuk menghitung/memverifikasi anuitas);
      // tanpa itu jadwalnya tidak bisa disusun meski tenor & tanggal pencairan sudah diisi.
      const rateMonthly = acc.loanRateUnit === 'bulan' ? (acc.loanRatePercent || 0) : (acc.loanRatePercent || 0) / 12;
      if (!(rateMonthly > 0)) return null;
      const installment = acc.loanInstallment > 0 ? acc.loanInstallment : loanAnnuityPMT(pokokAwal, rateMonthly, tenor);
      if (!(installment > 0)) return null;
      const rows = [];
      let sisa = pokokAwal;
      for (let i = 1; i <= tenor && sisa > 0; i++) {
        const bunga = Math.round(sisa * rateMonthly / 100);
        let pokok = installment - bunga;
        if (pokok < 0) pokok = 0;
        if (pokok > sisa || i === tenor) pokok = sisa;
        sisa = Math.max(0, Math.round((sisa - pokok) * 100) / 100);
        rows.push({ no: i, due: dueDateOf(i), pokok, bunga, total: pokok + bunga, sisa, status: null });
      }
      if (!rows.length) return null;
      // "Sudah dibayar" ditaksir dari pokok yang sudah berkurang (asumsi angsuran dibayar berurutan
      // sesuai jadwal) — sama seperti pendekatan pinjaman flat di bawah, bukan dari histori transaksi persis.
      const paidPrincipal = pokokAwal - sisaPokok;
      let cum = 0, paid = 0;
      rows.forEach(r => { cum += r.pokok; if (cum <= paidPrincipal + 1) paid = r.no; });
      if (sisaPokok <= 0) paid = rows.length;
      const deferredYm = sisaPokok > 0 ? loanInterestOnlyMonths(data, acc, startDate, today) : [], deferredM = deferredYm.length;
      rows.forEach(r => { if (r.no > paid && deferredM) r.due = dueDateOf(r.no + deferredM); });
      rows.forEach(r => { r.status = r.no <= paid ? 'lunas' : (r.due < today ? 'telat' : 'belum'); });
      return { rows, paid, tenor: rows.length, next: paid < rows.length ? rows[paid] : null, deferred: deferredM, deferredYm };
    }

    const bunga = computeLoanMonthlyInterest(data, acc, sisaPokok);
    const pokokPer = Math.floor(pokokAwal / tenor);
    const paid = sisaPokok <= 0 ? tenor : (pokokPer > 0 ? Math.min(tenor, Math.floor((pokokAwal - sisaPokok + 1) / pokokPer)) : 0);
    const rows = [];
    let sisa = pokokAwal;
    const deferredYm = sisaPokok > 0 ? loanInterestOnlyMonths(data, acc, startDate, today) : [], deferred = deferredYm.length;
    for (let i = 1; i <= tenor; i++) {
      const due = dueDateOf(i > paid ? i + deferred : i);
      const pokok = i === tenor ? sisa : pokokPer;
      sisa -= pokok;
      const status = i <= paid ? 'lunas' : (due < today ? 'telat' : 'belum');
      rows.push({ no: i, due, pokok, bunga, total: pokok + bunga, sisa: Math.max(0, sisa), status });
    }
    return { rows, paid, tenor, next: paid < tenor ? rows[paid] : null, deferred, deferredYm };
  }

  // Cek kecocokan sisa pokok pinjaman dengan jadwal angsuran (v1.1.201). Sisa pokok yang sehat selalu jatuh di
  // salah satu "batas angsuran" jadwal (pokok awal, lalu sisa pokok setelah angsuran ke-1, ke-2, dst). Kalau
  // jatuhnya di antara dua batas (bayar sebagian, salah ketik nominal, saldo awal/pokok awal tidak cocok), jadwal
  // "angsuran lunas" yang ditaksir dari pokok terbayar jadi menyesatkan. Mengembalikan null kalau cocok, tidak ada
  // jadwal, atau pinjaman sudah lunas; selain itu { sisaPokok, terdekat, setelahNo, selisih, arah }.
  // arah: 'lebih' = sisa pokok lebih besar dari batas terdekat (kurang bayar), 'kurang' = lebih kecil (kelebihan bayar).
  function computeLoanScheduleMismatch(data, acc, bal) {
    if (!acc || !TYPE_LOAN[acc.type] || acc.archived) return null;
    const sch = computeLoanSchedule(data, acc, bal);
    if (!sch || !sch.rows.length) return null;
    const sisaPokok = Math.max(0, -(bal === undefined ? accountBalance(data, acc.id) : bal));
    if (sisaPokok <= 0) return null;
    const pokokAwal = Math.abs(acc.originalPrincipal || acc.initialBalance || 0);
    const tol = Math.max(1000, pokokAwal * 0.001);
    const bounds = [pokokAwal].concat(sch.rows.map(r => r.sisa));
    let best = 0;
    bounds.forEach((b, i) => { if (Math.abs(sisaPokok - b) < Math.abs(sisaPokok - bounds[best])) best = i; });
    const diff = roundMoney(sisaPokok - bounds[best]);
    if (Math.abs(diff) <= tol) return null;
    return { sisaPokok, terdekat: bounds[best], setelahNo: best, selisih: Math.abs(diff), arah: diff > 0 ? 'lebih' : 'kurang' };
  }
  function loanMismatchText(m) {
    if (!m) return '';
    return 'Sisa pokok ' + formatRp(m.sisaPokok) + ' tidak pas dengan jadwal: batas terdekat ' + formatRp(m.terdekat) +
      (m.setelahNo > 0 ? ' (setelah angsuran ke-' + m.setelahNo + ')' : ' (belum ada angsuran)') + ', ' +
      (m.arah === 'lebih' ? 'lebih ' : 'kurang ') + formatRp(m.selisih) + '. Bisa karena bayar sebagian atau salah catat; cek riwayat transaksi atau pokok awal di Edit akun.';
  }

  // Simulasi bayar lebih (v1.1.204): berapa bulan lebih cepat lunas dan berapa bunga yang hemat bila tiap bulan membayar
  // `extra` rupiah di atas angsuran, dan/atau sekali membayar `lump` rupiah sekarang. Dibandingkan dengan melanjutkan jadwal
  // biasa dari sisa pokok yang SAMA (jadi selisih murni karena tambahan itu). Bulan terakhir jadwal biasa melunasi sisa
  // (sama seperti computeLoanSchedule).
  // - menurun: bunga tiap bulan = sisa pokok x suku bunga bulanan, jadi tambahan pokok langsung memangkas bunga bulan-bulan berikut.
  // - flat: bunga tetap per bulan (computeLoanMonthlyInterest) selama masih ada sisa; hematnya hanya nyata bila pemberi
  //   pinjaman memang menghitung bunga per bulan berjalan (banyak yang tidak mengembalikan bunga flat; cek kontrak).
  // Null bila tidak ada tambahan, tidak ada jadwal, sudah lunas, atau datanya belum cukup.
  function simulateLoanExtra(data, acc, bal, extra, lump) {
    extra = Math.max(0, Math.round(Number(extra) || 0)); lump = Math.max(0, Math.round(Number(lump) || 0));
    if (!(extra > 0) && !(lump > 0)) return null;
    const sch = computeLoanSchedule(data, acc, bal);
    if (!sch || sch.paid >= sch.tenor) return null;
    const sisa0 = Math.max(0, -(bal === undefined ? accountBalance(data, acc.id) : bal));
    if (!(sisa0 > 0)) return null;
    const remaining = sch.tenor - sch.paid;
    const pokokAwal = Math.abs(acc.originalPrincipal || acc.initialBalance || 0);
    const menurun = acc.loanInterestType === 'menurun';
    let installment = 0, rateM = 0, flatBunga = 0, pokokPer = 0;
    if (menurun) {
      rateM = acc.loanRateUnit === 'bulan' ? (acc.loanRatePercent || 0) : (acc.loanRatePercent || 0) / 12;
      installment = acc.loanInstallment > 0 ? acc.loanInstallment : loanAnnuityPMT(pokokAwal, rateM, acc.loanTenorMonths || 0);
      if (!(rateM > 0) || !(installment > 0)) return null;
    } else {
      pokokPer = Math.floor(pokokAwal / (acc.loanTenorMonths || 1));
      flatBunga = computeLoanMonthlyInterest(data, acc, sisa0);
      if (!(pokokPer > 0)) return null;
    }
    const run = (ex, lp) => {
      let sisa = Math.max(0, sisa0 - lp), months = 0, bunga = 0;
      while (sisa > 0 && months < 600) {
        months++;
        const b = menurun ? Math.round(sisa * rateM / 100) : flatBunga;
        const sched = menurun ? Math.max(0, installment - b) : pokokPer;
        const p = months >= remaining && ex <= 0 ? sisa : Math.min(sisa, sched + ex);
        bunga += b;
        sisa = Math.max(0, Math.round((sisa - p) * 100) / 100);
      }
      return sisa > 0 ? null : { months, bunga };
    };
    const base = run(0, 0), sim = run(extra, lump);
    if (!base || !sim) return null;
    const today = todayStr(), nowYm = today.slice(0, 7);
    const firstYm = sch.next && sch.next.due.slice(0, 7) > nowYm ? sch.next.due.slice(0, 7) : nowYm;
    const addYm = (ym, n) => { const t = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + n; return Math.floor(t / 12) + '-' + padMonth(t % 12 + 1); };
    return {
      kind: menurun ? 'menurun' : 'flat', extra, lump, sisaPokok: sisa0, base, sim,
      monthsSaved: Math.max(0, base.months - sim.months), bungaSaved: Math.max(0, base.bunga - sim.bunga),
      ymBase: base.months > 0 ? addYm(firstYm, base.months - 1) : nowYm, ymSim: sim.months > 0 ? addYm(firstYm, sim.months - 1) : nowYm
    };
  }
  function loanExtraText(r) {
    if (!r) return '';
    const what = (r.extra > 0 ? 'tambahan ' + formatRp(r.extra) + ' per bulan' : '') + (r.extra > 0 && r.lump > 0 ? ' + ' : '') + (r.lump > 0 ? 'bayar sekali ' + formatRp(r.lump) + ' sekarang' : '');
    const when = r.sim.months <= 0 ? 'lunas sekarang' : 'lunas sekitar ' + fmtBulanTahun(r.ymSim + '-01') + ' (' + r.sim.months + ' bulan lagi)';
    const faster = r.monthsSaved > 0 ? ', ' + r.monthsSaved + ' bulan lebih cepat dari jadwal (' + r.base.months + ' bulan lagi)' : '';
    const save = r.bungaSaved > 0 ? ' dan menghemat bunga ± ' + formatRp(r.bungaSaved) : '';
    return 'Dengan ' + what + ': ' + when + faster + save + '.' +
      (r.kind === 'flat' && r.bungaSaved > 0 ? ' Catatan: bunga flat belum tentu dikembalikan saat dilunasi lebih awal; cek kontrak atau tanya pemberi pinjaman.' : '');
  }

  // ---------- ARUS UTANG (dipisah dari pemasukan/pengeluaran di Ringkasan) ----------
  // Bayar tagihan/cicilan dan pencairan pinjaman bukan pendapatan/belanja sungguhan: pencairan hanya
  // menambah kas sekaligus utang, dan bayar utang hanya memindahkan kas ke pelunasan.
  const DEBT_FLOW_CATEGORIES = ['Cicilan/utang', 'Bayar tagihan/utang'];
  function isDebtFlowTxn(t) {
    if (DEBT_FLOW_CATEGORIES.indexOf(t.category) >= 0) return true;
    if (t.type === 'masuk' && (t.loanId || /pencairan\s+pinjaman/i.test(t.desc || ''))) return true;
    return false;
  }
  // Penyesuaian saldo (rekonsiliasi, v1.1.067): selisih saldo app vs saldo asli. Bukan pemasukan/pengeluaran sungguhan,
  // jadi ikut dikecualikan dari ringkasan, grafik, anggaran, dan Laporan — tapi BUKAN arus utang (tidak masuk debtFlowsOf).
  const RECONCILE_CATEGORY = 'Penyesuaian saldo';
  function isNonOperatingTxn(t) { return isDebtFlowTxn(t) || t.category === RECONCILE_CATEGORY; }
  // Ringkasan di atas daftar Transaksi. Aturan sama dengan tab Ringkasan: bayar utang, pencairan, dan
  // penyesuaian saldo tidak dihitung sebagai pemasukan/pengeluaran (dilaporkan terpisah di lainIn/lainOut).
  function txnSummaryTotals(list) {
    const r = { masuk: 0, keluar: 0, transfer: 0, lainIn: 0, lainOut: 0 };
    list.forEach(t => {
      if (t.type === 'transfer') r.transfer += t.amount;
      else if (t.type === 'masuk') r[isNonOperatingTxn(t) ? 'lainIn' : 'masuk'] += t.amount;
      else if (t.type === 'keluar') r[isNonOperatingTxn(t) ? 'lainOut' : 'keluar'] += t.amount;
    });
    Object.keys(r).forEach(k => r[k] = Math.round(r[k] * 100) / 100);
    r.selisih = Math.round((r.masuk - r.keluar) * 100) / 100;
    return r;
  }
  // Selisih = saldo asli - saldo di app (dibulatkan 2 desimal). Positif = app kurang catat pemasukan.
  function computeReconcileDiff(appBalance, actualBalance) {
    return Math.round(((Number(actualBalance) || 0) - (Number(appBalance) || 0)) * 100) / 100;
  }
  const RECONCILE_TYPES = { kas: true, bank: true, ewallet: true };

  // Total bayar utang & pencairan di satu bulan. Bayar utang = pengeluaran berkategori utang
  // + transfer ke akun bertipe utang (kartu, PayLater, pinjaman).
  function debtFlowsOf(data, txnList) {
    const debtIds = new Set(data.accounts.filter(a => TYPE_DEBT[a.type]).map(a => a.id));
    let paid = 0, disbursed = 0;
    txnList.forEach(t => {
      if (t.type === 'keluar' && isDebtFlowTxn(t)) paid += t.amount;
      else if (t.type === 'transfer' && debtIds.has(t.toAccountId) && !debtIds.has(t.accountId)) paid += t.amount;
      else if (t.type === 'masuk' && isDebtFlowTxn(t)) disbursed += t.amount;
    });
    return { paid, disbursed };
  }
  function monthDebtFlows(data, monthKey) {
    return debtFlowsOf(data, data.txns.filter(t => monthKeyFromDate(t.date || '') === monthKey));
  }
  // Pembagian satu akun ke aset/utang (dipakai computeAssetDebt dan grafik kecil ringkasan Akun).
  function assetDebtOf(acc, bal) {
    if (TYPE_DEBT[acc.type]) return { aset: bal > 0 ? bal : 0, utang: bal < 0 ? Math.abs(bal) : 0 };   // lebih bayar dianggap saldo/aset
    if (acc.type === 'titipan') return { aset: bal > 0 ? bal : 0, utang: bal < 0 ? Math.abs(bal) : 0 };   // piutang / utang balik ke mereka
    return { aset: bal >= 0 ? bal : 0, utang: bal < 0 ? Math.abs(bal) : 0 };
  }
  function computeAssetDebt(data, balances) {
    let aset = 0, utang = 0;
    data.accounts.forEach(acc => {
      const p = assetDebtOf(acc, balances[acc.id]);
      aset += p.aset; utang += p.utang;
    });
    return { aset, utang };
  }
  // Definisi "utang" di tab Akun (A1, pilihan a): POKOK saja, sama dengan saldo buku yang dipakai header dan kekayaan bersih.
  // Bunga kontrak yang belum jatuh tempo bukan kewajiban saat ini; hanya jadi keterangan "+ bunga terjadwal".
  // Dipakai bersama oleh kartu akun dan detail akun supaya angkanya tidak bisa berbeda lagi.
  function loanDebtParts(data, acc, bal) {
    if (!TYPE_LOAN[acc.type]) return null;
    const r = computeLoanRemaining(data, acc, bal);
    return { pokok: r.sisaPokok, bunga: r.sisaBunga, perkiraan: !!r.perkiraan };
  }
  function loanBungaNote(parts) {
    return parts && parts.pokok > 0 && parts.bunga > 0 ? ' · + bunga terjadwal ' + (parts.perkiraan ? '≈ ' : '') + formatRp(parts.bunga) : '';
  }
  // A5: pemakaian limit gabungan semua kartu kredit + PayLater yang punya limit (terpakai ÷ limit).
  // Kartu kredit memakai saldo buku; PayLater memakai pokok kredit terpakai (paylaterCreditUsed). null bila tidak ada limit.
  function computeLimitUsage(data, balances) {
    let used = 0, limit = 0, count = 0;
    data.accounts.forEach(acc => {
      if (acc.archived || (acc.type !== 'kartu_kredit' && acc.type !== 'paylater') || !(acc.limit > 0)) return;   // A4: kartu arsip tidak ikut
      const bal = balances[acc.id] || 0;
      used += acc.type === 'paylater' ? paylaterCreditUsed(data, acc, bal) : (bal < 0 ? Math.abs(bal) : 0);
      limit += acc.limit; count++;
    });
    if (!count) return null;
    return { used, limit, count, pct: Math.round(used / limit * 100) };
  }
  // D4: isi panel Akun di dasbor desktop. Dua kelompok: Aset (kas, bank, e-wallet, aset) dan Utang (kartu kredit, PayLater,
  // pinjaman). Akun arsip dan titipan tidak ikut. Urut nilai terbesar, maksimal `max` per kelompok; `lebih` = jumlah yang tidak
  // tampil. Kartu kredit/PayLater berlimit membawa `usage` (terpakai, limit, pct) dengan definisi yang sama dengan computeLimitUsage.
  function deskAccountGroups(data, balances, max) {
    max = max > 0 ? max : 8;
    const item = acc => {
      const bal = balances[acc.id] || 0;
      let usage = null;
      if ((acc.type === 'kartu_kredit' || acc.type === 'paylater') && acc.limit > 0) {
        const used = acc.type === 'paylater' ? paylaterCreditUsed(data, acc, bal) : (bal < 0 ? Math.abs(bal) : 0);
        usage = { used, limit: acc.limit, pct: Math.round(used / acc.limit * 100) };
      }
      return { id: acc.id, name: acc.name, type: acc.type, bal, usage };
    };
    const build = (key, label, pred) => {
      const all = data.accounts.filter(a => !a.archived && a.type !== 'titipan' && pred(a)).map(item)
        .sort((x, y) => Math.abs(y.bal) - Math.abs(x.bal));
      const total = all.reduce((s, r) => s + (key === 'utang' ? (r.bal < 0 ? Math.abs(r.bal) : 0) : (r.bal > 0 ? r.bal : 0)), 0);
      return { key, label, total, rows: all.slice(0, max), lebih: Math.max(0, all.length - max) };
    };
    return [build('aset', 'Aset', a => !TYPE_DEBT[a.type]), build('utang', 'Utang', a => !!TYPE_DEBT[a.type])].filter(g => g.rows.length);
  }
  // V1.1.196: isi panel "Aktivitas terbaru" di dasbor desktop. Transaksi terakhir (terbaru di atas), maksimal `max`.
  // Urut tanggal turun; tanggal sama → yang dicatat belakangan (urutan di larik) tampil duluan. Murni, bisa diuji.
  // Tiap baris: { id, type, desc, amount, date, accName, toName, category }. Transfer membawa nama akun tujuan.
  function deskRecentTxns(data, max) {
    max = max > 0 ? max : 6;
    const accName = {};
    (data.accounts || []).forEach(a => { accName[a.id] = a.name; });
    return (data.txns || []).map((t, i) => ({ t, i }))
      .sort((x, y) => (y.t.date > x.t.date ? 1 : y.t.date < x.t.date ? -1 : y.i - x.i))
      .slice(0, max)
      .map(({ t }) => ({
        id: t.id, type: t.type, desc: t.desc || '', amount: Number(t.amount) || 0, date: t.date,
        accName: accName[t.accountId] || '?', toName: t.type === 'transfer' ? (accName[t.toAccountId] || '?') : '',
        category: t.category || ''
      }));
  }
  // A6: aksi cepat yang berlaku untuk sebuah akun. Catat transaksi: bukan aset (pakai Transfer) dan bukan titipan
  // (punya form sendiri). Transfer dari sini: bukan akun utang (bayar utang = Transfer KE akun utang) dan bukan titipan.
  function accountQuickActions(acc) {
    if (acc.archived) return { catat: false, transfer: false };   // A4: akun arsip tidak dipakai transaksi baru
    const noTxn = acc.type === 'aset' || acc.type === 'titipan';
    return { catat: !noTxn, transfer: !TYPE_DEBT[acc.type] && acc.type !== 'titipan' };
  }
  // A4: arsip akun. Akun arsip (acc.archived === true) hilang dari daftar utama dan pilihan transaksi baru, tapi
  // riwayat, laporan, dan saldo historis tetap utuh. Hanya akun bersaldo Rp0 / lunas yang boleh diarsipkan.
  function activeAccounts(data) { return data.accounts.filter(a => !a.archived); }
  // Mengembalikan teks alasan kalau akun belum boleh diarsipkan, string kosong kalau boleh.
  // Mode sembunyi saldo (tombol mata): ganti nominal Rupiah di teks dengan titik. Murni; dipakai tab Akun.
  const HIDDEN_RP = '•••••••';
  function maskRpText(s) { return String(s == null ? '' : s).replace(/-?Rp\s?-?[\d.,]+/g, HIDDEN_RP); }

  function archiveBlockReason(data, acc, bal) {
    if (!acc) return 'Akun tidak ditemukan.';
    if (acc.type === 'titipan') return 'Akun titipan tidak bisa diarsipkan; hapus lewat tab Titipan.';
    if (bal === undefined) bal = accountBalance(data, acc.id);
    if (Math.abs(bal) >= 0.005) return TYPE_DEBT[acc.type] ? 'Masih ada sisa utang. Lunasi dulu sebelum diarsipkan.' : 'Saldo harus Rp0 sebelum diarsipkan.';
    if (TYPE_LOAN[acc.type] && computeLoanRemaining(data, acc, bal).total >= 0.005) return 'Masih ada bunga terjadwal yang belum jatuh tempo.';
    if ((data.subscriptions || []).some(s => s.active && (s.accountId === acc.id || s.toAccountId === acc.id))) return 'Masih dipakai transaksi berulang aktif (langganan/gaji). Nonaktifkan dulu.';
    if (!data.accounts.some(a => a.id !== acc.id && !a.archived && a.type !== 'titipan')) return 'Harus tersisa minimal satu akun aktif.';
    return '';
  }
  // A8: sematkan dan urutkan manual akun. layout = { pins: [id], order: { [tipe]: [id] } }, disimpan per perangkat
  // (bukan ikut ekspor/sinkron). Urutan dalam satu kelompok tipe: akun tersemat dulu, lalu urutan manual (bila ada),
  // lalu urutan bawaan (nilai terbesar).
  function sortAccountGroup(group, layout) {
    const pins = new Set((layout && layout.pins) || []);
    const ord = (layout && layout.order) || {};
    return group.slice().sort((x, y) => {
      const px = pins.has(x.acc.id) ? 0 : 1, py = pins.has(y.acc.id) ? 0 : 1;
      if (px !== py) return px - py;
      const o = ord[x.acc.type] || [];
      const ix = o.indexOf(x.acc.id), iy = o.indexOf(y.acc.id);
      if (ix >= 0 && iy >= 0) return ix - iy;
      if (ix >= 0) return -1;
      if (iy >= 0) return 1;
      return y.sortVal - x.sortVal;
    });
  }
  // Geser akun `id` ke atas (dir -1) atau ke bawah (+1) di antara `ids` (urutan tampil kelompok `type` sekarang).
  // Hanya bertukar dengan tetangga yang statusnya sama (tersemat/tidak). Mengembalikan layout baru (tanpa mengubah yang lama).
  function moveAccountInGroup(layout, type, ids, id, dir) {
    const pins = new Set((layout && layout.pins) || []);
    const i = ids.indexOf(id), j = i + dir;
    const next = { pins: (layout && layout.pins || []).slice(), order: Object.assign({}, layout && layout.order) };
    if (i < 0 || j < 0 || j >= ids.length || pins.has(ids[i]) !== pins.has(ids[j])) { next.order[type] = ids.slice(); return next; }
    const arr = ids.slice(); arr[i] = ids[j]; arr[j] = ids[i];
    next.order[type] = arr;
    return next;
  }
  function toggleAccountPin(layout, id) {
    const pins = ((layout && layout.pins) || []).slice();
    const k = pins.indexOf(id);
    if (k >= 0) pins.splice(k, 1); else pins.push(id);
    return { pins, order: Object.assign({}, layout && layout.order) };
  }
  // Buang id yang sudah tidak ada dan bentuk yang tidak valid.
  function cleanAccountLayout(raw, data) {
    const ids = new Set(data.accounts.map(a => a.id));
    const out = { pins: [], order: {} };
    if (!raw || typeof raw !== 'object') return out;
    if (Array.isArray(raw.pins)) out.pins = raw.pins.filter(x => typeof x === 'string' && ids.has(x));
    if (raw.order && typeof raw.order === 'object') Object.keys(raw.order).forEach(t => { if (Array.isArray(raw.order[t])) out.order[t] = raw.order[t].filter(x => typeof x === 'string' && ids.has(x)); });
    return out;
  }
  // A7: pencarian + chip filter di tab Akun. Fungsi murni: groupVal/isDebt berasal dari accountDisplayInfo.
  // 'all' = akun aktif (+ yang diarsipkan di bagian terlipat), 'tagihan' = akun utang yang masih ada sisa utang,
  // 'lunas' = akun utang yang lunas atau titipan bersaldo 0, 'arsip' = hanya akun arsip. Pencarian cocok ke nama atau jenis akun.
  const ACCOUNT_FILTERS = [['all', 'Semua'], ['tagihan', 'Ada tagihan'], ['lunas', 'Lunas'], ['arsip', 'Diarsipkan']];
  function accountFilterMatch(acc, groupVal, isDebt, filter, query) {
    if (query && ((acc.name || '') + ' ' + (TYPE_LABELS[acc.type] || '')).toLowerCase().indexOf(query) < 0) return false;
    if (filter === 'arsip') return !!acc.archived;
    if (filter === 'all') return true;
    if (acc.archived) return false;
    if (filter === 'tagihan') return !!isDebt && groupVal > 0.005;
    if (filter === 'lunas') return isDebt ? groupVal <= 0.005 : (acc.type === 'titipan' && Math.abs(groupVal) < 0.005);
    return true;
  }
  function accountFilterCounts(items) {
    const c = {};
    ACCOUNT_FILTERS.forEach(([f]) => { c[f] = items.filter(it => accountFilterMatch(it.acc, it.groupVal, it.isDebt, f, '') && (f !== 'all' || !it.acc.archived)).length; });
    return c;
  }
  // A3: maksimal dua baris prioritas untuk kartu akun (sisanya ada di detail). Tiap baris { text, tone } dengan tone
  // '' | 'warn' (amber, jatuh tempo <= 7 hari atau limit >= 70%) | 'late' (merah, telat atau limit >= 90%).
  // Baris telat dan limit kritis diawali ▲ supaya tidak hanya dibedakan lewat warna.
  function accountPriorityLines(data, acc, bal, info) {
    const today = todayStr();
    const t0 = new Date(today + 'T00:00:00');
    const daysTo = ds => Math.round((new Date(ds + 'T00:00:00') - t0) / 86400000);
    const dueLine = (ds, label) => {
      const d = daysTo(ds);
      if (d < 0) return { text: '▲ Telat ' + (-d) + ' hari · ' + label + ' · jatuh tempo ' + fmtTgl(ds), tone: 'late' };
      return { text: label + ' · jatuh tempo ' + fmtTgl(ds) + (d === 0 ? ' (hari ini)' : (d <= 7 ? ' (' + d + ' hari lagi)' : '')), tone: d <= 7 ? 'warn' : '' };
    };
    const limitLine = () => info.limit > 0
      ? { text: (info.pct >= 90 ? '▲ ' : '') + 'Limit terpakai ' + info.pct + '% · sisa ' + formatRp(Math.max(0, info.limit - info.used)), tone: info.pct >= 90 ? 'late' : (info.pct >= 70 ? 'warn' : '') }
      : null;
    const lines = [];
    if (acc.type === 'kartu_kredit') {
      const ci = cardStatementInfo(data, acc, today);
      if (info.used <= 0) lines.push({ text: 'Tidak ada tagihan', tone: '' });
      else if (ci && ci.remaining > 0 && !(ci.minRemaining > 0)) lines.push({ text: 'Minimum terbayar · sisa tagihan cetak ' + formatRp(ci.remaining) + ' · jatuh tempo ' + fmtTgl(ci.dueDate), tone: '' });
      else if (ci && ci.remaining > 0) lines.push(dueLine(ci.dueDate, 'Sisa tagihan cetak ' + formatRp(ci.remaining)));
      else if (ci) lines.push({ text: 'Tagihan cetak lunas', tone: '' });
      else if (acc.feeDay) lines.push({ text: 'Jatuh tempo tgl ' + acc.feeDay, tone: '' });
      lines.push(limitLine());
    } else if (TYPE_LOAN[acc.type]) {
      if (info.usedShown <= 0) return [];
      const sch = computeLoanSchedule(data, acc, bal);
      if (sch && sch.next) lines.push(dueLine(sch.next.due, 'Angsuran ke-' + sch.next.no + ' ' + formatRp(sch.next.total)));
      const bits = [];
      const lp = computeLoanProgress(acc, bal);
      if (lp) bits.push('Terbayar ' + lp.pct + '%');
      if (sch) bits.push('angsuran ' + sch.paid + '/' + sch.tenor);
      const bn = loanBungaNote(loanDebtParts(data, acc, bal)).replace(/^ · /, '');
      if (bn) bits.push(bn);
      if (bits.length) lines.push({ text: bits.join(' · '), tone: '' });
    } else if (acc.type === 'paylater') {
      lines.push(limitLine());
      const bits = paylaterMetaExtra(data, acc).replace(/^ · /, '').split(' · ').filter(Boolean).slice(0, 2);
      if (bits.length) lines.push({ text: bits.join(' · '), tone: '' });
    } else if (info.metaExtra) {
      lines.push({ text: info.metaExtra.replace(/^ · /, ''), tone: '' });
    }
    return lines.filter(Boolean).slice(0, 2);
  }

  // A2: satu sumber untuk nilai, warna, dan teks keterangan sebuah akun. Dipakai kartu (renderAccounts) dan detail
  // (openAccountDetail) supaya keduanya tidak bisa berbeda lagi. opts.detail = true menambah keterangan yang hanya
  // muat di detail (bunga efektif pinjol, biaya awal, asuransi); tanpa itu = versi kartu (plus Terbayar dan Angsuran).
  // Murni terhadap DOM: hanya membaca data.
  function accountDisplayInfo(data, acc, bal, opts) {
    const detail = !!(opts && opts.detail);
    const colorVar = TYPE_COLOR_VAR[acc.type] || '--teal';
    const info = { isDebt: !!TYPE_DEBT[acc.type], valueText: '', color: '', metaExtra: '', pct: 0, barColor: colorVar, bar: null,
      used: 0, limit: 0, usedShown: 0, canPay: false, sortVal: Math.abs(bal), groupVal: bal };
    if (info.isDebt) {
      const limit = acc.limit || 0;
      const used = acc.type === 'paylater' ? paylaterCreditUsed(data, acc, bal) : (bal < 0 ? Math.abs(bal) : 0);
      const overpaid = bal > 0 ? bal : 0;
      const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
      const parts = loanDebtParts(data, acc, bal);
      const shown = parts ? parts.pokok : used;
      Object.assign(info, { used, limit, pct, usedShown: shown, sortVal: shown, groupVal: shown });
      info.canPay = (acc.type === 'kartu_kredit' && used > 0) || (acc.type === 'paylater' && used > 0) || (!!parts && shown > 0);
      info.payLabel = parts ? 'Bayar angsuran' : 'Bayar tagihan';
      info.payAct = acc.type === 'kartu_kredit' ? 'payCardFromDetail' : 'payDueFromRingkasan';
      info.valueText = overpaid > 0 ? 'Lebih bayar ' + formatRp(overpaid) : (parts ? (shown > 0 ? 'Sisa pokok ' + formatRp(shown) : 'Lunas') : 'Terpakai ' + formatRp(used));
      info.color = shown > 0 ? 'var(--red-ink)' : 'var(--ink)';
      let m = limit > 0 ? ' · Sisa limit ' + formatRp(limit - used) : '';
      if (detail) { if (parts && shown > 0 && parts.bunga > 0) m += ' · + bunga terjadwal ' + formatRp(parts.bunga) + ' (total sampai lunas ' + formatRp(shown + parts.bunga) + ')'; }
      else m += loanBungaNote(parts);
      if (acc.interestPercent && acc.type !== 'paylater') m += ' · Bunga ' + acc.interestPercent + '%/bln jika belum lunas';
      m += feeAdminMetaText(acc);
      m += cardSchemeMetaText(acc);
      m += assetMetaText(acc);
      if (acc.type === 'paylater') m += paylaterMetaExtra(data, acc);
      if (acc.loanRatePercent) m += ' · Bunga ' + acc.loanRatePercent + (acc.loanRateUnit === 'bulan' ? '%/bln (' : '%/thn (') + (acc.loanInterestType === 'menurun' ? 'menurun' : 'tetap') + ')';
      if (detail) {
        if (acc.type === 'pinjaman_online' && acc.loanInstallment && acc.loanTenorMonths) {
          const totalBayar = acc.loanInstallment * acc.loanTenorMonths;
          const pokokAwal = Math.abs(acc.originalPrincipal || acc.initialBalance || 0);
          const bungaEfektifTotal = totalBayar - pokokAwal;
          if (bungaEfektifTotal > 0 && pokokAwal > 0) m += ' · Estimasi bunga efektif ≈' + ((bungaEfektifTotal / acc.loanTenorMonths / pokokAwal) * 100).toFixed(1) + '%/bln';
        }
        if (TYPE_LOAN[acc.type] && ((acc.loanAdminFee || 0) > 0 || (acc.loanStampFee || 0) > 0) && acc.loanAdminMode !== 'cicil') {
          const feeBits = [];
          if (acc.loanAdminFee) feeBits.push('admin ' + formatRp(acc.loanAdminFee) + (acc.loanAdminPercent ? ' (' + acc.loanAdminPercent + '%)' : ''));
          if (acc.loanStampFee) feeBits.push('materai ' + formatRp(acc.loanStampFee));
          m += ' · Biaya awal: ' + feeBits.join(' + ');
        } else if (TYPE_LOAN[acc.type] && (acc.loanStampFee || 0) > 0) {
          m += ' · Biaya awal: materai ' + formatRp(acc.loanStampFee);
        }
        if (acc.type === 'pinjaman_online' && acc.loanAdminMode === 'cicil' && acc.loanAdminFee) m += ' · Admin ' + formatRp(acc.loanAdminFee) + (acc.loanAdminPercent ? ' (' + acc.loanAdminPercent + '%)' : '') + ' dicicil';
        if (acc.type === 'pinjaman_online' && (acc.loanInsurancePercent || 0) > 0) m += ' · Asuransi ' + acc.loanInsurancePercent + '%/bln (' + formatRp(Math.round(Math.abs(acc.originalPrincipal || acc.initialBalance || 0) * acc.loanInsurancePercent / 100)) + '/bln)';
      }
      info.barColor = pct >= 90 ? '--red' : (pct >= 70 ? '--amber' : colorVar);
      if (!detail) {
        if (TYPE_LOAN[acc.type]) {
          const lp = computeLoanProgress(acc, bal);
          if (lp) { m += ' · Terbayar ' + lp.pct + '%'; info.bar = { pct: lp.pct, color: '--green' }; }
          const sch = computeLoanSchedule(data, acc, bal);
          if (sch) m += ' · Angsuran ' + sch.paid + '/' + sch.tenor + (sch.next ? ' · berikutnya ' + fmtTgl(sch.next.due) : '') + (sch.deferred > 0 ? ' · pokok ditunda ' + sch.deferred + ' bln' : '');
        } else if (limit > 0) info.bar = { pct, color: info.barColor };
      }
      info.metaExtra = m;
    } else if (acc.type === 'titipan') {
      if (bal > 0) { info.valueText = 'Berutang ' + formatRp(bal); info.color = 'var(--red-ink)'; }
      else if (bal < 0) { info.valueText = 'Lebih ' + formatRp(Math.abs(bal)); info.color = 'var(--green-ink)'; }
      else { info.valueText = 'Lunas'; info.color = 'var(--ink-soft)'; }
    } else {
      info.valueText = formatRp(bal);
      info.color = bal < 0 ? 'var(--red-ink)' : 'var(--ink)';
      info.metaExtra = assetMetaText(acc);
    }
    if (!detail) info.lines = accountPriorityLines(data, acc, bal, info);
    return info;
  }
  // Uang yang benar-benar siap dipakai bayar tagihan: kas + bank + e-wallet (saldo positif saja).
  function computeLiquidFunds(data, balances) {
    let sum = 0;
    data.accounts.forEach(acc => {
      if (acc.type === 'kas' || acc.type === 'bank' || acc.type === 'ewallet') sum += Math.max(0, balances[acc.id] || 0);
    });
    return sum;
  }

  // ---------- SKEMA KARTU KREDIT ----------
  // Tagihan cetak = saldo hutang pada tanggal cetak terakhir (cardStatementDay). Belanja setelah tanggal itu
  // masuk tagihan berikutnya. Pembayaran sejak tanggal cetak mengurangi sisa tagihan cetak & minimum.
  // Bunga (applyRecurringFees) tetap dari SELURUH sisa hutang saat jatuh tempo, sesuai pengaturan.
  function cardMinPayOf(acc, base) {
    if (!(base > 0)) return 0;
    const hasCfg = acc.cardMinValue > 0;
    const type = hasCfg && acc.cardMinType === 'nominal' ? 'nominal' : 'percent';
    const val = hasCfg ? acc.cardMinValue : 5; // default lama: 5%
    const raw = type === 'nominal' ? val : Math.round(base * val / 100);
    return Math.min(base, Math.max(1, raw));
  }
  function cardMinLabel(acc) {
    if (!(acc.cardMinValue > 0)) return 'min 5%';
    return 'min ' + (acc.cardMinType === 'nominal' ? formatRp(acc.cardMinValue) : acc.cardMinValue + '%');
  }
  function cardSchemeMetaText(acc) {
    if (acc.type !== 'kartu_kredit') return '';
    let t = '';
    if (acc.cardStatementDay) t += ' · Cetak tgl ' + acc.cardStatementDay;
    if (acc.cardStatementDay || acc.cardMinValue > 0) t += ' · ' + cardMinLabel(acc);
    return t;
  }
  function cardStatementInfo(data, acc, todayS) {
    const stDay = acc.cardStatementDay, dueDay = acc.feeDay;
    if (acc.type !== 'kartu_kredit' || !(stDay > 0) || !(dueDay > 0)) return null;
    const t = new Date(todayS + 'T00:00:00');
    const mk = (y, m, d) => {
      const b = new Date(y, m, 1), yy = b.getFullYear(), mm = b.getMonth();
      return yy + '-' + padMonth(mm + 1) + '-' + padMonth(Math.min(d, new Date(yy, mm + 1, 0).getDate()));
    };
    let S = mk(t.getFullYear(), t.getMonth(), stDay);
    if (S > todayS) S = mk(t.getFullYear(), t.getMonth() - 1, stDay);
    const sy = Number(S.slice(0, 4)), sm = Number(S.slice(5, 7)) - 1;
    const D = dueDay > stDay ? mk(sy, sm, dueDay) : mk(sy, sm + 1, dueDay);
    const nextStatement = mk(sy, sm + 1, stDay);
    const balS = accountBalanceAsOf(data, acc.id, S);
    const statement = balS < 0 ? Math.abs(balS) : 0;
    let paid = 0;
    data.txns.forEach(x => {
      if (x.date <= S || x.date > todayS) return;
      if (x.type === 'transfer' && x.toAccountId === acc.id) paid += x.amount;
      else if (x.type === 'masuk' && x.accountId === acc.id) paid += x.amount;
    });
    const remaining = Math.max(0, Math.round((statement - paid) * 100) / 100);
    const minTotal = cardMinPayOf(acc, statement);
    const minRemaining = Math.min(remaining, Math.max(0, minTotal - paid));
    return { statementDate: S, dueDate: D, nextStatement, statement, paid, remaining, minTotal, minRemaining };
  }

  // Tagihan yang jatuh tempo dalam N hari (atau sudah lewat): angsuran pinjaman + kartu kredit/PayLater yang masih ada tagihan.
  function computeUpcomingDues(data, balances, withinDays) {
    const today = todayStr();
    const t0 = new Date(today + 'T00:00:00');
    const daysTo = (ds) => Math.round((new Date(ds + 'T00:00:00') - t0) / 86400000);
    const out = [];
    data.accounts.forEach(acc => {
      const bal = balances ? balances[acc.id] : accountBalance(data, acc.id);
      if (TYPE_LOAN[acc.type]) {
        const sc = computeLoanSchedule(data, acc, bal);
        if (sc && sc.next) out.push({ id: acc.id, name: acc.name, label: 'Angsuran ' + sc.next.no + '/' + sc.tenor, amount: sc.next.total, due: sc.next.due, days: daysTo(sc.next.due), payKind: true });
      } else if (acc.type === 'kartu_kredit' && acc.feeDay && bal < 0) {
        const ci = cardStatementInfo(data, acc, today);
        if (ci) {
          if (ci.remaining > 0) {
            out.push({ id: acc.id, name: acc.name, label: 'Tagihan cetak ' + fmtTgl(ci.statementDate) + (ci.minRemaining > 0 ? ' · min ' + formatRp(ci.minRemaining) : ' · minimum terpenuhi'), amount: ci.remaining, due: ci.dueDate, days: daysTo(ci.dueDate), payKind: true, minMet: !(ci.minRemaining > 0) });
          }
          return;
        }
        const now = new Date(t0);
        const mk = (yy, mm) => { const d = new Date(yy, mm, 1), y = d.getFullYear(), m = d.getMonth(); return y + '-' + padMonth(m + 1) + '-' + padMonth(Math.min(acc.feeDay, new Date(y, m + 1, 0).getDate())); };
        let ds = mk(now.getFullYear(), now.getMonth());
        if (ds < today) ds = mk(now.getFullYear(), now.getMonth() + 1);
        out.push({ id: acc.id, name: acc.name, label: 'Tagihan kartu', amount: Math.abs(bal), due: ds, days: daysTo(ds), payKind: true });
      } else if (acc.type === 'paylater' && acc.feeDay && bal < 0) {
        const now = new Date(t0);
        const mk = (yy, mm) => { const d = new Date(yy, mm, 1), y = d.getFullYear(), m = d.getMonth(); return y + '-' + padMonth(m + 1) + '-' + padMonth(Math.min(acc.feeDay, new Date(y, m + 1, 0).getDate())); };
        let ds = mk(now.getFullYear(), now.getMonth());
        if (ds < today) ds = mk(now.getFullYear(), now.getMonth() + 1);
        // Nominal due bukan seluruh sisa hutang (itu keliru untuk cicilan bertenor panjang):
        // hitung cicilan yang jatuh tempo periode ini dari plan yang masih aktif, lalu tambahkan
        // sisa hutang yang tidak tercakup jadwal manapun (mis. "bayar nanti", atau cicilan yang
        // sudah telat dari jadwalnya) — bagian itu diperlakukan seperti kartu kredit, due sekarang.
        const plans = Array.isArray(acc.plans) ? acc.plans : [];
        let cicilanDue = 0, remainingPlanned = 0;
        plans.forEach(pl => {
          const sc = paylaterPlanSchedule(data, acc, pl);
          if (sc && sc.k < sc.tenor) {
            const remaining = Math.max(0, pl.total - sc.k * pl.monthly);
            remainingPlanned += remaining;
            cicilanDue += Math.min(pl.monthly, remaining);
          }
        });
        const extra = Math.max(0, Math.abs(bal) - remainingPlanned);
        out.push({ id: acc.id, name: acc.name, label: 'Tagihan PayLater', amount: cicilanDue + extra, due: ds, days: daysTo(ds), payKind: true });
      }
    });
    return out.filter(x => x.days <= withinDays).sort((a, b) => a.days - b.days);
  }

  // Kalender tagihan bulanan gabungan (semua akun berutang: pinjaman/pinjol, kartu kredit, PayLater),
  // dikelompokkan per bulan jatuh tempo — dasar untuk tab Tagihan (beda dengan computeUpcomingDues
  // yang cuma mengambil SATU tagihan terdekat per akun). Kartu kredit cuma diproyeksikan 1 siklus ke
  // depan (siklus berikutnya tergantung belanja yang belum terjadi, tidak bisa diramal jauh).
  function computeBillCalendar(data, balances, monthsAhead) {
    const bal = balances || computeAllBalances(data);
    const today = todayStr();
    const map = {};
    const addItem = (monthKey, item) => {
      if (!map[monthKey]) map[monthKey] = { monthKey, total: 0, items: [] };
      map[monthKey].total += item.amount;
      map[monthKey].items.push(item);
    };
    data.accounts.forEach(acc => {
      const b = bal[acc.id] || 0;
      if (TYPE_LOAN[acc.type]) {
        const sc = computeLoanSchedule(data, acc, b);
        if (sc) sc.rows.filter(r => r.status !== 'lunas').forEach(r => {
          addItem(monthKeyFromDate(r.due), { accId: acc.id, accName: acc.name, label: 'Angsuran ke-' + r.no + '/' + sc.tenor, amount: r.total, due: r.due });
        });
      } else if (acc.type === 'kartu_kredit' && acc.feeDay && b < 0) {
        const ci = cardStatementInfo(data, acc, today);
        if (ci) {
          // Jumlah = sisa tagihan cetak setelah pembayaran sejak cetak (minimum, nominal, atau penuh); lunas = tidak tampil.
          if (ci.remaining > 0) {
            const note = ci.minRemaining > 0 ? ' · min ' + formatRp(ci.minRemaining) : ' · minimum terbayar';
            const paidNote = ci.paid > 0 ? ' · sudah dibayar ' + formatRp(ci.paid) : '';
            addItem(monthKeyFromDate(ci.dueDate), { accId: acc.id, accName: acc.name, label: 'Tagihan kartu' + note + paidNote, amount: ci.remaining, due: ci.dueDate, minMet: !(ci.minRemaining > 0) });
          }
        } else {
          // Tanpa tanggal cetak: tagihan = seluruh hutang saat ini (otomatis turun setelah dibayar), jatuh tempo berikutnya tgl feeDay.
          const now = new Date(today + 'T00:00:00');
          const mk = (yy, mm) => { const d = new Date(yy, mm, 1), y = d.getFullYear(), m = d.getMonth(); return y + '-' + padMonth(m + 1) + '-' + padMonth(Math.min(acc.feeDay, new Date(y, m + 1, 0).getDate())); };
          let ds = mk(now.getFullYear(), now.getMonth());
          if (ds < today) ds = mk(now.getFullYear(), now.getMonth() + 1);
          addItem(monthKeyFromDate(ds), { accId: acc.id, accName: acc.name, label: 'Tagihan kartu', amount: Math.abs(b), due: ds });
        }
      } else if (acc.type === 'paylater' && acc.feeDay) {
        paylaterMonthlyBreakdown(data, acc, b).forEach(g => {
          addItem(monthKeyFromDate(g.due), { accId: acc.id, accName: acc.name, label: 'PayLater · ' + g.items.length + (g.items.length === 1 ? ' item' : ' item'), amount: g.total, due: g.due });
        });
      }
    });
    const months = Object.keys(map).sort().map(k => map[k]);
    months.forEach(mo => mo.items.sort((a, b) => a.due < b.due ? -1 : (a.due > b.due ? 1 : b.amount - a.amount)));
    return monthsAhead ? months.slice(0, monthsAhead) : months;
  }


  // Bayar Nanti = 0% (transaksi biasa, ditandai method 'nanti'). Cicilan = pokok + bunga flat (pokok x %/bln x tenor)
  // + admin sekali bayar. Semuanya dicatat sebagai pengeluaran di akun PayLater (menambah sisa hutang) dan
  // rencananya disimpan di akun (acc.plans), terhubung ke transaksi lewat planId.
  function computeFlatCicilan(pokok, tenor, ratePercent, admin) {
    const bunga = Math.round(pokok * (ratePercent / 100) * tenor);
    const monthly = tenor > 0 ? Math.round((pokok + bunga) / tenor) : 0;
    return { pokok, tenor, ratePercent, bunga, admin, monthly, total: pokok + bunga + admin };
  }

  function padMonth(n) { return String(n).padStart(2, '0'); }

  // Jadwal cicilan berdasarkan tanggal jatuh tempo baku akun (jatuh tempo pertama = bulan setelah transaksi).
  function paylaterPeriodDue(acc, plan, i) {
    const day = acc.feeDay || 0;
    if (!day || !plan || !plan.date) return null;
    const [y, m] = plan.date.split('-').map(Number);
    const d = new Date(y, m - 1 + i, 1);
    const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return d.getFullYear() + '-' + padMonth(d.getMonth() + 1) + '-' + padMonth(Math.min(day, dim));
  }

  // Jadwal cicilan: periode dianggap lunas kalau (a) tanggal jatuh temponya sudah lewat (asumsi bayar
  // tepat waktu — perkiraan lama), ATAU (b) sudah ada transaksi transfer pembayaran yang benar-benar
  // ditandai untuk cicilan ini (planPaymentIds berisi id plan ini) — supaya bayar LEBIH AWAL (sebelum
  // tanggal jatuh tempo, lewat tombol "Bayar bulan ini") langsung tercermin, bukan menunggu tanggalnya lewat.
  function paylaterPlanSchedule(data, acc, plan) {
    if (!acc.feeDay || !plan || !plan.date) return null;
    const tenor = plan.tenor || 0;
    const today = todayStr();
    let calK = 0;
    for (let i = 1; i <= tenor; i++) if (paylaterPeriodDue(acc, plan, i) <= today) calK++;
    let paidK = 0;
    (data.txns || []).forEach(t => {
      if (t.type === 'transfer' && t.toAccountId === acc.id && t.planPaymentThrough && t.planPaymentThrough[plan.id] != null) {
        paidK = Math.max(paidK, t.planPaymentThrough[plan.id]);
      }
    });
    const k = Math.min(tenor, Math.max(calK, paidK));
    return { k, tenor, next: k < tenor ? paylaterPeriodDue(acc, plan, k + 1) : null, last: paylaterPeriodDue(acc, plan, tenor) };
  }

  // Kelompokkan semua cicilan aktif (dari semua plan) yang BELUM lunas, per bulan jatuh tempo —
  // supaya kelihatan berapa total tagihan PayLater tiap bulan ke depan, bukan cuma bulan terdekat.
  // Kalau akun sudah lunas total (saldo hutang 0/lebih), tidak ada tagihan yang perlu ditampilkan lagi.
  function paylaterMonthlyBreakdown(data, acc, bal) {
    if ((bal || 0) >= 0) return [];
    const plans = Array.isArray(acc.plans) ? acc.plans : [];
    const groups = {};
    let remainingPlanTotal = 0;
    plans.forEach(pl => {
      const sc = paylaterPlanSchedule(data, acc, pl);
      if (!sc) return;
      for (let i = sc.k + 1; i <= pl.tenor; i++) {
        const due = paylaterPeriodDue(acc, pl, i);
        const key = due.slice(0, 7);
        if (!groups[key]) groups[key] = { due, total: 0, items: [] };
        groups[key].total += pl.monthly;
        groups[key].items.push({ planId: pl.id, desc: pl.desc, no: i, tenor: pl.tenor, amount: pl.monthly });
      }
      remainingPlanTotal += Math.max(0, (pl.total || 0) - sc.k * pl.monthly);
    });
    // Bagian saldo yang TIDAK tercakup jadwal cicilan manapun (transaksi "Bayar Nanti", atau
    // cicilan yang sudah telat dari jadwalnya) sebelumnya hilang begitu saja dari breakdown ini —
    // cuma ikut "Terpakai" di kartu akun, tidak pernah nongol di "Tagihan per bulan ke depan"
    // manapun, padahal nyatanya tetap jatuh tempo di tanggal tagih terdekat (persis kartu kredit).
    // Sekarang dimasukkan ke siklus tagihan TERDEKAT, pakai cara hitung yang sama seperti
    // computeUpcomingDues() di atas menghitung kartu "Tagihan PayLater" di Ringkasan — supaya
    // total tagihan bulan berjalan di sini konsisten dengan yang ditampilkan di Ringkasan/aplikasi
    // PayLater aslinya (bukan cuma total cicilan terjadwal saja).
    const extra = Math.max(0, Math.abs(bal || 0) - remainingPlanTotal);
    if (extra > 0.5 && acc.feeDay) {
      const today = todayStr();
      const now = new Date(today + 'T00:00:00');
      const mk = (yy, mm) => { const d = new Date(yy, mm, 1), y = d.getFullYear(), m = d.getMonth(); return y + '-' + padMonth(m + 1) + '-' + padMonth(Math.min(acc.feeDay, new Date(y, m + 1, 0).getDate())); };
      let ds = mk(now.getFullYear(), now.getMonth());
      if (ds < today) ds = mk(now.getFullYear(), now.getMonth() + 1);
      const key = ds.slice(0, 7);
      if (!groups[key]) groups[key] = { due: ds, total: 0, items: [] };
      groups[key].total += extra;
      groups[key].items.push({ planId: null, desc: 'Bayar Nanti / belum terjadwal', no: null, tenor: null, amount: extra });
    }
    return Object.keys(groups).sort().map(k => groups[k]);
  }

  function fmtBulanTahun(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  }

  function paylaterMetaExtra(data, acc) {
    let extra = '';
    if (acc.feeDay) extra += ' · Jatuh tempo tgl ' + acc.feeDay;
    const plans = Array.isArray(acc.plans) ? acc.plans : [];
    const active = plans.filter(pl => { const sc = paylaterPlanSchedule(data, acc, pl); return !sc || sc.k < sc.tenor; }).length;
    if (active > 0) extra += ' · ' + active + ' cicilan aktif';
    const fee = paylaterFeeSummary(data, acc);
    if (fee.feeRemaining > 0.5) extra += ' · Sisa bunga cicilan ' + formatRp(fee.feeRemaining);
    return extra;
  }

  // Terpakai limit PayLater = sisa POKOK transaksi saja (prorata sesuai periode yang belum lunas),
  // BUKAN pokok+bunga. Limit PayLater biasanya hanya terpotong sebesar pokok transaksi, sama seperti
  // logika di aplikasi pencatat PayLater terpisah (limit tidak berkurang oleh bunga cicilan).
  // "Bayar nanti" (tanpa plan/bunga 0%) dan tunggakan di luar jadwal cicilan dihitung penuh sebagai pokok.
  function paylaterCreditUsed(data, acc, bal) {
    const plans = Array.isArray(acc.plans) ? acc.plans : [];
    let remainingPokok = 0, remainingPlanTotal = 0;
    plans.forEach(pl => {
      const tenor = pl.tenor || 0;
      if (!tenor) return;
      const sc = paylaterPlanSchedule(data, acc, pl);
      const k = sc ? Math.min(sc.k, tenor) : 0;
      if (k >= tenor) return; // cicilan ini sudah lunas
      const sisaPeriode = tenor - k;
      remainingPokok += (pl.pokok || 0) * (sisaPeriode / tenor);
      remainingPlanTotal += Math.max(0, (pl.total || 0) - k * (pl.monthly || 0));
    });
    // Sisa yang tidak tercakup jadwal cicilan manapun (bayar nanti, atau telat dari jadwal) dianggap pokok penuh.
    const extra = Math.max(0, Math.abs(bal || 0) - remainingPlanTotal);
    return Math.round(remainingPokok + extra);
  }

  // Ringkasan bunga cicilan PayLater: sisa bunga yang belum jatuh tempo, total bunga seumur cicilan,
  // bunga yang sudah terbayar sejauh ini, dan rata-rata persentase bunga terhadap pokok.
  function paylaterFeeSummary(data, acc) {
    const plans = Array.isArray(acc.plans) ? acc.plans : [];
    let feeAllTime = 0, feeRemaining = 0, pctSum = 0, pctCount = 0;
    plans.forEach(pl => {
      const tenor = pl.tenor || 0;
      if (!tenor || pl.bunga == null) return;
      feeAllTime += pl.bunga;
      const sc = paylaterPlanSchedule(data, acc, pl);
      const k = sc ? Math.min(sc.k, tenor) : 0;
      const sisaPeriode = Math.max(0, tenor - k);
      feeRemaining += pl.bunga * (sisaPeriode / tenor);
      if (pl.pokok) { pctSum += (pl.bunga / pl.pokok) * 100; pctCount++; }
    });
    const feePaidSoFar = Math.max(0, feeAllTime - feeRemaining);
    const feeAvgPct = pctCount ? (pctSum / pctCount) : 0;
    return { feeAllTime, feeRemaining, feePaidSoFar, feeAvgPct };
  }

  // Bersihkan data cicilan dari file import (jangan percaya tipe/isi dari luar).
  function sanitizePlans(arr) {
    if (!Array.isArray(arr)) return [];
    const num = (v) => (typeof v === 'number' && isFinite(v) && v >= 0) ? v : 0;
    return arr.filter(pl => pl && typeof pl.id === 'string' && typeof pl.date === 'string' && num(pl.tenor) >= 1)
      .map(pl => ({
        id: String(pl.id).replace(/[^\w-]/g, '').slice(0, 60),
        desc: typeof pl.desc === 'string' ? pl.desc.slice(0, 200) : 'Cicilan',
        date: pl.date.slice(0, 10),
        pokok: num(pl.pokok), tenor: Math.round(num(pl.tenor)), ratePercent: num(pl.ratePercent),
        bunga: num(pl.bunga), admin: num(pl.admin), monthly: num(pl.monthly), total: num(pl.total)
      }));
  }
  function cleanPlanId(v) { return typeof v === 'string' ? v.replace(/[^\w-]/g, '').slice(0, 60) : ''; }

  // Progres pelunasan pinjaman: pokok awal = originalPrincipal kalau diisi (buat pinjaman yang sudah
  // berjalan saat dimasukkan ke app — sisa sekarang beda dari pokok pertama cair), else |saldo awal akun|.
  // Terbayar = pokok awal - sisa hutang sekarang.
  function computeLoanProgress(acc, bal) {
    const pokokAwal = Math.abs(acc.originalPrincipal || acc.initialBalance || 0);
    const sisa = Math.max(0, -bal);
    if (pokokAwal <= 0) return null;
    const terbayar = Math.min(pokokAwal, Math.max(0, pokokAwal - sisa));
    const pct = sisa <= 0 ? 100 : Math.min(99, Math.floor((terbayar / pokokAwal) * 100));
    return { pokokAwal, sisa, terbayar, pct };
  }

  function accountBalanceAsOf(data, accId, dateStr) {
    const acc = data.accounts.find(a => a.id === accId);
    if (!acc) return 0;
    if (hasValuations(acc)) return assetBalance(acc, data.txns, dateStr);
    let bal = acc.initialBalance || 0;
    data.txns.forEach(t => {
      if (t.date > dateStr) return;
      if (t.type === 'masuk' && t.accountId === accId) bal += t.amount;
      else if (t.type === 'keluar' && t.accountId === accId) bal -= t.amount;
      else if (t.type === 'transfer') {
        if (t.accountId === accId) bal -= t.amount;
        if (t.toAccountId === accId) bal += t.amount;
      }
    });
    return bal;
  }

  function applyRecurringFees(data) {
    let changed = false;
    const now = todayGmt8();
    // ID deterministik per (akun, bulan, jenis): kalau dua perangkat sama-sama menerapkan biaya
    // bulan yang sama, hasilnya transaksi berID sama (bukan dua transaksi berbeda), dan transaksi
    // yang ID-nya sudah ada tidak dibuat lagi.
    const existingIds = new Set(data.txns.map(t => t.id));
    const pushFeeTxn = (txn) => {
      if (existingIds.has(txn.id)) return false;
      existingIds.add(txn.id);
      data.txns.push(txn);
      return true;
    };
    data.accounts.forEach(acc => {
      if (acc.archived) return;   // A4: akun arsip tidak dikenai biaya berulang
      if (!TYPE_DEBT[acc.type]) return;
      if (acc.type === 'paylater') return; // PayLater: bunga/admin hanya lewat transaksi cicilan
      const feeVal = acc.feeAmount || 0;
      const feeDay = acc.feeDay || 0;
      const interestPct = acc.interestPercent || 0;
      const feeType = acc.feeType === 'percent' ? 'percent' : 'nominal';
      const feePeriod = acc.feePeriod === 'tahunan' ? 'tahunan' : 'bulanan';
      if (feeDay <= 0 || (feeVal <= 0 && interestPct <= 0)) return;
      // Iuran tahunan: patokan bulan tagihnya sama tiap tahun. Dipatok sekali di bulan pertama kali
      // biaya ini aktif (tidak berubah lagi kecuali periode diganti lewat Edit akun).
      if (feePeriod === 'tahunan' && feeVal > 0 && !acc.feeAnniversaryMonth) {
        acc.feeAnniversaryMonth = now.getMonth() + 1;
        changed = true;
      }

      let cursor;
      if (acc.lastFeeAppliedMonth) {
        const [y, m] = acc.lastFeeAppliedMonth.split('-').map(Number);
        cursor = new Date(y, m - 1, 1);
        cursor.setMonth(cursor.getMonth() + 1);
      } else {
        cursor = new Date(now.getFullYear(), now.getMonth(), 1);
      }

      while (cursor.getFullYear() < now.getFullYear() || (cursor.getFullYear() === now.getFullYear() && cursor.getMonth() <= now.getMonth())) {
        const isCurrentMonth = cursor.getFullYear() === now.getFullYear() && cursor.getMonth() === now.getMonth();
        const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
        const dueDay = Math.min(feeDay, daysInMonth);
        if (isCurrentMonth && now.getDate() < dueDay) break;

        const monthKey = cursor.getFullYear() + '-' + String(cursor.getMonth() + 1).padStart(2, '0');
        const dueDateStr = monthKey + '-' + String(dueDay).padStart(2, '0');

        // Bunga: dihitung dari sisa tagihan yang masih belum lunas tepat di tanggal jatuh tempo.
        // Kalau bulan itu dibayar penuh (sisa jadi 0/lunas atau malah lebih bayar), tidak kena bunga.
        let sisaBelumLunas = 0;
        if (interestPct > 0 || (feeType === 'percent' && feePeriod === 'bulanan')) {
          const balAtDue = accountBalanceAsOf(data, acc.id, dueDateStr);
          sisaBelumLunas = balAtDue < 0 ? Math.abs(balAtDue) : 0;
        }
        if (interestPct > 0 && sisaBelumLunas > 0) {
          const bunga = Math.round(sisaBelumLunas * interestPct / 100);
          if (bunga > 0) {
            if (pushFeeTxn({
              id: 'fee-' + acc.id + '-' + monthKey + '-bunga', date: dueDateStr, type: 'keluar',
              desc: `Bunga ${interestPct}% dari sisa belum lunas (${formatRp(sisaBelumLunas)})`,
              amount: bunga, accountId: acc.id, category: 'Bunga & biaya bank'
            })) changed = true;
          }
        }

        if (feeVal > 0) {
          // Bulanan: dikenakan tiap bulan di tanggal jatuh tempo. Tahunan: cuma di bulan "ulang tahun" biaya ini.
          const isChargeMonth = feePeriod === 'bulanan' || (cursor.getMonth() + 1) === (acc.feeAnniversaryMonth || (now.getMonth() + 1));
          if (isChargeMonth) {
            let feeCharged = feeVal;
            let feeDesc = feePeriod === 'tahunan' ? 'Iuran tahunan kartu' : 'Biaya admin bulanan';
            if (feeType === 'percent') {
              // Persen + bulanan: dari sisa belum lunas (sama basisnya dengan bunga, tapi baris terpisah).
              // Persen + tahunan: dari limit kartu (lazim untuk iuran tahunan berbasis limit).
              const base = feePeriod === 'tahunan' ? (acc.limit || 0) : sisaBelumLunas;
              // Pengaman (v1.1.170): persen di atas 100 pasti salah isi (mis. Rp12.500 diketik dengan jenis "Persen"); tidak dikenakan.
              feeCharged = feeVal > 100 ? 0 : Math.round(base * feeVal / 100);
              feeDesc += ` (${feeVal}% dari ${feePeriod === 'tahunan' ? 'limit' : 'sisa belum lunas'})`;
            }
            if (feeCharged > 0) {
              if (pushFeeTxn({
                id: 'fee-' + acc.id + '-' + monthKey + '-admin', date: dueDateStr, type: 'keluar',
                desc: feeDesc, amount: feeCharged, accountId: acc.id, category: 'Tagihan & langganan'
              })) changed = true;
            }
          }
        }

        acc.lastFeeAppliedMonth = monthKey;
        cursor.setMonth(cursor.getMonth() + 1);
      }
    });
    if (changed) saveData(data);
    return data;
  }

  // Titik tunggal untuk menerapkan bunga/biaya bulanan otomatis. TIDAK lagi dipanggil dari render()
  // (render tidak boleh menulis data). Dipanggil dari: startup setelah sinkron, setelah login dari
  // tab Profil, saat tanggal berganti, dan setelah simpan akun / import / reset data.
  function runRecurringFees() {
    try { applyRecurringFees(loadData()); } catch (e) { console.error('biaya berulang gagal', e); }
    try { if (typeof applySubscriptions === 'function') applySubscriptions(loadData()); } catch (e) { console.error('langganan berulang gagal', e); }
  }


