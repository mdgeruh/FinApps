  // ============================================================
  // RENDER UTAMA (dipanggil ulang tiap ada perubahan data)
  // ============================================================
  // Versi app: samakan dengan nomor di nama file (keuangan_pribadi-v1_1_NNN.html) tiap ada revisi.
  const APP_NAME = 'Keuangan Pribadi';
  const APP_VERSION = 'v1.1.232';
  const APP_BUILD = '29 Des 2026';
  // Versi tampil di kartu paling atas tab Profil (renderProfilTab). #app-footer sengaja kosong: hanya jangkar untuk status sinkron.

  function render() {
    const data = loadData();
    const balances = computeAllBalances(data); // 1x pass, dibagikan ke render di bawah
    populateAccountSelects(data);
    populateTitipanSelects(data);
    updateQuickPayButtons(data);
    if (typeof profilPageName !== 'undefined' && profilPageName === 'utang') renderUtangPage();
    renderBalanceHeader(data, balances);

    // Data berubah -> semua tab jadi tidak up-to-date, tapi cuma tab yang lagi aktif yang
    // benar-benar digambar sekarang. Tab lain baru digambar pas dibuka lewat setTab().
    TAB_NAMES.forEach(t => dirtyTabs.add(t));
    renderTabContent(currentTabName(), data, balances);

    // Detail akun yang lagi terbuka (saldo, sisa hutang, riwayat) ikut disegarkan, supaya hapus/edit
    // transaksi dari riwayat akun langsung terlihat tanpa harus tutup-buka lagi.
    const accDetailEl = $('acc-detail');
    if (detailAccountId && accDetailEl && accDetailEl.classList.contains('open')) openAccountDetail(detailAccountId);
    if (typeof kelola !== 'undefined' && kelola.open) renderKelolaPage();

    // Sama untuk detail titipan (saldo, status, riwayat, tombol Lunasi) — dulu tidak ikut
    // disegarkan sehingga hapus/edit transaksi dari riwayat titipan terlihat stale.
    const titipanDetailEl = $('titipan-detail');
    if (state.detailTitipanId && titipanDetailEl && titipanDetailEl.classList.contains('open')) openTitipanDetail(state.detailTitipanId);
  }

  // Bagian daftar transaksi di tab Transaksi: filter, urutkan, cari, lalu render.
  // Dipisah dari render() supaya bisa dipanggil sendiri (lihat refreshTxnList)
  // tanpa perlu menghitung ulang akun/grafik/laporan yang tidak berubah.
  function renderTxnListSection(data) {
    updateTxnHead();
    const accById = {};
    data.accounts.forEach(a => accById[a.id] = a);

    let txns = data.txns.slice();
    if (state.activeFilter !== 'all') {
      txns = txns.filter(t => t.accountId === state.activeFilter || t.toAccountId === state.activeFilter);
    }
    if (state.activeTagFilter !== 'all') {
      txns = txns.filter(t => txnTags(t).some(x => tagKey(x) === state.activeTagFilter));
    }
    if (state.txnSearchQuery) {
      txns = txns.filter(t => {
        const accName1 = accById[t.accountId] ? accById[t.accountId].name.toLowerCase() : '';
        const accName2 = t.toAccountId && accById[t.toAccountId] ? accById[t.toAccountId].name.toLowerCase() : '';
        const desc = (t.desc || '').toLowerCase();
        const cat = (t.category || '').toLowerCase();
        return desc.includes(state.txnSearchQuery) || cat.includes(state.txnSearchQuery) || accName1.includes(state.txnSearchQuery) || accName2.includes(state.txnSearchQuery) || tagsText(txnTags(t)).toLowerCase().includes(state.txnSearchQuery);
      });
    }

    // Filter bulan (diabaikan saat mencari, supaya pencarian menyisir semua bulan).
    const monthKeys = txnMonthKeys(data);
    const monthSel = resolveTxnMonth(monthKeys);
    const monthActive = !state.txnSearchQuery && monthSel !== 'all';
    if (monthActive) txns = txns.filter(t => monthKeyFromDate(t.date || '') === monthSel);
    const periodLabel = state.txnSearchQuery ? 'Pencarian di semua bulan' : (monthSel === 'all' ? 'Semua waktu' : txnMonthLabel(monthSel));

    // Ringkasan dihitung sebelum filter jenis, supaya ketiga angka tetap terisi saat salah satu jenis dipilih.
    const summaryBase = txns;
    if (state.activeTypeFilter !== 'all') txns = txns.filter(t => t.type === state.activeTypeFilter);

    const isFiltered = state.activeFilter !== 'all' || state.activeTypeFilter !== 'all' || state.activeTagFilter !== 'all' || !!state.txnSearchQuery;

    const summaryEl = $('txn-summary');
    if (summaryEl) {
      if (summaryBase.length === 0) {
        summaryEl.innerHTML = '';
      } else {
        const r = txnSummaryTotals(summaryBase);
        const col = (type, label, val) => `<div class="ts-col ${type}${state.activeTypeFilter === type ? ' active' : ''}"><span class="ts-label">${label}</span><strong class="ts-val">${formatRp(val)}</strong></div>`;
        const lain = [r.lainOut ? 'keluar ' + formatRp(r.lainOut) : '', r.lainIn ? 'masuk ' + formatRp(r.lainIn) : ''].filter(Boolean).join(', ');
        summaryEl.innerHTML = `<div class="ts-cols">${col('masuk', 'Pemasukan', r.masuk)}${col('keluar', 'Pengeluaran', r.keluar)}${col('transfer', 'Transfer', r.transfer)}</div>
          <div class="ts-net"><span>Selisih masuk − keluar</span><strong class="${r.selisih < 0 ? 'neg' : 'pos'}">${r.selisih < 0 ? '−' : '+'}${formatRp(Math.abs(r.selisih))}</strong></div>
          <div class="ts-note">${escapeHtml(periodLabel)} · ${txns.length} transaksi${lain ? '. Tidak dihitung (bayar utang, pencairan, penyesuaian saldo): ' + lain : ''}</div>`;
      }
    }

    const listEl = $('list-section');
    listEl.innerHTML = '';

    if (txns.length === 0) {
      if (monthActive && !isFiltered) {
        listEl.innerHTML = '<div class="empty">Belum ada transaksi di ' + escapeHtml(periodLabel) + '.<br><button type="button" class="empty-reset-link" data-act="setTxnMonth" data-a0="all">Lihat semua waktu</button></div>';
      } else if (isFiltered) {
        listEl.innerHTML = '<div class="empty">Tidak ada transaksi yang cocok' + (monthActive ? ' di ' + escapeHtml(periodLabel) : '') + '.<br><button type="button" class="empty-reset-link" data-act="resetFilters">Hapus semua filter</button></div>';
      } else {
        listEl.innerHTML = '<div class="empty">Belum ada transaksi di sini. Tambahkan yang pertama di atas.</div>';
      }
      return;
    }

    function buildRow(t, showDate) {
      const row = document.createElement('div');
      row.className = 'txn-row clickable';
      row.onclick = (e) => { if (e.target.closest && e.target.closest('.del-btn')) return; openTxnDetail(t.id); }; // tombol hapus ditangani delegasi (data-act)
      const accName = accById[t.accountId] ? accById[t.accountId].name : '?';
      let metaText, descText, sign, accCell = accName;
      if (t.type === 'transfer') {
        const toName = accById[t.toAccountId] ? accById[t.toAccountId].name : '?';
        descText = (t.desc && t.desc !== 'Transfer') ? t.desc : 'Transfer';
        metaText = accName + ' → ' + toName;
        accCell = accName + ' → ' + toName;
        sign = '⇄';
      } else {
        descText = t.desc;
        metaText = accName;
        sign = t.type === 'masuk' ? '+' : '−';
      }
      if (t.category) metaText += ' · ' + t.category;
      if (txnTags(t).length) metaText += ' · ' + tagsText(txnTags(t));
      if (t.splitId) metaText += ' · Pecahan';
      if (txnHasPhoto(t)) metaText += ' · Foto';
      if (t.planId) metaText += ' · Cicilan'; else if (t.method === 'nanti') metaText += ' · Bayar nanti';
      if (showDate) metaText += ' · ' + formatDayLabel(t.date);
      // Sel tambahan untuk tampilan tabel desktop (disembunyikan CSS di layar <1280 px).
      const extra = [txnTags(t).length ? tagsText(txnTags(t)) : '', t.planId ? 'Cicilan' : (t.method === 'nanti' ? 'Bayar nanti' : '')].filter(Boolean).join(' · ');
      const dateCell = t.date ? new Date(t.date + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
      row.innerHTML = `
        <span class="txn-ico ${t.type}" aria-hidden="true">${txnIcon(txnIconKey(t))}</span>
        <span class="tc tc-date">${escapeHtml(dateCell)}</span>
        <div class="txn-left">
          <span class="dot ${t.type}"></span>
          <div class="txn-text">
            <div class="txn-desc" title="${escapeHtml(descText)}">${escapeHtml(descText)}</div>
            <div class="txn-meta">${escapeHtml(metaText)}</div>
            <div class="txn-extra x-both">${escapeHtml(accCell + (extra ? ' · ' + extra : ''))}</div>
            <div class="txn-extra x-only">${escapeHtml(extra)}</div>
          </div>
        </div>
        <span class="tc tc-cat" title="${escapeHtml(t.type === 'transfer' ? 'Transfer' : (t.category || '—'))}">${escapeHtml(t.type === 'transfer' ? 'Transfer' : (t.category || '—'))}</span>
        <span class="tc tc-acc" title="${escapeHtml(accCell)}">${escapeHtml(accCell)}</span>
        <div class="txn-right">
          <span class="txn-amount ${t.type}">${sign} ${formatRp(t.amount)}</span>
          <button class="del-btn" data-act="deleteTxn" data-a0="${escapeHtml(String(t.id))}" data-stop aria-label="Hapus">×</button>
        </div>
      `;
      return row;
    }

    // Virtualisasi ringan: jangan gambar SEMUA baris yang lolos filter ke DOM sekaligus kalau
    // jumlahnya jauh di atas txnRenderLimit -- limit direset ke TXN_PAGE_SIZE tiap ganti
    // filter/urutan/cari/bulan (lihat refreshTxnList), dan bisa ditambah lewat tombol "Muat lebih banyak".
    const limit = state.txnRenderLimit || TXN_PAGE_SIZE;
    const totalCount = txns.length;

    if (state.sortMode === 'amount-desc' || state.sortMode === 'amount-asc') {
      txns.sort((a, b) => state.sortMode === 'amount-desc' ? b.amount - a.amount : a.amount - b.amount);
      txns.slice(0, limit).forEach(t => listEl.appendChild(buildRow(t, true)));
      appendLoadMoreIfNeeded(listEl, totalCount - limit, data);
    } else if (state.sortMode === 'alpha-asc' || state.sortMode === 'alpha-desc') {
      const label = (t) => t.type === 'transfer' ? ((t.desc && t.desc !== 'Transfer') ? t.desc : 'Transfer') : (t.desc || '');
      txns.sort((a, b) => label(a).localeCompare(label(b), 'id', { sensitivity: 'base' }) * (state.sortMode === 'alpha-asc' ? 1 : -1));
      txns.slice(0, limit).forEach(t => listEl.appendChild(buildRow(t, true)));
      appendLoadMoreIfNeeded(listEl, totalCount - limit, data);
    } else {
      const byDate = {};
      txns.forEach(t => { (byDate[t.date] = byDate[t.date] || []).push(t); });
      const dates = Object.keys(byDate).sort((a, b) => state.sortMode === 'date-asc' ? a.localeCompare(b) : b.localeCompare(a));

      // Potong di batas HARI (bukan di tengah hari) supaya kelompok tanggal tetap utuh.
      // Dihitung dari dayTxnsAll.length (bukan cuma yang tampil) supaya hari yang sedang
      // dilipat tidak bikin batas jadi maju terlalu jauh.
      let shown = 0, cutoff = dates.length;
      for (let i = 0; i < dates.length; i++) {
        shown += byDate[dates[i]].length;
        if (shown >= limit) { cutoff = i + 1; break; }
      }
      const visibleDates = dates.slice(0, cutoff);

      visibleDates.forEach(date => {
        const dayTxnsAll = byDate[date];
        const dayIn = dayTxnsAll.filter(t => t.type === 'masuk').reduce((s, t) => s + t.amount, 0);
        const dayOut = dayTxnsAll.filter(t => t.type === 'keluar').reduce((s, t) => s + t.amount, 0);
        const isCollapsed = !!state.collapsedDays[date];

        const card = document.createElement('section');
        card.className = 'day-card';
        const heading = document.createElement('div');
        heading.className = 'day-heading clickable-heading';
        heading.onclick = () => {
          state.collapsedDays[date] = !state.collapsedDays[date];
          renderTxnListSection(data);
        };

        const leftWrap = document.createElement('span');
        leftWrap.className = 'day-heading-left';
        leftWrap.insertAdjacentHTML('beforeend', '<span class="day-ico" aria-hidden="true">' + txnIcon('cal') + '</span>');
        const labelSpan = document.createElement('span');
        labelSpan.textContent = new Date(date + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
        leftWrap.appendChild(labelSpan);
        leftWrap.insertAdjacentHTML('beforeend', `<span class="day-count">${dayTxnsAll.length} transaksi</span>`);
        heading.appendChild(leftWrap);

        const rightWrap = document.createElement('span');
        rightWrap.className = 'day-right';
        if (dayIn > 0 || dayOut > 0) {
          const net = Math.round((dayIn - dayOut) * 100) / 100;
          rightWrap.insertAdjacentHTML('beforeend', `<span class="day-sub"><span class="${net < 0 ? 'out' : 'in'}">${net < 0 ? '−' : '+'}${formatRp(Math.abs(net))}</span></span>`);
        }
        rightWrap.insertAdjacentHTML('beforeend', `<span class="day-chevron${isCollapsed ? ' collapsed' : ''}" aria-hidden="true">${txnIcon('up')}</span>`);
        heading.appendChild(rightWrap);
        heading.setAttribute('role', 'button');
        heading.setAttribute('tabindex', '0');
        heading.setAttribute('aria-expanded', String(!isCollapsed));
        heading.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); heading.onclick(); } };
        card.appendChild(heading);
        listEl.appendChild(card);

        if (!isCollapsed) {
          let dayTxns = dayTxnsAll.slice();
          dayTxns = state.sortMode === 'date-asc' ? dayTxns : dayTxns.reverse();
          dayTxns.forEach(t => card.appendChild(buildRow(t, false)));
        }
      });

      appendLoadMoreIfNeeded(listEl, dates.length - cutoff, data);
    }
  }

  // Tombol "Muat lebih banyak" di bawah daftar transaksi.
  function appendLoadMoreIfNeeded(listEl, hidden, data) {
    if (hidden <= 0) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'empty-reset-link txn-load-more';
    btn.style.cssText = 'display:block; width:100%; margin-top:10px; padding:10px; text-align:center;';
    btn.textContent = 'Muat lebih banyak';
    btn.onclick = () => { state.txnRenderLimit = (state.txnRenderLimit || TXN_PAGE_SIZE) + TXN_PAGE_SIZE; renderTxnListSection(data); };
    listEl.appendChild(btn);
  }


  let downloadsCap = null;
  (async () => {
    try { downloadsCap = await claude.use('downloads'); } catch (e) { downloadsCap = null; }
  })();


