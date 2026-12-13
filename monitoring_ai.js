// ============================================================================
// MODUL MONITORING AI (ANGGARAN INVESTASI): GRAFIK GARIS PROGRAM & PROSES VIP
// ============================================================================

let chartAiProgramInstance = null;
let chartAiProsesVipInstance = null;
let aiStatusFilterAktif = 'ALL';
let aiJenisSubFilter = 'ALL';

function setFilterStatusAI(status) {
  aiStatusFilterAktif = status;
  document.querySelectorAll('.ai-status-btn').forEach(btn => {
    btn.className = 'ai-status-btn rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-700';
  });
  const btnId = status === 'ALL' ? 'btn-ai-status-ALL' : (status === 'TERKONTRAK' ? 'btn-ai-status-TERKONTRAK' : 'btn-ai-status-PROSES');
  const activeBtn = document.getElementById(btnId);
  if (activeBtn) {
    activeBtn.className = 'ai-status-btn rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white';
  }
  renderDashboardAI();
}

function normalisasiNamaProgram(nama) {
  const clean = (nama || 'Lainnya').trim().replace(/\s+/g, ' ');
  return clean
    .toLowerCase()
    .split(' ')
    .map(w => (w === 'dan' ? 'dan' : (w === 'k3l' || w === 'jtm' || w === 'jtr' || w === 'gi' ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))))
    .join(' ');
}

function renderDashboardAI() {
  const allData = window.dataAI || [];

  const selProg = document.getElementById('filter-ai-program');
  const selVend = document.getElementById('filter-ai-vendor');
  if (selProg && selProg.options.length <= 1 && allData.length > 0) {
    const progs = [...new Set(allData.map(r => normalisasiNamaProgram(r.program_utama)))].sort();
    selProg.innerHTML = `<option value="ALL">Semua Program Utama (${progs.length})</option>` +
      progs.map(p => `<option value="${p}">${p}</option>`).join('');
  }
  if (selVend && selVend.options.length <= 1 && allData.length > 0) {
    const vends = [...new Set(allData.map(r => (r.vendor_name || '').trim()).filter(Boolean))].sort();
    selVend.innerHTML = `<option value="ALL">Semua Vendor Kontrak AI (${vends.length})</option>` +
      vends.map(v => `<option value="${v}">${v}</option>`).join('');
  }

  const fProg = selProg?.value || 'ALL';
  const fVend = selVend?.value || 'ALL';

  const filtered = allData.filter(r => {
    const st = (r.status_kontrak || '').toUpperCase();
    if (aiStatusFilterAktif === 'TERKONTRAK' && !st.includes('TERKONTRAK')) return false;
    if (aiStatusFilterAktif === 'PROSES KONTRAK' && st.includes('TERKONTRAK')) return false;
    if (fProg !== 'ALL' && normalisasiNamaProgram(r.program_utama) !== fProg) return false;
    if (fVend !== 'ALL' && (r.vendor_name || '').trim() !== fVend) return false;
    return true;
  });

  let totalKontrakAmandemen = 0;
  let totalTagihan = 0;
  let totalBayarValid = 0;
  let totalOutstanding = 0;
  let countAnomaliBayarTanpaTagihan = 0;
  let countTerkontrak = 0;

  const mapProgram = {};
  const mapProsesVip = {
    'IPMS': 0,
    'Proses VIP': 0,
    'On Progress': 0,
    'Pemberkasan Vendor': 0,
    'Terbayar': 0,
    'Belum Masuk VIP (Blanks)': 0
  };

  const today = new Date();
  const kontrakMendekatiAkhir = [];

  filtered.forEach(r => {
    const kontrak = Number(r.nilai_kontrak_setelah_amandemen || r.nilai_kontrak) || 0;
    const tagihan = Number(r.total_nilai_tagihan) || 0;
    const bayar = Number(r.total_realisasi_bayar) || 0;
    const stKontrak = (r.status_kontrak || '').toUpperCase();
    const prog = normalisasiNamaProgram(r.program_utama);
    const proses = (r.proses_vip || '').trim();
    const isSudahTerbayar = proses.toLowerCase().includes('terbayar');

    if (stKontrak.includes('TERKONTRAK')) countTerkontrak++;

    totalKontrakAmandemen += kontrak;
    totalTagihan += tagihan;

    if (bayar > 0 && tagihan === 0) {
      countAnomaliBayarTanpaTagihan++;
    } else {
      totalBayarValid += bayar;
    }

    const outItem = Math.max(0, kontrak - bayar);
    totalOutstanding += outItem;

    if (!mapProgram[prog]) {
      mapProgram[prog] = { kontrak: 0, bayar: 0, tagihan: 0, fisikSum: 0, count: 0 };
    }
    mapProgram[prog].kontrak += kontrak;
    mapProgram[prog].bayar += bayar;
    mapProgram[prog].tagihan += tagihan;
    mapProgram[prog].fisikSum += Number(r.progres_fisik_pct) || 0;
    mapProgram[prog].count += 1;

    if (!proses) mapProsesVip['Belum Masuk VIP (Blanks)'] += 1;
    else if (mapProsesVip[proses] !== undefined) mapProsesVip[proses] += 1;
    else mapProsesVip[proses] = (mapProsesVip[proses] || 0) + 1;

    // Peringatan H-14 Akhir Kontrak: HANYA untuk kontrak yang Proses VIP-nya BELUM Terbayar
    if (r.tgl_akhir_kontrak && outItem > 0 && !isSudahTerbayar) {
      const tglAkhir = new Date(r.tgl_akhir_kontrak);
      const diffDays = Math.ceil((tglAkhir - today) / (1000 * 60 * 60 * 24));
      if (diffDays <= 14) {
        kontrakMendekatiAkhir.push({ no: r.no_kontrak, vendor: r.vendor_name, sisaHari: diffDays, tgl: r.tgl_akhir_kontrak });
      }
    }
  });

  // Render Banner Peringatan H-14 Akhir Kontrak
  const warnBox = document.getElementById('ai-warning-container');
  if (warnBox) {
    if (kontrakMendekatiAkhir.length > 0) {
      const topList = kontrakMendekatiAkhir.slice(0, 3).map(k =>
        `${k.no} (${k.vendor || '-'} • ${k.sisaHari < 0 ? 'Lewat ' + Math.abs(k.sisaHari) + ' hari' : 'H-' + k.sisaHari})`
      ).join(' | ');
      warnBox.innerHTML = `
        <div class="rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 flex items-center justify-between gap-2">
          <span>🚨 <strong>PERINGATAN MASA KONTRAK AI:</strong> Terdapat <strong>${kontrakMendekatiAkhir.length} kontrak</strong> belum lunas (di luar status Terbayar) mendekati/melewati tanggal akhir (${topList}).</span>
          <button onclick="bukaHalaman('ai-list', 'BELUM_TERBAYAR')" class="shrink-0 rounded bg-amber-600 px-2.5 py-1 text-[10px] font-bold text-white">Cek Kontrak</button>
        </div>
      `;
    } else {
      warnBox.innerHTML = '';
    }
  }

  // Update 3 Bubble Utama AI
  const pctBayar = totalTagihan > 0 ? ((totalBayarValid / totalTagihan) * 100).toFixed(1) : '0.0';
  document.getElementById('ai-card-kontrak-rp').textContent = formatRupiah(totalKontrakAmandemen);
  document.getElementById('ai-card-kontrak-count').textContent = `${filtered.length} PAKET KONTRAK (${countTerkontrak} Terkontrak)`;

  document.getElementById('ai-card-bayar-rp').textContent = formatRupiah(totalBayarValid);
  document.getElementById('ai-card-bayar-pct').textContent = `${pctBayar}%`;
  document.getElementById('ai-card-tagihan-rp').textContent = formatRupiah(totalTagihan);

  const anomaliBadge = document.getElementById('ai-anomali-badge');
  if (anomaliBadge) {
    if (countAnomaliBayarTanpaTagihan > 0) {
      anomaliBadge.classList.remove('hidden');
      anomaliBadge.textContent = `⚠️ Data Tidak Lengkap: ${countAnomaliBayarTanpaTagihan} kontrak ada Realisasi Bayar tanpa Nilai Tagihan (dikecualikan dari % bayar)`;
    } else {
      anomaliBadge.classList.add('hidden');
    }
  }

  document.getElementById('ai-card-outstanding-rp').textContent = formatRupiah(totalOutstanding);

  // === GRAFIK 1: DIAGRAM GARIS REALISASI PER PROGRAM UTAMA AI ===
  const progLabels = Object.keys(mapProgram).sort((a, b) => mapProgram[b].kontrak - mapProgram[a].kontrak);
  if (chartAiProgramInstance) chartAiProgramInstance.destroy();
  const ctxProg = document.getElementById('chartAiProgram').getContext('2d');

  chartAiProgramInstance = new Chart(ctxProg, {
    type: 'line',
    data: {
      labels: progLabels,
      datasets: [
        {
          label: 'Nilai Kontrak (Miliar)',
          data: progLabels.map(p => Number((mapProgram[p].kontrak / 1e9).toFixed(2))),
          borderColor: '#0ea5e9',
          backgroundColor: 'rgba(14, 165, 233, 0.16)',
          borderWidth: 2.5,
          pointBackgroundColor: '#0ea5e9',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 1.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.3
        },
        {
          label: 'Realisasi Bayar (Miliar)',
          data: progLabels.map(p => Number((mapProgram[p].bayar / 1e9).toFixed(2))),
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.20)',
          borderWidth: 2.5,
          pointBackgroundColor: '#10b981',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 1.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.3
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      onClick: (evt, elements) => {
        if (elements.length > 0) {
          const selectedProg = progLabels[elements[0].index];
          bukaHalaman('ai-list', 'ALL');
          const searchEl = document.getElementById('ai-search-input');
          if (searchEl) {
            searchEl.value = selectedProg;
            renderTabelAI();
          }
        }
      },
      plugins: {
        legend: { labels: { color: '#d4d4d8', font: { size: 10, weight: 'bold' }, usePointStyle: true } },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: Rp ${ctx.parsed.y.toLocaleString('id-ID')} Miliar`
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(39, 39, 42, 0.5)' },
          ticks: { color: '#a1a1aa', font: { size: 9 }, maxRotation: 35, minRotation: 25 }
        },
        y: {
          beginAtZero: true,
          grid: { color: '#27272a' },
          ticks: {
            color: '#a1a1aa',
            font: { size: 10 },
            callback: (val) => `${val} M`
          }
        }
      }
    }
  });

  // === KOLOM TENGAH: PROGRESS FISIK & KEUANGAN PER PROGRAM ===
  const progListEl = document.getElementById('ai-program-progress-list');
  if (progListEl) {
    progListEl.innerHTML = progLabels.map(p => {
      const item = mapProgram[p];
      const pctKeu = item.kontrak > 0 ? Math.min(100, (item.bayar / item.kontrak) * 100).toFixed(0) : 0;
      const avgFisik = item.count > 0 ? (item.fisikSum / item.count).toFixed(0) : 0;
      return `
        <div class="rounded-lg border border-zinc-800 bg-zinc-950/70 p-2.5">
          <div class="flex items-center justify-between font-semibold text-white">
            <span class="truncate pr-2" title="${p}">${p} (${item.count} Kontrak)</span>
            <span class="text-emerald-400 shrink-0">${pctKeu}% Terbayar</span>
          </div>
          <div class="mt-1 flex justify-between text-[10px] text-zinc-400">
            <span>Kontrak: ${formatRupiah(item.kontrak)}</span>
            <span>Avg Fisik: ${avgFisik}%</span>
          </div>
          <div class="mt-1.5 h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
            <div class="h-full bg-emerald-500" style="width: ${pctKeu}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  // === GRAFIK 3: VOLUME PROSES VIP KONTRAK AI ===
  const vipLabels = Object.keys(mapProsesVip);
  const vipColors = ['#38bdf8', '#818cf8', '#f59e0b', '#ec4899', '#10b981', '#71717a'];
  if (chartAiProsesVipInstance) chartAiProsesVipInstance.destroy();
  const ctxVipAi = document.getElementById('chartAiProsesVip').getContext('2d');

  chartAiProsesVipInstance = new Chart(ctxVipAi, {
    type: 'bar',
    data: {
      labels: vipLabels,
      datasets: [{
        label: 'Jumlah Kontrak',
        data: vipLabels.map(k => mapProsesVip[k]),
        backgroundColor: vipColors,
        borderRadius: 4
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      onClick: (evt, elements) => {
        if (elements.length > 0) {
          const idx = elements[0].index;
          const label = vipLabels[idx];
          bukaDetailAIDariGrafik(label.includes('Blanks') ? 'BLANKS' : label);
        }
      },
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: '#27272a' }, ticks: { color: '#a1a1aa' } },
        y: { grid: { display: false }, ticks: { color: '#f4f4f5', font: { size: 10 } } }
      }
    }
  });

  const selProses = document.getElementById('ai-table-filter-proses');
  if (selProses) {
    selProses.innerHTML = `<option value="ALL">Semua Proses VIP</option>` +
      vipLabels.map(l => `<option value="${l.includes('Blanks') ? 'BLANKS' : l}">${l} (${mapProsesVip[l]})</option>`).join('');
  }
}

function bukaDetailAIDariGrafik(prosesVip) {
  bukaHalaman('ai-list', 'ALL');
  const selProses = document.getElementById('ai-table-filter-proses');
  if (selProses) selProses.value = prosesVip;
  renderTabelAI();
}

function renderTabelAI() {
  const data = window.dataAI || [];
  const fJenis = document.getElementById('ai-table-filter-jenis')?.value || 'ALL';
  const fProses = document.getElementById('ai-table-filter-proses')?.value || 'ALL';
  const kw = (document.getElementById('ai-search-input')?.value || '').toLowerCase();

  const filtered = data.filter(r => {
    const kontrak = Number(r.nilai_kontrak_setelah_amandemen || r.nilai_kontrak) || 0;
    const bayar = Number(r.total_realisasi_bayar) || 0;
    const out = Math.max(0, kontrak - bayar);
    const proses = (r.proses_vip || '').trim();
    const isSudahTerbayar = proses.toLowerCase().includes('terbayar');

    if (aiJenisSubFilter === 'BELUM_TERBAYAR' && (out <= 0 || isSudahTerbayar)) return false;
    if (fJenis !== 'ALL' && (r.jenis || '').toLowerCase() !== fJenis.toLowerCase()) return false;
    if (fProses === 'BLANKS' && proses !== '') return false;
    if (fProses !== 'ALL' && fProses !== 'BLANKS' && proses !== fProses) return false;

    if (kw) {
      const gabung = `${r.no_kontrak} ${r.no_prk} ${r.program_utama} ${r.vendor_name} ${r.uraian_pekerjaan}`.toLowerCase();
      if (!gabung.includes(kw)) return false;
    }
    return true;
  });

  const tbody = document.getElementById('tbody-ai');
  if (!tbody) return;
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="13" class="p-6 text-center text-zinc-500">Tidak ada kontrak AI yang sesuai filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(r => {
    const kontrak = Number(r.nilai_kontrak_setelah_amandemen || r.nilai_kontrak) || 0;
    const tagihan = Number(r.total_nilai_tagihan) || 0;
    const bayar = Number(r.total_realisasi_bayar) || 0;
    const out = Math.max(0, kontrak - bayar);

    return `
      <tr class="hover:bg-zinc-900/90">
        <td class="p-2.5">
          <button onclick="bukaModalEditAI('${r.no_kontrak}')" class="rounded bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-500">
            ✏️ Edit
          </button>
        </td>
        <td class="p-2.5 font-mono text-white">${r.no_kontrak || '-'}</td>
        <td class="p-2.5"><span class="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-bold ${r.jenis === 'Lanjutan' ? 'text-amber-400' : 'text-sky-400'}">${r.jenis || 'Murni'}</span></td>
        <td class="p-2.5 text-zinc-300">${normalisasiNamaProgram(r.program_utama)}</td>
        <td class="p-2.5 font-semibold text-white">${r.vendor_name || '-'}</td>
        <td class="p-2.5 max-w-xs truncate text-zinc-300" title="${r.uraian_pekerjaan || ''}">${r.uraian_pekerjaan || '-'}</td>
        <td class="p-2.5 text-zinc-400">${r.tgl_akhir_kontrak || '-'}</td>
        <td class="p-2.5 text-right font-semibold text-sky-400">${formatRupiah(kontrak)}</td>
        <td class="p-2.5 text-right text-zinc-200">${formatRupiah(tagihan)}</td>
        <td class="p-2.5 text-right font-bold text-emerald-400">${formatRupiah(bayar)}</td>
        <td class="p-2.5 text-right font-bold ${out > 0 ? 'text-rose-400' : 'text-zinc-500'}">${formatRupiah(out)}</td>
        <td class="p-2.5 text-zinc-300">${r.proses_vip || '<span class="text-zinc-500">(Blanks)</span>'}</td>
        <td class="p-2.5 text-zinc-400">${r.status_berkas || '-'}</td>
      </tr>
    `;
  }).join('');
}
