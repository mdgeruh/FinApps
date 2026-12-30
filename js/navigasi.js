  // ============================================================
  // NAVIGASI, HEADER SALDO & AKSI CEPAT
  // ============================================================
  function updateQuickPayButtons(data) {
    const row = $('quick-pay-row');
    if (!row) return;
    state.pendingTransferLabel = null;
    if (state.currentType !== 'transfer') { row.style.display = 'none'; row.innerHTML = ''; return; }

    if (!data) data = loadData();
    const toSel = $('to-account-select');
    const toAcc = data.accounts.find(a => a.id === toSel.value);
    if (!toAcc || !TYPE_DEBT[toAcc.type]) { row.style.display = 'none'; row.innerHTML = ''; return; }

    const bal = accountBalance(data, toAcc.id);
    const used = bal < 0 ? Math.abs(bal) : 0;
    if (used <= 0) { row.style.display = 'none'; row.innerHTML = ''; return; }

    let buttons = '';
    if (toAcc.type === 'kartu_kredit') {
      const ci = cardStatementInfo(data, toAcc, todayStr());
      if (ci && ci.remaining > 0) {
        const remaining = Math.min(used, ci.remaining);
        const minPay = Math.min(remaining, ci.minRemaining);
        if (minPay > 0) buttons += `<button type="button" class="io-btn" style="flex:1;" data-act="fillTransferAmount" data-n0="${minPay}" data-a1="Bayar KK - Minimal">Minimal — ${formatRp(minPay)}</button>`;
        if (remaining < used) buttons += `<button type="button" class="io-btn" style="flex:1;" data-act="fillTransferAmount" data-n0="${remaining}" data-a1="Bayar KK - Tagihan cetak">Tagihan cetak — ${formatRp(remaining)}</button>`;
      } else if (!ci) {
        const minPay = cardMinPayOf(toAcc, used);
        buttons += `<button type="button" class="io-btn" style="flex:1;" data-act="fillTransferAmount" data-n0="${minPay}" data-a1="Bayar KK - Minimal">Minimal — ${formatRp(minPay)}</button>`;
      }
    }
    buttons += `<button type="button" class="io-btn" style="flex:1;" data-act="fillTransferAmount" data-n0="${used}" data-a1="Bayar ${TYPE_LABELS[toAcc.type] || toAcc.type} - Penuh">Bayar penuh — ${formatRp(used)}</button>`;
    row.innerHTML = buttons;
    row.style.display = 'flex';
  }

  function fillTransferAmount(amount, label) {
    $('amount-input').value = amount;
    state.pendingTransferLabel = label || null;
    const catSel = $('category-select');
    if (catSel && [...catSel.options].some(o => o.value === 'Bayar tagihan/utang')) {
      catSel.value = 'Bayar tagihan/utang';
      onCategoryChange();
    }
  }

  const TAB_TITLES = {
    ringkasan: 'Keuangan pribadi',
    transaksi: 'Transaksi',
    titipan: 'Titipan & piutang',
    laporan: 'Laporan',
    akun: 'Akun',
    tagihan: 'Tagihan',
    profil: 'Profil'
  };

  // Optimasi: chart/list tiap tab lumayan berat buat digambar ulang (chart SVG + ukur teks dsb),
  // jadi daripada gambar ulang KE-6 tab tiap kali ada perubahan data (padahal cuma satu yang
  // kelihatan), tab yang lagi tidak aktif cukup ditandai "dirty" - baru benar-benar digambar
  // saat tab itu dibuka (lihat renderTabContent() & pemanggilannya di setTab()/render()).
  const TAB_NAMES = ['ringkasan', 'akun', 'transaksi', 'titipan', 'tagihan', 'laporan', 'profil'];
  const dirtyTabs = new Set(TAB_NAMES);

  function currentTabName() {
    const panel = document.querySelector('.tab-panel.active');
    return (panel && panel.id.replace('tab-', '')) || 'ringkasan';
  }

  // Gambar ulang isi (chart/list) khusus satu tab. data & balances dioper dari pemanggil
  // supaya tidak dihitung ulang kalau sudah tersedia (lihat render()).
  function renderTabContent(name, data, balances) {
    dirtyTabs.delete(name);
    if (!data) data = loadData();
    if (!balances) balances = computeAllBalances(data);
    switch (name) {
      case 'ringkasan':
        // Visibilitas dihitung SEBELUM render: kartu yang disembunyikan/kosong dilewati (v1.1.069, R5),
        // dan dari kartu grafik hanya segmen aktif yang digambar (R2).
        { const vis = computeRingkasanVisibility(data);
          applyRingkasanOrder();
          renderBackupReminder(data);
          renderAttentionStrip(data, balances);
          renderAccountsSummary(data, balances);
          if (!vis.off('account-values-card')) renderAccountValues(data, balances);
          if (!vis.off('recent-txn-card')) renderRecentTxns(data);
          if (!vis.off('month-insight-card')) renderMonthInsights(data);
          if (!vis.off('budget-card')) renderBudgetCard(data);
          if (!vis.off('sub-card')) renderSubscriptionCard(data);
          if (!vis.off('emergency-card')) renderEmergencyCard(data, balances);
          if (!vis.off('goal-card')) renderGoalCard(data, balances);
          if (!vis.off('plan-cta-card')) renderPlanCta(data);
          const curSeg = applyChartSegments(data, vis);
          applyRingkasanVisibility(data, vis);
          if (curSeg) renderChartSegment(curSeg, data);
          if (!vis.off('category-chart-card')) renderCategoryChart(data);
          if (!vis.off('tag-chart-card')) renderTagChart(data); }
        break;
      case 'akun':
        renderAccounts(data, balances);
        break;
      case 'transaksi':
        renderTxnMonthRow(data);
        renderFilters(data);
        renderTypeFilters();
        renderTagFilters(data);
        renderTxnListSection(data);
        break;
      case 'titipan':
        renderTitipanList(data, balances);
        renderTitipanSummary(data, balances);
        renderTitipanFilters();
        break;
      case 'tagihan':
        renderDueReminders(data, balances);
        renderTagihanCalendar(data, balances);
        break;
      case 'laporan':
        renderLaporan(data, balances);
        break;
      case 'profil':
        renderProfilTab();
        renderRingkasanConfig();
        break;
    }
  }

  // ---------- Tab Profil (icon user di header): nama pemilik untuk sapaan di Ringkasan ----------
  // Kartu status di atas tab Profil (v1.1.157): cadangan terakhir, sinkron, kunci app. Titik hijau = aman, kuning = perlu perhatian.
  function renderProfilStatus() {
    const el = $('profil-status-list');
    if (!el) return;
    let last = null, snooze = 0;
    try { last = localStorage.getItem(LAST_EXPORT_KEY); snooze = Number(localStorage.getItem(BACKUP_SNOOZE_KEY)) || 0; } catch (e) { /* abaikan */ }
    const n = loadData().txns.length;
    const due = backupDueState({ last: last, snooze: 0, txnCount: n, intervalDays: reminderIntervalDays() }, Date.now());
    const backupVal = due.days === null ? 'Belum pernah' : (due.days === 0 ? 'Hari ini' : due.days + ' hari lalu');
    const backupCls = due.need ? 'warn' : 'ok';
    const syncOn = !!(typeof sync !== 'undefined' && sync.ready);
    const lockOn = typeof lockEnabled === 'function' && lockEnabled();
    const row = (cls, label, val) => '<div class="status-row"><span class="status-dot ' + cls + '" aria-hidden="true"></span><span class="status-label">' + label + '</span><span class="status-val">' + escapeHtml(val) + '</span></div>';
    el.innerHTML = row(backupCls, 'Cadangan terakhir', backupVal) +
      row(syncOn ? 'ok' : 'warn', 'Sinkron cloud', syncOn ? (sync.email || 'Aktif') : 'Mode lokal') +
      row(lockOn ? 'ok' : '', 'Kunci app', lockOn ? 'Aktif' : 'Belum aktif');
  }

  function renderProfilTab() {
    const el = $('profil-name-input');
    if (el) el.value = getOwnerName();
    if (typeof renderBackupNotifSettings === 'function') renderBackupNotifSettings();
    const odc = $('overdraft-toggle'); if (odc) odc.checked = overdraftGuardOn();
    const asc = $('autosync-toggle'); if (asc && typeof syncAutoOn === 'function') asc.checked = syncAutoOn();
    renderThemeSettings();
    if (typeof renderCustomKeywords === 'function') renderCustomKeywords();
    renderProfilStatus();
    const ver = $('profil-version');
    if (ver) ver.textContent = APP_VERSION + ' · ' + APP_BUILD;

    const active = !!(typeof sync !== 'undefined' && sync.ready);
    const noneEl = $('profil-sync-none');
    const sectionEl = $('profil-sync-section');
    if (noneEl) noneEl.style.display = active ? 'none' : 'block';
    if (sectionEl) sectionEl.style.display = active ? 'block' : 'none';
    if (active) {
      const emailEl = $('profil-current-email');
      if (emailEl) emailEl.textContent = sync.email || '-';
      const emailInput = $('profil-email-input');
      if (emailInput) emailInput.value = '';
      const passInput = $('profil-pass-input');
      if (passInput) passInput.value = '';
    }
  }

  function updateGreeting() {
    const h = nowGmt8().getUTCHours();   // jam GMT+8, konsisten dengan semua tanggal lain di app
    const sapa = h >= 4 && h < 11 ? 'Selamat pagi' : (h >= 11 && h < 15 ? 'Selamat siang' : (h >= 15 && h < 18 ? 'Selamat sore' : 'Selamat malam'));
    const g = $('greeting');
    if (g) g.textContent = sapa + (h >= 4 && h < 18 ? ' ☀️' : ' 🌙');
  }

  // Nama pemilik cuma dipakai sebagai awalan nama file export/backup (lihat exportUserPrefix()).
  // Tersimpan lokal di browser ini, tidak dikirim ke akun sinkron dan tidak ada di sapaan.
  function saveOwnerNameFromInput() {
    const el = $('profil-name-input');
    const v = setOwnerName(el ? el.value : '');
    if (el) el.value = v;
    showIoMsg('Nama tersimpan.', 'ok', 'profil-msg');
  }

  function setTab(name, silentRoute) {
    // Detail akun adalah halaman di dalam tab Akun: pindah tab menutupnya (tanpa menyentuh alamat; alamat ditulis di bawah).
    try { if (name !== 'akun' && detailAccountId !== null) hideAccountPage(); } catch (e) { /* belum dimuat */ }
    try { if (name !== 'profil' && currentProfilSub()) hideProfilSub(); } catch (e) { /* belum dimuat */ }
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
    const balanceBlock = $('balance-block');
    if (balanceBlock) balanceBlock.classList.toggle('tab-hidden', name !== 'ringkasan');
    const titleEl = $('page-title');
    if (titleEl) titleEl.textContent = TAB_TITLES[name] || TAB_TITLES.ringkasan;
    updateNavFab(name);
    placeTxnMonth();

    // Tab ini belum digambar ulang sejak data terakhir berubah -> gambar sekarang,
    // pas dibuka (bukan tiap kali render() dipanggil dari tab lain).
    if (dirtyTabs.has(name)) renderTabContent(name);
    if (!silentRoute) routeOnTabChange(name);   // js/rute.js: alamat mengikuti tab (silentRoute: pemanggil menulis alamatnya sendiri)
    // Kembali ke Ringkasan dari halaman yang dibuka lewat jalan pintas: pulihkan posisi gulir.
    try {
      if (name === 'ringkasan' && ringkasanReturnY !== null) {
        const y = ringkasanReturnY; ringkasanReturnY = null;
        const restore = () => { if (currentTabName() === 'ringkasan') window.scrollTo(0, y); };
        requestAnimationFrame(restore); setTimeout(restore, 90);
      } else if (name !== 'ringkasan' && name !== 'profil') ringkasanReturnY = null;
    } catch (e) { /* belum dimuat / uji */ }
  }

  const THEME_KEY = 'kp_theme';
  const THEME_LABELS = { system: 'Tampilan: Sistem', light: 'Tampilan: Terang', dark: 'Tampilan: Gelap' };

  function applyTheme(mode) {
    if (mode === 'light' || mode === 'dark') {
      document.documentElement.setAttribute('data-theme', mode);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    // Tombol di header (sebelah ikon Profil): ikon mengikuti mode lewat data-mode (lihat CSS .theme-btn)
    const btn = $('theme-toggle-btn');
    if (btn) {
      const m = THEME_LABELS[mode] ? mode : 'system';
      btn.dataset.mode = m;
      btn.setAttribute('aria-label', THEME_LABELS[m]);
      btn.title = THEME_LABELS[m];
    }
  }

  // Palet warna (v1.1.160): lima palet siap pakai di atas Hutan (bawaan). Atribut data-palette di <html>; nilainya ada di CSS "Palet warna".
  const PALETTE_KEY = 'kp_palette';
  const PALETTES = [
    { id: 'hutan', label: 'Hutan', meta: '#0E9E76', prev: ['#F3F6F4', '#FFFFFF', '#14B88A'] },
    { id: 'laut', label: 'Laut', meta: '#2F7FD1', prev: ['#EEF4F8', '#FFFFFF', '#2F7FD1'] },
    { id: 'senja', label: 'Senja', meta: '#E07A1F', prev: ['#FAF4EC', '#FFFDF9', '#E07A1F'] },
    { id: 'anggur', label: 'Anggur', meta: '#7C5CC9', prev: ['#F4F1FA', '#FFFFFF', '#7C5CC9'] },
    { id: 'kopi', label: 'Kopi', meta: '#8A5A3C', prev: ['#F5EFE9', '#FFFBF7', '#8A5A3C'] },
    { id: 'grafit', label: 'Grafit', meta: '#4A4F55', prev: ['#F2F2F2', '#FFFFFF', '#4A4F55'] }
  ];
  function cleanPalette(x) { return PALETTES.some(p => p.id === x) ? x : 'hutan'; }
  function applyPalette(id) {
    id = cleanPalette(id);
    if (id === 'hutan') document.documentElement.removeAttribute('data-palette'); else document.documentElement.setAttribute('data-palette', id);
    applyAccent(currentAccent());
  }
  function setPalette(id) {
    id = cleanPalette(id);
    try { if (id === 'hutan') settingRemove(PALETTE_KEY); else settingSet(PALETTE_KEY, id); } catch (e) { /* abaikan */ }
    applyPalette(id);
  }
  // Efek kaca (v1.1.176): sakelar terpisah dari palet, berlaku di semua palet. Atribut data-glass="on" di <html>.
  const GLASS_KEY = 'kp_glass';
  function currentGlass() { try { return localStorage.getItem(GLASS_KEY) === '1'; } catch (e) { return false; } }
  function applyGlass(on) {
    if (on) document.documentElement.setAttribute('data-glass', 'on'); else document.documentElement.removeAttribute('data-glass');
  }
  function toggleGlass() {
    const on = !!(this && this.checked);
    try { if (on) settingSet(GLASS_KEY, '1'); else settingRemove(GLASS_KEY); } catch (e) { /* abaikan */ }
    applyGlass(on);
  }
  // Gaya dasbor melayang (v1.1.195, T8): khusus desktop, bawaan menyala. Atribut data-flat="1" di <html> mengembalikan tampilan desktop lama.
  const FLOAT_KEY = 'kp_float';
  function currentFloat() { try { return localStorage.getItem(FLOAT_KEY) !== '0'; } catch (e) { return true; } }
  function applyFloat(on) {
    if (on) document.documentElement.removeAttribute('data-flat'); else document.documentElement.setAttribute('data-flat', '1');
  }
  function toggleFloat() {
    const on = !!(this && this.checked);
    try { if (on) settingRemove(FLOAT_KEY); else settingSet(FLOAT_KEY, '0'); } catch (e) { /* abaikan */ }
    applyFloat(on);
  }
  // Label bulan/tanggal di bawah kurva Tren dan Utang (v1.1.193, S6): bawaan mati (kurva polos seperti Kekayaan/Cashflow).
  const CHART_LABELS_KEY = 'kp_chart_labels';
  function currentChartLabels() { try { return localStorage.getItem(CHART_LABELS_KEY) === '1'; } catch (e) { return false; } }
  function toggleChartLabels() {
    const on = !!(this && this.checked);
    try { if (on) settingSet(CHART_LABELS_KEY, '1'); else settingRemove(CHART_LABELS_KEY); } catch (e) { /* abaikan */ }
    try { if (typeof render === 'function') render(); } catch (e) { /* abaikan */ }
  }
  function currentPalette() { try { return cleanPalette(localStorage.getItem(PALETTE_KEY)); } catch (e) { return 'hutan'; } }
  function currentAccent() { try { return cleanAccent(localStorage.getItem(ACCENT_KEY)); } catch (e) { return 'hijau'; } }

  // Warna aksen (v1.1.159): hijau = bawaan; lainnya lewat atribut data-accent di <html> (lihat CSS "Warna aksen").
  const ACCENT_KEY = 'kp_accent';
  const ACCENTS = [
    { id: 'hijau', label: 'Bawaan', swatch: 'var(--pal-accent)', meta: '' },
    { id: 'biru', label: 'Biru', swatch: '#2F7FD1', meta: '#2F7FD1' },
    { id: 'ungu', label: 'Ungu', swatch: '#7C5CC9', meta: '#7C5CC9' },
    { id: 'oranye', label: 'Oranye', swatch: '#E07A1F', meta: '#E07A1F' },
    { id: 'mawar', label: 'Mawar', swatch: '#D6457A', meta: '#D6457A' }
  ];
  function cleanAccent(x) { return ACCENTS.some(a => a.id === x) ? x : 'hijau'; }
  function applyAccent(id) {
    id = cleanAccent(id);
    if (id === 'hijau') document.documentElement.removeAttribute('data-accent'); else document.documentElement.setAttribute('data-accent', id);
    const meta = document.querySelector('meta[name="theme-color"]');
    const pal = PALETTES.find(p => p.id === currentPalette());
    if (meta) meta.setAttribute('content', id === 'hijau' ? pal.meta : ACCENTS.find(a => a.id === id).meta);
    renderThemeSettings();
  }
  function setAccent(id) {
    id = cleanAccent(id);
    try { if (id === 'hijau') settingRemove(ACCENT_KEY); else settingSet(ACCENT_KEY, id); } catch (e) { /* abaikan */ }
    applyAccent(id);
  }
  function setThemeMode(mode) {
    mode = THEME_LABELS[mode] ? mode : 'system';
    try { settingSet(THEME_KEY, mode); } catch (e) { /* abaikan */ }
    applyTheme(mode);
  }
  // Tombol pilihan mode dan warna di tab Profil (Preferensi > Tampilan).
  function renderThemeSettings() {
    const modeEl = $('theme-mode-opts'), accEl = $('accent-opts');
    if (!modeEl || !accEl) return;
    let mode = 'system', acc = 'hijau';
    try { mode = localStorage.getItem(THEME_KEY) || 'system'; acc = cleanAccent(localStorage.getItem(ACCENT_KEY)); } catch (e) { /* abaikan */ }
    const palEl = $('palette-opts'), curPal = currentPalette();
    if (palEl) palEl.innerHTML = PALETTES.map(p =>
      '<button type="button" class="palette-opt" data-act="setPalette" data-a0="' + p.id + '" aria-pressed="' + (curPal === p.id) + '" aria-label="Palet ' + p.label + '"><span class="palette-prev" style="background:' + p.prev[0] + ';"><i style="background:' + p.prev[2] + ';"></i><i style="background:' + p.prev[1] + ';"></i><i style="background:' + p.prev[2] + ';opacity:.45;"></i></span>' + p.label + '</button>').join('');
    const glassEl = $('glass-toggle'); if (glassEl) glassEl.checked = currentGlass();
    const floatEl = $('float-toggle'); if (floatEl) floatEl.checked = currentFloat();
    const clEl = $('chart-labels-toggle'); if (clEl) clEl.checked = currentChartLabels();
    modeEl.innerHTML = [['system', 'Sistem'], ['light', 'Terang'], ['dark', 'Gelap']].map(m =>
      '<button type="button" class="theme-opt" data-act="setThemeMode" data-a0="' + m[0] + '" aria-pressed="' + (mode === m[0]) + '">' + m[1] + '</button>').join('');
    accEl.innerHTML = ACCENTS.map(a =>
      '<button type="button" class="accent-opt" data-act="setAccent" data-a0="' + a.id + '" aria-pressed="' + (acc === a.id) + '" aria-label="Warna ' + a.label + '"><span class="accent-swatch" style="background:' + a.swatch + ';"></span>' + a.label + '</button>').join('');
  }

  function cycleTheme() {
    const order = ['system', 'light', 'dark'];
    let current = 'system';
    try { current = localStorage.getItem(THEME_KEY) || 'system'; } catch (e) {}
    const next = order[(order.indexOf(current) + 1) % order.length];
    try { settingSet(THEME_KEY, next); } catch (e) {}
    applyTheme(next);
    renderThemeSettings();
  }

  // Menu samping desktop bisa diciutkan jadi deretan ikon; pilihan diingat per perangkat.
  const SIDEBAR_KEY = 'kp_sidebar';
  function applySidebar(collapsed) {
    document.documentElement.classList.toggle('sb-collapsed', collapsed);
    const b = $('sb-toggle');
    if (b) { const t = collapsed ? 'Buka menu samping' : 'Ciutkan menu samping'; b.setAttribute('aria-label', t); b.setAttribute('aria-expanded', String(!collapsed)); }
  }
  function toggleSidebar() {
    const next = !document.documentElement.classList.contains('sb-collapsed');
    applySidebar(next);
    try { localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0'); } catch (e) {}
    deskRelayout(260);   // tunggu animasi lebar sidebar selesai
  }
  (function initSidebar() {
    let c = false;
    try { c = localStorage.getItem(SIDEBAR_KEY) === '1'; } catch (e) {}
    applySidebar(c);
  })();

  (function initTheme() {
    let saved = 'system';
    try { saved = localStorage.getItem(THEME_KEY) || 'system'; } catch (e) {}
    applyTheme(saved);
    let acc = 'hijau';
    try { acc = localStorage.getItem(ACCENT_KEY) || 'hijau'; } catch (e) {}
    let pal = 'hutan';
    try { pal = localStorage.getItem(PALETTE_KEY) || 'hutan'; } catch (e) {}
    if (pal === 'kaca') {   // palet Kaca lama (v1.1.173-175) -> palet Senja + efek kaca
      pal = 'senja';
      try { localStorage.setItem(PALETTE_KEY, 'senja'); localStorage.setItem(GLASS_KEY, '1');  /* langsung: pengaturan-sync.js belum dimuat */ } catch (e) { /* abaikan */ }
    }
    applyGlass(currentGlass());
    applyFloat(currentFloat());
    applyPalette(pal);
  })();

  // Tombol + di navigasi mengikuti tab aktif: Akun -> tambah akun, Titipan -> catat titipan,
  // tab lain -> tambah transaksi.
  const NAV_FAB_LABELS = { akun: 'Tambah akun', titipan: 'Catat titipan' };
  function goToAdd() {
    const tab = currentTabName();
    if (tab === 'akun') openAccForm('add');
    else if (tab === 'titipan') openTitipanForm();
    else openAddTxnForm();
  }
  function updateNavFab(name) {
    const fab = $('nav-fab');
    if (!fab) return;
    const label = NAV_FAB_LABELS[name] || 'Tambah transaksi';
    fab.setAttribute('aria-label', label);
    fab.setAttribute('title', label);
  }

  const EYE_OPEN_SVG = '<circle cx="12" cy="12" r="3"/><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/>';
  const EYE_CLOSED_SVG = '<path d="M3 3l18 18"/><path d="M9.9 4.24A9.1 9.1 0 0 1 12 4c6.5 0 10 7 10 7a13.2 13.2 0 0 1-2.16 3.02M6.6 6.6C4.1 8.2 2 12 2 12s3.5 7 10 7a9.2 9.2 0 0 0 4.02-.91"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/>';

  function toggleBalanceVisibility() {
    state.balanceHidden = !state.balanceHidden;
    $('balance-eye-icon').innerHTML = state.balanceHidden ? EYE_CLOSED_SVG : EYE_OPEN_SVG;
    const deskEye = $('desk-eye-icon'); if (deskEye) deskEye.innerHTML = state.balanceHidden ? EYE_CLOSED_SVG : EYE_OPEN_SVG;
    if (typeof profilPageName !== 'undefined' && profilPageName === 'utang') renderUtangPage();
    const data = loadData();
    renderBalanceHeader(data);
    const seg = activeChartSegmentId();   // kurva yang menyamarkan angka digambar ulang saat mata ditekan (v1.1.188)
    if (seg === 'kekayaan' || seg === 'tren' || seg === 'utang') renderChartSegment(seg, data);
    if (typeof renderAccounts === 'function' && $('akun-total-aset')) { const bal = computeAllBalances(data); renderAccountsSummary(data, bal); renderAccounts(data, bal); }
  }

  // Dasbor desktop = layar >=1024 px (sama dengan sidebar dan kartu angka di CSS; v1.1.195: dulu 1280 sehingga kartu angka di 1024-1279 px tampil Rp0). Di bawah itu kartu angka disembunyikan CSS dan tidak dihitung.
  function isDeskWide() { try { return !!(window.matchMedia && window.matchMedia('(min-width: 1024px)').matches); } catch (e) { return false; } }

  // Garis mini (tanpa sumbu) untuk kartu angka desktop; lebar penuh kartu, tinggi 30 px.
  function sparkSvg(points, color) {
    if (!points || points.length < 2) return '';
    const mn = Math.min(...points), mx = Math.max(...points), rg = (mx - mn) || 1;
    const xs = points.map((_, i) => 2 + i * (96 / (points.length - 1)));
    const ys = points.map(v => 27 - ((v - mn) / rg) * 24);
    return `<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="${smoothPathD(xs, ys)}" style="fill:none; stroke:${color}" stroke-width="1.8" stroke-linecap="round" vector-effect="non-scaling-stroke"></path></svg>`;
  }

  // D4: ikon kecil per jenis akun untuk panel Akun desktop (isi <svg viewBox="0 0 24 24">, garis saja; warna mengikuti teks).
  const DESK_TYPE_ICONS = {
    kas: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 14.5h2"/>',
    bank: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    ewallet: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    aset: '<path d="M4 19V9l8-5 8 5v10zM9 19v-5h6v5"/>',
    kartu_kredit: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
    paylater: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pinjaman: '<path d="M4 10l8-5 8 5M6 10v7M12 10v7M18 10v7M3 20h18"/><path d="M12 12.5v2"/>',
    pinjaman_online: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>'
  };
  function deskTypeIcon(type) {
    return '<svg viewBox="0 0 24 24" focusable="false">' + (DESK_TYPE_ICONS[type] || DESK_TYPE_ICONS.kas) + '</svg>';
  }

  // Dasbor desktop: tiga kartu angka (dengan perubahan 30 hari dan garis mini) + panel Akun di kanan.
  function renderDeskDash(data, balances, totalBalance, ad) {
    if (!isDeskWide()) return;
    const hid = state.balanceHidden, fmt = v => hid ? '•••••••' : formatRp(v);
    [['ds-net', totalBalance], ['ds-aset', ad.aset], ['ds-utang', ad.utang]].forEach(([id, v]) => { const el = $(id); if (el) el.textContent = fmt(v); });
    // Perubahan 30 hari: aset = kekayaan bersih + utang (utang = jumlah saldo negatif akun utang).
    const nw = netWorthSeries(data, 31), debt = computeDebtAtDates(data, nw.days);
    const aset = nw.points.map((v, i) => v + debt[i]);
    [['ds-net', nw.points, false, 'var(--teal)'], ['ds-aset', aset, false, 'var(--green)'], ['ds-utang', debt, true, 'var(--red)']].forEach(([id, pts, inverse, color]) => {
      const d = $(id + '-d'), sp = $(id + '-s');
      if (sp) sp.innerHTML = sparkSvg(pts, color);
      if (!d) return;
      const first = pts[0], last = pts[pts.length - 1], delta = last - first;
      const pct = first !== 0 ? (delta / Math.abs(first)) * 100 : (delta !== 0 ? 100 : 0);
      const good = inverse ? delta < 0 : delta > 0, bad = inverse ? delta > 0 : delta < 0;
      d.style.color = good ? 'var(--green-ink)' : (bad ? 'var(--red-ink)' : 'var(--ink-soft)');
      d.textContent = hid ? '' : (delta === 0 ? 'Tetap · 30 hari' : `${trendArrow(delta)}${delta > 0 ? '+' : '−'}${Math.abs(pct).toFixed(1)}% · 30 hari`);
    });
    renderDeskRecent(data, hid);
    const list = $('desk-accounts-list'); if (!list) return;
    const groups = deskAccountGroups(data, balances, 5);
    list.innerHTML = groups.length ? groups.map(g => {
      const head = `<div class="da-group"><span>${g.label}</span><span class="da-group-total${g.key === 'utang' ? ' neg' : ''}">${fmt(g.total)}</span></div>`;
      const rows = g.rows.map(r => {
        const bal = r.bal;
        const pct = r.usage ? Math.min(100, Math.max(0, r.usage.pct)) : 0;
        const lvl = r.usage ? (r.usage.pct >= 90 ? 'hi' : (r.usage.pct >= 70 ? 'mid' : 'lo')) : '';
        const bar = r.usage && !hid ? `<span class="da-bar" role="img" aria-label="Limit terpakai ${r.usage.pct}%"><span class="da-bar-fill ${lvl}" style="width:${pct}%"></span></span><span class="da-use ${lvl}">${r.usage.pct >= 90 ? '▲ ' : ''}${r.usage.pct}% dari ${formatRp(r.usage.limit)}</span>` : '';
        return `<div class="da-row${r.usage ? ' has-bar' : ''}" role="button" tabindex="0" data-act="openAccountDetail" data-a0="${escapeHtml(r.id)}" data-keydown-act="openAccountDetail" data-keydown-a0="${escapeHtml(r.id)}" data-keydown-keys="Enter| "><span class="da-ico" aria-hidden="true">${deskTypeIcon(r.type)}</span><span class="da-name">${escapeHtml(r.name)}</span><span class="da-type">${escapeHtml(TYPE_LABELS[r.type] || '')}</span><span class="da-bal${bal < 0 ? ' neg' : ''}">${fmt(bal)}</span>${bar}</div>`;
      }).join('');
      const more = g.lebih ? `<button type="button" class="da-more" data-act="setTab" data-a0="akun">+${g.lebih} akun lagi ›</button>` : '';
      return head + rows + more;
    }).join('') : '<div class="acc-sub">Belum ada akun.</div>';
  }

  // V1.1.196: panel "Aktivitas terbaru" (6 transaksi terakhir) di bawah daftar Akun. Ketuk baris = buka rincian transaksi.
  function renderDeskRecent(data, hid) {
    const box = $('desk-recent-list'); if (!box) return;
    const rows = deskRecentTxns(data, 6);
    box.innerHTML = rows.length ? rows.map(r => {
      const sign = r.type === 'transfer' ? '⇄' : (r.type === 'masuk' ? '+' : '−');
      const title = r.type === 'transfer' ? (r.desc && r.desc !== 'Transfer' ? r.desc : 'Transfer') : (r.desc || r.category || '(Tanpa keterangan)');
      const sub = (r.type === 'transfer' ? r.accName + ' → ' + r.toName : r.accName) + ' · ' + fmtTgl(r.date);
      const amt = hid ? '•••••••' : sign + ' ' + formatRp(r.amount);
      return `<div class="da-row dr-row" role="button" tabindex="0" data-act="openTxnDetail" data-a0="${escapeHtml(r.id)}" data-keydown-act="openTxnDetail" data-keydown-a0="${escapeHtml(r.id)}" data-keydown-keys="Enter| "><span class="da-ico dr-ico ${escapeHtml(r.type)}" aria-hidden="true">${sign}</span><span class="da-name">${escapeHtml(title)}</span><span class="da-type">${escapeHtml(sub)}</span><span class="da-bal dr-amt ${escapeHtml(r.type)}">${escapeHtml(amt)}</span></div>`;
    }).join('') : '<div class="acc-sub">Belum ada transaksi.</div>';
  }

  // Lebar kolom isi berubah (jendela diubah atau sidebar dibuka/ciutkan): gambar ulang supaya grafik pas lebar kartu.
  let deskResizeTimer = null;
  function deskRelayout(delay) {
    clearTimeout(deskResizeTimer);
    deskResizeTimer = setTimeout(() => { if (isDeskWide() && typeof render === 'function') render(); }, delay || 220);
  }
  try { window.addEventListener('resize', () => deskRelayout(250)); } catch (e) { /* uji */ }

  // Kotak cari di bar atas desktop (v1.1.202): saran langsung saat mengetik (maks 6 transaksi + 3 akun), bisa dipilih
  // dengan panah/Enter atau klik; Enter tanpa pilihan = lompat ke tab Transaksi dengan kata kunci terisi (cara lama).
  // Fungsi hitung murni: deskSearchSuggest. Cocok: keterangan, kategori, nama akun, label, dan nominal (angka >= 3 digit).
  const DESK_SEARCH_TXN_MAX = 8, DESK_SEARCH_ACC_MAX = 3, DESK_SEARCH_PAGE_MAX = 2;
  const DESK_TABS = [['ringkasan', 'Ringkasan'], ['akun', 'Akun'], ['transaksi', 'Transaksi'], ['titipan', 'Titipan'], ['tagihan', 'Tagihan'], ['laporan', 'Laporan']];
  const DESK_ADD_WORDS = ['catat', 'tambah', 'baru', 'input'];
  // Sintaks: kata biasa = teks; "masuk|keluar|transfer" = filter jenis (hanya bila ada kriteria lain, kalau sendirian dianggap teks);
  // ">50k" / "<1jt" = batas nominal (k, rb, jt; titik = pemisah ribuan, koma = desimal bila ada sufiks); "akun:bca" = nama akun mengandung.
  function deskSearchParse(raw) {
    const out = { text: '', type: '', min: null, max: null, acc: '' };
    const num = x => {
      const m = /^(\d[\d.,]*)(k|rb|ribu|jt|juta)?$/.exec(x); if (!m) return null;
      const mult = m[2] ? (/^(k|rb|ribu)$/.test(m[2]) ? 1e3 : 1e6) : 1;
      const v = m[2] ? parseFloat(m[1].replace(',', '.')) : parseFloat(m[1].replace(/[.,]/g, ''));
      return isFinite(v) ? Math.round(v * mult) : null;
    };
    const words = [], typeTok = [];
    String(raw || '').trim().toLowerCase().split(/\s+/).filter(Boolean).forEach(w => {
      let n;
      if ((w[0] === '>' || w[0] === '<') && (n = num(w.slice(1))) !== null) { if (w[0] === '>') out.min = n; else out.max = n; }
      else if (/^akun:./.test(w)) out.acc = w.slice(5);
      else if (w === 'masuk' || w === 'keluar' || w === 'transfer') typeTok.push(w);
      else words.push(w);
    });
    if (typeTok.length && (words.length || out.min !== null || out.max !== null || out.acc)) out.type = typeTok[typeTok.length - 1];
    else words.push.apply(words, typeTok);
    out.text = words.join(' ');
    return out;
  }
  function deskSearchSuggest(data, query, maxTxn, maxAcc) {
    const raw = String(query || '').trim().toLowerCase();
    const P = deskSearchParse(raw), q = P.text;
    const out = { q, parsed: P, txns: [], totalTxn: 0, accounts: [], pages: [] };
    if (raw.length < 2) return out;
    const hasFilter = !!(P.type || P.min !== null || P.max !== null || P.acc);
    if (!q && !hasFilter) return out;
    const accs = data.accounts || [], accById = {};
    accs.forEach(a => { accById[a.id] = a; });
    const digits = q.replace(/^rp\.?\s*/, '').replace(/[.\s]/g, '');
    const byAmount = /^\d{3,}$/.test(digits);
    const hit = [];
    (data.txns || []).forEach((t, i) => {
      if (P.type && t.type !== P.type) return;
      if (P.min !== null && !(t.amount >= P.min)) return;
      if (P.max !== null && !(t.amount <= P.max)) return;
      const a1 = accById[t.accountId] ? accById[t.accountId].name.toLowerCase() : '';
      const a2 = t.toAccountId && accById[t.toAccountId] ? accById[t.toAccountId].name.toLowerCase() : '';
      if (P.acc && !(a1.includes(P.acc) || a2.includes(P.acc))) return;
      const ok = !q || (t.desc || '').toLowerCase().includes(q) || (t.category || '').toLowerCase().includes(q) || a1.includes(q) || a2.includes(q) ||
        (typeof tagsText === 'function' && typeof txnTags === 'function' && tagsText(txnTags(t)).toLowerCase().includes(q)) ||
        (byAmount && String(Math.round(t.amount || 0)).includes(digits));
      if (ok) hit.push({ t, i });
    });
    hit.sort((x, y) => (y.t.date || '').localeCompare(x.t.date || '') || y.i - x.i);
    out.totalTxn = hit.length;
    out.txns = hit.slice(0, maxTxn || DESK_SEARCH_TXN_MAX).map(x => x.t);
    if (q && !hasFilter) {
      out.accounts = accs.filter(a => !a.archived && ((a.name || '').toLowerCase().includes(q) || (TYPE_LABELS[a.type] || '').toLowerCase().includes(q))).slice(0, maxAcc || DESK_SEARCH_ACC_MAX);
      DESK_TABS.forEach(tb => { if (tb[1].toLowerCase().includes(q)) out.pages.push({ kind: 'tab', key: tb[0], label: tb[1], sub: 'Buka tab' }); });
      if (q.length >= 3 && (DESK_ADD_WORDS.some(w => w.startsWith(q) || q.startsWith(w)) || 'catat transaksi'.includes(q))) out.pages.push({ kind: 'add', key: 'add', label: 'Catat transaksi', sub: 'Buka form transaksi baru' });
      out.pages = out.pages.slice(0, DESK_SEARCH_PAGE_MAX);
    }
    return out;
  }
  // Riwayat pencarian (tersimpan di perangkat ini saja). Fungsi gabung murni: terbaru di depan, tanpa kembar (huruf besar/kecil diabaikan).
  const DESK_RECENT_KEY = 'kp_desk_recent', DESK_RECENT_MAX = 6;
  function deskRecentMerge(list, q, max) {
    q = String(q || '').trim();
    const base = (Array.isArray(list) ? list : []).filter(x => typeof x === 'string' && x);
    if (q.length < 2) return base.slice(0, max || DESK_RECENT_MAX);
    return [q].concat(base.filter(x => x.toLowerCase() !== q.toLowerCase())).slice(0, max || DESK_RECENT_MAX);
  }
  function deskRecentGet() { try { return deskRecentMerge(JSON.parse(localStorage.getItem(DESK_RECENT_KEY) || '[]'), '', DESK_RECENT_MAX); } catch (e) { return []; } }
  function deskRecentAdd(q) { try { localStorage.setItem(DESK_RECENT_KEY, JSON.stringify(deskRecentMerge(deskRecentGet(), q, DESK_RECENT_MAX))); } catch (e) { /* penyimpanan penuh/dimatikan */ } }
  function clearDeskSearchRecent() { try { localStorage.removeItem(DESK_RECENT_KEY); } catch (e) { /* abaikan */ } renderDeskSearchPop(); }
  function useDeskSearchRecent(text) { const inp = $('desk-search-input'); if (!inp) return; inp.value = text; inp.focus(); renderDeskSearchPop(); }
  function deskSearchMark(text, q) {
    const s = String(text || ''), i = q ? s.toLowerCase().indexOf(q) : -1;
    if (i < 0) return escapeHtml(s);
    return escapeHtml(s.slice(0, i)) + '<mark>' + escapeHtml(s.slice(i, i + q.length)) + '</mark>' + escapeHtml(s.slice(i + q.length));
  }
  let deskSearchTimer = null, deskSearchActive = -1;
  function deskSearchItems() { const p = $('desk-search-pop'); return p ? Array.prototype.slice.call(p.querySelectorAll('.ds-row')) : []; }
  function deskSearchSetActive(n) {
    const items = deskSearchItems(), inp = $('desk-search-input');
    deskSearchActive = items.length ? (n + items.length) % items.length : -1;
    items.forEach((el, i) => { el.classList.toggle('active', i === deskSearchActive); el.setAttribute('aria-selected', i === deskSearchActive ? 'true' : 'false'); });
    if (inp) inp.setAttribute('aria-activedescendant', deskSearchActive >= 0 ? items[deskSearchActive].id : '');
    if (deskSearchActive >= 0 && items[deskSearchActive].scrollIntoView) items[deskSearchActive].scrollIntoView({ block: 'nearest' });
  }
  function deskSearchClose(clear) {
    clearTimeout(deskSearchTimer);
    const p = $('desk-search-pop'), inp = $('desk-search-input');
    if (p) { p.style.display = 'none'; p.innerHTML = ''; }
    if (inp) { inp.setAttribute('aria-expanded', 'false'); inp.setAttribute('aria-activedescendant', ''); if (clear) inp.value = ''; }
    deskSearchActive = -1;
  }
  function renderDeskSearchPop() {
    const p = $('desk-search-pop'), inp = $('desk-search-input'); if (!p || !inp) return;
    const rawQ = inp.value.trim();
    let n = 0, html = '';
    const row = (act, id, ico, icoCls, title, sub, amt, amtCls) =>
      `<div class="ds-row" id="ds-opt-${n++}" role="option" aria-selected="false" data-act="${act}" data-a0="${escapeHtml(id)}"><span class="da-ico dr-ico ${icoCls}" aria-hidden="true">${ico}</span><span class="ds-text"><span class="ds-title">${title}</span>${sub ? `<span class="ds-sub">${escapeHtml(sub)}</span>` : ''}</span>${amt ? `<span class="ds-amt ${amtCls}">${escapeHtml(amt)}</span>` : ''}</div>`;
    const show = () => { p.innerHTML = html; p.style.display = 'block'; inp.setAttribute('aria-expanded', 'true'); deskSearchActive = -1; };
    if (!rawQ) {   // kotak kosong: riwayat + petunjuk sintaks
      const rec = deskRecentGet();
      if (rec.length) {
        html += '<div class="ds-head" role="presentation">Terakhir dicari</div>';
        rec.forEach(t => { html += row('useDeskSearchRecent', t, '↺', 'transfer', escapeHtml(t), '', '', ''); });
        html += `<div class="ds-row ds-all" id="ds-opt-${n++}" role="option" aria-selected="false" data-act="clearDeskSearchRecent">Hapus riwayat</div>`;
      }
      html += '<div class="ds-tip" role="presentation">Coba: <kbd>keluar &gt;50k</kbd> <kbd>akun:bca</kbd> <kbd>makan &lt;100rb</kbd> · <kbd>Ctrl</kbd>+<kbd>K</kbd> buka kotak cari</div>';
      show(); return;
    }
    if (rawQ.length < 2) { deskSearchClose(false); return; }
    const data = loadData(), r = deskSearchSuggest(data, rawQ), q = r.q, hid = !!state.balanceHidden;
    if (r.accounts.length) {
      html += '<div class="ds-head" role="presentation">Akun</div>';
      const bal = computeAllBalances(data);
      r.accounts.forEach(a => { html += row('openDeskSearchAccount', a.id, '◎', 'transfer', deskSearchMark(a.name, q), TYPE_LABELS[a.type] || a.type, hid ? '•••••••' : formatRp(bal[a.id] || 0), ''); });
    }
    if (r.pages.length) {
      html += '<div class="ds-head" role="presentation">Pintasan</div>';
      r.pages.forEach(pg => { html += row(pg.kind === 'add' ? 'openDeskSearchAdd' : 'openDeskSearchTab', pg.key, pg.kind === 'add' ? '+' : '→', 'transfer', deskSearchMark(pg.label, q), pg.sub, '', ''); });
    }
    if (r.txns.length) {
      const f = r.parsed, tags = [f.type, f.min !== null ? '≥ ' + formatRp(f.min) : '', f.max !== null ? '≤ ' + formatRp(f.max) : '', f.acc ? 'akun ' + f.acc : ''].filter(Boolean);
      html += '<div class="ds-head" role="presentation">Transaksi' + (r.totalTxn > r.txns.length ? ' · ' + r.totalTxn + ' cocok' : '') + (tags.length ? ' · ' + escapeHtml(tags.join(', ')) : '') + '</div>';
      const accById = {}; data.accounts.forEach(a => { accById[a.id] = a; });
      r.txns.forEach(t => {
        const sign = t.type === 'transfer' ? '⇄' : (t.type === 'masuk' ? '+' : '−');
        const title = t.type === 'transfer' ? (t.desc && t.desc !== 'Transfer' ? t.desc : 'Transfer') : (t.desc || t.category || '(Tanpa keterangan)');
        const a1 = accById[t.accountId] ? accById[t.accountId].name : '?', a2 = t.toAccountId && accById[t.toAccountId] ? accById[t.toAccountId].name : '';
        html += row('openDeskSearchTxn', t.id, sign, t.type, deskSearchMark(title, q), (t.type === 'transfer' ? a1 + ' → ' + a2 : a1) + ' · ' + fmtTgl(t.date), hid ? '•••••••' : sign + ' ' + formatRp(t.amount), t.type);
      });
    }
    if (!n) html = '<div class="ds-empty">Tidak ada yang cocok dengan “' + escapeHtml(rawQ) + '”.</div>';
    else if (r.totalTxn > r.txns.length) html += `<div class="ds-row ds-all" id="ds-opt-${n++}" role="option" aria-selected="false" data-act="deskSearchSubmit">Lihat semua ${r.totalTxn} transaksi di tab Transaksi ›</div>`;
    show();
  }
  function onDeskSearchInput() {
    clearTimeout(deskSearchTimer);
    deskSearchTimer = setTimeout(renderDeskSearchPop, 120);
  }
  function deskSearchRemember() { const inp = $('desk-search-input'); if (inp) deskRecentAdd(inp.value); }
  function openDeskSearchTxn(id) { deskSearchRemember(); deskSearchClose(true); openTxnDetail(id); }
  function openDeskSearchAccount(id) { deskSearchRemember(); deskSearchClose(true); openAccountDetail(id); }
  function openDeskSearchTab(name) { deskSearchRemember(); deskSearchClose(true); setTab(name); }
  function openDeskSearchAdd() { deskSearchRemember(); deskSearchClose(true); if (typeof openAddTxnForm === 'function') openAddTxnForm(); }
  // Tombol di kotak cari: panah = pindah pilihan, Enter = buka pilihan (atau cari penuh bila tak ada pilihan), Esc = tutup.
  function deskSearchKey(e) {
    const key = e && e.key;
    if (key === 'ArrowDown') { if (!deskSearchItems().length) renderDeskSearchPop(); deskSearchSetActive(deskSearchActive + 1); }
    else if (key === 'ArrowUp') deskSearchSetActive(deskSearchActive < 0 ? -1 : deskSearchActive - 1);
    else if (key === 'Escape') { const pop = $('desk-search-pop'); if (pop && pop.style.display !== 'none') deskSearchClose(false); else deskSearchClose(true); }   // Esc pertama menutup daftar, kedua mengosongkan kotak
    else if (key === 'Enter') {
      const it = deskSearchItems()[deskSearchActive];
      if (it) it.click(); else deskSearchSubmit();
    }
  }
  // Kotak cari di bar atas desktop: lompat ke tab Transaksi dengan kata kunci terisi.
  function deskSearchSubmit() {
    const el = $('desk-search-input'); if (!el) return;
    const raw = el.value.trim(), P = deskSearchParse(raw);
    deskRecentAdd(raw); deskSearchClose(true);
    setTab('transaksi');
    if (P.type) state.activeTypeFilter = P.type;   // jenis ikut jadi filter di tab Transaksi (nominal/akun hanya berlaku di saran)
    const t = $('txn-search-input');
    if (t) { t.value = P.text || (P.type ? '' : raw); onTxnSearchInput(); }
  }

  // D7: pintasan keyboard di layar lebar (>=1280 px). "/" = fokus kotak cari, "N" = catat transaksi, "[" = buka/ciutkan menu samping.
  // Murni (bisa diuji): ctx = { wide, typing (sedang mengetik di kolom isian), mod (Ctrl/Alt/Meta), overlay (dialog/lembar terbuka) }.
  function deskShortcutAction(key, ctx) {
    if (!ctx || !ctx.wide || ctx.typing || ctx.mod || ctx.overlay) return '';
    if (key === '/') return 'cari';
    if (key === 'n' || key === 'N') return 'catat';
    if (key === '[') return 'sidebar';
    return '';
  }
  function onDeskShortcut(e) {
    if (e.defaultPrevented) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key).toLowerCase() === 'k' && isDeskWide()) {
      const si = $('desk-search-input');
      if (si) { e.preventDefault(); si.focus(); si.select(); }
      return;
    }
    const t = e.target, tag = t && t.tagName ? String(t.tagName).toLowerCase() : '';
    const ctx = {
      wide: isDeskWide(),
      typing: tag === 'input' || tag === 'textarea' || tag === 'select' || !!(t && t.isContentEditable),
      mod: !!(e.ctrlKey || e.altKey || e.metaKey),
      overlay: !!document.querySelector('.sheet-overlay.open, .modal-overlay.open, .lock-screen.open, .calc-panel.open, .sync-overlay.open')
    };
    const act = deskShortcutAction(e.key, ctx);
    if (!act) return;
    e.preventDefault();
    if (act === 'cari') { const el = $('desk-search-input'); if (el) el.focus(); }
    else if (act === 'catat') { if (typeof openAddTxnForm === 'function') openAddTxnForm(); }
    else if (act === 'sidebar') toggleSidebar();
  }
  try { document.addEventListener('keydown', onDeskShortcut); } catch (e) { /* uji */ }
  // Saran cari: tutup saat klik/fokus pindah ke luar kotak; mousedown di daftar tidak mencabut fokus dari input.
  try {
    document.addEventListener('click', e => { const w = $('desk-search-wrap'); if (w && !(e.target instanceof Element && w.contains(e.target))) deskSearchClose(false); });
    const sp = $('desk-search-pop'); if (sp) sp.addEventListener('mousedown', e => e.preventDefault());
    const si = $('desk-search-input'); if (si) { const open = () => { const n = si.value.trim().length; if (n === 0 || n >= 2) renderDeskSearchPop(); }; si.addEventListener('focus', open); si.addEventListener('click', () => { const pp = $('desk-search-pop'); if (pp && pp.style.display === 'none') open(); }); }
  } catch (e) { /* uji */ }

  function renderBalanceHeader(data, balances) {
    if (!balances) balances = computeAllBalances(data);
    const now = todayGmt8();
    const totalBalance = data.accounts.reduce((s, a) => s + balances[a.id], 0);
    const ad = computeAssetDebt(data, balances);

    $('balance-amount').textContent = state.balanceHidden ? '•••••••' : formatRp(totalBalance);
    $('total-in').textContent = state.balanceHidden ? '•••••••' : formatRp(ad.aset);
    $('total-out').textContent = state.balanceHidden ? '•••••••' : formatRp(ad.utang);
    renderDeskDash(data, balances, totalBalance, ad);
    // Perubahan kekayaan bersih sejak akhir bulan lalu.
    const deltaEl = $('balance-delta');
    if (deltaEl) {
      const pts = netWorthSeries(data, now.getDate() + 1).points, delta = pts[pts.length - 1] - pts[0];
      deltaEl.style.display = state.balanceHidden || !delta ? 'none' : '';
      deltaEl.innerHTML = '<strong>' + (delta > 0 ? '▲ +' : '▼ −') + formatRp(Math.abs(delta)) + '</strong> dari bulan lalu';
    }
    $('balance-scope').textContent = 'Saldo semua akun (aset − utang) saat ini';
    // Bunga kontrak pinjaman flat yang belum jatuh tempo tidak ada di saldo akun (saldo = sisa pokok);
    // ditampilkan sebagai catatan supaya kekayaan bersih tidak terkesan lebih tinggi dari kenyataan.
    let sisaBungaTotal = 0;
    data.accounts.forEach(a => { if (TYPE_LOAN[a.type]) sisaBungaTotal += computeLoanRemaining(data, a, balances[a.id]).sisaBunga; });
    const noteEl = $('balance-note');
    if (noteEl) {
      noteEl.style.display = sisaBungaTotal > 0 ? 'block' : 'none';
      noteEl.textContent = sisaBungaTotal > 0 ? (state.balanceHidden ? 'Belum termasuk sisa bunga kontrak pinjaman' : 'Belum termasuk sisa bunga kontrak pinjaman ' + formatRp(sisaBungaTotal)) : '';
    }
  }


