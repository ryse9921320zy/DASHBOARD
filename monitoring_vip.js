const VIP_15_STAGES = [
  'Pengajuan Tagihan Oleh Vendor',
  'Persetujuan User Sedang di Draft (User TL - Berkas tagihan baru)',
  'Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)',
  'Persetujuan User Perlu Di periksa kembali',
  'Persetujuan User Sudah Didraf (Menunggu Approve Asman Terkait)',
  'Menunggu Persetujuan MUP3',
  'Hardcopy Belum diterima di KU',
  'Menunggu Persetujuan Harcopy (User TL Keu)',
  'Verifikasi TAX Admin (KU)',
  'Persetujuan Asman KU',
  'Menunggu Verifikasi PLN Pusat',
  'Menunggu Approval UID',
  'Menunggu Pembayaran',
  'Terbayar',
  'Dokumen Tagihan Dibatalkan'
];

const VIP_LATEST_OPTIONS = [
  'Dokumen Tagihan Sedang Didraf',
  'Dokumen Tagihan Sudah Disubmit',
  'Dokumen Tagihan Perlu Diperbaharui',
  'Dokumen Tagihan Ditolak',
  'Dokumen Tagihan Dibatalkan',
  'Persetujuan User Sedang Didraf',
  'Persetujuan User Sudah Didraf',
  'Persetujuan User Perlu Diperiksa Kembali',
  'Persetujuan User Perlu Diperbaharui',
  'Persetujuan User Sudah Diverifikasi',
  'Persetujuan User Sudah Disetujui',
  'Rekomendasi Pembayaran Sudah Didraf',
  'Rekomendasi Pembayaran Sudah Diverifikasi',
  'Rekomendasi Pembayaran Sudah Disetujui',
  'Tagihan sudah Diverifikasi di Keuangan Pusat',
  'Tagihan Ditolak di Keuangan Pusat',
  'Pembayaran Lunas'
];

const VIP_HARDCOPY_OPTIONS = [
  '',
  'Hardcopy Tagihan Belum Diterima di Loket',
  'Hardcopy Tagihan Sudah Diterima di Loket',
  'Hardcopy Tagihan Sudah Diverifikasi',
  'Hardcopy Tagihan Ditolak'
];

const VIP_TAX_OPTIONS = [
  '',
  'Informasi Pajak Belum Diverifikasi',
  'Informasi Pajak Sedang Diverifikasi',
  'Informasi Pajak Sudah Diverifikasi',
  'Informasi Pajak Ditolak'
];

const VIP_LOCKED_KEYS = [
  'requestor',
  'vendor_name',
  'jumlah_tagihan',
  'latest_submission_status',
  'hardcopy_submission_status',
  'tax_verification_status',
  'reference_agreement_no',
  'work_definition',
  'submission_number',
  'submission_date'
];

let chartVipVendorInstance = null;
let chartVipUserInstance = null;

function escVip(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escVipAttr(val) {
  return escVip(val).replace(/"/g, '&quot;');
}

function formatRupiahVip(num) {
  const n = Number(num || 0);
  return 'Rp ' + n.toLocaleString('id-ID', { maximumFractionDigits: 0 });
}

function tentukanBpmVip(row = {}) {
  const l = String(row.latest_submission_status || '').trim();
  const h = String(row.hardcopy_submission_status || '').trim();
  const t = String(row.tax_verification_status || '').trim();
  const berkas = String(row.status_pemberkasan || '').trim().toLowerCase();
  const tglBayar = String(row.tanggal_pembayaran || '').trim();

  if (
    berkas.includes('terbayar') ||
    berkas.includes('lunas') ||
    l.toLowerCase().includes('lunas') ||
    l.toLowerCase().includes('terbayar') ||
    tglBayar !== ''
  ) {
    return { updateStatus: 'Terbayar', isLunas: true, kategori: 'Terbayar' };
  }

  const matrix = typeof BPM_MATRIX_32 !== 'undefined' ? BPM_MATRIX_32 : [];
  const match = matrix.find(
    (m) =>
      m.latest.toLowerCase() === l.toLowerCase() &&
      (m.hardcopy === '' || m.hardcopy.toLowerCase() === h.toLowerCase()) &&
      (m.tax === '' || m.tax.toLowerCase() === t.toLowerCase())
  );

  const updateStatus = match ? match.update : row.update_status || l || 'Pengajuan Tagihan Oleh Vendor';
  const low = updateStatus.toLowerCase();

  let kategori = 'Proses Unit / Tax / Hardcopy';
  if (low.includes('terbayar') || low.includes('lunas')) kategori = 'Terbayar';
  else if (low.includes('ditolak') || low.includes('perlu di periksa') || low.includes('pembaharuan')) kategori = 'Reject / Revisi';
  else if (low.includes('pusat') || low.includes('mup3') || low.includes('uid') || low.includes('pembayaran')) kategori = 'Verifikasi Pusat';

  return { updateStatus, isLunas: kategori === 'Terbayar', kategori };
}

function getFilteredVipRows() {
  const rows = Array.isArray(window.dataVIP) ? window.dataVIP : [];
  const sess = window.currentSession || {};
  const isVendor = String(sess.role || '').toLowerCase() === 'vendor';
  const vendorFilterSess = String(sess.vendor_name || '').trim().toLowerCase();

  const subFilter = window.activeVipSubFilter || 'ALL';
  const vendorSel = document.getElementById('vip-filter-vendor')?.value || 'ALL';
  const approverSel = document.getElementById('vip-filter-approver')?.value || 'ALL';
  const bpmSel = document.getElementById('vip-filter-bpm')?.value || 'ALL';
  const searchVal = String(document.getElementById('vip-search-input')?.value || '').trim().toLowerCase();

  return rows.filter((r) => {
    if (isVendor && vendorFilterSess) {
      const rv = String(r.vendor_name || '').trim().toLowerCase();
      if (!rv.includes(vendorFilterSess)) return false;
    }

    const bpm = tentukanBpmVip(r);
    const jenis = String(r.transaction_type || '').toLowerCase();

    if (subFilter === 'FILTER_TERBAYAR' && !bpm.isLunas) return false;
    if (subFilter === 'FILTER_PUSAT' && bpm.kategori !== 'Verifikasi Pusat') return false;
    if (subFilter === 'FILTER_REJECT' && bpm.kategori !== 'Reject / Revisi') return false;
    if (!subFilter.startsWith('FILTER_') && subFilter !== 'ALL' && !jenis.includes(subFilter.toLowerCase())) {
      return false;
    }

    if (vendorSel !== 'ALL' && String(r.vendor_name || '') !== vendorSel) return false;
    if (approverSel !== 'ALL' && String(r.status_approval || '') !== approverSel) return false;
    if (bpmSel !== 'ALL' && bpm.kategori !== bpmSel) return false;

    if (searchVal) {
      const hay = [
        r.submission_number,
        r.reference_agreement_no,
        r.vendor_name,
        r.requestor,
        r.status_approval,
        r.work_definition,
        bpm.updateStatus
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(searchVal)) return false;
    }

    return true;
  });
}

function renderDashboardVIP() {
  const rows = Array.isArray(window.dataVIP) ? window.dataVIP : [];
  let totalRp = 0;
  let lunasRp = 0;
  let lunasCount = 0;
  let pusatRp = 0;
  let pusatCount = 0;
  let rejectRp = 0;
  let rejectCount = 0;

  const vendorMap = new Map();
  const userMap = new Map();

  rows.forEach((r) => {
    const nilai = Number(r.jumlah_tagihan || 0);
    totalRp += nilai;
    const bpm = tentukanBpmVip(r);

    if (bpm.isLunas) {
      lunasRp += nilai;
      lunasCount += 1;
    } else if (bpm.kategori === 'Verifikasi Pusat') {
      pusatRp += nilai;
      pusatCount += 1;
    } else if (bpm.kategori === 'Reject / Revisi') {
      rejectRp += nilai;
      rejectCount += 1;
    }

    const vName = String(r.vendor_name || 'Tanpa Vendor').trim();
    if (!vendorMap.has(vName)) {
      vendorMap.set(vName, { lunas: 0, pusat: 0, proses: 0, reject: 0 });
    }
    const vStat = vendorMap.get(vName);
    if (bpm.isLunas) vStat.lunas += 1;
    else if (bpm.kategori === 'Verifikasi Pusat') vStat.pusat += 1;
    else if (bpm.kategori === 'Reject / Revisi') vStat.reject += 1;
    else vStat.proses += 1;

    if (!bpm.isLunas) {
      const uName = String(r.status_approval || r.requestor || 'Belum Ditentukan').trim();
      if (!userMap.has(uName)) {
        userMap.set(uName, { unit: 0, mup3: 0, reject: 0 });
      }
      const uStat = userMap.get(uName);
      if (bpm.kategori === 'Reject / Revisi') uStat.reject += 1;
      else if (bpm.updateStatus.toLowerCase().includes('mup3')) uStat.mup3 += 1;
      else uStat.unit += 1;
    }
  });

  const pctLunas = totalRp > 0 ? ((lunasRp / totalRp) * 100).toFixed(1) : '0.0';

  const setText = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };

  setText('vip-card-lunas-rp', formatRupiahVip(lunasRp));
  setText('vip-card-lunas-pct', `${pctLunas}%`);
  setText('vip-card-lunas-count', `${lunasCount} SUBMISSION LUNAS`);
  const barEl = document.getElementById('vip-card-lunas-bar');
  if (barEl) barEl.style.width = `${Math.min(100, Number(pctLunas))}%`;

  setText('vip-card-pusat-rp', formatRupiahVip(pusatRp));
  setText('vip-card-pusat-count', `${pusatCount} Berkas`);

  setText('vip-card-reject-count', String(rejectCount));
  setText('vip-card-reject-rp', formatRupiahVip(rejectRp));

  const vendorLabels = Array.from(vendorMap.keys()).slice(0, 12);
  const ctxVendor = document.getElementById('chartVipVendor')?.getContext('2d');
  if (ctxVendor && typeof Chart !== 'undefined') {
    if (chartVipVendorInstance) chartVipVendorInstance.destroy();
    chartVipVendorInstance = new Chart(ctxVendor, {
      type: 'bar',
      data: {
        labels: vendorLabels,
        datasets: [
          { label: 'Terbayar', data: vendorLabels.map((k) => vendorMap.get(k).lunas), backgroundColor: '#10b981' },
          { label: 'Verifikasi Pusat', data: vendorLabels.map((k) => vendorMap.get(k).pusat), backgroundColor: '#0ea5e9' },
          { label: 'Proses Unit/Hardcopy', data: vendorLabels.map((k) => vendorMap.get(k).proses), backgroundColor: '#f59e0b' },
          { label: 'Reject/Revisi', data: vendorLabels.map((k) => vendorMap.get(k).reject), backgroundColor: '#f43f5e' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } }
      }
    });
  }

  const userLabels = Array.from(userMap.keys()).slice(0, 12);
  const ctxUser = document.getElementById('chartVipUser')?.getContext('2d');
  if (ctxUser && typeof Chart !== 'undefined') {
    if (chartVipUserInstance) chartVipUserInstance.destroy();
    chartVipUserInstance = new Chart(ctxUser, {
      type: 'bar',
      data: {
        labels: userLabels,
        datasets: [
          { label: 'Antrean User TL / Tax / Asman', data: userLabels.map((k) => userMap.get(k).unit), backgroundColor: '#f59e0b' },
          { label: 'Persetujuan MUP3', data: userLabels.map((k) => userMap.get(k).mup3), backgroundColor: '#0ea5e9' },
          { label: 'Perlu Diperiksa Kembali', data: userLabels.map((k) => userMap.get(k).reject), backgroundColor: '#f43f5e' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } }
      }
    });
  }
}

function isiFilterDropdownVIP() {
  const rows = Array.isArray(window.dataVIP) ? window.dataVIP : [];
  const vSel = document.getElementById('vip-filter-vendor');
  const aSel = document.getElementById('vip-filter-approver');

  if (vSel) {
    const prev = vSel.value;
    const vendors = [...new Set(rows.map((r) => String(r.vendor_name || '').trim()).filter(Boolean))].sort();
    vSel.innerHTML = `<option value="ALL">Semua Vendor</option>` + vendors.map((v) => `<option value="${escVipAttr(v)}">${escVip(v)}</option>`).join('');
    if (vendors.includes(prev)) vSel.value = prev;
  }

  if (aSel) {
    const prev = aSel.value;
    const approvers = [...new Set(rows.map((r) => String(r.status_approval || '').trim()).filter(Boolean))].sort();
    aSel.innerHTML = `<option value="ALL">Semua Status Approval</option>` + approvers.map((a) => `<option value="${escVipAttr(a)}">${escVip(a)}</option>`).join('');
    if (approvers.includes(prev)) aSel.value = prev;
  }
}

function renderTabelVIP() {
  isiFilterDropdownVIP();
  const tbody = document.getElementById('tbody-vip');
  if (!tbody) return;

  const filtered = getFilteredVipRows();
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="15" class="p-6 text-center text-zinc-400">Tidak ada data transaksi VIP yang cocok.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map((r, idx) => {
      const bpm = tentukanBpmVip(r);
      const subNo = String(r.submission_number || '');
      return `
        <tr class="hover:bg-zinc-800/40">
          <td class="p-3">
            <button type="button" onclick="bukaModalEditVIP('${escVipAttr(subNo)}', ${idx})"
              class="rounded-md bg-amber-500/20 border border-amber-500/40 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/30">
              🚀 Edit / Timeline
            </button>
          </td>
          <td class="p-3 font-semibold text-white">${escVip(bpm.updateStatus)}</td>
          <td class="p-3 text-zinc-300">${escVip(r.status_approval || '-')}</td>
          <td class="p-3 text-zinc-300">${escVip(r.requestor || '-')}</td>
          <td class="p-3 font-mono text-sky-300">${escVip(subNo || '-')}</td>
          <td class="p-3 text-zinc-300">${escVip(r.transaction_type || '-')}</td>
          <td class="p-3 text-zinc-200">${escVip(r.vendor_name || '-')}</td>
          <td class="p-3 font-mono text-zinc-300">${escVip(r.reference_agreement_no || '-')}</td>
          <td class="p-3 text-zinc-300 max-w-xs truncate">${escVip(r.work_definition || '-')}</td>
          <td class="p-3 text-right font-semibold text-emerald-300">${formatRupiahVip(r.jumlah_tagihan)}</td>
          <td class="p-3 text-zinc-300">${escVip(r.latest_submission_status || '-')}</td>
          <td class="p-3 text-zinc-300">${escVip(r.hardcopy_submission_status || '-')}</td>
          <td class="p-3 text-zinc-300">${escVip(r.tax_verification_status || '-')}</td>
          <td class="p-3 text-zinc-400">${escVip(r.tanggal_pembayaran || '-')}</td>
          <td class="p-3 text-zinc-400 max-w-xs truncate">${escVip(r.status_pemberkasan || '-')}</td>
        </tr>
      `;
    })
    .join('');
}

function kunciFieldVipTidakPerluEdit(root = document) {
  VIP_LOCKED_KEYS.forEach((key) => {
    const els = root.querySelectorAll(
      `[name="${key}"], #${key}, #edit-${key}, #vip-${key}, [data-field="${key}"]`
    );
    els.forEach((el) => {
      el.setAttribute('readonly', 'true');
      el.setAttribute('disabled', 'true');
      el.classList.add('opacity-60', 'cursor-not-allowed', 'bg-zinc-950', 'border-zinc-800', 'text-zinc-400', 'select-none');
    });
  });
}

function buildSelectHtml(options, currentVal, emptyLabel = '-- Kosong --') {
  const val = String(currentVal ?? '');
  const list = options.includes(val) ? options : [val, ...options];
  return list
    .map((opt) => {
      const sel = opt === val ? 'selected' : '';
      const label = opt === '' ? emptyLabel : opt;
      return `<option value="${escVipAttr(opt)}" ${sel}>${escVip(label)}</option>`;
    })
    .join('');
}

function getStageIndexVip(item = {}) {
  const bpm = tentukanBpmVip(item);
  const raw = String(bpm.updateStatus || '').trim().toLowerCase();
  const idx = VIP_15_STAGES.findIndex((s) => s.toLowerCase() === raw);
  return idx >= 0 ? idx : 0;
}

function renderVipRocketWorkspace(rowData = {}, onSynced) {
  const workspace = document.getElementById('vip-rocket-workspace');
  if (!workspace) return;
  workspace.classList.remove('hidden');

  let state = { ...rowData };
  let stageIdx = getStageIndexVip(state);
  const doneSpots = new Set();
  for (let i = 0; i < stageIdx; i++) doneSpots.add(i);

  function paint() {
    const activeStage = VIP_15_STAGES[stageIdx] || VIP_15_STAGES[0];
    const isLast = stageIdx >= VIP_15_STAGES.length - 1;
    const isDone = doneSpots.has(stageIdx);

    const rowsHtml = VIP_15_STAGES.map((stageName, idx) => {
      const isCurrent = idx === stageIdx;
      const isPassed = idx < stageIdx || (idx === stageIdx && isDone);

      const cardStyle = isCurrent
        ? 'bg-amber-500/15 border-amber-400 text-amber-200'
        : isPassed
        ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
        : 'bg-zinc-900/70 border-zinc-800 text-zinc-400';

      const dotStyle = isCurrent
        ? 'bg-amber-400 border-white ring-4 ring-amber-400/20'
        : isPassed
        ? 'bg-emerald-400 border-emerald-200'
        : 'bg-zinc-700 border-zinc-500';

      return `
        <button type="button" data-vip-spot="${idx}"
          class="w-full text-left flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition cursor-pointer ${cardStyle} hover:border-zinc-500">
          <div class="flex items-center gap-3 min-w-0">
            <span class="font-mono text-[11px] text-zinc-500 w-5 shrink-0">${String(idx + 1).padStart(2, '0')}</span>
            <span class="w-3 h-3 rounded-full border-2 shrink-0 ${dotStyle}"></span>
            <span class="text-xs leading-snug break-words ${isCurrent ? 'font-semibold' : ''}">${escVip(stageName)}</span>
          </div>
          <div class="shrink-0 flex items-center gap-1">
            ${isCurrent ? '<span class="text-base" title="Roket Aktif">🚀</span>' : ''}
            ${!isCurrent && isPassed ? '<span class="text-xs font-bold text-emerald-400">✓</span>' : ''}
          </div>
        </button>
      `;
    }).join('');

    workspace.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start rounded-2xl border border-zinc-800 bg-zinc-950/80 p-4">
        <div class="lg:col-span-6 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5">
          <div class="flex items-center justify-between pb-2.5 mb-3 border-b border-zinc-800">
            <span class="text-xs font-bold tracking-wide text-zinc-200">TIMELINE PROGRES VIP (15 TAHAP)</span>
            <span class="text-xs font-mono px-2 py-0.5 rounded bg-zinc-800 text-amber-300">Spot ${stageIdx + 1}/${VIP_15_STAGES.length}</span>
          </div>
          <div class="max-h-[540px] overflow-y-auto pr-1 space-y-2">
            ${rowsHtml}
          </div>
        </div>

        <div class="lg:col-span-6 rounded-xl border border-amber-500/40 bg-zinc-900 p-4 space-y-4">
          <div class="flex items-start justify-between gap-2 pb-3 border-b border-zinc-800">
            <div>
              <div class="text-[10px] font-bold uppercase tracking-wider text-amber-400">Posisi Roket Saat Ini 🚀</div>
              <div class="text-sm font-bold text-white mt-0.5">${escVip(activeStage)}</div>
            </div>
            <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
              isDone
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-200 border-amber-500/40'
            }">
              ${isDone ? 'Selesai Update' : 'Perlu Update'}
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-zinc-950 p-3 rounded-xl border border-zinc-800">
            <div>
              <span class="text-zinc-500 block text-[11px]">Submission No</span>
              <span class="font-mono font-semibold text-white">${escVip(state.submission_number || '-')}</span>
            </div>
            <div>
              <span class="text-zinc-500 block text-[11px]">Vendor</span>
              <span class="font-medium text-white truncate block">${escVip(state.vendor_name || '-')}</span>
            </div>
          </div>

          <div class="space-y-3 text-xs">
            <div>
              <label for="spot-latest-status" class="block text-zinc-300 font-medium mb-1">Latest Submission Status</label>
              <select id="spot-latest-status" class="w-full rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 px-3 py-2.5 text-white outline-none">
                ${buildSelectHtml(VIP_LATEST_OPTIONS, state.latest_submission_status)}
              </select>
            </div>

            <div>
              <label for="spot-hardcopy-status" class="block text-zinc-300 font-medium mb-1">Hardcopy Submission Status</label>
              <select id="spot-hardcopy-status" class="w-full rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 px-3 py-2.5 text-white outline-none">
                ${buildSelectHtml(VIP_HARDCOPY_OPTIONS, state.hardcopy_submission_status)}
              </select>
            </div>

            <div>
              <label for="spot-tax-status" class="block text-zinc-300 font-medium mb-1">Tax Verification Status</label>
              <select id="spot-tax-status" class="w-full rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 px-3 py-2.5 text-white outline-none">
                ${buildSelectHtml(VIP_TAX_OPTIONS, state.tax_verification_status)}
              </select>
            </div>
          </div>

          <div id="spot-rocket-info" class="text-xs min-h-[18px] text-zinc-400"></div>

          <div class="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button type="button" id="btn-simpan-spot-vip"
              class="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition cursor-pointer">
              Simpan Status Spot Ini ✓
            </button>
            <button type="button" id="btn-maju-roket-vip"
              ${!isDone || isLast ? 'disabled' : ''}
              class="flex-1 py-2.5 px-4 rounded-xl text-xs transition ${
                !isDone || isLast
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold cursor-pointer'
              }">
              ${isLast ? 'Tahap Terakhir' : 'Lanjut ke Spot Berikutnya 🚀'}
            </button>
          </div>
        </div>
      </div>
    `;

    kunciFieldVipTidakPerluEdit(document.getElementById('edit-modal') || document);

    workspace.querySelectorAll('[data-vip-spot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = Number(btn.getAttribute('data-vip-spot'));
        if (!Number.isNaN(picked)) {
          stageIdx = picked;
          paint();
        }
      });
    });

    const elLatest = workspace.querySelector('#spot-latest-status');
    const elHard = workspace.querySelector('#spot-hardcopy-status');
    const elTax = workspace.querySelector('#spot-tax-status');
    const elInfo = workspace.querySelector('#spot-rocket-info');
    const btnSimpan = workspace.querySelector('#btn-simpan-spot-vip');
    const btnMaju = workspace.querySelector('#btn-maju-roket-vip');

    btnSimpan?.addEventListener('click', async () => {
      const updated = {
        ...state,
        update_status: VIP_15_STAGES[stageIdx],
        latest_submission_status: elLatest ? elLatest.value : state.latest_submission_status,
        hardcopy_submission_status: elHard ? elHard.value : state.hardcopy_submission_status,
        tax_verification_status: elTax ? elTax.value : state.tax_verification_status
      };

      btnSimpan.setAttribute('disabled', 'true');
      if (elInfo) elInfo.textContent = 'Menyimpan perubahan spot ke database...';

      try {
        if (typeof db !== 'undefined' && updated.submission_number) {
          const { error } = await db
            .from('monitoring_vip_mbo')
            .update({
              update_status: updated.update_status,
              latest_submission_status: updated.latest_submission_status,
              hardcopy_submission_status: updated.hardcopy_submission_status,
              tax_verification_status: updated.tax_verification_status
            })
            .eq('submission_number', updated.submission_number);
          if (error) throw error;

          if (typeof catatLogsheet === 'function') {
            await catatLogsheet('VIP', updated.submission_number, updated.vendor_name, 'Timeline/Status Spot', state.update_status || '-', updated.update_status);
          }
        }

        state = updated;
        doneSpots.add(stageIdx);
        paint();

        const afterInfo = workspace.querySelector('#spot-rocket-info');
        if (afterInfo) {
          afterInfo.innerHTML = '<span class="text-emerald-400 font-medium">Spot tersimpan! Klik "Lanjut ke Spot Berikutnya 🚀" untuk menggeser roket.</span>';
        }
        if (typeof onSynced === 'function') await onSynced(state, stageIdx);
      } catch (err) {
        btnSimpan.removeAttribute('disabled');
        if (elInfo) elInfo.innerHTML = `<span class="text-rose-400">Gagal simpan: ${escVip(err?.message || err)}</span>`;
      }
    });

    btnMaju?.addEventListener('click', async () => {
      if (!doneSpots.has(stageIdx) || stageIdx >= VIP_15_STAGES.length - 1) return;
      stageIdx += 1;
      state = { ...state, update_status: VIP_15_STAGES[stageIdx] };

      try {
        if (typeof db !== 'undefined' && state.submission_number) {
          await db
            .from('monitoring_vip_mbo')
            .update({ update_status: VIP_15_STAGES[stageIdx] })
            .eq('submission_number', state.submission_number);
        }
      } catch (err) {
        console.error(err);
      }

      paint();
      if (typeof onSynced === 'function') await onSynced(state, stageIdx);
    });
  }

  paint();
}

function bukaModalEditVIP(submissionNumber, fallbackIdx = 0) {
  const rows = Array.isArray(window.dataVIP) ? window.dataVIP : [];
  const row = rows.find((r) => String(r.submission_number || '') === String(submissionNumber || '')) || rows[fallbackIdx];
  if (!row) return;

  const modal = document.getElementById('edit-modal');
  const title = document.getElementById('edit-modal-title');
  const form = document.getElementById('edit-modal-form');
  if (!modal || !form) return;

  if (title) title.textContent = `Monitoring & Update VIP • ${row.submission_number || '-'}`;
  modal.classList.remove('hidden');

  renderVipRocketWorkspace(row, async () => {
    if (typeof muatSemuaData === 'function') await muatSemuaData(true);
  });

  form.innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-zinc-800">
      <div>
        <label class="block text-zinc-400 mb-1">Requestor (Terkunci)</label>
        <input type="text" name="requestor" value="${escVipAttr(row.requestor || '')}" class="w-full rounded-lg border px-3 py-2 text-xs" />
      </div>
      <div>
        <label class="block text-zinc-400 mb-1">Vendor Name (Terkunci)</label>
        <input type="text" name="vendor_name" value="${escVipAttr(row.vendor_name || '')}" class="w-full rounded-lg border px-3 py-2 text-xs" />
      </div>
      <div>
        <label class="block text-zinc-400 mb-1">No Kontrak (Terkunci)</label>
        <input type="text" name="reference_agreement_no" value="${escVipAttr(row.reference_agreement_no || '')}" class="w-full rounded-lg border px-3 py-2 text-xs" />
      </div>
      <div>
        <label class="block text-zinc-400 mb-1">Jumlah Tagihan (Terkunci)</label>
        <input type="text" name="jumlah_tagihan" value="${escVipAttr(formatRupiahVip(row.jumlah_tagihan))}" class="w-full rounded-lg border px-3 py-2 text-xs" />
      </div>
      <div>
        <label class="block text-zinc-400 mb-1">Status Approval (Tujuan)</label>
        <input type="text" id="vip-edit-status-approval" value="${escVipAttr(row.status_approval || '')}" class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white" />
      </div>
      <div>
        <label class="block text-zinc-400 mb-1">Catatan / Status Pemberkasan</label>
        <input type="text" id="vip-edit-status-pemberkasan" value="${escVipAttr(row.status_pemberkasan || '')}" class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white" />
      </div>
    </div>
    <div class="flex justify-end gap-2 pt-3">
      <button type="button" onclick="tutupEditModal()" class="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-300">Tutup</button>
      <button type="submit" class="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500">Simpan Catatan & Approval</button>
    </div>
  `;

  kunciFieldVipTidakPerluEdit(modal);

  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const nextApproval = document.getElementById('vip-edit-status-approval')?.value.trim() || '';
    const nextBerkas = document.getElementById('vip-edit-status-pemberkasan')?.value.trim() || '';

    if (typeof db !== 'undefined' && row.submission_number) {
      const { error } = await db
        .from('monitoring_vip_mbo')
        .update({
          status_approval: nextApproval,
          status_pemberkasan: nextBerkas
        })
        .eq('submission_number', row.submission_number);
      if (error) {
        alert('Gagal menyimpan data VIP: ' + error.message);
        return;
      }
      if (typeof catatLogsheet === 'function') {
        await catatLogsheet('VIP', row.submission_number, row.vendor_name, 'Status Approval / Catatan', row.status_approval || '-', nextApproval);
      }
    }

    tutupEditModal();
    if (typeof muatSemuaData === 'function') await muatSemuaData(true);
  };
}
