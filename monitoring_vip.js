// ============================================================================
// MONITORING VIP - FIELD TERKUNCI, TIMELINE MEMANJANG & ROKET BERTAHAP (UTUH)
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

// Field yang dikunci agar tidak salah ubah saat update progres
const VIP_LOCKED_FIELDS = [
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

function vipEscapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function vipEscapeAttr(str) {
  return vipEscapeHtml(str).replace(/"/g, '&quot;');
}

function vipBuildOptions(list, selectedValue, emptyText = '-- Kosong --') {
  const val = String(selectedValue ?? '');
  const merged = list.includes(val) ? list : [val, ...list];
  return merged
    .map((item) => {
      const sel = item === val ? 'selected' : '';
      const label = item === '' ? emptyText : item;
      return `<option value="${vipEscapeAttr(item)}" ${sel}>${vipEscapeHtml(label)}</option>`;
    })
    .join('');
}

function vipGetStageIndex(item = {}) {
  const raw = String(
    item.update_status ||
    item.status_bpm ||
    item.latest_submission_status ||
    ''
  ).trim().toLowerCase();

  if (!raw) return 0;

  const exact = VIP_15_STAGES.findIndex((s) => s.toLowerCase() === raw);
  if (exact !== -1) return exact;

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

function kunciFieldVipTidakPerluEdit(rootEl = document) {
  VIP_LOCKED_FIELDS.forEach((key) => {
    const targets = rootEl.querySelectorAll(
      `[name="${key}"], #${key}, #vip-${key}, [data-field="${key}"]`
    );
    targets.forEach((el) => {
      el.setAttribute('readonly', 'true');
      el.setAttribute('disabled', 'true');
      el.classList.add(
        'opacity-60',
        'cursor-not-allowed',
        'bg-slate-900',
        'border-slate-700',
        'select-none'
      );
    });
  });
}

function renderTimelineRoketVip(containerId, rowData = {}, onAfterUpdate) {
  const container =
    typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
  if (!container) return;

  let currentRow = { ...rowData };
  let stageIdx = vipGetStageIndex(currentRow);
  const doneSpots = new Set();

  for (let i = 0; i < stageIdx; i++) {
    doneSpots.add(i);
  }

  function paint() {
    const activeStageName = VIP_15_STAGES[stageIdx] || VIP_15_STAGES[0];
    const isLast = stageIdx >= VIP_15_STAGES.length - 1;
    const spotCompleted = doneSpots.has(stageIdx);

    const listHtml = VIP_15_STAGES.map((stageLabel, idx) => {
      const isCurrent = idx === stageIdx;
      const isPassed = idx < stageIdx || (idx === stageIdx && spotCompleted);

      const boxClass = isCurrent
        ? 'bg-amber-500/15 border-amber-400 text-amber-200'
        : isPassed
        ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
        : 'bg-slate-900/60 border-slate-800 text-slate-400';

      const dotClass = isCurrent
        ? 'bg-amber-400 border-white ring-4 ring-amber-400/20'
        : isPassed
        ? 'bg-emerald-400 border-emerald-200'
        : 'bg-slate-700 border-slate-500';

      return `
        <button
          type="button"
          data-vip-spot="${idx}"
          class="w-full text-left flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition cursor-pointer ${boxClass} hover:border-slate-500"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="font-mono text-[11px] text-slate-500 w-5 shrink-0">${String(idx + 1).padStart(2, '0')}</span>
            <span class="w-3 h-3 rounded-full border-2 shrink-0 ${dotClass}"></span>
            <span class="text-xs leading-snug break-words ${isCurrent ? 'font-semibold' : ''}">${vipEscapeHtml(stageLabel)}</span>
          </div>
          <div class="shrink-0 flex items-center gap-1">
            ${isCurrent ? '<span class="text-base" title="Roket Aktif">🚀</span>' : ''}
            ${!isCurrent && isPassed ? '<span class="text-xs font-bold text-emerald-400">✓</span>' : ''}
          </div>
        </button>
      `;
    }).join('');

    container.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start text-slate-100">
        <div class="lg:col-span-6 rounded-2xl border border-slate-800 bg-slate-950/80 p-3.5">
          <div class="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-800">
            <span class="text-xs font-semibold tracking-wide text-slate-200">
              PROGRES TIMELINE VIP (MEMANJANG)
            </span>
            <span class="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-amber-300">
              Spot ${stageIdx + 1}/${VIP_15_STAGES.length}
            </span>
          </div>
          <div class="max-h-[560px] overflow-y-auto pr-1 space-y-2">
            ${listHtml}
          </div>
        </div>

        <div class="lg:col-span-6 rounded-2xl border border-amber-500/40 bg-slate-900 p-4 space-y-4">
          <div class="flex items-start justify-between gap-2 pb-3 border-b border-slate-800">
            <div>
              <div class="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                Posisi Roket Saat Ini 🚀
              </div>
              <div class="text-sm font-bold text-white mt-0.5">
                ${vipEscapeHtml(activeStageName)}
              </div>
            </div>
            <span class="text-xs px-2.5 py-1 rounded-full border ${
              spotCompleted
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-200 border-amber-500/40'
            }">
              ${spotCompleted ? 'Selesai Update' : 'Perlu Update'}
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-slate-950/80 p-3 rounded-xl border border-slate-800">
            <div>
              <span class="text-slate-400 block">No. Submission</span>
              <span class="font-mono font-semibold text-white">${vipEscapeHtml(currentRow.submission_number || '-')}</span>
            </div>
            <div>
              <span class="text-slate-400 block">Vendor</span>
              <span class="font-medium text-white truncate block">${vipEscapeHtml(currentRow.vendor_name || '-')}</span>
            </div>
          </div>

          <div class="space-y-3 text-xs">
            <div>
              <label class="block text-slate-300 font-medium mb-1">Latest Submission Status</label>
              <select id="vip-opt-latest" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-white outline-none focus:border-amber-400">
                ${vipBuildOptions(VIP_LATEST_OPTIONS, currentRow.latest_submission_status)}
              </select>
            </div>

            <div>
              <label class="block text-slate-300 font-medium mb-1">Hardcopy Submission Status</label>
              <select id="vip-opt-hardcopy" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-white outline-none focus:border-amber-400">
                ${vipBuildOptions(VIP_HARDCOPY_OPTIONS, currentRow.hardcopy_submission_status)}
              </select>
            </div>

            <div>
              <label class="block text-slate-300 font-medium mb-1">Tax Verification Status</label>
              <select id="vip-opt-tax" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-white outline-none focus:border-amber-400">
                ${vipBuildOptions(VIP_TAX_OPTIONS, currentRow.tax_verification_status)}
              </select>
            </div>
          </div>

          <div id="vip-rocket-msg" class="text-xs min-h-[18px] text-slate-400"></div>

          <div class="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              id="vip-btn-simpan-spot"
              class="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition cursor-pointer"
            >
              Simpan Status Spot Ini ✓
            </button>
            <button
              type="button"
              id="vip-btn-maju-roket"
              ${!spotCompleted || isLast ? 'disabled' : ''}
              class="flex-1 py-2.5 px-4 rounded-xl text-xs transition ${
                !spotCompleted || isLast
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer'
              }"
            >
              ${isLast ? 'Sudah Tahap Akhir' : 'Lanjut ke Spot Berikutnya 🚀'}
            </button>
          </div>
        </div>
      </div>
    `;

    kunciFieldVipTidakPerluEdit(container.closest('.modal, [role="dialog"]') || document);

    container.querySelectorAll('[data-vip-spot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = Number(btn.getAttribute('data-vip-spot'));
        if (!Number.isNaN(picked)) {
          stageIdx = picked;
          paint();
        }
      });
    });

    const selLatest = container.querySelector('#vip-opt-latest');
    const selHard = container.querySelector('#vip-opt-hardcopy');
    const selTax = container.querySelector('#vip-opt-tax');
    const msgEl = container.querySelector('#vip-rocket-msg');
    const btnSimpan = container.querySelector('#vip-btn-simpan-spot');
    const btnMaju = container.querySelector('#vip-btn-maju-roket');

    btnSimpan?.addEventListener('click', async () => {
      const nextPayload = {
        ...currentRow,
        update_status: VIP_15_STAGES[stageIdx],
        latest_submission_status: selLatest ? selLatest.value : currentRow.latest_submission_status,
        hardcopy_submission_status: selHard ? selHard.value : currentRow.hardcopy_submission_status,
        tax_verification_status: selTax ? selTax.value : currentRow.tax_verification_status
      };

      btnSimpan.setAttribute('disabled', 'true');
      if (msgEl) msgEl.textContent = 'Menyimpan update submission ke database...';

      try {
        if (typeof db !== 'undefined' && nextPayload.submission_number) {
          const { error } = await db
            .from('monitoring_vip_mbo')
            .update({
              update_status: nextPayload.update_status,
              latest_submission_status: nextPayload.latest_submission_status,
              hardcopy_submission_status: nextPayload.hardcopy_submission_status,
              tax_verification_status: nextPayload.tax_verification_status
            })
            .eq('submission_number', nextPayload.submission_number);
          if (error) throw error;
        }

        currentRow = nextPayload;
        doneSpots.add(stageIdx);
        paint();

        const afterMsg = container.querySelector('#vip-rocket-msg');
        if (afterMsg) {
          afterMsg.innerHTML =
            '<span class="text-emerald-400 font-medium">Tersimpan! Klik "Lanjut ke Spot Berikutnya 🚀" untuk menggeser roket.</span>';
        }
        if (typeof onAfterUpdate === 'function') {
          await onAfterUpdate(currentRow, stageIdx);
        }
      } catch (err) {
        btnSimpan.removeAttribute('disabled');
        if (msgEl) {
          msgEl.innerHTML = `<span class="text-rose-400">Gagal simpan: ${vipEscapeHtml(err?.message || err)}</span>`;
        }
      }
    });

    btnMaju?.addEventListener('click', async () => {
      if (!doneSpots.has(stageIdx) || stageIdx >= VIP_15_STAGES.length - 1) return;
      stageIdx += 1;
      currentRow = {
        ...currentRow,
        update_status: VIP_15_STAGES[stageIdx]
      };

      try {
        if (typeof db !== 'undefined' && currentRow.submission_number) {
          await db
            .from('monitoring_vip_mbo')
            .update({ update_status: VIP_15_STAGES[stageIdx] })
            .eq('submission_number', currentRow.submission_number);
        }
      } catch (e) {
        console.error(e);
      }

      paint();
      if (typeof onAfterUpdate === 'function') {
        await onAfterUpdate(currentRow, stageIdx);
      }
    });
  }

  paint();
}
