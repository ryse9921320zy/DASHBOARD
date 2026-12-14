// ============================================================================
// MONITORING VIP.JS - KODE UTUH (FIELD TERKUNCI, TIMELINE MEMANJANG & ROKET)
// ============================================================================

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

function escVipHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escVipAttr(str) {
  return escVipHtml(str).replace(/"/g, '&quot;');
}

function buildVipSelectOptions(options, currentVal, emptyLabel = '-- Kosong --') {
  const val = String(currentVal ?? '');
  const list = options.includes(val) ? options : [val, ...options];
  return list
    .map((opt) => {
      const sel = opt === val ? 'selected' : '';
      const label = opt === '' ? emptyLabel : opt;
      return `<option value="${escVipAttr(opt)}" ${sel}>${escVipHtml(label)}</option>`;
    })
    .join('');
}

function getVipInitialStageIndex(item = {}) {
  const raw = String(
    item.update_status ||
    item.status_bpm ||
    item.latest_submission_status ||
    ''
  ).trim().toLowerCase();

  if (!raw) return 0;

  const exactIdx = VIP_15_STAGES.findIndex((s) => s.toLowerCase() === raw);
  if (exactIdx !== -1) return exactIdx;

  if (raw.includes('terbayar') || raw.includes('lunas')) return VIP_15_STAGES.indexOf('Terbayar');
  if (raw.includes('batal')) return VIP_15_STAGES.indexOf('Dokumen Tagihan Dibatalkan');
  if (raw.includes('pembayaran')) return VIP_15_STAGES.indexOf('Menunggu Pembayaran');
  if (raw.includes('uid')) return VIP_15_STAGES.indexOf('Menunggu Approval UID');
  if (raw.includes('pusat')) return VIP_15_STAGES.indexOf('Menunggu Verifikasi PLN Pusat');
  if (raw.includes('asman ku')) return VIP_15_STAGES.indexOf('Persetujuan Asman KU');
  if (raw.includes('tax') || raw.includes('pajak')) return VIP_15_STAGES.indexOf('Verifikasi TAX Admin (KU)');
  if (raw.includes('hardcopy') || raw.includes('harcopy')) return VIP_15_STAGES.indexOf('Hardcopy Belum diterima di KU');
  if (raw.includes('mup3')) return VIP_15_STAGES.indexOf('Menunggu Persetujuan MUP3');

  return 0;
}

function kunciFieldVipReadonly(root = document) {
  VIP_LOCKED_KEYS.forEach((key) => {
    const els = root.querySelectorAll(
      `[name="${key}"], #${key}, #edit-${key}, #vip-${key}, [data-field="${key}"]`
    );
    els.forEach((el) => {
      el.setAttribute('readonly', 'true');
      el.setAttribute('disabled', 'true');
      el.classList.add(
        'opacity-60',
        'cursor-not-allowed',
        'bg-zinc-950/90',
        'border-zinc-800',
        'text-zinc-400',
        'select-none'
      );
    });
  });
}

function sinkronkanKeFormEditVip(rowObj) {
  const form = document.getElementById('edit-modal-form');
  if (!form || !rowObj) return;

  const mapFields = {
    latest_submission_status: rowObj.latest_submission_status,
    hardcopy_submission_status: rowObj.hardcopy_submission_status,
    tax_verification_status: rowObj.tax_verification_status,
    update_status: rowObj.update_status
  };

  Object.entries(mapFields).forEach(([key, val]) => {
    if (val === undefined) return;
    const input = form.querySelector(`[name="${key}"], #${key}, #edit-${key}, #vip-${key}`);
    if (input) input.value = val;
  });
}

function renderVipRocketWorkspace(rowData = {}, onSynced) {
  const workspace = document.getElementById('vip-rocket-workspace');
  if (!workspace) return;

  workspace.classList.remove('hidden');

  let state = { ...rowData };
  let currentIdx = getVipInitialStageIndex(state);
  const completedSpots = new Set();

  for (let i = 0; i < currentIdx; i++) {
    completedSpots.add(i);
  }

  function draw() {
    const activeStage = VIP_15_STAGES[currentIdx] || VIP_15_STAGES[0];
    const isLast = currentIdx >= VIP_15_STAGES.length - 1;
    const isSpotDone = completedSpots.has(currentIdx);

    const stagesHtml = VIP_15_STAGES.map((stageName, idx) => {
      const isCurrent = idx === currentIdx;
      const isPassed = idx < currentIdx || (idx === currentIdx && isSpotDone);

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
        <button
          type="button"
          data-rocket-spot="${idx}"
          class="w-full text-left flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition cursor-pointer ${cardStyle} hover:border-zinc-500"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="font-mono text-[11px] text-zinc-500 w-5 shrink-0">${String(idx + 1).padStart(2, '0')}</span>
            <span class="w-3 h-3 rounded-full border-2 shrink-0 ${dotStyle}"></span>
            <span class="text-xs leading-snug break-words ${isCurrent ? 'font-semibold' : ''}">${escVipHtml(stageName)}</span>
          </div>
          <div class="shrink-0 flex items-center gap-1">
            ${isCurrent ? '<span class="text-base" title="Posisi Roket">🚀</span>' : ''}
            ${!isCurrent && isPassed ? '<span class="text-xs font-bold text-emerald-400">✓</span>' : ''}
          </div>
        </button>
      `;
    }).join('');

    workspace.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start rounded-2xl border border-zinc-800 bg-zinc-950/80 p-4">
        <div class="lg:col-span-6 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5">
          <div class="flex items-center justify-between pb-2.5 mb-3 border-b border-zinc-800">
            <span class="text-xs font-bold tracking-wide text-zinc-200">
              TIMELINE PROGRES VIP (15 TAHAP)
            </span>
            <span class="text-xs font-mono px-2 py-0.5 rounded bg-zinc-800 text-amber-300">
              Spot ${currentIdx + 1}/${VIP_15_STAGES.length}
            </span>
          </div>
          <div class="max-h-[540px] overflow-y-auto pr-1 space-y-2">
            ${stagesHtml}
          </div>
        </div>

        <div class="lg:col-span-6 rounded-xl border border-amber-500/40 bg-zinc-900 p-4 space-y-4">
          <div class="flex items-start justify-between gap-2 pb-3 border-b border-zinc-800">
            <div>
              <div class="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                Posisi Roket Saat Ini 🚀
              </div>
              <div class="text-sm font-bold text-white mt-0.5">
                ${escVipHtml(activeStage)}
              </div>
            </div>
            <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
              isSpotDone
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-200 border-amber-500/40'
            }">
              ${isSpotDone ? 'Selesai Update' : 'Perlu Update'}
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-zinc-950 p-3 rounded-xl border border-zinc-800">
            <div>
              <span class="text-zinc-500 block text-[11px]">Submission No</span>
              <span class="font-mono font-semibold text-white">${escVipHtml(state.submission_number || '-')}</span>
            </div>
            <div>
              <span class="text-zinc-500 block text-[11px]">Vendor</span>
              <span class="font-medium text-white truncate block">${escVipHtml(state.vendor_name || '-')}</span>
            </div>
          </div>

          <div class="space-y-3 text-xs">
            <div>
              <label for="spot-latest-status" class="block text-zinc-300 font-medium mb-1">
                Latest Submission Status
              </label>
              <select
                id="spot-latest-status"
                class="w-full rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 px-3 py-2.5 text-white outline-none"
              >
                ${buildVipSelectOptions(VIP_LATEST_OPTIONS, state.latest_submission_status)}
              </select>
            </div>

            <div>
              <label for="spot-hardcopy-status" class="block text-zinc-300 font-medium mb-1">
                Hardcopy Submission Status
              </label>
              <select
                id="spot-hardcopy-status"
                class="w-full rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 px-3 py-2.5 text-white outline-none"
              >
                ${buildVipSelectOptions(VIP_HARDCOPY_OPTIONS, state.hardcopy_submission_status)}
              </select>
            </div>

            <div>
              <label for="spot-tax-status" class="block text-zinc-300 font-medium mb-1">
                Tax Verification Status
              </label>
              <select
                id="spot-tax-status"
                class="w-full rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-400 px-3 py-2.5 text-white outline-none"
              >
                ${buildVipSelectOptions(VIP_TAX_OPTIONS, state.tax_verification_status)}
              </select>
            </div>
          </div>

          <div id="spot-rocket-info" class="text-xs min-h-[18px] text-zinc-400"></div>

          <div class="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              id="btn-simpan-spot-vip"
              class="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition cursor-pointer"
            >
              Simpan Status Spot Ini ✓
            </button>
            <button
              type="button"
              id="btn-maju-roket-vip"
              ${!isSpotDone || isLast ? 'disabled' : ''}
              class="flex-1 py-2.5 px-4 rounded-xl text-xs transition ${
                !isSpotDone || isLast
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold cursor-pointer'
              }"
            >
              ${isLast ? 'Tahap Terakhir' : 'Lanjut ke Spot Berikutnya 🚀'}
            </button>
          </div>
        </div>
      </div>
    `;

    kunciFieldVipReadonly(document.getElementById('edit-modal') || document);

    workspace.querySelectorAll('[data-rocket-spot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = Number(btn.getAttribute('data-rocket-spot'));
        if (!Number.isNaN(picked)) {
          currentIdx = picked;
          draw();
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
        update_status: VIP_15_STAGES[currentIdx],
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
        }

        state = updated;
        completedSpots.add(currentIdx);
        sinkronkanKeFormEditVip(state);
        draw();

        const nextInfo = workspace.querySelector('#spot-rocket-info');
        if (nextInfo) {
          nextInfo.innerHTML =
            '<span class="text-emerald-400 font-medium">Spot tersimpan! Klik "Lanjut ke Spot Berikutnya 🚀" untuk memajukan roket.</span>';
        }
        if (typeof onSynced === 'function') {
          await onSynced(state, currentIdx);
        }
      } catch (err) {
        btnSimpan.removeAttribute('disabled');
        if (elInfo) {
          elInfo.innerHTML = `<span class="text-rose-400">Gagal menyimpan: ${escVipHtml(err?.message || err)}</span>`;
        }
      }
    });

    btnMaju?.addEventListener('click', async () => {
      if (!completedSpots.has(currentIdx) || currentIdx >= VIP_15_STAGES.length - 1) return;
      currentIdx += 1;
      state = {
        ...state,
        update_status: VIP_15_STAGES[currentIdx]
      };

      try {
        if (typeof db !== 'undefined' && state.submission_number) {
          await db
            .from('monitoring_vip_mbo')
            .update({ update_status: VIP_15_STAGES[currentIdx] })
            .eq('submission_number', state.submission_number);
        }
      } catch (err) {
        console.error('Gagal memajukan tahap roket:', err);
      }

      sinkronkanKeFormEditVip(state);
      draw();
      if (typeof onSynced === 'function') {
        await onSynced(state, currentIdx);
      }
    });
  }

  draw();
}

function sembunyikanVipRocketWorkspace() {
  const workspace = document.getElementById('vip-rocket-workspace');
  if (workspace) {
    workspace.classList.add('hidden');
    workspace.innerHTML = '';
  }
}

window.addEventListener('DOMContentLoaded', () => {
  kunciFieldVipReadonly(document);
});
