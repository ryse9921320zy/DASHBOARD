// ============================================================================
// MODUL MONITORING AI (ANGGARAN INVESTASI UP3 MUARA BUNGO)
// ============================================================================

let filterStatusAI = 'ALL'; // 'ALL' | 'TERKONTRAK' | 'PROSES KONTRAK'
let aiJenisSubFilter = 'ALL'; // 'ALL' | 'Murni' | 'Lanjutan' | 'BELUM_TERBAYAR'
let chartAiProgramInstance = null;
let chartAiProsesVipInstance = null;

function setFilterStatusAI(status) {
  filterStatusAI = status;
  document.querySelectorAll('.ai-status-btn').forEach(btn => {
    btn.classList.remove('bg-emerald-600', 'text-white');
    btn.classList.add('bg-zinc-800', 'text-zinc-300');
  });
  const activeBtn = document.getElementById(
    status === 'ALL' ? 'btn-ai-status-ALL' :
    status === 'TERKONTRAK' ? 'btn-ai-status-TERKONTRAK' : 'btn-ai-status-PROSES'
  );
  if (activeBtn) {
    activeBtn.classList.remove('bg-zinc-800', 'text-zinc-300');
    activeBtn.classList.add('bg-emerald-600', 'text-white');
  }
  renderDashboardAI();
}

function renderDashboardAI() {
  const allData = window.dataAI || [];

  // Isi opsi dropdown Program Utama & Vendor secara dinamis
  const progSet = [...new Set(allData.map(r => (r.program_utama || '').trim()).filter(Boolean))].sort();
  const vendSet = [...new Set(allData.map(r => (r.vendor_name || '').trim()).filter(Boolean))].sort();

  const selProg = document.getElementById('filter-ai-program');
  const selVend = document.getElementById('filter-ai-vendor');
  if (selProg && selProg.options.length <= 1) {
    selProg.innerHTML = `<option value="ALL">Semua Program Utama (${progSet.length})</option>` +
      progSet.map(p => `<option value="${p}">${p}</option>`).join('');
  }
  if (selVend && selVend.options.length <= 1) {
    selVend.innerHTML = `<option value="ALL">Semua Vendor Kontrak AI (${vendSet.length})</option>` +
      vendSet.map(v => `<option value="${v}">${v}</option>`).join('');
  }

  const fProg = selProg ? selProg.value : 'ALL';
  const fVend = selVend ? selVend.value : 'ALL';

  const filtered = allData.filter(r => {
    const st = (r.status_kontrak || '').toUpperCase();
    if (filterStatusAI === 'TERKONTRAK' && !st.includes('TERKONTRAK')) return false;
    if (filterStatusAI === 'PROSES KONTRAK' && st.includes('TERKONTRAK')) return false;
    if (fProg !== 'ALL' && (r.program_utama || '').trim() !== fProg) return false;
    if (fVend !== 'ALL' && (r.vendor_name || '').trim() !== fVend) return false;
    return true;
  });

  let totalKontrakAmandemen = 0;
  let totalTagihan = 0;
  let realisasiBayarValid = 0;
  let jumlahAnomaliBayarTanpaTagihan = 0;
  const kontrakLewatTanggal = [];
  const todayStr = new Date().toISOString().slice(0, 10);

  const mapProgram = {};
  const mapProsesVip = {
    'IPMS': 0,
    'Proses VIP': 0,
    'On Progress': 0,
    'Pemberkasan Vendor': 0,
    'Terbayar': 0,
    'Belum Masuk VIP (Blanks)': 0
  };

  filtered.forEach(r => {
    const kontrak = Number(r.nilai_kontrak_setelah_amandemen) || Number(r.nilai_kontrak) || 0;
    const tagihan = Number(r.total_nilai_tagihan) || 0;
    const bayar = Number(r.total_realisasi_bayar) || 0;

    totalKontrakAmandemen += kontrak;
    totalTagihan += tagihan;

    // Validasi: Jika kolom realisasi bayar terisi tetapi nilai tagihannya 0/kosong, beri notif data tidak lengkap
    if (bayar > 0 && tagihan <= 0) {
      jumlahAnomaliBayarTanpaTagihan++;
    } else {
      realisasiBayarValid += bayar;
    }

    // Cek tanggal akhir kontrak yang sudah lewat hari berjalan & pembayaran belum lunas
    if (r.tgl_akhir_kontrak && r.tgl_akhir_kontrak < todayStr && bayar < kontrak && kontrak > 0) {
      kontrakLewatTanggal.push(r);
    }

    // Rekap per Program Utama
    const prog = (r.program_utama || 'Lainnya').trim();
    if (!mapProgram[prog]) mapProgram[prog] = { kontrak: 0, bayar: 0, fisikSum: 0, count: 0 };
    mapProgram[prog].kontrak += kontrak;
    mapProgram[prog].bayar += (bayar > 0 && tagihan <= 0) ? 0 : bayar;
    mapProgram[prog].fisikSum += Number(r.progres_fisik_pct) || 0;
    mapProgram[prog].count += 1;

    // Rekap Volume Proses VIP (sesuai kategori filter Excel)
    const pv = (r.proses_vip || '').trim().toLowerCase();
    if (!pv) mapProsesVip['Belum Masuk VIP (Blanks)']++;
    else if (pv.includes('ipms')) mapProsesVip['IPMS']++;
    else if (pv.includes('proses vip')) mapProsesVip['Proses VIP']++;
    else if (pv.includes('on progress')) mapProsesVip['On Progress']++;
    else if (pv.includes('pemberkasan')) mapProsesVip['Pemberkasan Vendor']++;
    else if (pv.includes('terbayar') || pv.includes('lunas')) mapProsesVip['Terbayar']++;
    else mapProsesVip['Proses VIP']++;
  });

  // Bubble 1: Nilai Kontrak AI Setelah Amandemen
  document.getElementById('ai-card-kontrak-rp').textContent = formatRupiah(totalKontrakAmandemen);
  document.getElementById('ai-card-kontrak-count').textContent = `${filtered.length} PAKET KONTRAK`;

  // Bubble 2: Total Tagihan & Realisasi Bayar Valid
  const pctBayarReal = totalKontrakAmandemen > 0 ? ((realisasiBayarValid / totalKontrakAmandemen) * 100).toFixed(1) : '0.0';
  document.getElementById('ai-card-bayar-rp').textContent = formatRupiah(realisasiBayarValid);
  document.getElementById('ai-card-bayar-pct').textContent = `${pctBayarReal}%`;
  document.getElementById('ai-card-tagihan-rp').textContent = formatRupiah(totalTagihan);

  const anomaliBadge = document.getElementById('ai-anomali-badge');
  if (jumlahAnomaliBayarTanpaTagihan > 0) {
    anomaliBadge.classList.remove('hidden');
    anomaliBadge.textContent = `⚠️ Data Tidak Lengkap: ${jumlahAnomaliBayarTanpaTagihan} kontrak ada Realisasi Bayar tanpa Nilai Tagihan (dikecualikan dari % bayar)`;
  } else {
    anomaliBadge.classList.add('hidden');
  }

  // Bubble 3: Nilai Outstanding = Kontrak Amandemen - Realisasi Bayar
  const nilaiOutstanding = Math.max(0, totalKontrakAmandemen - realisasiBayarValid);
  document.getElementById('ai-card-outstanding-rp').textContent = formatRupiah(nilaiOutstanding);

  // Banner Warning: Tanggal Akhir Kontrak Lewat & Belum Lunas + Anomali Data
  const warnBox = document.getElementById('ai-warning-container');
  let warnHtml = '';
  if (kontrakLewatTanggal.length > 0) {
    warnHtml += `
      <div onclick="bukaHalaman('ai-list', 'KEDALUWARSA')" class="cursor-pointer rounded-xl border border-amber-500/50 bg-amber-500/15 p-3 text-xs text-amber-200 flex items-center justify-between">
        <span>⚠️ <strong>PERINGATAN MASA KONTRAK:</strong> Terdapat <strong>${kontrakLewatTanggal.length} kontrak AI</strong> yang melewati Tanggal Akhir Kontrak per hari ini (${todayStr}) namun pembayarannya belum selesai!</span>
        <span class="underline font-bold">Lihat & Edit Kontrak →</span>
      </div>`;
  }
  if (jumlahAnomaliBayarTanpaTagihan > 0) {
    warnHtml += `
      <div onclick="bukaHalaman('ai-list', 'ANOMALI_TAGIHAN')" class="cursor-pointer rounded-xl border border-rose-500/50 bg-rose-500/15 p-3 text-xs text-rose-200 flex items-center justify-between">
        <span>🚨 <strong>NOTIFIKASI VALIDASI DATA:</strong> Terdapat <strong>${jumlahAnomaliBayarTanpaTagihan} kontrak</strong> dengan kolom Realisasi Bayar terisi tetapi Nilai Tagihan masih kosong/0.</span>
        <span class="underline font-bold">Perbaiki Data →</span>
      </div>`;
  }
  warnBox.innerHTML = warnHtml;

  // Grafik 1: Realisasi per Program Utama AI
  const progLabels = Object.keys(mapProgram);
  if (chartAiProgramInstance) chartAiProgramInstance.destroy();
  chartAiProgramInstance = new Chart(document.getElementById('chartAiProgram').getContext('2d'), {
    type: 'bar',
    data: {
      labels: progLabels,
      datasets: [
        { label: 'Nilai Kontrak (Miliar)', data: progLabels.map(p => +(mapProgram[p].kontrak / 1e9).toFixed(2)), backgroundColor: '#0ea5e9' },
        { label: 'Realisasi Bayar (Miliar)', data: progLabels.map(p => +(mapProgram[p].bayar / 1e9).toFixed(2)), backgroundColor: '#10b981' }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { ticks: { color: '#a1a1aa', font: { size: 10 } }, grid: { display: false } },
        y: { ticks: { color: '#a1a1aa', font: { size: 10 } }, grid: { color: '#27272a' } }
      }
    }
  });

  // Panel 2: Monitoring Program Utama (Progress Fisik & Keuangan)
  const progListEl = document.getElementById('ai-program-progress-list');
  progListEl.innerHTML = progLabels.map(p => {
    const item = mapProgram[p];
    const pctKeu = item.kontrak > 0 ? ((item.bayar / item.kontrak) * 100).toFixed(0) : 0;
    const avgFisik = item.count > 0 ? (item.fisikSum / item.count).toFixed(0) : 0;
    return `
      <div class="rounded-lg border border-zinc-800 bg-zinc-950/80 p-2.5">
        <div class="flex justify-between font-bold text-white">
          <span>${p} (${item.count} Kontrak)</span>
          <span class="text-emerald-400">${pctKeu}% Terbayar</span>
        </div>
        <div class="mt-1 flex justify-between text-[10px] text-zinc-400">
          <span>Kontrak: ${formatRupiah(item.kontrak)}</span>
          <span>Avg Fisik: ${avgFisik}%</span>
        </div>
        <div class="mt-1.5 h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
          <div class="h-full bg-emerald-500" style="width: ${Math.min(100, pctKeu)}%"></div>
        </div>
      </div>
    `;
  }).join('');

  // Grafik 3: Volume Kontrak berdasarkan Proses VIP (Klik -> Detail Kontrak)
  const vipLabels = Object.keys(mapProsesVip);
  if (chartAiProsesVipInstance) chartAiProsesVipInstance.destroy();
  chartAiProsesVipInstance = new Chart(document.getElementById('chartAiProsesVip').getContext('2d'), {
    type: 'bar',
    data: {
      labels: vipLabels,
      datasets: [{
        label: 'Jumlah Kontrak',
        data: vipLabels.map(k => mapProsesVip[k]),
        backgroundColor: ['#8b5cf6', '#0ea5e9', '#f59e0b', '#ec4899', '#10b981', '#52525b'],
        borderRadius: 5
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      onClick: (evt, elems) => {
        if (elems.length > 0) {
          const prosesDipilih = vipLabels[elems[0].index];
          bukaHalaman('ai-list', 'ALL');
          const selProses = document.getElementById('ai-table-filter-proses');
          if (selProses) {
            selProses.value = prosesDipilih;
            renderTabelAI();
          }
        }
      },
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#a1a1aa' }, grid: { color: '#27272a' } },
        y: { ticks: { color: '#f4f4f5', font: { size: 10 } }, grid: { display: false } }
      }
    }
  });
}

function renderTabelAI() {
  const data = window.dataAI || [];
  const todayStr = new Date().toISOString().slice(0, 10);
  const fJenis = document.getElementById('ai-table-filter-jenis')?.value || 'ALL';
  const fProses = document.getElementById('ai-table-filter-proses')?.value || 'ALL';
  const keyword = (document.getElementById('ai-search-input')?.value || '').toLowerCase();

  // Isi opsi dropdown proses VIP di tabel AI
  const selProses = document.getElementById('ai-table-filter-proses');
  if (selProses && selProses.options.length <= 1) {
    ['IPMS', 'Proses VIP', 'On Progress', 'Pemberkasan Vendor', 'Terbayar', 'Belum Masuk VIP (Blanks)'].forEach(opt => {
      selProses.innerHTML += `<option value="${opt}">${opt}</option>`;
    });
  }

  const filtered = data.filter(r => {
    const kontrak = Number(r.nilai_kontrak_setelah_amandemen) || Number(r.nilai_kontrak) || 0;
    const tagihan = Number(r.total_nilai_tagihan) || 0;
    const bayar = Number(r.total_realisasi_bayar) || 0;
    const jenis = (r.jenis || '').toLowerCase();
    const pv = (r.proses_vip || '').trim().toLowerCase();

    if (aiJenisSubFilter === 'Murni' && !jenis.includes('murni')) return false;
    if (aiJenisSubFilter === 'Lanjutan' && !jenis.includes('lanjutan')) return false;
    if (aiJenisSubFilter === 'BELUM_TERBAYAR' && bayar >= kontrak && kontrak > 0) return false;
    if (aiJenisSubFilter === 'KEDALUWARSA' && !(r.tgl_akhir_kontrak && r.tgl_akhir_kontrak < todayStr && bayar < kontrak)) return false;
    if (aiJenisSubFilter === 'ANOMALI_TAGIHAN' && !(bayar > 0 && tagihan <= 0)) return false;

    if (fJenis !== 'ALL' && !jenis.includes(fJenis.toLowerCase())) return false;
    if (fProses !== 'ALL') {
      if (fProses === 'Belum Masuk VIP (Blanks)' && pv !== '') return false;
      if (fProses !== 'Belum Masuk VIP (Blanks)' && !pv.includes(fProses.toLowerCase())) return false;
    }

    if (keyword) {
      const gabung = `${r.no_kontrak} ${r.no_prk} ${r.vendor_name} ${r.uraian_pekerjaan} ${r.program_utama}`.toLowerCase();
      if (!gabung.includes(keyword)) return false;
    }
    return true;
  });

  const tbody = document.getElementById('tbody-ai');
  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="13" class="p-6 text-center text-zinc-500">Tidak ada data kontrak AI yang sesuai filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(r => {
    const kontrak = Number(r.nilai_kontrak_setelah_amandemen) || Number(r.nilai_kontrak) || 0;
    const tagihan = Number(r.total_nilai_tagihan) || 0;
    const bayar = Number(r.total_realisasi_bayar) || 0;
    const outstanding = Math.max(0, kontrak - bayar);
    const isExpired = r.tgl_akhir_kontrak && r.tgl_akhir_kontrak < todayStr && bayar < kontrak;
    const isAnomali = bayar > 0 && tagihan <= 0;

    return `
      <tr class="hover:bg-zinc-900/90 ${isExpired ? 'bg-amber-950/20' : ''}">
        <td class="p-2.5">
          <button onclick="bukaModalEditAI('${r.no_kontrak}')" class="rounded bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-500">
            ✏️ Edit
          </button>
        </td>
        <td class="p-2.5 font-mono font-bold text-white">${r.no_kontrak || '-'}</td>
        <td class="p-2.5 text-zinc-300">${r.jenis || '-'}</td>
        <td class="p-2.5 text-sky-400 font-semibold">${r.program_utama || '-'}</td>
        <td class="p-2.5 font-semibold text-white">${r.vendor_name || '-'}</td>
        <td class="p-2.5 max-w-xs truncate text-zinc-300" title="${r.uraian_pekerjaan || ''}">${r.uraian_pekerjaan || '-'}</td>
        <td class="p-2.5 ${isExpired ? 'text-amber-400 font-bold' : 'text-zinc-400'}">${r.tgl_akhir_kontrak || '-'} ${isExpired ? '⚠️' : ''}</td>
        <td class="p-2.5 text-right font-semibold text-white">${formatRupiah(kontrak)}</td>
        <td class="p-2.5 text-right ${isAnomali ? 'text-rose-400 font-bold' : 'text-zinc-300'}">${formatRupiah(tagihan)} ${isAnomali ? '🚨' : ''}</td>
        <td class="p-2.5 text-right font-bold text-emerald-400">${formatRupiah(bayar)}</td>
        <td class="p-2.5 text-right font-bold text-rose-400">${formatRupiah(outstanding)}</td>
        <td class="p-2.5 text-zinc-300">${r.proses_vip || '(Blanks)'}</td>
        <td class="p-2.5 text-zinc-400">${r.status_berkas || '-'}</td>
      </tr>
    `;
  }).join('');
}
