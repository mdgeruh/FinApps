  // ============================================================
  // AKUN: DETAIL AKUN (modal detail, jadwal angsuran, breakdown bulanan)
  // Lanjutan js/akun.js: dimuat sesudahnya, berbagi lingkup global yang sama.
  // ============================================================

  let detailAccountId = null;
  let accListScrollY = 0;   // posisi gulir daftar akun sebelum detail dibuka; dikembalikan saat Kembali

  // Detail akun adalah halaman di dalam tab Akun (v1.1.177), bukan lembar. Tiap kartu akun yang sedang dibuka diberi penanda.
  function markCurrentAccountTile(id) {
    document.querySelectorAll('#accounts-scroll [data-act="openAccountDetail"]').forEach(el => {
      const on = id !== null && id !== undefined && el.getAttribute('data-a0') === id;
      el.classList.toggle('is-current', on);
      if (on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    });
  }

  // Sembunyikan halaman tanpa menyentuh alamat/riwayat. Dipakai closeAccountDetail dan setTab (pindah ke tab lain).
  function hideAccountPage() {
    const page = $('acc-detail'), tab = $('tab-akun');
    if (page) page.classList.remove('open');
    if (tab) tab.classList.remove('detail-open');
    detailAccountId = null;
    markCurrentAccountTile(null);
  }

  function openAccountDetail(id) {
    const data = loadData();
    const acc = data.accounts.find(a => a.id === id);
    if (!acc) return;
    const wasOpen = detailAccountId !== null;
    const switching = wasOpen && detailAccountId !== id;
    let tabChanged = false;
    if (currentTabName() !== 'akun') { setTab('akun', true); tabChanged = true; }   // true: alamat ditulis sekali di bawah (#/akun/<id>), tanpa entri #/akun perantara
    if (!wasOpen) accListScrollY = tabChanged ? 0 : (window.scrollY || 0);
    detailAccountId = id;

    const bal = accountBalance(data, id);
    const isDebt = TYPE_DEBT[acc.type];
    const colorVar = TYPE_COLOR_VAR[acc.type] || '--teal';
    const di = accountDisplayInfo(data, acc, bal, { detail: true });
    const { valueText, color, pct, barColor } = di;
    let metaExtra = di.metaExtra;
    { const q = accountQuickActions(acc), qWrap = $('acc-detail-quick');
      if (qWrap) { qWrap.style.display = (q.catat || q.transfer) ? 'flex' : 'none'; $('acc-quick-catat').style.display = q.catat ? '' : 'none';
        { const lp = TYPE_LOAN[acc.type] && bal < 0, b = $('acc-quick-catat'); b.textContent = lp ? 'Catat pembayaran' : 'Catat transaksi'; b.setAttribute('data-a0', lp ? 'bayar' : 'catat'); } $('acc-quick-transfer').style.display = q.transfer ? '' : 'none'; } }
    { const st = computeAccountTxnStats(data)[id]; metaExtra += ' · ' + (st ? st.count : 0) + ' transaksi'; }
    if (acc.archived) metaExtra += ' · Diarsipkan';
    { const btn = $('acc-detail-archive'), hint = $('acc-detail-archive-hint');   // A4
      if (btn) {
        btn.textContent = acc.archived ? 'Pulihkan akun' : 'Arsipkan akun';
        btn.style.display = acc.type === 'titipan' ? 'none' : '';
        const why = (acc.archived || acc.type === 'titipan') ? '' : archiveBlockReason(data, acc, bal);
        if (hint) { hint.textContent = why; hint.style.display = why ? '' : 'none'; }
      } }

    // Jadwal angsuran (pinjaman bunga flat bertenor)
    const schedEl = $('acc-detail-schedule');
    if (schedEl) {
      const sch = TYPE_LOAN[acc.type] ? computeLoanSchedule(data, acc, bal) : null;
      if (sch) {
        metaExtra += ' · Angsuran ' + sch.paid + '/' + sch.tenor;
        const icon = { lunas: '✓', telat: '!', belum: '○' };
        const colr = { lunas: 'var(--green)', telat: 'var(--red)', belum: 'var(--ink-soft)' };
        const nextNo = sch.next ? sch.next.no : 0;
        const lf = computeLateFees(acc, sch), lfBy = {};
        if (lf) lf.items.forEach(x => { lfBy[x.no] = x; });
        const lfNote = lf && lf.total > 0 ? '<div class="acc-sub" style="color:var(--red-ink); margin-bottom:8px;">Perkiraan denda telat ' + formatRp(lf.total) + ' (' + lf.items.length + ' angsuran, ' + escapeHtml(lateFeeRuleText(lf)) + '). Ini hanya perkiraan; catat sebagai pengeluaran kalau memang ditagih.</div>' : '';
        const deferNote = sch.deferred > 0 ? '<div class="acc-sub" style="margin-bottom:8px;">Bayar bunga saja ' + sch.deferred + ' bulan: pokok tidak berkurang, jadwal angsuran pokok bergeser ' + sch.deferred + ' bulan.</div>' : '';
        const mm = computeLoanScheduleMismatch(data, acc, bal);
        const mmNote = mm ? '<div class="acc-sub" style="color:var(--amber-ink); margin-bottom:8px;">' + escapeHtml(loanMismatchText(mm)) + '</div>' : '';
        schedEl.style.display = 'block';
        schedEl.innerHTML = mmNote + deferNote + lfNote + '<details' + (sch.paid < sch.tenor ? ' open' : '') + '><summary class="section-title" style="cursor:pointer; margin-bottom:8px;">Jadwal angsuran (' + sch.paid + '/' + sch.tenor + ')</summary>' +
          (sch.deferredYm || []).map(ym => `
            <div class="txn-row">
              <div class="txn-left">
                <span style="color:var(--amber-ink); font-weight:700; width:16px; text-align:center;">~</span>
                <div class="txn-text">
                  <div class="txn-desc">${escapeHtml(fmtBulanTahun(ym + '-01'))} · bunga saja</div>
                  <div class="txn-meta">Bunga dibayar, pokok tidak berkurang (angsuran pokok digeser ke bulan berikutnya)</div>
                </div>
              </div>
            </div>`).join('') + sch.rows.map(r => `
            <div class="txn-row" style="${r.no === nextNo ? 'background:var(--teal-soft); border-radius:10px;' : ''}">
              <div class="txn-left">
                <span style="color:${colr[r.status]}; font-weight:700; width:16px; text-align:center;">${icon[r.status]}</span>
                <div class="txn-text">
                  <div class="txn-desc">Ke-${r.no} · ${escapeHtml(fmtTgl(r.due))}${r.status === 'telat' ? ' · lewat ' + (lfBy[r.no] ? lfBy[r.no].days + ' hari' : 'jatuh tempo') : ''}</div>
                  <div class="txn-meta">Pokok ${formatRp(r.pokok)} + ${loanMonthlyFees(acc) > 0 ? 'bunga & biaya' : 'bunga'} ${formatRp(r.bunga)} · sisa pokok ${formatRp(r.sisa)}${lfBy[r.no] && lfBy[r.no].fee > 0 ? ' · perkiraan denda ' + formatRp(lfBy[r.no].fee) : ''}</div>
                </div>
              </div>
              <div class="txn-right"><span class="txn-amount" style="color:${colr[r.status]};">${formatRp(r.total)}</span></div>
            </div>`).join('') + '</details>' + (sch.paid < sch.tenor ? '<div class="loan-sim" style="margin-top:14px;"><div class="section-title" style="margin-bottom:6px;">Simulasi bayar lebih</div>' +
          '<div class="acc-sub" style="margin-bottom:8px;">Kalau tiap bulan membayar lebih dari angsuran, kapan lunas dan berapa bunga yang hemat?</div>' +
          '<div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">' + [100000, 250000, 500000, 1000000].map(v => '<button type="button" class="chip" data-act="setLoanSimExtra" data-a0="' + v + '">+' + formatRp(v) + '</button>').join('') + '</div>' +
          '<input type="text" inputmode="numeric" id="loan-sim-extra" class="u-w100" placeholder="Tambahan per bulan (Rp)" aria-label="Tambahan bayar per bulan (Rp)" data-input-act="onLoanSimInput" autocomplete="off">' +
          '<div class="acc-sub" id="loan-sim-result" role="status" aria-live="polite" style="margin-top:8px;"></div></div>' : '');
      } else if (TYPE_LOAN[acc.type] && (acc.loanTenorMonths || 0) > 0) {
        schedEl.style.display = 'block';
        schedEl.innerHTML = '<div class="acc-sub">Isi tanggal pencairan di Edit akun untuk melihat jadwal angsuran & pengingat jatuh tempo.</div>';
      } else if (acc.type === 'kartu_kredit' && cardStatementInfo(data, acc, todayStr())) {
        const ci = cardStatementInfo(data, acc, todayStr());
        const usedNow = bal < 0 ? Math.abs(bal) : 0;
        const newCharges = Math.max(0, Math.round((usedNow - ci.remaining) * 100) / 100);
        const late = ci.remaining > 0 && ci.dueDate < todayStr();
        const rows = [
          ['Cetak terakhir · ' + fmtTgl(ci.statementDate), formatRp(ci.statement), 'var(--ink)'],
          ['Sudah dibayar sejak cetak', formatRp(ci.paid), 'var(--green)'],
          ['Sisa tagihan cetak · jatuh tempo ' + fmtTgl(ci.dueDate) + (late && ci.minRemaining > 0 ? ' (lewat)' : ''), formatRp(ci.remaining), ci.remaining > 0 && ci.minRemaining > 0 ? 'var(--red)' : (ci.remaining > 0 ? 'var(--ink)' : 'var(--green)')],
          ['Minimum yang masih harus dibayar', formatRp(ci.minRemaining), 'var(--ink)'],
          ['Belanja setelah cetak (masuk tagihan berikutnya)', formatRp(newCharges), 'var(--ink-soft)'],
          ['Cetak berikutnya', fmtTgl(ci.nextStatement), 'var(--ink-soft)']
        ];
        schedEl.style.display = 'block';
        schedEl.innerHTML = '<div class="section-title" style="margin-bottom:8px;">Tagihan kartu</div>' + rows.map(r => `
          <div class="txn-row">
            <div class="txn-left"><div class="txn-text"><div class="txn-desc">${escapeHtml(r[0])}</div></div></div>
            <div class="txn-right"><span class="txn-amount" style="color:${r[2]};">${r[1]}</span></div>
          </div>`).join('');
      } else if (acc.type === 'kartu_kredit' && acc.feeDay) {
        schedEl.style.display = 'block';
        schedEl.innerHTML = '<div class="acc-sub">Isi tanggal cetak tagihan di Edit akun supaya tagihan cetak dipisah dari belanja baru.</div>';
      } else {
        schedEl.style.display = 'none'; schedEl.innerHTML = '';
      }
    }

    $('acc-detail-name').textContent = acc.name;
    $('acc-detail-type').textContent = TYPE_LABELS[acc.type] + metaExtra;
    const amtEl = $('acc-detail-amount');
    amtEl.textContent = valueText;
    amtEl.style.color = color;

    const barWrap = $('acc-detail-bar-wrap');
    const barLabel = $('acc-detail-bar-label');
    const loanProg = TYPE_LOAN[acc.type] ? computeLoanProgress(acc, bal) : null;
    if (loanProg) {
      // Pinjaman: bar = persen pokok yang sudah terbayar (bukan pemakaian limit).
      barWrap.style.display = 'block';
      barWrap.style.marginBottom = '6px';
      const fill = $('acc-detail-bar-fill');
      fill.style.width = loanProg.pct + '%';
      fill.style.background = 'var(--green)';
      barLabel.style.display = 'block';
      barLabel.textContent = loanProg.pct + '% terbayar · ' + formatRp(loanProg.terbayar) + ' dari ' + formatRp(loanProg.pokokAwal) + (loanProg.sisa > 0 ? ' · sisa pokok ' + formatRp(loanProg.sisa) : ' · lunas');
    } else if (isDebt && (acc.limit || 0) > 0) {
      barWrap.style.display = 'block';
      barWrap.style.marginBottom = '16px';
      barLabel.style.display = 'none';
      const fill = $('acc-detail-bar-fill');
      fill.style.width = pct + '%';
      fill.style.background = `var(${barColor})`;
    } else {
      barWrap.style.display = 'none';
      barLabel.style.display = 'none';
    }

    renderAssetPanel(data, acc, bal);
    renderReconcilePanel(data, acc);

    // Tombol bayar tagihan kartu kredit
    const payEl = $('acc-detail-pay');
    if (payEl) {
      const opts = acc.type === 'kartu_kredit' ? cardPayOptions(data, acc, bal) : null;
      if (opts) {
        const q = (k) => `data-act="payCardFromDetail" data-a0="${escapeHtml(acc.id)}" data-a1="${escapeHtml(k)}"`;
        let html = '<div class="section-title" style="margin-bottom:8px;">Bayar tagihan</div>';
        if (opts.note) html += `<div class="acc-sub u-mb8">${escapeHtml(opts.note)}</div>`;
        html += `<div class="acc-form-actions u-mb8"><button type="button" class="submit-btn" ${q(opts.primary.kind)}>${escapeHtml(opts.primary.text)} — ${formatRp(opts.primary.amount)}</button></div>`;
        if (opts.others.length) {
          html += '<div class="acc-form-actions">' + opts.others.map(o => `<button type="button" class="io-btn" ${q(o.kind)}>${escapeHtml(o.text)} — ${formatRp(o.amount)}</button>`).join('') + '</div>';
        }
        payEl.style.display = 'block';
        payEl.innerHTML = html;
      } else {
        payEl.style.display = 'none'; payEl.innerHTML = '';
      }
    }

    const loanPayWrap = $('acc-detail-loan-pay');
    if (TYPE_LOAN[acc.type] && bal < 0) {
      loanPayWrap.style.display = 'block';
      const sourceSel = $('loan-pay-source-input');
      const sourceOptions = data.accounts.filter(a => a.id !== id && !TYPE_DEBT[a.type] && a.type !== 'titipan');
      sourceSel.innerHTML = sourceOptions.map(a => `<option value="${a.id}">${escapeHtml(a.name)}</option>`).join('');
      $('loan-pay-amount-input').value = '';
      const dateEl = $('loan-pay-date-input');
      if (dateEl) { dateEl.value = todayStr(); dateEl.max = todayStr(); }
      // Pinjaman online: angsuran sudah gabungan pokok+bunga, jadi opsi "bayar bunga saja" tidak relevan.
      const bungaOption = document.querySelector('#loan-pay-mode-input option[value="bunga"]');
      if (bungaOption) bungaOption.style.display = acc.type === 'pinjaman_online' ? 'none' : '';
      $('loan-pay-mode-input').value = 'pokok_bunga';
      onLoanPayModeChange();
    } else {
      loanPayWrap.style.display = 'none';
    }

    const plansWrap = $('acc-detail-plans');
    const plans = acc.type === 'paylater' && Array.isArray(acc.plans) ? acc.plans : [];
    if (plans.length > 0) {
      plansWrap.style.display = 'block';
      const feeSum = paylaterFeeSummary(data, acc);
      const feeSummaryHtml = feeSum.feeAllTime > 0 ? `
          <div class="acc-sub" style="margin-bottom:10px; line-height:1.6;">
            Sisa bunga belum jatuh tempo: <b>${formatRp(feeSum.feeRemaining)}</b><br>
            Bunga sudah terbayar: <b>${formatRp(feeSum.feePaidSoFar)}</b> dari total ${formatRp(feeSum.feeAllTime)} seumur cicilan<br>
            Rata-rata bunga: <b>${feeSum.feeAvgPct.toFixed(1)}%</b> dari pokok per cicilan
          </div>` : '';
      $('acc-detail-plans-list').innerHTML = feeSummaryHtml + plans.slice().sort((a, b) => b.date.localeCompare(a.date)).map(pl => {
        const sc = paylaterPlanSchedule(data, acc, pl);
        let jadwal, pct = 0;
        if (!sc) jadwal = 'Isi tanggal jatuh tempo di Edit akun untuk melihat jadwal';
        else {
          pct = Math.round((sc.k / sc.tenor) * 100);
          jadwal = sc.next
            ? 'Jadwal: cicilan ke-' + Math.min(sc.k + 1, sc.tenor) + ' dari ' + sc.tenor + ' · jatuh tempo berikutnya ' + formatDayLabel(sc.next)
            : 'Jadwal selesai · cicilan terakhir ' + formatDayLabel(sc.last);
        }
        return `
          <div class="txn-row">
            <div class="txn-left"><div class="txn-text">
              <div class="txn-desc">${escapeHtml(pl.desc)}</div>
              <div class="txn-meta">${formatRp(pl.monthly)}/bln × ${pl.tenor} bln · bunga flat ${pl.ratePercent}%/bln${pl.admin > 0 ? ' · admin ' + formatRp(pl.admin) : ''} · total ${formatRp(pl.total)}</div>
              <div class="txn-meta">${escapeHtml(jadwal)}</div>
              ${sc ? `<div class="acc-bar u-mt6"><div class="acc-bar-fill" style="width:${pct}%; background:var(--amber);"></div></div>` : ''}
            </div></div>
          </div>`;
      }).join('');
    } else {
      plansWrap.style.display = 'none';
    }

    const monthlyWrap = $('acc-detail-monthly');
    const monthlyGroups = acc.type === 'paylater' ? paylaterMonthlyBreakdown(data, acc, bal) : [];
    if (monthlyGroups.length > 0) {
      monthlyWrap.style.display = 'block';
      $('acc-detail-monthly-list').innerHTML = monthlyGroups.map((g, idx) => `
        <div class="txn-row clickable" data-act="openPaylaterMonthDetail" data-a0="${escapeHtml(acc.id)}" data-n1="${idx}">
          <div class="txn-left"><div class="txn-text">
            <div class="txn-desc">${escapeHtml(fmtBulanTahun(g.due))}</div>
            <div class="txn-meta">Jatuh tempo ${formatDayLabel(g.due)} · ${g.items.length} item</div>
            <div class="txn-meta" style="color:var(--ink-soft);">${g.items.map(it => escapeHtml(it.desc) + (it.no != null ? ' (ke-' + it.no + '/' + it.tenor + ')' : '')).join(', ')}</div>
          </div></div>
          <div class="txn-right"><span class="txn-amount">${formatRp(g.total)}</span></div>
        </div>`).join('');
    } else {
      monthlyWrap.style.display = 'none';
    }

    const accById = {};
    data.accounts.forEach(a => accById[a.id] = a);
    const related = data.txns.filter(t => t.accountId === id || t.toAccountId === id || t.loanId === id);
    const indexed = related.map((t, i) => ({ t, i }));
    indexed.sort((a, b) => a.t.date !== b.t.date ? b.t.date.localeCompare(a.t.date) : b.i - a.i);

    const histEl = $('acc-detail-history');
    if (indexed.length === 0) {
      histEl.innerHTML = '<div class="empty">Belum ada transaksi.</div>';
    } else {
      histEl.innerHTML = indexed.map(({ t }) => {
        let metaText, descText, sign;
        if (t.type === 'transfer') {
          const otherId = t.accountId === id ? t.toAccountId : t.accountId;
          const otherName = accById[otherId] ? accById[otherId].name : '?';
          const increases = t.toAccountId === id;
          descText = (t.desc && t.desc !== 'Transfer') ? t.desc : 'Transfer';
          metaText = (increases ? 'dari ' : 'ke ') + otherName;
          sign = increases ? '+' : '−';
        } else if (t.loanId === id && t.accountId !== id) {
          // Pembayaran bunga pinjaman: uang keluar dari akun sumber, tidak mengubah sisa pokok.
          const srcName = accById[t.accountId] ? accById[t.accountId].name : '?';
          descText = t.desc;
          metaText = 'Bunga, dibayar dari ' + srcName + ' (pokok tidak berubah)';
          sign = '';
        } else {
          descText = t.desc;
          metaText = t.category || '';
          if (t.planId) metaText += (metaText ? ' · ' : '') + 'Cicilan'; else if (t.method === 'nanti') metaText += (metaText ? ' · ' : '') + 'Bayar nanti';
          sign = t.type === 'masuk' ? '+' : '−';
        }
        metaText += (metaText ? ' · ' : '') + formatDayLabel(t.date);
        return `
          <div class="txn-row clickable" data-act="openTxnDetail" data-a0="${escapeHtml(t.id)}">
            <div class="txn-left">
              <span class="dot ${t.type}"></span>
              <div class="txn-text">
                <div class="txn-desc">${escapeHtml(descText)}</div>
                <div class="txn-meta">${escapeHtml(metaText)}</div>
              </div>
            </div>
            <div class="txn-right">
              <span class="txn-amount ${t.type}">${sign} ${formatRp(t.amount)}</span>
            </div>
          </div>
        `;
      }).join('');
    }

    $('acc-detail').classList.add('open');
    $('tab-akun').classList.add('detail-open');
    markCurrentAccountTile(id);
    if (!wasOpen || switching) {   // buka baru atau ganti akun: mulai dari atas; segarkan data (wasOpen && sama) tidak menggulir
      try { window.scrollTo(0, 0); const h = $('acc-detail-name'); if (h) h.focus({ preventScroll: true }); } catch (e) { /* abaikan */ }
    }
    routeOnDetailOpen(id, wasOpen);   // js/rute.js: ganti akun di halaman yang sama = ganti entri riwayat, bukan menumpuk
  }

  function closeAccountDetail() {
    const wasOpen = detailAccountId !== null;
    hideAccountPage();
    if (wasOpen) {
      const y = accListScrollY;
      // Dua kali: sekali segera, sekali setelah pemulihan gulir bawaan browser (popstate) lewat, supaya posisi daftar akurat.
      const restore = () => { if (detailAccountId === null && currentTabName() === 'akun') window.scrollTo(0, y); };
      try { requestAnimationFrame(restore); setTimeout(restore, 90); } catch (e) { /* abaikan */ }
      routeOnDetailClose();   // js/rute.js
    }
  }

  // Simulasi bayar lebih di detail akun pinjaman (v1.1.204): hasil dihitung ulang tiap ketikan, tanpa menyimpan apa pun.
  function updateLoanSim() {
    const inp = document.getElementById('loan-sim-extra'), out = document.getElementById('loan-sim-result');   // bukan $(): blok ini dibuat ulang lewat innerHTML, cache $ jadi usang
    if (!inp || !out) return;
    const digits = inp.value.replace(/\D/g, '');
    const extra = Number(digits) || 0;
    if (digits && inp.value !== extra.toLocaleString('id-ID')) inp.value = extra.toLocaleString('id-ID');
    if (!(extra > 0) || detailAccountId === null) { out.textContent = ''; return; }
    const data = loadData(), acc = data.accounts.find(a => a.id === detailAccountId);
    const r = acc ? simulateLoanExtra(data, acc, accountBalance(data, acc.id), extra, 0) : null;
    out.textContent = r ? loanExtraText(r) : 'Simulasi belum bisa dihitung untuk pinjaman ini (cek tenor, bunga, dan tanggal pencairan di Edit akun).';
  }
  function onLoanSimInput() { updateLoanSim(); }
  function setLoanSimExtra(v) { const inp = document.getElementById('loan-sim-extra'); if (!inp) return; inp.value = String(v); updateLoanSim(); }
