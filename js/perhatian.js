  // ============================================================
  // STRIP "PERLU PERHATIAN" DI RINGKASAN (v1.1.068, todo R1)
  // Maksimal 3 baris, urut prioritas: tagihan telat > tagihan <=7 hari > anggaran >=80% > dana darurat kurang > target tabungan mendekati/lewat tenggat (v1.1.161).
  // Strip menghilang sendiri kalau tidak ada apa-apa. Pengingat cadangan (backup) tidak diulang di sini
  // karena sudah punya kartu sendiri dengan tombol aksi (renderBackupReminder).
  // Fungsi hitung murni: computeAttentionItems. Tiap item: { kind, level: 'red'|'amber', title, sub, act, arg }.
  // ============================================================
  const ATTENTION_MAX = 3;
  const ATTENTION_DUE_DAYS = 7;
  const ATTENTION_GOAL_DAYS = 30;   // target tabungan: ingatkan bila tenggat tinggal <= 30 hari (atau sudah lewat) dan belum tercapai

  function computeAttentionItems(data, balances, monthKey) {
    const out = [];
    // Kartu kredit yang minimumnya sudah dibayar tidak lagi memicu peringatan (sisa tagihan tetap tampil di kartu Jatuh tempo dan tab Tagihan).
    const dues = computeUpcomingDues(data, balances, ATTENTION_DUE_DAYS).filter(d => !d.minMet);
    const late = dues.filter(d => d.days < 0), soon = dues.filter(d => d.days >= 0);
    const sum = arr => roundMoney(arr.reduce((s, d) => s + d.amount, 0));
    const dueRow = (kind, arr, level, plural, whenOf) => {
      if (!arr.length) return;
      if (arr.length === 1) {
        const d = arr[0];
        out.push({ kind, level, title: d.name + ' · ' + d.label, sub: whenOf(d) + ' · ' + formatRp(d.amount), act: 'openAccountDetail', arg: d.id });
      } else {
        out.push({ kind, level, title: arr.length + ' tagihan ' + plural, sub: 'Total ' + formatRp(sum(arr)), act: 'setTab', arg: 'tagihan' });
      }
    };
    dueRow('telat', late, 'red', 'sudah lewat jatuh tempo', d => 'Lewat ' + (-d.days) + ' hari');
    dueRow('jatuh-tempo', soon, 'amber', 'jatuh tempo dalam ' + ATTENTION_DUE_DAYS + ' hari', d => d.days === 0 ? 'Hari ini' : (d.days === 1 ? 'Besok' : d.days + ' hari lagi'));

    if (!monthKey) { const n = todayGmt8(); monthKey = n.getFullYear() + '-' + padMonth(n.getMonth() + 1); }
    const bad = computeBudgetStatus(data, monthKey).filter(b => b.status !== 'ok');
    if (bad.length) {
      const w = bad[0], over = bad.filter(b => b.status === 'over').length;
      const more = bad.length > 1 ? ' (+' + (bad.length - 1) + ' lainnya)' : '';
      out.push({
        kind: 'anggaran', level: over ? 'red' : 'amber',
        title: 'Anggaran ' + w.category + (w.status === 'over' ? ' terlampaui' : ' hampir habis') + more,
        sub: Math.round(w.pct) + '% · ' + formatRp(w.spent) + ' / ' + formatRp(w.limit),
        act: 'scrollToRingkasanCard', arg: 'budget-card'
      });
    }

    const ef = computeEmergencyFund(data, balances);
    if (ef && ef.status !== 'nodata' && ef.status !== 'ok') {
      out.push({
        kind: 'dana-darurat', level: ef.status === 'low' ? 'red' : 'amber',
        title: 'Dana darurat kurang ' + formatRp(ef.target - ef.liquid),
        sub: Math.round(ef.pct) + '% dari target ' + ef.months + ' bulan',
        act: 'scrollToRingkasanCard', arg: 'emergency-card'
      });
    }
    // Target tabungan yang belum tercapai: lewat tenggat (merah) atau tenggat <= 30 hari (kuning); yang paling mendesak saja.
    if (typeof sanitizeGoals === 'function' && typeof computeGoal === 'function') {
      const today = todayStr(), t0 = new Date(today + 'T00:00:00');
      const cand = sanitizeGoals(data.goals).filter(g => g.deadline).map(g => {
        const r = computeGoal(g, balances, today);
        const days = Math.round((new Date(g.deadline + 'T00:00:00') - t0) / 86400000);
        return { g, r, days };
      }).filter(x => !x.r.done && x.days <= ATTENTION_GOAL_DAYS).sort((a, b) => a.days - b.days);
      if (cand.length) {
        const w = cand[0], more = cand.length > 1 ? ' (+' + (cand.length - 1) + ' lainnya)' : '';
        out.push({
          kind: 'target', level: w.days < 0 ? 'red' : 'amber',
          title: 'Target ' + w.g.name + (w.days < 0 ? ' lewat tenggat' : (w.days === 0 ? ' tenggat hari ini' : ' tenggat ' + w.days + ' hari lagi')) + more,
          sub: 'Kurang ' + formatRp(w.r.remaining) + ' · ' + Math.round(w.r.pct) + '% tercapai',
          act: 'scrollToRingkasanCard', arg: 'goal-card'
        });
      }
    }
    // Sisa pokok pinjaman yang tidak pas dengan jadwal angsuran (prioritas terendah, selalu kuning).
    const mism = (data.accounts || []).map(a => ({ a, m: computeLoanScheduleMismatch(data, a, balances ? balances[a.id] : undefined) })).filter(x => x.m);
    if (mism.length) {
      const w = mism[0], more = mism.length > 1 ? ' (+' + (mism.length - 1) + ' lainnya)' : '';
      out.push({
        kind: 'pinjaman-selisih', level: 'amber',
        title: w.a.name + ' · sisa pokok tidak cocok jadwal' + more,
        sub: (w.m.arah === 'lebih' ? 'Lebih ' : 'Kurang ') + formatRp(w.m.selisih) + ' dari batas angsuran terdekat',
        act: 'openAccountDetail', arg: w.a.id
      });
    }
    return out.slice(0, ATTENTION_MAX);
  }

  const ATTENTION_PILL = { telat: 'Segera bayar', 'dana-darurat': 'Atur target', target: 'Lihat target', anggaran: 'Cek anggaran' };

  function renderAttentionStrip(data, balances) {
    const el = $('attention-card');
    if (!el) return;
    const items = computeAttentionItems(data, balances);
    if (!items.length) { el.style.display = 'none'; el.innerHTML = ''; return; }
    el.style.display = 'block';
    el.innerHTML = '<div class="section-title-row"><div class="section-title">Perlu perhatian</div><button type="button" class="see-all-btn" data-act="setTab" data-a0="tagihan">Tagihan ›</button></div>' + items.map(it => {
      const lv = it.level === 'red' ? 'red' : 'amber';
      return `<div class="att-row att-${lv} clickable" role="button" tabindex="0" data-act="${it.act}" data-a0="${escapeHtml(it.arg)}" data-keydown-act="${it.act}" data-keydown-a0="${escapeHtml(it.arg)}" data-keydown-keys="Enter| ">
        <span class="att-ico" aria-hidden="true">${it.kind === 'jatuh-tempo' ? '◷' : '!'}</span>
        <span class="att-text"><span class="att-title">${escapeHtml(it.title)}</span><span class="att-sub">${escapeHtml(it.sub)}</span></span>
        <span class="att-pill" aria-hidden="true">${ATTENTION_PILL[it.kind] || 'Cek detail'}</span><span aria-hidden="true">›</span>
      </div>`;
    }).join('');
  }

  // Gulir ke kartu lain di Ringkasan (kalau kartu disembunyikan pengguna, tidak terjadi apa-apa).
  function scrollToRingkasanCard(id) {
    const c = $(id);
    if (c && c.offsetParent !== null && c.scrollIntoView) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ============================================================
  // KARTU AJAKAN RENCANA (v1.1.071, todo R7)
  // Anggaran, Langganan, dan Dana darurat yang belum dipakai tidak lagi tampil sebagai kartu kosong penuh
  // (computeRingkasanVisibility menandainya kosong -> tersembunyi otomatis). Sebagai gantinya satu kartu ringkas
  // dengan satu baris ajakan per fitur yang belum dipakai; kartu hilang sendiri kalau semuanya sudah dipakai.
  // Fungsi hitung murni: computePlanUsage (js/grafik.js).
  // ============================================================
  const PLAN_CTAS = [
    { key: 'budget', title: 'Anggaran', text: 'Batasi pengeluaran per kategori tiap bulan', act: 'openBudgetForm' },
    { key: 'sub', title: 'Langganan', text: 'Catat tagihan rutin agar otomatis tiap bulan', act: 'openSubForm' },
    { key: 'emergency', title: 'Dana darurat', text: 'Tentukan target cadangan dalam bulan pengeluaran', act: 'openEmergencyForm' },
    { key: 'goal', title: 'Target tabungan', text: 'Kumpulkan dana untuk tujuan tertentu, lengkap dengan setoran per bulan', act: 'openGoalForm' }
  ];
  function renderPlanCta(data) {
    const el = $('plan-cta-card');
    if (!el) return;
    const used = computePlanUsage(data);
    const todo = PLAN_CTAS.filter(c => !used[c.key]);
    if (!todo.length) { el.innerHTML = ''; return; }
    el.innerHTML = '<div class="section-title" style="margin-bottom:6px;">Atur rencana keuanganmu</div>' + todo.map(c => `
      <div class="txn-row" style="align-items:center;">
        <div class="txn-left"><div class="txn-text"><div class="txn-desc txn-desc-wrap">${escapeHtml(c.title)}</div><div class="txn-meta">${escapeHtml(c.text)}</div></div></div>
        <div class="txn-right"><button type="button" class="see-all-btn" data-act="${c.act}">Atur ›</button></div>
      </div>`).join('');
  }
