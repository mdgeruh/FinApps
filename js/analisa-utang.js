  // ============================================================
  // HALAMAN ANALISA UTANG (#/profil/utang): ringkasan, rasio cicilan, urutan dan simulasi pelunasan.
  // ============================================================
  // Angka dari data akun disamarkan bila tombol mata aktif (hitungan "Cek sebelum berutang" dari isian sendiri tetap tampil).
  function utangRp(n) { return typeof state !== 'undefined' && state.balanceHidden ? HIDDEN_RP : formatRp(n); }

  let utangExtra = 0;   // tambahan per bulan yang sedang disimulasikan (tidak disimpan)

  // Pinjaman yang cukup datanya untuk disimulasikan: sisa pokok, angsuran, dan bunga.
  function utangSimDebts(data, balances) {
    const out = [];
    data.accounts.forEach(acc => {
      if (!TYPE_LOAN[acc.type]) return;
      const bal = balances[acc.id];
      const sisa = computeLoanRemaining(data, acc, bal).sisaPokok;
      if (!(sisa > 0)) return;
      const menurun = acc.loanInterestType === 'menurun';
      const sch = computeLoanSchedule(data, acc, bal), next = sch && sch.next;
      const r = menurun ? (acc.loanRatePercent || 0) / (acc.loanRateUnit === 'bulan' ? 100 : 1200) : 0;
      const flat = menurun ? 0 : computeLoanMonthlyInterest(data, acc, bal);
      const pay = next ? next.pokok + next.bunga : (acc.loanInstallment || 0);
      let t = null;
      const jadwal = typeof computeLoanSchedule === 'function' ? computeLoanSchedule(data, acc, balances[acc.id]) : null;
      if (jadwal && jadwal.rows) {
        const today = todayStr(), b = new Date(today + 'T00:00:00'); b.setDate(b.getDate() + 30);
        t = utangAngsuranTerbuka(jadwal.rows, jadwal.paid, today, b.getFullYear() + '-' + padMonth(b.getMonth() + 1) + '-' + padMonth(b.getDate()));
      }
      out.push({ id: acc.id, name: acc.name, sisa, r, flat, pay, tunggak: t ? t.tunggak : 0, tunggakPokok: t ? t.pokok : 0, tunggakBunga: t ? t.bunga : 0, nTunggak: t ? t.n : 0, sejak: t ? t.sejak : '', depan: t ? t.depan : 0, adaDepan: t ? t.adaDepan : true, dendaPct: acc.loanPayoffFeePercent || 0, dendaRp: acc.loanPayoffFeeNominal || 0, rate: loanEffectiveMonthlyRate(data, acc) || 0 });
    });
    return out;
  }

  // Pinjaman + kartu kredit + PayLater untuk simulasi urutan. Kartu: minimum ikut turun, bunga dari sisa sesudah bayar.
  // PayLater: bunganya sudah masuk tagihan, dibayar sebesar cicilan aktif (tanpa cicilan = sekaligus).
  function utangSimSemua(data, an, loans) {
    const out = loans.slice();
    an.cards.forEach(c => {
      const acc = c.acc, rate = acc.interestPercent || 0;
      out.push({ id: acc.id, name: acc.name, sisa: c.used, r: rate / 100, flat: 0, rate, kartu: true, tanpaBunga: !(rate > 0),
        pay: utangMinKartu(acc, c.used), min: s => utangMinKartu(acc, s) });
    });
    an.paylaters.forEach(c => {
      let cicil = 0;
      (Array.isArray(c.acc.plans) ? c.acc.plans : []).forEach(pl => { const s = paylaterPlanSchedule(data, c.acc, pl); if (s && s.k < s.tenor) cicil += pl.monthly || 0; });
      out.push({ id: c.acc.id, name: c.acc.name, sisa: c.used, r: 0, flat: 0, rate: 0, pay: Math.min(c.used, cicil > 0 ? cicil : c.used) });
    });
    return out;
  }

  // Angsuran terjadwal yang belum dibayar: yang sudah lewat jatuh tempo, dan yang jatuh tempo <= 30 hari.
  function utangAngsuranTerbuka(rows, paid, today, batas) {
    const out = { n: 0, tunggak: 0, pokok: 0, bunga: 0, sejak: '', depan: 0, adaDepan: false };
    rows.slice(paid).forEach(r => {
      if (r.due < today) {
        out.n++; out.tunggak += r.total; out.bunga += r.bunga || 0; out.pokok += r.total - (r.bunga || 0);
        if (!out.sejak) out.sejak = r.due;
      } else {
        out.adaDepan = true;
        if (r.due <= batas) out.depan += r.total;
      }
    });
    return out;
  }

  function utangTunggakanDari(debts) {
    const items = debts.filter(d => d.tunggak > 0);
    return { items, total: items.reduce((s, d) => s + d.tunggak, 0) };
  }

  // Uang bulan pertama: angsuran biasa + tunggakan. Pinjaman yang sisa jadwalnya hanya tunggakan tidak dihitung dua kali.
  function utangBulanPertama(debts) {
    return debts.reduce((s, d) => s + (d.tunggak > 0 ? d.tunggak + (d.adaDepan ? d.pay : 0) : d.pay), 0);
  }

  function utangTunggakanHtml(an, debts) {
    const t = utangTunggakanDari(debts);
    if (!t.total) return '';
    const ids = new Set(an.cards.concat(an.paylaters).map(c => c.acc.id));
    const depan = debts.reduce((s, d) => s + (d.depan || 0), 0) + an.dues.filter(d => d.days <= 30 && ids.has(d.id)).reduce((s, d) => s + d.amount, 0);
    return lapRow('Sudah lewat jatuh tempo', utangRp(t.total), 'var(--red-ink)') +
      t.items.map(d => lapItem({ title: d.name, right: utangRp(d.tunggak), level: 'red', hint: d.nTunggak + ' angsuran, sejak ' + formatDayLabel(d.sejak) })).join('') +
      lapRow('Jatuh tempo 30 hari ke depan', utangRp(depan)) + lapRow('Total perlu disiapkan', utangRp(t.total + depan)) +
      lapNote('Menurut catatan di app, belum termasuk denda. Kalau sudah dibayar, catat pembayarannya. Kalau belum, hubungi pemberi pinjaman untuk minta keringanan.');
  }

  // method: 'bunga' (bunga efektif tertinggi dulu) | 'kecil' (sisa terkecil dulu) | 'tetap' (tanpa strategi).
  // Selain 'tetap', angsuran pinjaman yang sudah lunas dan `extra` dialihkan ke target. Null bila tidak lunas dalam 50 tahun.
  function simulatePayoff(debts, extra, method) {
    const list = debts.map(d => Object.assign({}, d));
    list.sort(method === 'kecil' ? (a, b) => a.sisa - b.sisa : (a, b) => b.rate - a.rate);
    const budget = list.reduce((s, d) => s + d.pay, 0) + extra;
    let months = 0, interest = 0, denda = 0;
    const selesai = [];   // urutan utang benar-benar lunas: { name, bulan }
    const catat = () => list.forEach(d => { if (!d.done && !(d.sisa > 0)) { d.done = true; selesai.push({ name: d.name, bulan: months }); } });
    while (list.some(d => d.sisa > 0)) {
      if (++months > 600) return null;
      let used = 0;
      list.forEach(d => {
        if (!(d.sisa > 0)) return;
        if (months === 1 && d.tunggak > 0) {   // tunggakan dibayar dulu, di luar anggaran bulanan
          d.sisa -= Math.min(d.sisa, d.tunggakPokok); interest += d.tunggakBunga;
          if (!(d.sisa > 0) || !d.adaDepan) return;
        }
        if (d.kartu) {
          const bayar = Math.min(d.sisa, d.min(d.sisa));
          d.sisa -= bayar; used += bayar;
          const b = Math.round(d.sisa * d.r);
          d.sisa += b; interest += b;
          return;
        }
        const i = Math.round(d.r ? d.sisa * d.r : d.flat);
        const p = Math.min(d.sisa, Math.max(0, d.pay - i));
        d.sisa -= p; interest += i; used += p + i;
      });
      if (method === 'tetap') { catat(); continue; }
      let free = Math.max(0, budget - used);
      list.forEach(d => {
        const p = Math.min(free, Math.max(0, d.sisa));
        d.sisa -= p; free -= p;
        if (p > 0) denda += Math.round(p * (d.dendaPct || 0) / 100) + (d.sisa > 0 ? 0 : (d.dendaRp || 0));
      });
      catat();
    }
    return { months, interest, denda, selesai, order: list.map(d => d.name) };
  }

  // Kewajiban bayar sebulan: angsuran pinjaman + tagihan kartu kredit/PayLater yang jatuh tempo <= 30 hari (termasuk yang lewat).
  function utangKewajiban(an, debts) {
    const ids = new Set(an.cards.concat(an.paylaters).map(c => c.acc.id));
    const cicilan = debts.reduce((s, d) => s + d.pay, 0);
    const tagihan = an.dues.filter(d => d.days <= 30 && ids.has(d.id)).reduce((s, d) => s + d.amount, 0);
    return { cicilan, tagihan, total: cicilan + tagihan };
  }

  // Pinjaman baru yang sedang dipertimbangkan (tidak disimpan). rate = % per bulan.
  const utangBaru = { jumlah: 0, tenor: 0, rate: 0, jenis: 'flat' };

  function cekUtangBaru(jumlah, tenor, rate, jenis) {
    if (!(jumlah > 0) || !(tenor >= 1) || tenor > 600 || !(rate >= 0)) return null;
    const r = rate / 100;
    const angsuran = Math.round(jenis === 'menurun' && r > 0 ? jumlah * r / (1 - Math.pow(1 + r, -tenor)) : jumlah / tenor + jumlah * r);
    return { angsuran, bunga: Math.max(0, angsuran * tenor - jumlah) };
  }

  // ---------- U1: dasar pemasukan 3 atau 12 bulan (pilihan disimpan di perangkat ini) ----------
  let utangBasis = '3';
  try { if (localStorage.getItem('kp-utang-basis') === '12') utangBasis = '12'; } catch (e) { /* tanpa penyimpanan: pakai 3 bulan */ }

  // Rata-rata per bulan dari 365 hari terakhir; data yang lebih pendek dibagi sesuai umurnya. { nilai, bulan }
  function utangPemasukanTahunan(data) {
    const today = todayStr(), t = new Date(today + 'T00:00:00');
    const d0 = new Date(t); d0.setDate(d0.getDate() - 364);
    const from = d0.getFullYear() + '-' + padMonth(d0.getMonth() + 1) + '-' + padMonth(d0.getDate());
    const inc = data.txns.filter(x => x.type === 'masuk' && !isNonOperatingTxn(x) && x.date >= from && x.date <= today);
    const awal = data.txns.reduce((m, x) => (x.date && x.date < m) ? x.date : m, today);
    const days = Math.round((t - new Date((awal > from ? awal : from) + 'T00:00:00')) / 86400000) + 1;
    const bulan = Math.min(12, Math.max(1, days / (365 / 12)));
    return { nilai: inc.reduce((s, x) => s + x.amount, 0) / bulan, bulan: Math.round(bulan) };
  }

  function utangPemasukan(data) { return utangBasis === '12' ? utangPemasukanTahunan(data).nilai : laporanMonthlyIncome(data); }

  function utangBasisHtml(data) {
    const bulan = utangBasis === '12' ? utangPemasukanTahunan(data).bulan : 12;
    return '<div class="acc-sub" style="margin-top:10px;">Hitung pemasukan dari</div><div class="utang-chips" style="grid-template-columns:repeat(2,minmax(0,1fr)); margin-bottom:8px;">' +
      [['3', '3 bulan terakhir'], ['12', '12 bulan (musiman)']].map(([v, l]) => '<button type="button" class="utang-chip" data-act="setUtangBasis" data-a0="' + v + '" aria-pressed="' + (utangBasis === v) + '">' + l + '</button>').join('') + '</div>' +
      (bulan < 12 ? lapNote('Catatanmu baru sekitar ' + bulan + ' bulan, jadi rata-ratanya dari periode itu. Belum mencerminkan satu tahun penuh.') : '');
  }

  function setUtangBasis(v) {
    utangBasis = String(v) === '12' ? '12' : '3';
    try { localStorage.setItem('kp-utang-basis', utangBasis); } catch (e) { /* abaikan */ }
    renderUtangPage();
  }

  // ---------- U5: target bebas utang ----------
  let utangTargetBulan = 0;   // 0 = belum dipilih

  // Fungsi murni. Tambahan per bulan terkecil (dibulatkan ke atas Rp1.000) agar semua lunas dalam n bulan.
  // Memakai urutan yang paling cepat cukup. Null bila tidak mungkin atau n tidak sah.
  function utangTambahanUntuk(debts, n) {
    if (!debts.length || !(n >= 1) || n > 600) return null;
    const cukup = x => ['bunga', 'kecil'].some(m => { const s = simulatePayoff(debts, x, m); return s && s.months <= n; });
    if (cukup(0)) return 0;
    let hi = Math.ceil(debts.reduce((s, d) => s + d.sisa * (1 + (d.r || 0)) + (d.flat || 0), 0) / 1000) + 1, lo = 0;
    if (!cukup(hi * 1000)) return null;
    while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (cukup(mid * 1000)) hi = mid; else lo = mid; }
    return hi * 1000;
  }

  // Fungsi murni. Seluruh sisa utang dicicil rata n bulan (anggapan take over/restrukturisasi), bunga = rata-rata
  // tertimbang bunga utang sekarang, dihitung menurun. Belum termasuk biaya admin dan denda.
  function utangCicilanRata(debts, n) {
    const total = debts.reduce((s, d) => s + d.sisa, 0);
    if (!(total > 0) || !(n >= 1) || n > 600) return null;
    const rate = debts.reduce((s, d) => s + d.sisa * (d.rate || 0), 0) / total;
    const h = cekUtangBaru(total, n, rate, 'menurun');
    return h ? { per: h.angsuran, bunga: h.bunga, rate } : null;
  }

  function utangRataHtml(debts, n) {
    const r = utangCicilanRata(debts, n), wajib = debts.reduce((s, d) => s + d.pay, 0);
    if (!r || r.per >= wajib) return '';
    return '<div class="acc-sub" style="margin-top:12px;"><strong>Kalau semua utang dicicil rata ' + n + ' bulan</strong> (perlu take over atau persetujuan pemberi pinjaman)</div>' +
      lapRow('Cicilan per bulan', utangRp(r.per), 'var(--green-ink)') + lapRow('Lebih ringan', utangRp(wajib - r.per) + '/bln') + lapRow('Total bunga', utangRp(r.bunga)) +
      lapNote('Perkiraan dengan bunga ' + r.rate.toFixed(2).replace('.', ',') + '%/bln (rata-rata utangmu sekarang). Tawaran nyata bisa lebih mahal; belum termasuk admin dan denda.');
  }

  // Asal angka bayar wajib bulan pertama, supaya bisa dicocokkan dengan tagihan.
  function utangRincianWajibHtml(debts) {
    return '<details style="margin-top:10px;"><summary class="acc-sub" style="cursor:pointer; min-height:36px;">Rincian bayar wajib bulan pertama</summary>' +
      (utangTunggakanDari(debts).total ? lapRow('Tunggakan', utangRp(utangTunggakanDari(debts).total), 'var(--red-ink)') : '') +
      debts.filter(d => !(d.tunggak > 0 && !d.adaDepan)).sort((a, b) => b.pay - a.pay).map(d => lapRow(escapeHtml(d.name) + (d.pay >= d.sisa ? ' (sekali lunas)' : ''), utangRp(d.pay))).join('') +
      lapNote('Ada yang tidak cocok? Periksa angsuran, cicilan aktif, atau pembayaran minimum di akun itu.') + '</details>';
  }

  function utangUrutanHtml(s) {
    return '<details class="utang-urut"><summary class="acc-sub">Urutan lunas (' + s.selesai.length + ' utang)</summary>' +
      s.selesai.map((x, i) => lapRow((i + 1) + '. ' + escapeHtml(x.name), utangBulanLunas(x.bulan))).join('') + '</details>';
  }

  // Fungsi murni. Kapan tiap utang (selain kartu, yang minimumnya turun bertahap) selesai sesuai jadwal,
  // dan berapa bayar bulanan berkurang. Utang yang tidak pernah lunas dilewati. Urut bulan.
  function utangJadwalTurun(debts) {
    const per = {};
    debts.filter(d => !d.kartu).forEach(d => {
      const s = simulatePayoff([d], 0, 'tetap');
      if (!s) return;
      const g = per[s.months] || (per[s.months] = { bulan: s.months, turun: 0, nama: [] });
      g.turun += d.pay; g.nama.push(d.name);
    });
    return Object.values(per).sort((a, b) => a.bulan - b.bulan);
  }

  function utangJadwalHtml(debts) {
    let sisa = debts.filter(d => !d.kartu).reduce((s, d) => s + d.pay, 0);
    const rows = utangJadwalTurun(debts).map(g => {
      sisa -= g.turun;
      return lapItem({ title: 'Sesudah ' + utangBulanLunas(g.bulan), right: '−' + utangRp(g.turun) + '/bln',
        hint: g.nama.map(escapeHtml).join(', ') + ' selesai. Sisa cicilan ' + utangRp(Math.max(0, sisa)) + '/bln.' });
    }).join('');
    return rows ? rows + lapNote('Belum termasuk kartu kredit, karena minimumnya turun bertahap.') : '';
  }

  function utangCatatanTunggakan(debts) {
    const t = utangTunggakanDari(debts).total;
    return t ? lapNote('Bulan pertama termasuk tunggakan ' + utangRp(t) + ', belum termasuk denda.') : '';
  }

  function utangPertamaHtml(debts, extra) {
    return utangTunggakanDari(debts).total ? lapRow('Bulan pertama', utangRp(utangBulanPertama(debts) + extra), 'var(--red-ink)') + utangCatatanTunggakan(debts) : '';
  }

  function utangTargetHtml(debts, income) {
    if (!utangTargetBulan) return lapNote('Pilih atau ketik jumlah bulan.');
    const extra = utangTambahanUntuk(debts, utangTargetBulan);
    if (extra === null) return lapNote('Target ini tidak bisa dihitung. Coba jumlah bulan lain.');
    const total = debts.reduce((s, d) => s + d.pay, 0) + extra;
    if (extra === 0) return utangTargetCukupHtml(debts, total, income) + utangRataHtml(debts, utangTargetBulan) + utangRincianWajibHtml(debts);
    return lapRow('Lunas paling lambat', utangBulanLunas(utangTargetBulan)) +
      lapRow('Tambahan per bulan', extra ? utangRp(extra) : 'Tidak perlu') +
      lapRow('Total bayar per bulan', utangRp(total) + (income > 0 ? ' (' + Math.round(total / income * 100) + '% pemasukan)' : '')) +
      utangPertamaHtml(debts, extra) +
      (income > 0 && total > income ? lapNote('Lebih besar dari pemasukan rata-rata. Pilih target yang lebih panjang.') : '') +
      (extra ? '<button type="button" class="utang-chip" data-act="setUtangExtra" data-n0="' + extra + '" aria-pressed="false" style="width:100%; margin-top:8px;">Lihat di simulasi</button>' : '') + utangRataHtml(debts, utangTargetBulan) + utangRincianWajibHtml(debts);
  }

  // Fungsi murni. Bulan lunas tercepat hanya dengan bayar wajib (dialihkan), dan tanpa dialihkan (null = tidak lunas).
  function utangLunasWajib(debts) {
    const a = ['bunga', 'kecil'].map(m => simulatePayoff(debts, 0, m)).filter(Boolean).map(s => s.months);
    const t = simulatePayoff(debts, 0, 'tetap');
    return { alih: a.length ? Math.min(...a) : null, tanpa: t ? t.months : null };
  }

  // Target lebih longgar dari yang dicapai bayar wajib: nominalnya tidak bisa turun lagi, jadi jelaskan.
  function utangTargetCukupHtml(debts, total, income) {
    const w = utangLunasWajib(debts), n = utangTargetBulan;
    const perluAlih = w.tanpa === null || w.tanpa > n;
    return lapRow('Target ' + n + ' bulan', 'tercapai tanpa tambahan', 'var(--green-ink)') +
      lapRow('Sebenarnya sudah lunas', utangBulanLunas(w.alih) + ' (' + w.alih + ' bulan)') +
      lapRow('Bayar bulan pertama', utangRp(utangBulanPertama(debts)) + (income > 0 ? ' (' + Math.round(utangBulanPertama(debts) / income * 100) + '% pemasukan)' : '')) +
      utangCatatanTunggakan(debts) +
      lapNote('Dengan cicilan yang ada sekarang, nominal ini tidak bisa turun.' +
        (perluAlih ? ' Lunas secepat itu bila uang dari utang yang sudah lunas dialihkan' + (w.tanpa ? '; tanpa dialihkan ' + w.tanpa + ' bulan.' : '.') : ''));
  }

  function utangTargetForm(debts, income) {
    return '<div class="utang-chips" style="grid-template-columns:repeat(4,minmax(0,1fr));">' + [6, 12, 24, 36].map(n => '<button type="button" class="utang-chip" data-act="setUtangTarget" data-n0="' + n + '" aria-pressed="' + (utangTargetBulan === n) + '">' + n + ' bln</button>').join('') + '</div>' +
      '<label class="acc-sub" for="utang-target">Lunas dalam berapa bulan</label><input id="utang-target" type="text" inputmode="numeric" value="' + (utangTargetBulan || '') + '" data-input-act="onUtangTarget" data-input-with-event="1" style="width:100%;">' +
      '<div id="utang-target-hasil" aria-live="polite">' + utangTargetHtml(debts, income) + '</div>';
  }

  function updateUtangTarget() {
    const out = document.getElementById('utang-target-hasil');
    if (!out) return;
    const data = loadData(), balances = computeAllBalances(data);
    out.innerHTML = utangTargetHtml(utangSimSemua(data, laporanDebtAnalysis(data, balances), utangSimDebts(data, balances)), utangPemasukan(data));
    document.querySelectorAll('#utang-body [data-act="setUtangTarget"]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.n0) === utangTargetBulan)));
  }

  function setUtangTarget(n) {
    utangTargetBulan = Number(n) || 0;
    const inp = document.getElementById('utang-target');
    if (inp) inp.value = utangTargetBulan || '';
    updateUtangTarget();
  }

  function onUtangTarget(e) {
    utangTargetBulan = Math.min(600, Number(String(e.target.value).replace(/\D/g, '')) || 0);
    e.target.value = utangTargetBulan || '';
    updateUtangTarget();
  }

  function utangBaruHtml(wajib, income) {
    const h = cekUtangBaru(utangBaru.jumlah, utangBaru.tenor, utangBaru.rate, utangBaru.jenis);
    if (!h) return lapNote('Isi jumlah dan tenor. Bunga boleh 0.');
    const after = income > 0 ? Math.round((wajib + h.angsuran) / income * 100) : null;
    return lapRow('Angsuran per bulan', formatRp(h.angsuran)) + lapRow('Total bunga', formatRp(h.bunga)) +
      lapRow('Rasio sesudah berutang', after === null ? 'Belum ada pemasukan' : after + '%', after === null ? '' : (after > 30 ? 'var(--red-ink)' : 'var(--green-ink)')) +
      lapNote('Perkiraan, belum termasuk biaya admin dan asuransi.');
  }

  function utangBaruForm() {
    const field = (key, label, mode) => '<label class="acc-sub" for="utang-baru-' + key + '">' + label + '</label><input id="utang-baru-' + key + '" type="text" inputmode="' + mode + '" data-k="' + key + '" value="' + (utangBaru[key] ? (key === 'jumlah' ? utangBaru[key].toLocaleString('id-ID') : String(utangBaru[key]).replace('.', ',')) : '') + '" data-input-act="onUtangBaru" data-input-with-event="1" style="width:100%; margin-bottom:8px;">';
    return field('jumlah', 'Jumlah pinjaman (Rp)', 'numeric') + field('tenor', 'Tenor (bulan)', 'numeric') + field('rate', 'Bunga per bulan (%)', 'decimal') +
      '<label class="acc-sub" for="utang-baru-jenis">Jenis bunga</label><select id="utang-baru-jenis" data-k="jenis" data-change-act="onUtangBaru" data-change-with-event="1" style="width:100%;">' +
      [['flat', 'Flat'], ['menurun', 'Menurun']].map(([v, l]) => '<option value="' + v + '"' + (utangBaru.jenis === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
  }

  function onUtangBaru(e) {
    const el = e.target, k = el.dataset.k, v = String(el.value);
    utangBaru[k] = k === 'jenis' ? v : (k === 'rate' ? (parseFloat(v.replace(',', '.')) || 0) : (Number(v.replace(/\D/g, '')) || 0));
    if (k === 'jumlah') el.value = utangBaru.jumlah ? utangBaru.jumlah.toLocaleString('id-ID') : '';
    const data = loadData(), balances = computeAllBalances(data);
    const wajib = utangKewajiban(laporanDebtAnalysis(data, balances), utangSimDebts(data, balances)).total;
    const out = document.getElementById('utang-baru-hasil');
    if (out) out.innerHTML = utangBaruHtml(wajib, utangPemasukan(data));
  }

  // Status keseluruhan. Fungsi murni. dsr = rasio bayar utang (%) atau null; telat = jumlah tagihan lewat jatuh tempo.
  function utangStatus(dsr, telat) {
    if (telat > 0) return { label: 'Ada tagihan lewat jatuh tempo', color: 'var(--red-ink)' };
    if (dsr === null) return { label: 'Belum bisa dinilai', color: 'var(--ink)' };
    if (dsr > 40) return { label: 'Berat', color: 'var(--red-ink)' };
    if (dsr > 30) return { label: 'Waspada', color: 'var(--amber-ink)' };
    return { label: 'Aman', color: 'var(--green-ink)' };
  }

  // Langkah yang disarankan, urut dari yang paling mendesak. Fungsi murni.
  // info = { telat, telatJumlah, due30, liquid, wajib, income, target: nama pinjaman paling hemat bila didahulukan | null, kartuPenuh: [{name, pct}] }
  function utangSaran(info) {
    const out = [];
    if (info.telat > 0) out.push({ level: 'red', title: 'Bayar yang sudah lewat dulu', hint: info.telat + ' tagihan, total ' + utangRp(info.telatJumlah) + '. Denda dan catatan kredit berjalan terus.' });
    if (info.due30 > info.liquid) out.push({ level: 'red', title: 'Siapkan ' + utangRp(info.due30 - info.liquid) + ' lagi', hint: 'Uang di kas, bank, dan e-wallet belum cukup untuk tagihan 30 hari ke depan.' });
    if (info.income > 0 && info.wajib > info.income * 0.3) out.push({ level: 'amber', title: 'Jangan tambah utang dulu', hint: 'Pembayaran utang ' + utangRp(Math.round(info.wajib - info.income * 0.3)) + ' di atas batas 30% pemasukan.' });
    if (info.income <= 0) out.push({ level: 'none', title: 'Catat pemasukanmu', hint: 'Tanpa pemasukan di periode ini, rasio utang tidak bisa dihitung.' });
    info.kartuPenuh.forEach(k => out.push({ level: 'amber', title: 'Kurangi pemakaian ' + k.name, hint: 'Sudah ' + k.pct + '% dari limit.' }));
    if (info.target) out.push({ level: 'none', title: 'Uang lebih? Arahkan ke ' + info.target, hint: 'Menurut simulasi, mendahulukannya paling hemat bunga. Cek dulu denda pelunasan dipercepat.' });
    return out;
  }

  // Pinjaman yang didahulukan menurut strategi dengan total bunga terkecil. Null bila simulasi tidak bisa jalan.
  function utangTarget(debts, extra) {
    if (!debts.length) return null;
    const a = simulatePayoff(debts, extra, 'bunga'), b = simulatePayoff(debts, extra, 'kecil');
    if (!a || !b) return null;
    return (b.interest + b.denda < a.interest + a.denda ? b : a).order[0];
  }

  function utangBulanLunas(months) {
    const [y, m] = todayStr().split('-').map(Number);
    const d = new Date(y, m - 1 + months, 1);
    return fmtBulanTahun(d.getFullYear() + '-' + padMonth(d.getMonth() + 1) + '-01');
  }

  function utangStat(label, val) {
    return '<div style="min-width:0;"><div class="acc-sub">' + label + '</div><strong style="font-size:14px; font-variant-numeric:tabular-nums;">' + val + '</strong></div>';
  }

  // Satu baris per akun utang: porsi terhadap total, diketuk untuk membuka akunnya.
  function utangAkunRow(x, total) {
    const porsi = total > 0 ? Math.round(x.amount / total * 100) : 0;
    return '<button type="button" class="utang-row" data-act="openAccountDetail" data-a0="' + escapeHtml(x.id) + '">' +
      '<span class="utang-row-top"><strong>' + escapeHtml(x.name) + '</strong><strong>' + utangRp(x.amount) + ' <span aria-hidden="true">›</span></strong></span>' +
      '<span class="utang-bar" aria-hidden="true"><span style="width:' + Math.max(2, porsi) + '%;' + (x.telat ? ' background:var(--red);' : '') + '"></span></span>' +
      '<span class="acc-sub">' + porsi + '% dari total · ' + x.hint + '</span>' +
      (x.telat ? '<span class="acc-sub" style="color:var(--red-ink);">Ada tagihan lewat jatuh tempo</span>' : '') + '</button>';
  }

  // ---------- U10: bandingkan take over (tidak disimpan) ----------
  const takeOver = { id: '', rate: null, tenor: 0, jenis: 'menurun', admin: 0, denda: 0 };   // rate = % per bulan, null = belum diisi

  // Fungsi murni. lama = { sisa, bunga, angsuran, bulan } (sisa jadwal pinjaman sekarang). Pinjaman baru sebesar sisa pokok;
  // admin dan denda dianggap dibayar sendiri. hemat negatif = lebih mahal. Null bila isian belum lengkap.
  function bandingTakeOver(lama, baru) {
    if (!lama || baru.rate === null) return null;
    const h = cekUtangBaru(lama.sisa, baru.tenor, baru.rate, baru.jenis);
    if (!h) return null;
    return { angsuran: h.angsuran, bunga: h.bunga, biaya: baru.admin + baru.denda, hemat: lama.bunga - h.bunga - baru.admin - baru.denda,
      selisihAngsuran: h.angsuran - lama.angsuran, selisihBulan: baru.tenor - lama.bulan };
  }

  function takeOverLama(debts) {
    const d = debts.find(x => x.id === takeOver.id) || debts.slice().sort((a, b) => b.rate - a.rate)[0];
    if (!d) return null;
    const sim = simulatePayoff([d], 0, 'tetap');
    return sim ? { id: d.id, name: d.name, sisa: d.sisa, bunga: sim.interest, angsuran: d.pay, bulan: sim.months } : null;
  }

  function takeOverHtml(debts) {
    const lama = takeOverLama(debts);
    if (!lama) return lapNote('Angsuran pinjaman ini kosong atau tidak menutup bunga. Lengkapi dulu di akunnya.');
    const info = lapRow('Sisa pokok sekarang', utangRp(lama.sisa)) + lapRow('Sisa jadwal', lama.bulan + ' bulan · bunga ' + utangRp(lama.bunga));
    const h = bandingTakeOver(lama, takeOver);
    if (!h) return info + lapNote('Isi bunga dan tenor tawaran baru. Bunga boleh 0.');
    const naik = h.selisihAngsuran > 0;
    return info + lapRow('Angsuran baru', utangRp(h.angsuran) + ' (' + (naik ? 'naik ' : 'turun ') + utangRp(Math.abs(h.selisihAngsuran)) + ')') +
      lapRow('Bunga baru + biaya', utangRp(h.bunga + h.biaya)) +
      lapRow(h.hemat > 0 ? 'Kamu hemat' : (h.hemat < 0 ? 'Kamu rugi' : 'Selisih'), utangRp(Math.abs(h.hemat)), h.hemat > 0 ? 'var(--green-ink)' : (h.hemat < 0 ? 'var(--red-ink)' : '')) +
      (h.hemat < 0 && !naik ? lapNote('Angsuran memang lebih ringan, tetapi total yang dibayar lebih besar.') : '') +
      lapNote('Perkiraan. Menganggap sisa bunga lama dihapus saat dilunasi; pada bunga flat belum tentu, jadi minta rincian pelunasan ke pemberi pinjaman lama.');
  }

  function takeOverForm(debts) {
    const pilih = (takeOverLama(debts) || debts[0]).id;
    const opt = (v, l, sel) => '<option value="' + escapeHtml(v) + '"' + (v === sel ? ' selected' : '') + '>' + escapeHtml(l) + '</option>';
    const field = (key, label, mode, val) => '<label class="acc-sub" for="to-' + key + '">' + label + '</label><input id="to-' + key + '" type="text" inputmode="' + mode + '" data-k="' + key + '" value="' + val + '" data-input-act="onTakeOver" data-input-with-event="1" style="width:100%;">';
    const rp = n => n ? n.toLocaleString('id-ID') : '';
    return '<label class="acc-sub" for="to-id">Pinjaman yang dipindah</label><select id="to-id" data-k="id" data-change-act="onTakeOver" data-change-with-event="1" style="width:100%;">' + debts.map(d => opt(d.id, d.name, pilih)).join('') + '</select>' +
      field('rate', 'Bunga baru per bulan (%)', 'decimal', takeOver.rate === null ? '' : String(takeOver.rate).replace('.', ',')) +
      field('tenor', 'Tenor baru (bulan)', 'numeric', takeOver.tenor || '') +
      '<label class="acc-sub" for="to-jenis">Jenis bunga baru</label><select id="to-jenis" data-k="jenis" data-change-act="onTakeOver" data-change-with-event="1" style="width:100%;">' + opt('menurun', 'Menurun', takeOver.jenis) + opt('flat', 'Flat', takeOver.jenis) + '</select>' +
      field('admin', 'Biaya admin dan asuransi baru (Rp)', 'numeric', rp(takeOver.admin)) +
      field('denda', 'Denda pelunasan pinjaman lama (Rp)', 'numeric', rp(takeOver.denda));
  }

  function onTakeOver(e) {
    const el = e.target, k = el.dataset.k, v = String(el.value);
    if (k === 'id' || k === 'jenis') takeOver[k] = v;
    else if (k === 'rate') { const n = parseFloat(v.replace(',', '.')); takeOver.rate = n >= 0 ? n : null; }
    else takeOver[k] = Number(v.replace(/\D/g, '')) || 0;
    if (k === 'admin' || k === 'denda') el.value = takeOver[k] ? takeOver[k].toLocaleString('id-ID') : '';
    const data = loadData(), out = document.getElementById('to-hasil');
    if (out) out.innerHTML = takeOverHtml(utangSimDebts(data, computeAllBalances(data)));
  }

  // ---------- Bayar minimum kartu kredit / bayar bunga saja (tidak disimpan) ----------
  const UTANG_MIN_LANTAI = 50000;   // batas bawah minimum kartu di simulasi, agar minimum persen tidak mengecil tanpa ujung
  let utangBungaBulan = 3;          // lama bayar bunga saja yang disimulasikan

  // Fungsi murni. Urutan tiap bulan sama dengan bunga otomatis app: bayar dulu, bunga dari sisa yang belum lunas.
  // bayar(sisa) = nominal yang dibayar bulan itu. Null bila tidak lunas dalam 50 tahun.
  function simulateKartu(saldo, rate, bayar) {
    let sisa = Math.round(saldo), months = 0, interest = 0, total = 0;
    while (sisa > 0) {
      if (++months > 600) return null;
      const p = Math.min(sisa, Math.max(1, Math.round(bayar(sisa))));
      sisa -= p; total += p;
      const i = Math.round(sisa * (rate || 0) / 100);
      sisa += i; interest += i;
    }
    return { months, interest, total };
  }

  // Minimum kartu untuk simulasi: aturan akun, tidak di bawah lantai dan tidak melebihi sisa.
  function utangMinKartu(acc, sisa) { return Math.min(sisa, Math.max(UTANG_MIN_LANTAI, cardMinPayOf(acc, sisa))); }

  // Fungsi murni. Bunga saja n bulan: pokok tetap, jadi bunga n bulan itu tambahan dan jadwal mundur n bulan.
  function hitungBungaSaja(angsuran, bunga, n) {
    return { longgarPerBulan: angsuran - bunga, longgar: (angsuran - bunga) * n, tambahanBunga: bunga * n };
  }

  // Akun yang bisa bayar bunga saja: pinjaman bank (bukan pinjol) yang punya bunga dan angsuran di atas bunganya.
  function utangBisaBungaSaja(data, balances, an) {
    const debts = utangSimDebts(data, balances);
    return an.bank.map(c => {
      const bunga = computeLoanMonthlyInterest(data, c.acc, balances[c.acc.id]);
      const d = debts.find(x => x.id === c.acc.id);
      return { acc: c.acc, sch: c.sch, bunga, angsuran: d ? d.pay : 0 };
    }).filter(x => x.bunga > 0 && x.angsuran > x.bunga);
  }

  // Kewajiban 30 hari bila kartu dibayar minimum dan pinjaman yang bisa dibayar bunga saja.
  function utangPalingRingan(wajib, an, loans) {
    let hemat = 0;
    an.cards.forEach(c => {
      const tagihan = an.dues.filter(d => d.days <= 30 && d.id === c.acc.id).reduce((s, d) => s + d.amount, 0);
      if (tagihan > 0) hemat += tagihan - Math.min(tagihan, c.ci ? c.ci.minRemaining : cardMinPayOf(c.acc, tagihan));
    });
    loans.forEach(x => { hemat += x.angsuran - x.bunga; });
    return Math.max(0, wajib - hemat);
  }

  const utangKartuBayar = {};   // id kartu -> nominal bayar per bulan yang dicoba (tidak disimpan)

  // Fungsi murni. Bandingkan bayar nominal tetap dengan bayar minimum. status: 'kurang' = di bawah minimum,
  // 'macet' = tidak menutup bunga, 'ok'. hemat/cepat null bila skenario minimum sendiri tidak pernah lunas.
  function bandingNominalKartu(saldo, rate, nominal, minAwal, minFn) {
    if (!(nominal > 0)) return null;
    if (nominal < minAwal) return { status: 'kurang' };
    const n = simulateKartu(saldo, rate, () => nominal);
    if (!n) return { status: 'macet' };
    const m = simulateKartu(saldo, rate, minFn);
    return { status: 'ok', months: n.months, interest: n.interest, total: n.total, hemat: m ? m.interest - n.interest : null, cepat: m ? m.months - n.months : null };
  }

  function utangNominalHtml(c) {
    const acc = c.acc, awal = utangMinKartu(acc, c.used);
    const h = bandingNominalKartu(c.used, acc.interestPercent, utangKartuBayar[acc.id], awal, s => utangMinKartu(acc, s));
    if (!h) return '';
    if (h.status === 'kurang') return lapNote('Di bawah minimum ' + utangRp(awal) + '. Bisa kena denda telat.');
    if (h.status === 'macet') return lapNote('Nominal ini tidak cukup menutup bunga, jadi utang tidak pernah lunas.');
    return lapRow('Lunas', utangBulanLunas(h.months) + ' (' + h.months + ' bulan)') + lapRow('Total bunga', utangRp(h.interest)) + lapRow('Total dibayar', utangRp(h.total)) +
      (h.hemat === null ? '' : lapRow('Dibanding bayar minimum', 'hemat ' + utangRp(Math.max(0, h.hemat)) + (h.cepat > 0 ? ', lebih cepat ' + h.cepat + ' bulan' : ''), h.hemat > 0 ? 'var(--green-ink)' : ''));
  }

  function utangNominalForm(c) {
    const id = escapeHtml(c.acc.id), v = utangKartuBayar[c.acc.id];
    return '<label class="acc-sub" for="utang-bayar-' + id + '">Coba bayar per bulan (Rp)</label>' +
      '<input id="utang-bayar-' + id + '" type="text" inputmode="numeric" data-k="' + id + '" value="' + (v ? v.toLocaleString('id-ID') : '') + '" data-input-act="onUtangKartu" data-input-with-event="1" style="width:100%;">' +
      '<div id="utang-nominal-' + id + '" aria-live="polite">' + utangNominalHtml(c) + '</div>';
  }

  function onUtangKartu(e) {
    const el = e.target, id = el.dataset.k;
    utangKartuBayar[id] = Number(String(el.value).replace(/\D/g, '')) || 0;
    el.value = utangKartuBayar[id] ? utangKartuBayar[id].toLocaleString('id-ID') : '';
    const data = loadData(), c = laporanDebtAnalysis(data, computeAllBalances(data)).cards.find(x => x.acc.id === id);
    const out = document.getElementById('utang-nominal-' + id);
    if (c && out) out.innerHTML = utangNominalHtml(c);
  }

  function utangKartuItem(c) {
    const acc = c.acc, rate = acc.interestPercent || 0;
    const awal = utangMinKartu(acc, c.used);
    const title = acc.name + ' · bayar minimum';
    const right = utangRp(awal);
    if (!(rate > 0)) return lapItem({ title, right, level: 'amber', hint: 'Bunga kartu belum diisi, jadi total bunga dan lama lunas tidak bisa dihitung. Isi di Edit akun.' });
    const min = simulateKartu(c.used, rate, s => utangMinKartu(acc, s));
    const tetap = simulateKartu(c.used, rate, () => awal);
    const hint = (min ? 'Lunas ' + utangBulanLunas(min.months) + ' (' + min.months + ' bulan) · total bunga ≈ ' + utangRp(min.interest)
      : 'Tidak lunas dalam 50 tahun: minimum tidak cukup menutup bunga.') +
      (tetap && (!min || tetap.months < min.months) ? '<br>Kalau tetap bayar ' + utangRp(awal) + ' tiap bulan (tidak ikut turun): ' + tetap.months + ' bulan · bunga ≈ ' + utangRp(tetap.interest) : '');
    return lapItem({ title, right, level: min && min.interest < c.used * 0.25 ? 'amber' : 'red', hint }) + utangNominalForm(c);
  }

  function utangBungaItem(x, n) {
    const h = hitungBungaSaja(x.angsuran, x.bunga, n);
    const rows = x.sch && x.sch.rows.length && x.sch.next ? x.sch.rows : null;
    let mundur = 'lunas mundur ' + n + ' bulan';
    if (rows) {
      const [y, m] = rows[rows.length - 1].due.split('-').map(Number);
      const d = new Date(y, m - 1 + n, 1);
      mundur += ' ke ' + fmtBulanTahun(d.getFullYear() + '-' + padMonth(d.getMonth() + 1) + '-01');
    }
    return lapItem({ title: x.acc.name + ' · bunga saja', right: utangRp(x.bunga) + '/bln', level: 'amber',
      hint: 'Angsuran biasa ' + utangRp(x.angsuran) + ', lebih ringan ' + utangRp(h.longgarPerBulan) + '/bln.<br>' +
        n + ' bulan: uang longgar ' + utangRp(h.longgar) + ' · tambahan bunga ≈ ' + utangRp(h.tambahanBunga) + ' · ' + mundur });
  }

  function utangRinganHtml(data, balances, an, wajib, income) {
    const loans = utangBisaBungaSaja(data, balances, an);
    if (!an.cards.length && !loans.length) return '';
    const ringan = utangPalingRingan(wajib, an, loans);
    const rasio = v => income > 0 ? ' (' + Math.round(v / income * 100) + '%)' : '';
    let html = lapRow('Bayar 30 hari, normal', utangRp(wajib) + rasio(wajib)) +
      lapRow('Paling ringan', utangRp(ringan) + rasio(ringan), ringan < wajib ? 'var(--green-ink)' : '') +
      an.cards.map(utangKartuItem).join('');
    if (loans.length) html += '<div class="acc-sub" style="margin-top:12px;">Lama bayar bunga saja</div>' +
      '<div class="utang-chips" style="grid-template-columns:repeat(4,minmax(0,1fr));">' + [1, 3, 6, 12].map(n => '<button type="button" class="utang-chip" data-act="setUtangBungaBulan" data-n0="' + n + '" aria-pressed="' + (utangBungaBulan === n) + '">' + n + ' bln</button>').join('') + '</div>' +
      loans.map(x => utangBungaItem(x, utangBungaBulan)).join('');
    return html + lapNote('Untuk saat uang sedang seret, bukan cara melunasi. Perkiraan tanpa belanja baru, biaya admin, dan denda. Minimum kartu mengikuti pengaturan akun (bawaan 5%), di simulasi paling sedikit Rp50.000. Bunga saja hanya untuk pinjaman bank; pastikan dulu pemberi pinjaman mengizinkan.');
  }

  function setUtangBungaBulan(n) {
    utangBungaBulan = Number(n) || 3;
    const el = document.getElementById('utang-ringan');
    if (!el) return;
    const data = loadData(), balances = computeAllBalances(data), an = laporanDebtAnalysis(data, balances);
    el.innerHTML = utangRinganHtml(data, balances, an, utangKewajiban(an, utangSimDebts(data, balances)).total, utangPemasukan(data));
  }

  // ---------- U14: tiga tab. Semua kartu tetap dirender; tab hanya menyembunyikan (isian tidak hilang). ----------
  let utangTab = 'ringkasan';
  const UTANG_TABS = [['ringkasan', 'Ringkasan'], ['skenario', 'Skenario'], ['cek', 'Cek pinjaman']];

  function utangDiTab(tab, card, kol) { return card.replace('<div class="chart-card', '<div data-kol="' + (kol || 1) + '" data-tab="' + tab + '"' + (tab === utangTab ? '' : ' hidden') + ' class="chart-card'); }
  // Bungkus kartu tiap tab jadi dua kolom (desktop). Di HP pembungkus kolom "hilang" (display:contents) dan urutan asli dijaga lewat order.
  function utangSusunKolom(box) {
    if (!box.querySelectorAll || typeof document.createElement !== 'function') return;
    UTANG_TABS.forEach(([tab]) => {
      const cards = Array.from(box.querySelectorAll(':scope > .chart-card[data-tab="' + tab + '"]'));
      if (!cards.length) return;
      const panel = document.createElement('div');
      panel.className = 'utang-panel'; panel.dataset.tab = tab; panel.hidden = tab !== utangTab;
      const kol = [1, 2].map(() => { const d = document.createElement('div'); d.className = 'utang-col'; panel.appendChild(d); return d; });
      cards.forEach((c, i) => { c.style.order = i; c.hidden = false; delete c.dataset.tab; kol[c.dataset.kol === '2' ? 1 : 0].appendChild(c); });
      box.appendChild(panel);
    });
  }

  function utangTabsHtml() {
    return '<div class="utang-chips utang-tabs">' + UTANG_TABS.map(([v, l]) => '<button type="button" class="utang-chip" data-act="setUtangTab" data-a0="' + v + '" aria-pressed="' + (utangTab === v) + '">' + l + '</button>').join('') + '</div>';
  }

  function setUtangTab(v) {
    utangTab = String(v);
    document.querySelectorAll('#utang-body > [data-tab]').forEach(el => { el.hidden = el.dataset.tab !== utangTab; });
    document.querySelectorAll('#utang-body [data-act="setUtangTab"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.a0 === utangTab)));
  }

  function renderUtangPage() {
    const box = document.getElementById('utang-body');
    if (!box) return;
    const eye = document.getElementById('utang-eye');
    if (eye && typeof state !== 'undefined') {
      eye.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (state.balanceHidden ? EYE_CLOSED_SVG : EYE_OPEN_SVG) + '</svg>';
      eye.setAttribute('aria-pressed', String(state.balanceHidden));
    }
    const data = loadData(), balances = computeAllBalances(data);
    const an = laporanDebtAnalysis(data, balances);
    const income = utangPemasukan(data);
    if (an.totalDebt <= 0) { box.innerHTML = lapCard('Belum ada utang', '<div class="acc-sub">Tambahkan akun kartu kredit, PayLater, atau pinjaman di tab Akun untuk melihat analisanya.</div>') +
      lapCard('Cek sebelum berutang', utangBaruForm() + '<div id="utang-baru-hasil" aria-live="polite">' + utangBaruHtml(0, income) + '</div>'); return; }
    const debts = utangSimDebts(data, balances);
    const wajib = utangKewajiban(an, debts);
    const semua = utangSimSemua(data, an, debts);
    const jadwalHtml = utangJadwalHtml(semua);
    const dsr = income > 0 ? Math.round(wajib.total / income * 100) : null;
    const cards = an.cards.concat(an.paylaters), loans = an.online.concat(an.bank);
    const debtIds = new Set(cards.concat(loans).map(c => c.acc.id));
    const late = an.dues.filter(d => d.days < 0 && debtIds.has(d.id));
    const lateIds = new Set(late.map(d => d.id));
    const status = utangStatus(dsr, late.length);
    const jadwal = debts.length ? simulatePayoff(debts, 0, 'tetap') : null;   // sama dengan baris pertama simulasi
    const lunas = jadwal ? utangBulanLunas(jadwal.months) : 'Belum diketahui';

    const tunggakHtml = utangTunggakanHtml(an, debts);
    let html = utangDiTab('ringkasan', lapCard('Kondisi utangmu',
      '<div style="font-size:20px; font-weight:700; line-height:1.25; color:' + status.color + ';">' + status.label + '</div>' +
      '<div class="acc-sub">' + (dsr === null ? 'Belum ada pemasukan tercatat.' : dsr + '% pemasukan bulanan dipakai membayar utang (batas sehat 30%).') + '</div>' +
      (dsr === null ? '' : '<div class="utang-meter" aria-hidden="true"><span style="width:' + Math.min(100, dsr) + '%; background:' + (dsr > 40 ? 'var(--red)' : (dsr > 30 ? 'var(--amber-ink)' : 'var(--green)')) + ';"></span><i></i></div>') +
      utangBasisHtml(data) +
      '<div class="utang-stats">' + utangStat('Total utang', utangRp(an.totalDebt)) + utangStat('Pinjaman lunas', lunas) +
        utangStat('Bayar per bulan', utangRp(wajib.total)) + utangStat('Sisa bunga pinjaman', utangRp(an.totalBunga)) + '</div>' +
      lapRow('Jatuh tempo 30 hari ke depan', utangRp(an.due30)) +
      lapRow('Uang di kas, bank, e-wallet', utangRp(an.liquid), an.liquid < an.due30 ? 'var(--red-ink)' : '') +
      lapNote('Pemasukan = rata-rata sesuai pilihan di atas. Bayar per bulan = angsuran pinjaman ditambah tagihan kartu dan PayLater 30 hari. Total utang sudah termasuk sisa bunga pinjaman. Bulan lunas hanya menghitung pinjaman, sesuai angsuran sekarang.')));

    const saran = utangSaran({ telat: late.length, telatJumlah: late.reduce((s, d) => s + d.amount, 0), due30: an.due30, liquid: an.liquid,
      wajib: wajib.total, income, target: utangTarget(semua, utangExtra || 500000),
      kartuPenuh: cards.filter(c => c.pct !== null && c.pct > 50).map(c => ({ name: c.acc.name, pct: c.pct })) });
    if (saran.length) html += utangDiTab('ringkasan', lapCard('Yang perlu dilakukan', saran.map(x => lapItem({ title: x.title, hint: escapeHtml(x.hint), level: x.level })).join('')), 2);

    const rows = cards.map(c => ({ id: c.acc.id, name: c.acc.name, amount: c.used, telat: lateIds.has(c.acc.id), hint: c.pct === null ? 'limit belum diisi' : c.pct + '% limit terpakai' }))
      .concat(loans.map(c => {
        const d = debts.find(x => x.id === c.acc.id);
        return { id: c.acc.id, name: c.acc.name, amount: c.total, telat: lateIds.has(c.acc.id),
          hint: (d ? 'angsuran ' + utangRp(d.pay) + '/bln' : 'angsuran belum diisi') + (c.effMonthly > 0 ? ' · bunga ≈ ' + c.effMonthly.toFixed(2) + '%/bln' : '') };
      })).sort((a, b) => b.amount - a.amount);
    const totalRows = rows.reduce((s, x) => s + x.amount, 0);
    if (jadwalHtml) html += utangDiTab('ringkasan', lapCard('Kapan cicilan berkurang', jadwalHtml));
    html += utangDiTab('ringkasan', lapCard('Rincian utang', rows.map(x => utangAkunRow(x, totalRows)).join('') + lapNote('Ketuk untuk membuka akun. Nilai pinjaman mengikuti sisa yang masih harus dibayar.')), 2);

    const ringanHtml = utangRinganHtml(data, balances, an, wajib.total, income);
    if (ringanHtml) html += utangDiTab('skenario', lapCard('Bayar minimum / bunga saja', '<div id="utang-ringan" aria-live="polite">' + ringanHtml + '</div>'));
    if (semua.length) html += utangDiTab('skenario', lapCard('Simulasi pelunasan',
      '<label class="acc-sub" for="utang-extra">Tambahan bayar per bulan (Rp)</label>' +
      '<div class="utang-chips">' + [0, 100000, 250000, 500000, 1000000].map(n => '<button type="button" class="utang-chip" data-act="setUtangExtra" data-n0="' + n + '" aria-pressed="' + (utangExtra === n) + '">' + (n === 0 ? 'Tanpa' : (n >= 1000000 ? '+' + n / 1000000 + ' jt' : '+' + n / 1000 + ' rb')) + '</button>').join('') + '</div>' +
      '<input id="utang-extra" type="text" inputmode="numeric" placeholder="atau ketik nominal lain" value="' + (utangExtra ? utangExtra.toLocaleString('id-ID') : '') + '" data-input-act="onUtangExtra" data-input-with-event="1" style="width:100%;">' +
      '<div id="utang-sim" aria-live="polite"></div>'), 2);
    if (semua.length) html += utangDiTab('skenario', lapCard('Target bebas utang', utangTargetForm(semua, income)));
    if (debts.length) html += utangDiTab('cek', lapCard('Bandingkan take over', takeOverForm(debts) + '<div id="to-hasil" aria-live="polite">' + takeOverHtml(debts) + '</div>'));
    html += utangDiTab('cek', lapCard('Cek sebelum berutang', utangBaruForm() + '<div id="utang-baru-hasil" aria-live="polite">' + utangBaruHtml(wajib.total, income) + '</div>'), 2);
    if (tunggakHtml) html = utangDiTab('ringkasan', lapCard('Tunggakan', tunggakHtml), 2) + html;
    box.innerHTML = utangTabsHtml() + html;
    utangSusunKolom(box);
    updateUtangSim(semua);
  }

  function utangChipsSync() {
    document.querySelectorAll('#utang-body .utang-chip[data-act="setUtangExtra"]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.n0) === utangExtra)));
  }

  function setUtangExtra(n) {
    utangExtra = Number(n) || 0;
    const inp = document.getElementById('utang-extra');
    if (inp) inp.value = utangExtra ? utangExtra.toLocaleString('id-ID') : '';
    utangChipsSync();
    updateUtangSim();
  }

  function utangSimHtml(debts, extra) {
    const base = simulatePayoff(debts, 0, 'tetap');
    const pinjaman = debts.filter(d => !d.kartu);
    if (!base && pinjaman.length && !simulatePayoff(pinjaman, 0, 'tetap')) return lapNote('Ada pinjaman yang angsurannya kosong atau tidak menutup bunga. Lengkapi tenor, tanggal cair, atau angsuran di akunnya.');
    let html = lapRow('Tanpa strategi', base ? 'lunas ' + utangBulanLunas(base.months) + ' · bunga ' + utangRp(base.interest) : 'tidak lunas dalam 50 tahun');
    const hasil = ['bunga', 'kecil'].map(m => simulatePayoff(debts, extra, m));
    if (hasil.some(x => !x)) return html + lapNote('Pembayaran sekarang belum cukup untuk melunasi. Tambah bayar per bulan.');
    const bunga = hasil.map(x => x.interest + x.denda);
    [['bunga', 'Bunga tertinggi dulu'], ['kecil', 'Sisa terkecil dulu']].forEach(([m, label], i) => {
      if (bunga[0] !== bunga[1] && bunga[i] === Math.min(...bunga)) label += ' (paling hemat)';
      const s = hasil[i], hemat = base ? base.interest - s.interest - s.denda : 0;
      html += lapItem({ title: label, right: utangBulanLunas(s.months), hint: s.months + ' bulan' + (base && base.months > s.months ? ', lebih cepat ' + (base.months - s.months) + ' bulan' : '') + (base ? (hemat < 0 ? ' · rugi ≈ ' + utangRp(-hemat) : ' · hemat ≈ ' + utangRp(hemat)) : ' · bunga ≈ ' + utangRp(s.interest)) + (s.denda ? ' (sudah dipotong denda ' + utangRp(s.denda) + ')' : ''), noDot: true });
      html += utangUrutanHtml(s);
    });
    html += utangCatatanTunggakan(debts);
    const kosong = debts.filter(d => d.tanpaBunga).map(d => escapeHtml(d.name));
    if (kosong.length) html += lapNote('Bunga belum diisi, dianggap 0%: ' + kosong.join(', ') + '.');
    return html + lapNote('Perkiraan tanpa belanja baru. Tanpa strategi = angsuran sesuai jadwal dan kartu dibayar minimum. Utang yang sudah lunas dialihkan ke utang berikutnya. Bunga flat dan denda pelunasan dipercepat tergantung kontrak, jadi tanyakan dulu ke pemberi pinjaman.');
  }

  function updateUtangSim(debts) {
    const el = document.getElementById('utang-sim');
    if (!el) return;
    if (!debts) { const data = loadData(), balances = computeAllBalances(data); debts = utangSimSemua(data, laporanDebtAnalysis(data, balances), utangSimDebts(data, balances)); }
    el.innerHTML = utangSimHtml(debts, utangExtra);
  }

  function onUtangExtra(e) {
    const inp = e.target;
    utangExtra = Number(String(inp.value).replace(/\D/g, '')) || 0;
    inp.value = utangExtra ? utangExtra.toLocaleString('id-ID') : '';
    utangChipsSync();
    updateUtangSim();
  }
