// ============================================================================
// MODUL MONITORING VIP & PEMETAAN 32 STATUS BPM UP3 MUARA BUNGO
// ============================================================================

const MATRIX_BPM_VIP = [
  { no: 1, update: "Hardcopy Belum diterima di KU", latest: "Persetujuan User Sudah Disetujui", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 2, update: "Hardcopy Belum diterima di KU", latest: "Rekomendasi Pembayaran Sudah Diverifikasi", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 3, update: "Menunggu Pembayaran", latest: "Tagihan sudah Diverifikasi di Keuangan Pusat", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 4, update: "Menunggu Pembayaran", latest: "Rekomendasi Pembayaran Sudah Disetujui", hardcopy: "Hardcopy Tagihan Sudah Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 5, update: "Menunggu Pembayaran", latest: "Rekomendasi Pembayaran Sudah Disetujui", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 6, update: "Menunggu Persetujuan Hardcopy (User TL Keu)", latest: "Rekomendasi Pembayaran Sudah Disetujui", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 7, update: "Menunggu Persetujuan MUP3", latest: "Persetujuan User Sudah Diverifikasi", hardcopy: "", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 8, update: "Menunggu Verifikasi PLN Pusat", latest: "Persetujuan User Sudah Disetujui", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 9, update: "Pengajuan Tagihan Oleh Vendor", latest: "Dokumen Tagihan Sudah Disubmit", hardcopy: "", tax: "" },
  { no: 10, update: "Pengajuan Tagihan Oleh Vendor", latest: "Dokumen Tagihan Sedang Didraf", hardcopy: "", tax: "" },
  { no: 11, update: "Persetujuan User Perlu Di periksa kembali", latest: "Persetujuan User Perlu Diperiksa Kembali", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 12, update: "Persetujuan User Sedang di Draft (User TL - Berkas tagihan baru)", latest: "Persetujuan User Sedang Didraf", hardcopy: "", tax: "" },
  { no: 13, update: "Persetujuan User Sedang di Draft (User TL - Berkas tagihan baru)", latest: "Persetujuan User Sedang Didraf", hardcopy: "", tax: "Informasi Pajak Belum Diverifikasi" },
  { no: 14, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Persetujuan User Perlu Diperbaharui", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Ditolak" },
  { no: 15, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Persetujuan User Sedang Didraf", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 16, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Persetujuan User Perlu Diperbaharui", hardcopy: "", tax: "Informasi Pajak Ditolak" },
  { no: 17, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Tagihan Ditolak di Keuangan Pusat", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 18, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Persetujuan User Perlu Diperbaharui", hardcopy: "", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 19, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Dokumen Tagihan Perlu Diperbaharui", hardcopy: "", tax: "" },
  { no: 20, update: "Persetujuan User Sudah Didraf (Menunggu Approve Asman Terkait)", latest: "Persetujuan User Sudah Didraf", hardcopy: "", tax: "Informasi Pajak Belum Diverifikasi" },
  { no: 21, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Dokumen Tagihan Ditolak", hardcopy: "", tax: "" },
  { no: 22, update: "Tagihan Ditolak keuangan Pusat", latest: "Tagihan Ditolak di Keuangan Pusat", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 23, update: "Tagihan Ditolak keuangan Unit", latest: "Tagihan Ditolak di Keuangan Pusat", hardcopy: "Hardcopy Tagihan Ditolak", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 24, update: "Persetujuan Asman KU", latest: "Persetujuan User Sudah Disetujui", hardcopy: "Hardcopy Tagihan Sudah Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 25, update: "Menunggu Approval UID", latest: "Rekomendasi Pembayaran Sudah Didraf", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 26, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Persetujuan User Perlu Diperiksa Kembali", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 27, update: "Verifikasi TAX Admin (KU)", latest: "Persetujuan User Sudah Diverifikasi", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Belum Diverifikasi" },
  { no: 28, update: "Dokumen Tagihan Dibatalkan", latest: "Dokumen Tagihan Dibatalkan", hardcopy: "", tax: "" },
  { no: 29, update: "Terbayar", latest: "Pembayaran Lunas", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 30, update: "Terbayar", latest: "Pembayaran Lunas", hardcopy: "", tax: "" },
  { no: 31, update: "Verifikasi TAX Admin (KU)", latest: "Persetujuan User Sudah Diverifikasi", hardcopy: "", tax: "Informasi Pajak Belum Diverifikasi" },
  { no: 32, update: "Verifikasi TAX Admin (KU)", latest: "Persetujuan User Sudah Diverifikasi", hardcopy: "", tax: "Informasi Pajak Sedang Diverifikasi" }
];

let chartVipVendorInstance = null;
let vipSubFilterAktif = 'ALL';

// Pemetaan otomatis 3 kolom status VIP menjadi Update Status & Kategori BPM
function tentukanStatusBPM(row) {
  const l = (row.latest_submission_status || '').trim();
  const h = (row.hardcopy_submission_status || '').trim();
  const t = (row.tax_verification_status || '').trim();

  // Cari kecocokan persis di matriks 32 aturan
  const exact = MATRIX_BPM_VIP.find(m =>
    m.latest.toLowerCase() === l.toLowerCase() &&
    (m.hardcopy === '' || m.hardcopy.toLowerCase() === h.toLowerCase()) &&
    (m.tax === '' || m.tax.toLowerCase() === t.toLowerCase())
  );
  const updateStatus = exact ? exact.update : (l || 'Pengajuan Tagihan Oleh Vendor');

  const low = (updateStatus + ' ' + l + ' ' + h + ' ' + t).toLowerCase();
  let kategori = 'Proses Unit / Tax / Hardcopy';
  if (low.includes('lunas') || low.includes('terbayar')) {
    kategori = 'Terbayar';
  } else if (low.includes('ditolak') || low.includes('reject') || low.includes('perlu diperbaharui') || low.includes('perlu diperiksa') || low.includes('dibatalkan')) {
    kategori = 'Reject / Revisi';
  } else if (low.includes('pusat') || low.includes('mup3') || low.includes('uid') || low.includes('menunggu pembayaran')) {
    kategori = 'Verifikasi Pusat';
  }

  return { updateStatus, kategori };
}

function renderDashboardVIP() {
  const data = window.dataVIP || [];
  let totalTagihan = 0;
  let lunasRp = 0, lunasCount = 0;
  let pusatRp = 0, pusatCount = 0;
  let rejectRp = 0, rejectCount = 0;

  const mapVendor = {};

  data.forEach(r => {
    const nilai = Number(r.jumlah_tagihan_sesudah_ppn) || 0;
    const { updateStatus, kategori } = tentukanStatusBPM(r);
    const vName = (r.vendor_name || 'Internal / Non-Vendor').trim();

    totalTagihan += nilai;
    if (!mapVendor[vName]) {
      mapVendor[vName] = { Terbayar: 0, 'Verifikasi Pusat': 0, 'Proses Unit / Tax / Hardcopy': 0, 'Reject / Revisi': 0, totalNilai: 0, detailStatus: {} };
    }
    mapVendor[vName][kategori] += 1;
    mapVendor[vName].totalNilai += nilai;
    mapVendor[vName].detailStatus[updateStatus] = (mapVendor[vName].detailStatus[updateStatus] || 0) + 1;

    if (kategori === 'Terbayar') { lunasRp += nilai; lunasCount++; }
    else if (kategori === 'Verifikasi Pusat') { pusatRp += nilai; pusatCount++; }
    else if (kategori === 'Reject / Revisi') { rejectRp += nilai; rejectCount++; }
  });

  const pctLunas = totalTagihan > 0 ? ((lunasRp / totalTagihan) * 100).toFixed(1) : '0.0';

  document.getElementById('vip-card-lunas-rp').textContent = formatRupiah(lunasRp);
  document.getElementById('vip-card-lunas-pct').textContent = `${pctLunas}%`;
  document.getElementById('vip-card-lunas-count').textContent = `${lunasCount} SUBMISSION LUNAS`;
  document.getElementById('vip-card-lunas-bar').style.width = `${Math.min(100, pctLunas)}%`;

  document.getElementById('vip-card-pusat-rp').textContent = formatRupiah(pusatRp);
  document.getElementById('vip-card-pusat-count').textContent = `${pusatCount} Berkas`;

  document.getElementById('vip-card-reject-count').textContent = rejectCount;
  document.getElementById('vip-card-reject-rp').textContent = `${formatRupiah(rejectRp)} Perlu Perbaikan`;

  // Render Grafik Panjang Horizontal per Vendor (Tinggi dinamis sesuai jumlah vendor)
  const vendorLabels = Object.keys(mapVendor).sort((a, b) => mapVendor[b].totalNilai - mapVendor[a].totalNilai);
  const container = document.getElementById('vip-vendor-chart-container');
  container.style.height = `${Math.max(340, vendorLabels.length * 42)}px`;

  if (chartVipVendorInstance) chartVipVendorInstance.destroy();
  const ctx = document.getElementById('chartVipVendor').getContext('2d');

  chartVipVendorInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: vendorLabels,
      datasets: [
        { label: 'Terbayar', data: vendorLabels.map(v => mapVendor[v]['Terbayar']), backgroundColor: '#10b981', borderRadius: 4 },
        { label: 'Verifikasi Pusat', data: vendorLabels.map(v => mapVendor[v]['Verifikasi Pusat']), backgroundColor: '#0ea5e9', borderRadius: 4 },
        { label: 'Proses Unit / Tax / Hardcopy', data: vendorLabels.map(v => mapVendor[v]['Proses Unit / Tax / Hardcopy']), backgroundColor: '#f59e0b', borderRadius: 4 },
        { label: 'Reject / Revisi', data: vendorLabels.map(v => mapVendor[v]['Reject / Revisi']), backgroundColor: '#f43f5e', borderRadius: 4 }
      ]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      onClick: (evt, elements) => {
        if (elements.length > 0) {
          const idx = elements[0].index;
          const dsIdx = elements[0].datasetIndex;
          const selectedVendor = vendorLabels[idx];
          const tahapMap = ['Terbayar', 'Verifikasi Pusat', 'Proses Unit / Tax / Hardcopy', 'Reject / Revisi'];
          bukaDetailVIPDariGrafik(selectedVendor, tahapMap[dsIdx]);
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            afterBody: (items) => {
              const v = items[0].label;
              const det = mapVendor[v]?.detailStatus || {};
              return ['--- Rincian Status BPM ---', ...Object.entries(det).map(([k, jml]) => `• ${k}: ${jml} berkas`)];
            }
          }
        }
      },
      scales: {
        x: { stacked: true, grid: { color: '#27272a' }, ticks: { color: '#a1a1aa' } },
        y: { stacked: true, grid: { display: false }, ticks: { color: '#f4f4f5', font: { size: 11, weight: 'bold' } } }
      }
    }
  });

  // Isi dropdown filter vendor di halaman tabel VIP
  const selVendor = document.getElementById('vip-filter-vendor');
  if (selVendor) {
    const prev = selVendor.value;
    selVendor.innerHTML = `<option value="ALL">Semua Vendor (${vendorLabels.length})</option>` +
      vendorLabels.map(v => `<option value="${v}">${v}</option>`).join('');
    if (vendorLabels.includes(prev)) selVendor.value = prev;
  }
}

function bukaDetailVIPDariGrafik(vendorName, kategoriBpm) {
  bukaHalaman('vip-list', 'ALL');
  const selVendor = document.getElementById('vip-filter-vendor');
  const selBpm = document.getElementById('vip-filter-bpm');
  if (selVendor) selVendor.value = vendorName;
  if (selBpm && kategoriBpm) selBpm.value = kategoriBpm;
  renderTabelVIP();
}

function renderTabelVIP() {
  const data = window.dataVIP || [];
  const fVendor = document.getElementById('vip-filter-vendor')?.value || 'ALL';
  const fBpm = document.getElementById('vip-filter-bpm')?.value || 'ALL';
  const keyword = (document.getElementById('vip-search-input')?.value || '').toLowerCase();

  const filtered = data.filter(r => {
    const { kategori } = tentukanStatusBPM(r);
    const vName = (r.vendor_name || 'Internal / Non-Vendor').trim();
    const jenis = (r.transaction_type || '').toLowerCase();

    if (vipSubFilterAktif === 'FILTER_TERBAYAR' && kategori !== 'Terbayar') return false;
    if (vipSubFilterAktif === 'FILTER_PUSAT' && kategori !== 'Verifikasi Pusat') return false;
    if (vipSubFilterAktif === 'FILTER_REJECT' && kategori !== 'Reject / Revisi') return false;
    if (!['ALL', 'FILTER_TERBAYAR', 'FILTER_PUSAT', 'FILTER_REJECT'].includes(vipSubFilterAktif)) {
      if (!jenis.includes(vipSubFilterAktif.toLowerCase())) return false;
    }

    if (fVendor !== 'ALL' && vName !== fVendor) return false;
    if (fBpm !== 'ALL' && kategori !== fBpm) return false;

    if (keyword) {
      const gabung = `${r.submission_number} ${r.reference_agreement_no} ${r.vendor_name} ${r.work_definition} ${r.invoice_no}`.toLowerCase();
      if (!gabung.includes(keyword)) return false;
    }
    return true;
  });

  const tbody = document.getElementById('tbody-vip');
  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="13" class="p-6 text-center text-zinc-500">Tidak ada data VIP yang sesuai filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(r => {
    const { updateStatus, kategori } = tentukanStatusBPM(r);
    const badgeColor =
      kategori === 'Terbayar' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' :
      kategori === 'Verifikasi Pusat' ? 'bg-sky-500/20 text-sky-400 border-sky-500/40' :
      kategori === 'Reject / Revisi' ? 'bg-rose-500/20 text-rose-400 border-rose-500/40' :
      'bg-amber-500/20 text-amber-400 border-amber-500/40';

    return `
      <tr class="hover:bg-zinc-900/90">
        <td class="p-2.5">
          <button onclick="bukaModalEditVIP('${r.submission_number}')" class="rounded bg-sky-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-sky-500">
            ✏️ Edit
          </button>
        </td>
        <td class="p-2.5"><span class="rounded border px-2 py-0.5 text-[10px] font-semibold ${badgeColor}">${updateStatus}</span></td>
        <td class="p-2.5 font-mono text-white">${r.submission_number || '-'}</td>
        <td class="p-2.5 text-zinc-300">${r.transaction_type || '-'}</td>
        <td class="p-2.5 font-semibold text-white">${r.vendor_name || '-'}</td>
        <td class="p-2.5 font-mono text-zinc-300">${r.reference_agreement_no || '-'}</td>
        <td class="p-2.5 max-w-xs truncate text-zinc-300" title="${r.work_definition || ''}">${r.work_definition || '-'}</td>
        <td class="p-2.5 text-right font-bold text-emerald-400">${formatRupiah(r.jumlah_tagihan_sesudah_ppn)}</td>
        <td class="p-2.5 text-zinc-300">${r.latest_submission_status || '-'}</td>
        <td class="p-2.5 text-zinc-300">${r.hardcopy_submission_status || '-'}</td>
        <td class="p-2.5 text-zinc-300">${r.tax_verification_status || '-'}</td>
        <td class="p-2.5 text-zinc-400">${r.tanggal_pembayaran || '-'}</td>
        <td class="p-2.5 text-zinc-300">${r.catatan_tambahan || r.status_pemberkasan || '-'}</td>
      </tr>
    `;
  }).join('');
}

function renderTabelMatrixBPM() {
  const tbody = document.getElementById('tbody-bpm-matrix');
  if (!tbody) return;
  tbody.innerHTML = MATRIX_BPM_VIP.map(m => `
    <tr class="hover:bg-zinc-900/80">
      <td class="p-2.5 text-zinc-500">${m.no}</td>
      <td class="p-2.5 font-bold text-emerald-400">${m.update}</td>
      <td class="p-2.5 text-zinc-200">${m.latest || '-'}</td>
      <td class="p-2.5 text-zinc-300">${m.hardcopy || '-'}</td>
      <td class="p-2.5 text-zinc-300">${m.tax || '-'}</td>
    </tr>
  `).join('');
}
