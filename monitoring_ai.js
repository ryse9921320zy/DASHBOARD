let chartAiProgramInstance = null;
let chartAiProsesVipInstance = null;
let activeAiStatusFilter = 'ALL';

function escAi(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escAiAttr(val) {
  return escAi(val).replace(/"/g, '&quot;');
}

function formatRupiahAi(num) {
  const n = Number(num || 0);
  return 'Rp ' + n.toLocaleString('id-ID', { maximumFractionDigits: 0 });
}

function setFilterStatusAI(statusKey) {
  activeAiStatusFilter = statusKey;
  document.querySelectorAll('.ai-status-btn').forEach((btn) => {
    btn.classList.remove('bg-emerald-600', 'text-white', 'font-bold');
    btn.classList.add('bg-zinc-800', 'text-zinc-300', 'font-semibold');
  });
  const activeId = statusKey === 'PROSES KONTRAK' ? 'btn-ai-status-PROSES' : `btn-ai-status-${statusKey}`;
  const activeBtn = document.getElementById(activeId);
  if (activeBtn) {
    activeBtn.classList.remove('bg-zinc-800', 'text-zinc-300', 'font-semibold');
    activeBtn.classList.add('bg-emerald-600', 'text-white', 'font-bold');
  }
  renderDashboardAI();
}

function isiFilterDropdownAI() {
  const rows = Array.isArray(window.dataAI) ? window.dataAI : [];
  const progSel = document.getElementById('filter-ai-program');
  const vendSel = document.getElementById('filter-ai-vendor');
  const procSel = document.getElementById('ai-table-filter-proses');

  if (progSel) {
    const prev = progSel.value;
    const list = [...new Set(rows.map((r) => String(r.program_utama || '').trim()).filter(Boolean))].sort();
    progSel.innerHTML = `<option value="ALL">Semua Program Utama</option>` + list.map((p) => `<option value="${escAiAttr(p)}">${escAi(p)}</option>`).join('');
    if (list.includes(prev)) progSel.value = prev;
  }

  if (vendSel) {
    const prev = vendSel.value;
    const list = [...new Set(rows.map((r) => String(r.vendor_name || '').trim()).filter(Boolean))].sort();
    vendSel.innerHTML = `<option value="ALL">Semua Vendor Kontrak AI</option>` + list.map((v) => `<option value="${escAiAttr(v)}">${escAi(v)}</option>`).join('');
    if (list.includes(prev)) vendSel.value = prev;
  }

  if (procSel) {
    const prev = procSel.value;
    const list = [...new Set(rows.map((r) => String(r.proses_vip || '').trim()).filter(Boolean))].sort();
    procSel.innerHTML = `<option value="ALL">Semua Proses VIP</option>` + list.map((p) => `<option value="${escAiAttr(p)}">${escAi(p)}</option>`).join('');
    if (list.includes(prev)) procSel.value = prev;
  }
}

function getFilteredAiRows() {
  const rows = Array.isArray(window.dataAI) ? window.dataAI : [];
  const progVal = document.getElementById('filter-ai-program')?.value || 'ALL';
  const vendVal = document.getElementById('filter-ai-vendor')?.value || 'ALL';
  const jenisVal = document.getElementById('ai-table-filter-jenis')?.value || 'ALL';
  const prosesVal = document.getElementById('ai-table-filter-proses')?.value || 'ALL';
  const searchVal = String(document.getElementById('ai-search-input')?.value || '').trim().toLowerCase();
  const subFilter = window.activeAiSubFilter || 'ALL';

  return rows.filter((r) => {
    const kontrak = Number(r.nilai_kontrak_amandemen || r.nilai_kontrak || 0);
    const bayar = Number(r.realisasi_bayar || 0);
    const statusKontrak = String(r.status_kontrak || '').toUpperCase();

    if (activeAiStatusFilter !== 'ALL' && !statusKontrak.includes(activeAiStatusFilter)) return false;
    if (progVal !== 'ALL' && String(r.program_utama || '') !== progVal) return false;
    if (vendVal !== 'ALL' && String(r.vendor_name || '') !== vendVal) return false;

    if (subFilter === 'Murni' || subFilter === 'Lanjutan') {
      if (String(r.jenis_ai || '').toLowerCase() !== subFilter.toLowerCase()) return false;
    }
    if (subFilter === 'BELUM_TERBAYAR' && bayar >= kontrak) return false;

    if (jenisVal !== 'ALL' && String(r.jenis_ai || '').toLowerCase() !== jenisVal.toLowerCase()) return false;
    if (prosesVal !== 'ALL' && String(r.proses_vip || '') !== prosesVal) return false;

    if (searchVal) {
      const hay = [r.no_kontrak, r.program_utama, r.vendor_name, r.uraian_pekerjaan, r.proses_vip]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(searchVal)) return false;
    }

    return true;
  });
}

function renderDashboardAI() {
  isiFilterDropdownAI();
  const rows = getFilteredAiRows();

  let totalKontrak = 0;
  let totalTagihan = 0;
  let totalBayar = 0;
  let anomaliCount = 0;

  const progMap = new Map();
  const prosesMap = new Map();

  rows.forEach((r) => {
    const kontrak = Number(r.nilai_kontrak_amandemen || r.nilai_kontrak || 0);
    const tagihan = Number(r.total_tagihan || 0);
    const bayar = Number(r.realisasi_bayar || 0);

    totalKontrak += kontrak;
    totalTagihan += tagihan;
    totalBayar += bayar;
    if (bayar > kontrak && kontrak > 0) anomaliCount += 1;

    const pKey = String(r.program_utama || 'Lain-lain').trim();
    if (!progMap.has(pKey)) progMap.set(pKey, { kontrak: 0, bayar: 0, count: 0 });
    const pStat = progMap.get(pKey);
    pStat.kontrak += kontrak;
    pStat.bayar += bayar;
    pStat.count += 1;

    const prKey = String(r.proses_vip || 'Belum Proses').trim();
    prosesMap.set(prKey, (prosesMap.get(prKey) || 0) + 1);
  });

  const outstanding = Math.max(0, totalKontrak - totalBayar);
  const pctBayar = totalKontrak > 0 ? ((totalBayar / totalKontrak) * 100).toFixed(1) : '0.0';

  const setText = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };

  setText('ai-card-kontrak-rp', formatRupiahAi(totalKontrak));
  setText('ai-card-kontrak-count', `${rows.length} PAKET KONTRAK`);
  setText('ai-card-bayar-rp', formatRupiahAi(totalBayar));
  setText('ai-card-bayar-pct', `${pctBayar}%`);
  setText('ai-card-tagihan-rp', formatRupiahAi(totalTagihan));
  setText('ai-card-outstanding-rp', formatRupiahAi(outstanding));

  const anomaliBadge = document.getElementById('ai-anomali-badge');
  if (anomaliBadge) {
    if (anomaliCount > 0) {
      anomaliBadge.classList.remove('hidden');
      anomaliBadge.textContent = `⚠️ ${anomaliCount} kontrak memiliki realisasi bayar melebihi nilai kontrak`;
    } else {
      anomaliBadge.classList.add('hidden');
    }
  }

  const progListEl = document.getElementById('ai-program-progress-list');
  if (progListEl) {
    if (progMap.size === 0) {
      progListEl.innerHTML = `<div class="text-zinc-500">Belum ada data program AI.</div>`;
    } else {
      progListEl.innerHTML = Array.from(progMap.entries())
        .map(([progName, st]) => {
          const pct = st.kontrak > 0 ? Math.min(100, (st.bayar / st.kontrak) * 100) : 0;
          return `
            <div class="space-y-1">
              <div class="flex justify-between text-[11px]">
                <span class="font-semibold text-zinc-200 truncate pr-2">${escAi(progName)}</span>
                <span class="font-mono text-emerald-400 shrink-0">${pct.toFixed(1)}%</span>
              </div>
              <div class="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div class="h-full bg-emerald-500" style="width:${pct.toFixed(1)}%"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  const progLabels = Array.from(progMap.keys()).slice(0, 8);
  const ctxProg = document.getElementById('chartAiProgram')?.getContext('2d');
  if (ctxProg && typeof Chart !== 'undefined') {
    if (chartAiProgramInstance) chartAiProgramInstance.destroy();
    chartAiProgramInstance = new Chart(ctxProg, {
      type: 'bar',
      data: {
        labels: progLabels,
        datasets: [
          { label: 'Nilai Kontrak', data: progLabels.map((k) => progMap.get(k).kontrak), backgroundColor: '#38bdf8' },
          { label: 'Realisasi Bayar', data: progLabels.map((k) => progMap.get(k).bayar), backgroundColor: '#10b981' }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  }

  const prosesLabels = Array.from(prosesMap.keys()).slice(0, 8);
  const ctxProses = document.getElementById('chartAiProsesVip')?.getContext('2d');
  if (ctxProses && typeof Chart !== 'undefined') {
    if (chartAiProsesVipInstance) chartAiProsesVipInstance.destroy();
    chartAiProsesVipInstance = new Chart(ctxProses, {
      type: 'bar',
      data: {
        labels: prosesLabels,
        datasets: [
          { label: 'Jumlah Kontrak', data: prosesLabels.map((k) => prosesMap.get(k)), backgroundColor: '#f59e0b' }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  }
}

function renderTabelAI() {
  isiFilterDropdownAI();
  const tbody = document.getElementById('tbody-ai');
  if (!tbody) return;

  const rows = getFilteredAiRows();
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="13" class="p-6 text-center text-zinc-400">Tidak ada data kontrak AI yang cocok.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((r, idx) => {
      const kontrak = Number(r.nilai_kontrak_amandemen || r.nilai_kontrak || 0);
      const tagihan = Number(r.total_tagihan || 0);
      const bayar = Number(r.realisasi_bayar || 0);
      const out = Math.max(0, kontrak - bayar);
      const noKontrak = String(r.no_kontrak || '');

      return `
        <tr class="hover:bg-zinc-800/40">
          <td class="p-3">
            <button type="button" onclick="bukaModalEditAI('${escAiAttr(noKontrak)}', ${idx})"
              class="rounded-md bg-sky-500/20 border border-sky-500/40 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/30">
              ✏️ Edit
            </button>
          </td>
          <td class="p-3 font-mono text-sky-300">${escAi(noKontrak || '-')}</td>
          <td class="p-3 text-zinc-300">${escAi(r.jenis_ai || '-')}</td>
          <td class="p-3 text-zinc-200">${escAi(r.program_utama || '-')}</td>
          <td class="p-3 text-zinc-200">${escAi(r.vendor_name || '-')}</td>
          <td class="p-3 text-zinc-300 max-w-xs truncate">${escAi(r.uraian_pekerjaan || '-')}</td>
          <td class="p-3 text-zinc-400">${escAi(r.tanggal_akhir_kontrak || '-')}</td>
          <td class="p-3 text-right font-semibold text-white">${formatRupiahAi(kontrak)}</td>
          <td class="p-3 text-right text-amber-300">${formatRupiahAi(tagihan)}</td>
          <td class="p-3 text-right font-semibold text-emerald-400">${formatRupiahAi(bayar)}</td>
          <td class="p-3 text-right text-rose-300">${formatRupiahAi(out)}</td>
          <td class="p-3 text-zinc-300">${escAi(r.proses_vip || '-')}</td>
          <td class="p-3 text-zinc-400">${escAi(r.status_berkas || '-')}</td>
        </tr>
      `;
    })
    .join('');
}

function bukaModalEditAI(noKontrak, fallbackIdx = 0) {
  const rows = Array.isArray(window.dataAI) ? window.dataAI : [];
  const row = rows.find((r) => String(r.no_kontrak || '') === String(noKontrak || '')) || rows[fallbackIdx];
  if (!row) return;

  if (typeof sembunyikanVipRocketWorkspace === 'function') sembunyikanVipRocketWorkspace();
  const modal = document.getElementById('edit-modal');
  const title = document.getElementById('edit-modal-title');
  const form = document.getElementById('edit-modal-form');
  if (!modal || !form) return;

  if (title) title.textContent = `Edit Kontrak AI • ${row.no_kontrak || '-'}`;
  modal.classList.remove('hidden');

  form.innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div>
        <label class="block text-zinc-400 mb-1">No Kontrak</label>
        <input type="text" id="ai-f-no-kontrak" value="${escAiAttr(row.no_kontrak || '')}" class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white" />
      </div>
      <div>
        <label class="block text-zinc-400 mb-1">Vendor</label>
        <input type="text" id="ai-f-vendor" value="${escAiAttr(row.vendor_name || '')}" class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white" />
      </div>
      <div>
        <label class="block text-zinc-400 mb-1">Nilai Kontrak Amandemen (Rp)</label>
        <input type="number" id="ai-f-kontrak" value="${Number(row.nilai_kontrak_amandemen || row.nilai_kontrak || 0)}" class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white" />
      </div>
      <div>
        <label class="block text-zinc-400 mb-1">Realisasi Bayar (Rp)</label>
        <input type="number" id="ai-f-bayar" value="${Number(row.realisasi_bayar || 0)}" class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white" />
      </div>
      <div>
        <label class="block text-zinc-400 mb-1">Proses VIP</label>
        <input type="text" id="ai-f-proses" value="${escAiAttr(row.proses_vip || '')}" class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white" />
      </div>
      <div>
        <label class="block text-zinc-400 mb-1">Status Berkas</label>
        <input type="text" id="ai-f-berkas" value="${escAiAttr(row.status_berkas || '')}" class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white" />
      </div>
    </div>
    <div class="flex justify-end gap-2 pt-3">
      <button type="button" onclick="tutupEditModal()" class="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-300">Batal</button>
      <button type="submit" class="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500">Simpan Kontrak AI</button>
    </div>
  `;

  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const payload = {
      vendor_name: document.getElementById('ai-f-vendor')?.value.trim() || '',
      nilai_kontrak_amandemen: Number(document.getElementById('ai-f-kontrak')?.value || 0),
      realisasi_bayar: Number(document.getElementById('ai-f-bayar')?.value || 0),
      proses_vip: document.getElementById('ai-f-proses')?.value.trim() || '',
      status_berkas: document.getElementById('ai-f-berkas')?.value.trim() || ''
    };

    if (typeof db !== 'undefined' && row.id) {
      const { error } = await db.from('monitoring_ai_mbo').update(payload).eq('id', row.id);
      if (error) {
        alert('Gagal menyimpan kontrak AI: ' + error.message);
        return;
      }
      if (typeof catatLogsheet === 'function') {
        await catatLogsheet('AI', row.no_kontrak || '-', payload.vendor_name, 'Kontrak/Realisasi/Proses', formatRupiahAi(row.realisasi_bayar || 0), formatRupiahAi(payload.realisasi_bayar));
      }
    }

    tutupEditModal();
    if (typeof muatSemuaData === 'function') await muatSemuaData(true);
  };
}
