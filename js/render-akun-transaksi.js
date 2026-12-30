  // ============================================================
  // RENDER: RINGKASAN AKUN & DAFTAR/FILTER TRANSAKSI
  // ============================================================
  // Pengingat jatuh tempo di Ringkasan: bisa toggle horizon (7/30/90/365 hari) + yang sudah lewat.
  let dueReminderPeriodDays = 7;
  function setDueReminderPeriod(days) {
    dueReminderPeriodDays = days;
    const data = loadData();
    renderDueReminders(data, computeAllBalances(data));
  }
  function renderDueReminders(data, balances) {
    const card = $('due-reminder-card');
    if (!card) return;
    const allSoon = computeUpcomingDues(data, balances, 365);
    const items = computeUpcomingDues(data, balances, dueReminderPeriodDays);
    if (!allSoon.length && !items.length) { card.style.display = 'none'; card.innerHTML = ''; return; }
    card.style.display = 'block';
    const periodBtns = [7, 30, 90, 365].map(d => {
      const lbl = d === 7 ? '7H' : (d === 30 ? '30H' : (d === 90 ? '90H' : '1Th'));
      return `<button type="button" class="type-btn${d === dueReminderPeriodDays ? ' active' : ''}" style="padding:6px 0; font-size:11px;" data-act="setDueReminderPeriod" data-n0="${d}">${lbl}</button>`;
    }).join('');
    const dueTotal = items.reduce((s, it) => s + it.amount, 0);
    const header = `<div class="section-title-row" style="margin-bottom:6px;"><div class="section-title">Jatuh tempo</div>${items.length ? `<span class="txn-amount keluar" style="font-size:14px;">${formatRp(dueTotal)}</span>` : ''}</div>
      <div class="type-toggle" style="display:grid; grid-template-columns:repeat(4, 1fr); gap:6px; margin-bottom:10px;">${periodBtns}</div>`;
    if (!items.length) {
      card.innerHTML = header + '<div class="empty" style="padding:14px;">Tidak ada tagihan jatuh tempo dalam ' + (dueReminderPeriodDays === 365 ? '1 tahun' : dueReminderPeriodDays + ' hari') + ' ke depan.</div>';
      return;
    }
    card.innerHTML = header + items.map(it => {
      const late = it.days < 0 && !it.minMet;
      const when = late ? 'Lewat ' + (-it.days) + ' hari' : (it.days === 0 ? 'Hari ini' : (it.days === 1 ? 'Besok' : it.days + ' hari lagi'));
      const color = late ? 'var(--red-ink)' : (it.days <= 3 && !it.minMet ? 'var(--amber-ink)' : 'var(--ink-soft)');
      return `
        <div class="txn-row clickable" data-act="openAccountDetail" data-a0="${escapeHtml(it.id)}">
          <div class="txn-left">
            <span class="dot keluar"></span>
            <div class="txn-text">
              <div class="txn-desc">${escapeHtml(it.name)} · ${escapeHtml(it.label)}</div>
              <div class="txn-meta" style="color:${color}; font-weight:600;">${when} · ${escapeHtml(fmtTgl(it.due))}</div>
            </div>
          </div>
          <div class="txn-right"><span class="txn-amount keluar">${formatRp(it.amount)}</span>${it.payKind ? `<button type="button" class="io-btn" style="padding:6px 12px; font-size:12px;" data-act="payDueFromRingkasan" data-a0="${escapeHtml(it.id)}" data-stop="1">Bayar</button>` : ''}</div>
        </div>`;
    }).join('') + (() => {
      const liquid = computeLiquidFunds(data, balances || computeAllBalances(data));
      const gap = liquid - dueTotal;
      const per = dueReminderPeriodDays === 365 ? '1 tahun' : dueReminderPeriodDays + ' hari';
      return `<div class="acc-sub" style="margin-top:10px; padding-top:10px; border-top:1px solid var(--line);">Uang tersedia (kas, bank, e-wallet) ${formatRp(liquid)} · jatuh tempo ${per} ${formatRp(dueTotal)}<br><strong style="color:${gap >= 0 ? 'var(--green-ink)' : 'var(--red-ink)'};">${gap >= 0 ? 'Cukup, sisa ' + formatRp(gap) : 'Kurang ' + formatRp(-gap)}</strong></div>`;
    })();
  }

  // ---------- Tab Tagihan: kalender bulanan gabungan (semua akun berutang) ----------
  function renderTagihanCalendar(data, balances) {
    const wrap = $('tagihan-calendar-list');
    if (!wrap) return;
    const months = computeBillCalendar(data, balances, 12);
    if (!months.length) { wrap.innerHTML = '<div class="empty" style="padding:14px;">Tidak ada tagihan yang perlu dibayar ke depan.</div>'; return; }
    wrap.innerHTML = months.map((mo, idx) => {
      const accCount = new Set(mo.items.map(it => it.accId)).size;
      return `
        <div class="txn-row clickable" data-act="openTagihanBulanDetail" data-n0="${idx}">
          <div class="txn-left"><div class="txn-text">
            <div class="txn-desc">${escapeHtml(fmtBulanTahun(mo.items[0].due))}</div>
            <div class="txn-meta">${accCount} akun · ${mo.items.length} item</div>
          </div></div>
          <div class="txn-right"><span class="txn-amount keluar">${formatRp(mo.total)}</span></div>
        </div>`;
    }).join('');
  }

  function openTagihanBulanDetail(idx) {
    const data = loadData();
    const balances = computeAllBalances(data);
    const months = computeBillCalendar(data, balances, 12);
    const mo = months[idx];
    if (!mo) return;
    $('tagihan-bulan-detail-title').textContent = fmtBulanTahun(mo.items[0].due);
    $('tagihan-bulan-detail-total').textContent = formatRp(mo.total);
    const accCount = new Set(mo.items.map(it => it.accId)).size;
    $('tagihan-bulan-detail-meta').textContent = accCount + ' akun · ' + mo.items.length + ' item';
    $('tagihan-bulan-detail-items').innerHTML = mo.items.map(it => `
      <div class="txn-row clickable" data-act="openAccountFromTagihanBulan" data-a0="${escapeHtml(it.accId)}">
        <div class="txn-left"><div class="txn-text">
          <div class="txn-desc">${escapeHtml(it.accName)}</div>
          <div class="txn-meta">${escapeHtml(it.label)} · jatuh tempo ${escapeHtml(fmtTgl(it.due))}</div>
        </div></div>
        <div class="txn-right"><span class="txn-amount keluar">${formatRp(it.amount)}</span></div>
      </div>`).join('');
    $('tagihan-bulan-detail').classList.add('open');
  }

  function closeTagihanBulanDetail() {
    $('tagihan-bulan-detail').classList.remove('open');
  }

  function renderAccountsSummary(data, balances) {
    if (!balances) balances = computeAllBalances(data);
    const spc = $('spark-period'); if (spc) spc.innerHTML = state.balanceHidden ? '' : sparkPeriodChipsHtml();
    const asetEl = $('akun-total-aset');
    const utangEl = $('akun-total-utang');
    if (!asetEl || !utangEl) return;
    const { aset: totalAset, utang: totalUtang } = computeAssetDebt(data, balances);
    const hid = !!state.balanceHidden, R = n => hid ? HIDDEN_RP : formatRp(n);
    asetEl.textContent = R(totalAset);
    utangEl.textContent = R(totalUtang);
    // Grafik kecil 30 hari di kartu ringkasan (aset, utang, kekayaan bersih, limit); disembunyikan bersama saldo
    const sp = hid ? null : computeSummarySparklines(data, todayStr(), sparkDays(), sparkPoints(sparkDays()));
    const setSpark = (id, series, o, color) => { const el = $(id); if (!el) return; el.style.setProperty('--accent-color', color); el.innerHTML = sp && series ? sparkHtml(series, false, o) : '';
      const d = sp && series && series.length > 1 ? series[series.length - 1] - series[0] : 0;
      if (el.parentElement && el.parentElement.setAttribute) el.parentElement.setAttribute('data-trend', d > 0 ? 'naik' : (d < 0 ? 'turun' : '')); };
    setSpark('akun-total-aset-spark', sp && sp.aset, { name: 'Total aset' }, 'var(--green)');
    setSpark('akun-total-utang-spark', sp && sp.utang, { name: 'Total utang' }, 'var(--red)');
    setSpark('akun-net-worth-spark', sp && sp.net, { name: 'Kekayaan bersih' }, 'var(--teal)');
    
    // A5: kekayaan bersih (aset − utang, definisi utang sama dengan A1) dan pemakaian limit kartu
    const nwEl = $('akun-net-worth');
    if (nwEl) { nwEl.textContent = R(totalAset - totalUtang); nwEl.classList.toggle('neg', totalAset - totalUtang < 0); }
    const lu = computeLimitUsage(data, balances);
    const luCard = $('akun-limit-card'), luEl = $('akun-limit-usage'), luSub = $('akun-limit-sub');
    if (luCard) luCard.style.display = lu ? '' : 'none';
    if (lu && luEl && luSub) {
      const tone = lu.pct >= 90 ? 'var(--red-ink)' : (lu.pct >= 70 ? 'var(--amber-ink)' : '');
      luEl.textContent = (lu.pct >= 90 ? '▲ ' : '') + lu.pct + '%';
      luEl.style.color = tone;
      const luBar = $('akun-limit-spark');   // batang pemakaian limit
      if (luBar) luBar.innerHTML = hid ? '' : '<div class="acc-bar"><div class="acc-bar-fill" style="width:' + Math.min(100, lu.pct) + '%; background:var(--amber);"></div></div>';
      luSub.textContent = hid ? HIDDEN_RP : formatRp(lu.used) + ' dari ' + formatRp(lu.limit);
    }
  }

  // Tab Akun: dikelompokkan per tipe (bisa dilipat), tiap akun berupa kartu. Tipe sederhana (kas, bank, e-wallet)
  // dua kolom; tipe dengan info banyak (kartu kredit, PayLater, pinjaman, titipan) satu kolom. Urut dari nilai terbesar.
  const ACC_GROUP_KEY = 'kp_acc_collapsed';
  let accCollapsed = {};
  try { accCollapsed = JSON.parse(localStorage.getItem(ACC_GROUP_KEY) || '{}') || {}; } catch (e) { accCollapsed = {}; }
  // A8: tata letak manual (sematan + urutan) per perangkat
  const ACC_LAYOUT_KEY = 'kp_acc_layout';
  function loadAccLayout(data) {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(ACC_LAYOUT_KEY) || 'null'); } catch (e) { raw = null; }
    return cleanAccountLayout(raw, data || loadData());
  }
  function saveAccLayout(layout) { try { settingSet(ACC_LAYOUT_KEY, JSON.stringify(layout)); } catch (e) { /* preferensi tampilan, tidak kritis */ } }
  function toggleAccOrderMode() {
    state.accOrderMode = !state.accOrderMode;
    if (state.accOrderMode) resetAccFilters(); else refreshAccounts();   // saat mengatur urutan, filter dimatikan supaya semua akun tampil
    const btn = $('acc-order-toggle'); if (btn) btn.textContent = state.accOrderMode ? 'Selesai' : 'Atur urutan';
  }
  function moveAccount(id, dir) {
    const data = loadData(); const acc = data.accounts.find(a => a.id === id); if (!acc) return;
    const ids = Array.from(document.querySelectorAll('.acc-group[data-type="' + acc.type + '"] [data-acc-id]')).map(el => el.getAttribute('data-acc-id'));
    saveAccLayout(moveAccountInGroup(loadAccLayout(data), acc.type, ids, id, dir));
    refreshAccounts();
    const again = document.querySelector('.acc-tile[data-acc-id="' + id.replace(/"/g, '') + '"] [data-act="moveAccount"][data-n1="' + dir + '"]');
    if (again && !again.disabled) again.focus();
  }
  function toggleAccPin(id) {
    const data = loadData();
    saveAccLayout(toggleAccountPin(loadAccLayout(data), id));
    refreshAccounts();
  }
  const ACC_WIDE_TYPES = { kartu_kredit: true, paylater: true, pinjaman: true, pinjaman_online: true, titipan: true };

  function toggleAccGroup(type) {
    if (type === '_arsip') accCollapsed[type] = (accCollapsed[type] === false);   // bagian arsip terlipat bawaan: false = dibuka
    else accCollapsed[type] = !accCollapsed[type];
    try { settingSet(ACC_GROUP_KEY, JSON.stringify(accCollapsed)); } catch (e) {}
    const g = document.querySelector('.acc-group[data-type="' + type + '"]');
    if (g) {
      const isCol = type === '_arsip' ? accCollapsed[type] !== false : !!accCollapsed[type];
      g.classList.toggle('collapsed', isCol);
      const head = g.querySelector('.acc-group-head');
      if (head) head.setAttribute('aria-expanded', isCol ? 'false' : 'true');
    }
  }

  // Periode grafik kecil (v1.1.163): 7 / 30 / 90 hari, tersimpan di perangkat ini.
  const SPARK_PERIODS = [7, 30, 90];
  const SPARK_PERIOD_KEY = 'keuangan-periode-grafik-mini-v1';
  function sparkDays() {
    let v = 30;
    try { v = Number(localStorage.getItem(SPARK_PERIOD_KEY)); } catch (e) { /* abaikan */ }
    return SPARK_PERIODS.indexOf(v) >= 0 ? v : 30;
  }
  function sparkPoints(days) { return Math.min(16, days + 1); }
  function setSparkPeriod(d) {
    if (SPARK_PERIODS.indexOf(d) < 0) return;
    try { settingSet(SPARK_PERIOD_KEY, String(d)); } catch (e) { /* abaikan */ }
    render();
  }
  function sparkPeriodChipsHtml() {
    const cur = sparkDays();
    return '<span class="acc-sub" style="align-self:center;">Grafik mini:</span>' + SPARK_PERIODS.map(d => `<button type="button" class="chip${cur === d ? ' active' : ''}" aria-pressed="${cur === d}" data-act="setSparkPeriod" data-n0="${d}">${d} hari</button>`).join('');
  }

  // Grafik kecil di kartu akun (periode: sparkDays()). series = saldo; akun utang digambar sebagai jumlah utang (turun = membaik).
  // Garis datar (tidak ada perubahan) tidak digambar. Return '' atau markup SVG.
  function sparkHtml(series, isDebt, opts) {
    opts = opts || {};
    if (!Array.isArray(series) || series.length < 2) return '';
    const v = series.map(x => isDebt ? Math.max(0, -x) : x);
    const min = Math.min.apply(null, v), max = Math.max.apply(null, v);
    if (!(max - min > 0.005)) return '';
    const H = 28, n = v.length;
    const pts = v.map((x, i) => (i / (n - 1) * 100).toFixed(2) + ',' + (2 + (1 - (x - min) / (max - min)) * (H - 4)).toFixed(2));
    const diff = v[n - 1] - v[0];
    const amt = opts.pct ? (Math.round(Math.abs(diff) * 10) / 10) + ' poin persen' : formatRp(Math.abs(diff));
    const label = (opts.name || (isDebt ? 'Utang' : 'Saldo')) + ' ' + (diff > 0 ? 'naik ' : 'turun ') + amt + ' dalam ' + sparkDays() + ' hari terakhir';
    return `<svg class="acc-spark" viewBox="0 0 100 ${H}" preserveAspectRatio="none" role="img" aria-label="${escapeHtml(label)}"><title>${escapeHtml(label)}</title><polygon class="acc-spark-area" points="0,${H} ${pts.join(' ')} 100,${H}"/><polyline class="acc-spark-line" points="${pts.join(' ')}"/></svg>`;
  }

  function renderAccounts(data, balances) {
    if (!balances) balances = computeAllBalances(data);
    const container = $('accounts-scroll');
    if (!container) return;
    if (data.accounts.length === 0) {
      container.innerHTML = '<div class="empty">Belum ada akun. Tambahkan yang pertama dengan tombol + di bawah.</div>';
      return;
    }
    const txnStats = computeAccountTxnStats(data);
    const sparks = state.balanceHidden ? {} : computeAccountSparklines(data, todayStr(), sparkDays(), sparkPoints(sparkDays()));   // saldo disembunyikan = tanpa grafik

    // Hitung tampilan tiap akun
    const items = data.accounts.map(acc => {
      const bal = balances[acc.id];
      const colorVar = TYPE_COLOR_VAR[acc.type] || '--teal';
      const txnCount = txnStats[acc.id] ? txnStats[acc.id].count : 0;
      const di = accountDisplayInfo(data, acc, bal);
      const { valueText, color, metaExtra, sortVal, groupVal, canPay, payLabel, payAct } = di;
      const hidB = !!state.balanceHidden, mk = t => hidB ? maskRpText(t) : t;
      const lines = di.lines.map(l => ({ text: mk(l.text), tone: l.tone }));
      if (!di.isDebt) { if (lines.length) lines[0] = { text: lines[0].text + ' · ' + txnCount + ' transaksi', tone: '' }; else lines.push({ text: txnCount + ' transaksi', tone: '' }); }
      const barHtml = di.bar ? `<div class="acc-bar"><div class="acc-bar-fill" style="width:${di.bar.pct}%; background:var(${di.bar.color});"></div></div>` : '';
      const sparkSvg = sparkHtml(sparks[acc.id], di.isDebt);
      return { acc, colorVar, sparkSvg, valueText: mk(valueText), color, metaExtra: mk(metaExtra), lines, barHtml, txnCount, sortVal, groupVal, canPay, payLabel, payAct, isDebt: di.isDebt };
    });

    // A7: pencarian + chip filter
    const fq = state.accQuery, ff = state.accFilter, filtering = !!fq || ff !== 'all';
    renderAccountFilterBar(data, items, filtering);
    const visible = items.filter(it => accountFilterMatch(it.acc, it.groupVal, it.isDebt, ff, fq));
    if (filtering && visible.length === 0) {
      container.innerHTML = '<div class="empty">' + (ff === 'arsip' && !fq ? 'Belum ada akun yang diarsipkan.' : 'Tidak ada akun yang cocok dengan pencarian atau filter ini.') + '<br><button type="button" class="empty-reset-link" data-act="resetAccFilters">Reset filter</button></div>';
      return;
    }

    const makeCard = (it, colorVar) => {
      const toneCss = { late: 'color:var(--red-ink); font-weight:600;', warn: 'color:var(--amber-ink);' };
      const metaHtml = it.lines.map(l => `<div class="acc-tile-meta"${toneCss[l.tone] ? ' style="' + toneCss[l.tone] + '"' : ''}>${escapeHtml(l.text)}</div>`).join('');
      return `
        <div class="acc-card acc-tile" style="--accent-color: var(${colorVar});" role="button" tabindex="0" data-act="openAccountDetail" data-a0="${escapeHtml(it.acc.id)}" data-keydown-act="openAccountDetail" data-keydown-a0="${escapeHtml(it.acc.id)}" data-keydown-keys="Enter| " data-acc-id="${escapeHtml(it.acc.id)}">
          <span class="acc-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${DESK_TYPE_ICONS[it.acc.type] || DESK_TYPE_ICONS.kas}</svg></span>
          <div class="acc-name">${escapeHtml(it.acc.name)}${it.pinned ? ' <span class="acc-pin-tag">Disematkan</span>' : ''}</div>
          <div class="acc-tile-value" style="color:${it.color}">${it.valueText}</div>
          ${metaHtml}
          ${it.sparkSvg || ''}
          ${it.barHtml}
          ${it.orderHtml || ''}
          ${it.canPay && !it.orderHtml ? `<button type="button" class="io-btn" style="width:100%; margin-top:10px; padding:8px 10px; font-size:13px;" data-act="${it.payAct}" data-a0="${escapeHtml(it.acc.id)}"${it.payAct === 'payCardFromDetail' ? ' data-a1="tagihan"' : ''} data-stop="1" data-keydown-stop="1">${it.payLabel}</button>` : ''}
        </div>`;
    };

    // Kelompokkan per tipe (urutan mengikuti TYPE_LABELS), tipe kosong dilewati. Akun arsip (A4) dipisah ke bagian sendiri di bawah.
    const accLayout = loadAccLayout(data), pinSet = new Set(accLayout.pins);
    const archItems = visible.filter(it => it.acc.archived);
    const html = Object.keys(TYPE_LABELS).map(type => {
      const group = visible.filter(it => it.acc.type === type && !it.acc.archived);
      if (!group.length) return '';
      const sorted = sortAccountGroup(group, accLayout);
      group.length = 0; sorted.forEach(x => group.push(x));
      group.forEach((it, gi) => {
        it.pinned = pinSet.has(it.acc.id);
        if (state.accOrderMode && !filtering) {
          const samePrev = gi > 0 && pinSet.has(group[gi - 1].acc.id) === it.pinned, sameNext = gi < group.length - 1 && pinSet.has(group[gi + 1].acc.id) === it.pinned;
          it.orderHtml = `<div class="acc-order-row" data-stop="1" data-keydown-stop="1">
            <button type="button" class="io-btn" data-act="moveAccount" data-a0="${escapeHtml(it.acc.id)}" data-n1="-1" data-stop="1" ${samePrev ? '' : 'disabled'} aria-label="Naikkan ${escapeHtml(it.acc.name)}">▲</button>
            <button type="button" class="io-btn" data-act="moveAccount" data-a0="${escapeHtml(it.acc.id)}" data-n1="1" data-stop="1" ${sameNext ? '' : 'disabled'} aria-label="Turunkan ${escapeHtml(it.acc.name)}">▼</button>
            <button type="button" class="io-btn" data-act="toggleAccPin" data-a0="${escapeHtml(it.acc.id)}" data-stop="1" aria-pressed="${it.pinned}">${it.pinned ? 'Lepas' : 'Sematkan'}</button></div>`;
        }
      });
      const colorVar = TYPE_COLOR_VAR[type] || '--teal';
      const isDebtType = !!TYPE_DEBT[type];
      const total = group.reduce((sum, it) => sum + it.groupVal, 0);
      let totalText;
      const hidG = !!state.balanceHidden;
      if (isDebtType) totalText = total > 0 ? 'Utang ' + formatRp(total) : 'Lunas';
      else if (type === 'titipan') totalText = total > 0 ? 'Piutang ' + formatRp(total) : (total < 0 ? 'Utang ' + formatRp(-total) : 'Lunas');
      else totalText = formatRp(total);
      if (hidG) totalText = maskRpText(totalText);
      const totalColor = (isDebtType && total > 0) || (type === 'titipan' && total < 0) || (!isDebtType && type !== 'titipan' && total < 0) ? 'var(--red-ink)' : 'var(--ink)';
      const collapsed = !filtering && !!accCollapsed[type];   // saat memfilter, semua kelompok dibuka
      const wide = !!ACC_WIDE_TYPES[type];
      const cards = group.map(it => makeCard(it, colorVar)).join('');
      return `
        <div class="acc-group${collapsed ? ' collapsed' : ''}" data-type="${type}">
          <button class="acc-group-head" data-act="toggleAccGroup" data-a0="${escapeHtml(type)}" aria-expanded="${collapsed ? 'false' : 'true'}">
            <span class="dot" style="background: var(${colorVar})"></span>
            <span class="acc-group-title">${TYPE_LABELS[type]}</span>
            <span class="acc-group-count">${group.length}</span>
            <span class="acc-group-total" style="color:${totalColor}">${totalText}</span>
            <svg class="chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="acc-grid${wide ? ' one' : ''}">${cards}</div>
        </div>`;
    }).join('');
    // A4: bagian "Diarsipkan", terlipat bawaan (accCollapsed._arsip === false berarti sengaja dibuka).
    let archHtml = '';
    if (archItems.length) {
      archItems.sort((x, y) => x.acc.name.localeCompare(y.acc.name));
      const open = filtering || accCollapsed._arsip === false;
      archHtml = `
        <div class="acc-group${open ? '' : ' collapsed'}" data-type="_arsip">
          <button class="acc-group-head" data-act="toggleAccGroup" data-a0="_arsip" aria-expanded="${open ? 'true' : 'false'}">
            <span class="dot" style="background: var(--ink-soft)"></span>
            <span class="acc-group-title">Diarsipkan</span>
            <span class="acc-group-count">${archItems.length}</span>
            <span class="acc-group-total" style="color:var(--ink-soft)">Riwayat tetap tersimpan</span>
            <svg class="chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="acc-grid">${archItems.map(it => makeCard({ ...it, lines: [{ text: TYPE_LABELS[it.acc.type] + ' · ' + it.txnCount + ' transaksi', tone: '' }], barHtml: '', canPay: false }, '--ink-soft')).join('')}</div>
        </div>`;
    }
    container.innerHTML = html + archHtml;
    try { markCurrentAccountTile(detailAccountId); } catch (e) { /* detail akun belum dimuat */ }
  }

  // A7: baris pencarian + chip filter di atas daftar akun. Tampil bila akun >= 5 atau sedang memfilter.
  function renderAccountFilterBar(data, items, filtering) {
    const bar = $('acc-filter-bar'), row = $('acc-chip-row');
    if (!bar || !row) return;
    bar.style.display = (!state.accOrderMode && (data.accounts.length >= 5 || filtering)) ? '' : 'none';
    const counts = accountFilterCounts(items);
    row.innerHTML = ACCOUNT_FILTERS.map(([f, label]) =>
      `<button type="button" class="chip${state.accFilter === f ? ' active' : ''}" aria-pressed="${state.accFilter === f}" data-act="setAccFilter" data-a0="${escapeHtml(f)}">${label}${f === 'all' ? '' : ' ' + counts[f]}</button>`).join('');
    const clr = $('acc-search-clear'); if (clr) clr.classList.toggle('show', !!state.accQuery);
  }

  function refreshAccounts() { renderAccounts(loadData()); }
  let accSearchTimer = null;
  function onAccSearchInput() {
    const raw = $('acc-search-input').value;
    clearTimeout(accSearchTimer);
    accSearchTimer = setTimeout(() => { state.accQuery = raw.trim().toLowerCase(); refreshAccounts(); }, 180);
    const clr = $('acc-search-clear'); if (clr) clr.classList.toggle('show', raw.length > 0);
  }
  function clearAccSearch() {
    const el = $('acc-search-input'); if (el) { el.value = ''; el.focus(); }
    clearTimeout(accSearchTimer);
    state.accQuery = '';
    refreshAccounts();
  }
  function setAccFilter(f) {
    if (!ACCOUNT_FILTERS.some(x => x[0] === f)) return;
    state.accFilter = f;
    refreshAccounts();
  }
  function resetAccFilters() {
    clearTimeout(accSearchTimer);
    state.accQuery = ''; state.accFilter = 'all';
    const el = $('acc-search-input'); if (el) el.value = '';
    refreshAccounts();
  }

  // Ikon garis untuk tab Transaksi (kartu hari, baris, chip).
  const TXN_ICONS = {
    check: '<path d="M5 12l5 5 9-10"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.600-7 8-7s8 3 8 7"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M8 14h.01M12 14h.01M16 14h.01"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    bank: '<path d="M4 10l8-6 8 6zM6 10v8M10 10v8M14 10v8M18 10v8M4 20h16"/>',
    card: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 11h18M7 15h4"/>',
    masuk: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    keluar: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
    transfer: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    tag: '<path d="M4 4h7l9 9-7 7-9-9zM8 8h.01"/>',
    wallet: '<path d="M4 7a2 2 0 012-2h12v4M4 7v10a2 2 0 002 2h14V9H6a2 2 0 01-2-2zM16 14h.01"/>'
  };
  function txnIcon(k) { return '<svg class="t-svg" viewBox="0 0 24 24">' + (TXN_ICONS[k] || TXN_ICONS.card) + '</svg>'; }
  function txnIconKey(t) {
    if (t.type === 'transfer') return 'transfer';
    if (/bunga|bank/i.test(t.category || '')) return 'bank';
    if (t.type === 'masuk') return 'masuk';
    return /tagihan|cicilan|admin/i.test(t.category || '') ? 'card' : 'wallet';
  }
  function chipIcon(chip, key) { if (chip.insertAdjacentHTML) chip.insertAdjacentHTML('afterbegin', txnIcon(key)); }
  function toggleTxnFilters() {
    const box = document.querySelector('.txn-filters');
    const hidden = box.classList.toggle('chips-hidden');
    $('txn-filter-toggle').setAttribute('aria-expanded', String(!hidden));
  }
  // Di HP, pemilih bulan dipindah ke header selama tab Transaksi terbuka.
  function placeTxnMonth() {
    const row = document.querySelector('.month-row'), head = document.querySelector('.eyebrow-row'), box = document.querySelector('.txn-filters'), date = $('today-date');
    if (!row || !head || !box || !date) return;
    const inHead = $('tab-transaksi').classList.contains('active') && window.matchMedia('(max-width: 1179px)').matches;
    if (inHead) head.insertBefore(row, date.parentNode); else box.insertBefore(row, box.firstChild);
    head.classList.toggle('has-month', inHead);
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    const mq = window.matchMedia('(max-width: 1179px)');
    if (mq.addEventListener) mq.addEventListener('change', placeTxnMonth);
  }

  function renderFilters(data) {
    const row = $('filter-row');
    row.innerHTML = '';
    const allChip = document.createElement('button');
    allChip.className = 'chip' + (state.activeFilter === 'all' ? ' active' : '');
    allChip.textContent = 'Semua akun';
    allChip.onclick = () => { state.activeFilter = 'all'; refreshTxnList(); };
    chipIcon(allChip, 'wallet');
    row.appendChild(allChip);
    data.accounts.forEach(acc => {
      if (acc.archived && state.activeFilter !== acc.id) return;   // A4: chip akun arsip hanya muncul bila sedang dipilih
      const chip = document.createElement('button');
      chip.className = 'chip' + (state.activeFilter === acc.id ? ' active' : '');
      chip.textContent = acc.name;
      chip.onclick = () => { state.activeFilter = acc.id; refreshTxnList(); };
      row.appendChild(chip);
    });
  }

  function renderTypeFilters() {
    const row = $('type-filter-row');
    row.innerHTML = '';
    const options = [['all', 'Semua jenis'], ['masuk', 'Pemasukan'], ['keluar', 'Pengeluaran'], ['transfer', 'Transfer']];
    options.forEach(([val, label]) => {
      const chip = document.createElement('button');
      chip.className = 'chip' + (state.activeTypeFilter === val ? ' active' : '');
      chip.textContent = label;
      chip.onclick = () => { state.activeTypeFilter = val; refreshTxnList(); };
      chipIcon(chip, val === 'all' ? 'list' : val);
      chip.classList.add('t-' + val);
      row.appendChild(chip);
    });
  }

  function onSortChange() {
    state.sortMode = $('sort-select').value;
    refreshTxnList();
  }

  // Tabel Transaksi desktop: klik judul kolom mengurutkan; klik lagi membalik arah.
  const TXN_SORT_PAIRS = { date: ['date-desc', 'date-asc'], alpha: ['alpha-asc', 'alpha-desc'], amount: ['amount-desc', 'amount-asc'] };
  function sortTxnBy(key) {
    const pair = TXN_SORT_PAIRS[key]; if (!pair) return;
    state.sortMode = state.sortMode === pair[0] ? pair[1] : pair[0];
    const sel = $('sort-select'); if (sel) sel.value = state.sortMode;
    refreshTxnList();
  }
  function updateTxnHead() {
    const head = $('txn-thead'); if (!head) return;
    head.querySelectorAll('[data-th]').forEach(b => {
      const pair = TXN_SORT_PAIRS[b.dataset.th], idx = pair.indexOf(state.sortMode);
      b.classList.toggle('active', idx >= 0);
      b.setAttribute('aria-sort', idx < 0 ? 'none' : (state.sortMode.endsWith('-asc') ? 'ascending' : 'descending'));
      const ar = b.querySelector('.th-arrow'); if (ar) ar.textContent = idx < 0 ? '' : (state.sortMode.endsWith('-asc') ? ' ▲' : ' ▼');
    });
  }

  let txnSearchDebounceTimer = null;
  function onTxnSearchInput() {
    const raw = $('txn-search-input').value;
    const clearBtn = $('txn-search-clear');
    if (clearBtn) clearBtn.classList.toggle('show', raw.length > 0);
    clearTimeout(txnSearchDebounceTimer);
    txnSearchDebounceTimer = setTimeout(() => {
      state.txnSearchQuery = raw.trim().toLowerCase();
      refreshTxnList();
    }, 220);
  }

  function clearTxnSearch() {
    const searchEl = $('txn-search-input');
    if (searchEl) searchEl.value = '';
    const clearBtn = $('txn-search-clear');
    if (clearBtn) clearBtn.classList.remove('show');
    clearTimeout(txnSearchDebounceTimer);
    state.txnSearchQuery = '';
    refreshTxnList();
  }

  function resetFilters() {
    state.activeFilter = 'all';
    state.activeTypeFilter = 'all';
    state.activeTagFilter = 'all';
    state.sortMode = 'date-desc';
    state.txnSearchQuery = '';
    state.txnMonth = 'cur';
    clearTimeout(txnSearchDebounceTimer);
    $('sort-select').value = 'date-desc';
    const searchEl = $('txn-search-input');
    if (searchEl) searchEl.value = '';
    const clearBtn = $('txn-search-clear');
    if (clearBtn) clearBtn.classList.remove('show');
    refreshTxnList();
  }

  // Refresh ringan khusus tab Transaksi: dipakai saat ganti filter/urutan/cari
  // saja (data tidak berubah), jadi tidak perlu render ulang seluruh tab lain
  // (akun, grafik, titipan, laporan) yang berat dan bikin lag terutama saat mengetik di kolom cari.
  function refreshTxnList() {
    const data = loadData();
    state.txnRenderLimit = TXN_PAGE_SIZE; // filter/urutan/cari/bulan berubah -> mulai lagi dari halaman pertama
    renderTxnMonthRow(data);
    renderFilters(data);
    renderTypeFilters();
    renderTagFilters(data);
    renderTxnListSection(data);
  }

  // ---------- Pemilih bulan di tab Transaksi ----------
  // Default: hanya bulan berjalan. Pilihan bulan = bulan yang punya transaksi + bulan ini, plus "Semua waktu".
  // Sedang mencari (kolom cari terisi) => pencarian menyisir SEMUA bulan supaya transaksi lama tetap ketemu.
  function txnMonthKeys(data) {
    const cur = todayStr().slice(0, 7);
    const set = new Set([cur]);
    data.txns.forEach(t => { const k = monthKeyFromDate(t.date || ''); if (/^\d{4}-\d{2}$/.test(k)) set.add(k); });
    return Array.from(set).sort().reverse();
  }
  function resolveTxnMonth(keys) {
    const cur = todayStr().slice(0, 7);
    if (state.txnMonth === 'all') return 'all';
    const k = state.txnMonth === 'cur' ? cur : state.txnMonth;
    return keys.indexOf(k) >= 0 ? k : cur;
  }
  function txnMonthLabel(key) {
    const [y, m] = key.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  }
  function renderTxnMonthRow(data) {
    const sel = $('txn-month-select');
    if (!sel) return;
    const cur = todayStr().slice(0, 7);
    const keys = txnMonthKeys(data);
    const val = resolveTxnMonth(keys);
    sel.innerHTML = keys.map(k => `<option value="${k}">${txnMonthLabel(k)}</option>`).join('') + '<option value="all">Semua waktu</option>';
    sel.value = val;
    const idx = keys.indexOf(val);
    const prev = $('txn-month-prev'), next = $('txn-month-next');
    if (prev) prev.disabled = idx < 0 || idx >= keys.length - 1; // makin ke bawah = makin lama
    if (next) next.disabled = idx <= 0;
  }
  function setTxnMonth(v) {
    state.txnMonth = v === todayStr().slice(0, 7) ? 'cur' : v;
    refreshTxnList();
  }
  function onTxnMonthChange() { setTxnMonth($('txn-month-select').value); }
  function shiftTxnMonth(step) { // step +1 = bulan lebih lama, -1 = lebih baru
    const keys = txnMonthKeys(loadData());
    const idx = keys.indexOf(resolveTxnMonth(keys));
    const ni = idx + step;
    if (idx < 0 || ni < 0 || ni >= keys.length) return;
    setTxnMonth(keys[ni]);
  }


