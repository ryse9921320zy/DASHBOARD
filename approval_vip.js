// ============================================================================
// MODUL APPROVAL VIP, 32 ATURAN PORTAL VIP, JALUR KELOK MOBIL & REL TERMINAL
// ============================================================================

window.dataMasterApproval = [];
let indexCheckpointAktif = 0; // 0..31 (mengacu ke No. 1 s.d. No. 32 pada tabel BPM VIP)
let indexKelokanAktif = 0; // 0..2 (3 kelokan submission di dalam wilayah/checkpoint aktif)

// 32 Aturan Resmi Monitoring Proses Tagihan di Vendor Invoicing Portal (No. 1 s.d. No. 32)
const ATURAN_32_PORTAL_VIP = [
  { no: 1, update: "Hardcopy Belum diterima di KU", latest: "Persetujuan User Sudah Disetujui", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 2, update: "Hardcopy Belum diterima di KU", latest: "Rekomendasi Pembayaran Sudah Diverifikasi", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 3, update: "Menunggu Pembayaran", latest: "Tagihan sudah Diverifikasi di Keuangan Pusat", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 4, update: "Menunggu Pembayaran", latest: "Rekomendasi Pembayaran Sudah Disetujui", hardcopy: "Hardcopy Tagihan Sudah Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 5, update: "Menunggu Pembayaran", latest: "Rekomendasi Pembayaran Sudah Disetujui", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 6, update: "Menunggu Persetujuan Harcopy (User TL Keu)", latest: "Rekomendasi Pembayaran Sudah Disetujui", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 7, update: "Menunggu Persetujuan MUP3", latest: "Persetujuan User Sudah Diverifikasi", hardcopy: "-", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 8, update: "Menunggu Verifikasi PLN Pusat", latest: "Persetujuan User Sudah Disetujui", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 9, update: "Pengajuan Tagihan Oleh Vendor", latest: "Dokumen Tagihan Sudah Disubmit", hardcopy: "-", tax: "-" },
  { no: 10, update: "Pengajuan Tagihan Oleh Vendor", latest: "Dokumen Tagihan Sedang Didraf", hardcopy: "-", tax: "-" },
  { no: 11, update: "Persetujuan User Perlu Di periksa kembali", latest: "Persetujuan User Perlu Diperiksa Kembali", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 12, update: "Persetujuan User Sedang di Draft (User TL - Berkas tagihan baru)", latest: "Persetujuan User Sedang Didraf", hardcopy: "-", tax: "-" },
  { no: 13, update: "Persetujuan User Sedang di Draft (User TL - Berkas tagihan baru)", latest: "Persetujuan User Sedang Didraf", hardcopy: "-", tax: "Informasi Pajak Belum Diverifikasi" },
  { no: 14, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Persetujuan User Perlu Diperbaharui", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Ditolak" },
  { no: 15, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Persetujuan User Sedang Didraf", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 16, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Persetujuan User Perlu Diperbaharui", hardcopy: "-", tax: "Informasi Pajak Ditolak" },
  { no: 17, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Tagihan Ditolak di Keuangan Pusat", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 18, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Persetujuan User Perlu Diperbaharui", hardcopy: "-", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 19, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Dokumen Tagihan Perlu Diperbaharui", hardcopy: "-", tax: "-" },
  { no: 20, update: "Persetujuan User Sudah Didraf (Menunggu Approve Asman Terkait)", latest: "Persetujuan User Sudah Didraf", hardcopy: "-", tax: "Informasi Pajak Belum Diverifikasi" },
  { no: 21, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Dokumen Tagihan Ditolak", hardcopy: "-", tax: "-" },
  { no: 22, update: "Tagihan Ditolak keuangan Pusat", latest: "Tagihan Ditolak di Keuangan Pusat", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 23, update: "Tagihan Ditolak keuangan Unit", latest: "Tagihan Ditolak di Keuangan Pusat", hardcopy: "Hardcopy Tagihan Ditolak", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 24, update: "Persetujuan Asman KU", latest: "Persetujuan User Sudah Disetujui", hardcopy: "Hardcopy Tagihan Sudah Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 25, update: "Menunggu Approval UID", latest: "Rekomendasi Pembayaran Sudah Didraf", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 26, update: "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)", latest: "Persetujuan User Perlu Diperiksa Kembali", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 27, update: "Verifikasi TAX Admin (KU)", latest: "Persetujuan User Sudah Diverifikasi", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Belum Diverifikasi" },
  { no: 28, update: "Dokumen Tagihan Dibatalkan", latest: "Dokumen Tagihan Dibatalkan", hardcopy: "-", tax: "-" },
  { no: 29, update: "Terbayar", latest: "Pembayaran Lunas", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 30, update: "Terbayar", latest: "Pembayaran Lunas", hardcopy: "-", tax: "-" },
  { no: 31, update: "Verifikasi TAX Admin (KU) - Tahap 1", latest: "Persetujuan User Sudah Diverifikasi", hardcopy: "-", tax: "Informasi Pajak Belum Diverifikasi" },
  { no: 32, update: "Verifikasi TAX Admin (KU) - Tahap 2 (Finish)", latest: "Persetujuan User Sudah Diverifikasi", hardcopy: "-", tax: "Informasi Pajak Sedang Diverifikasi" }
];

const URUTAN_UPDATE_STATUS_BPM = ATURAN_32_PORTAL_VIP.map(a => a.update);

function cariIndexCheckpointTerdekat(rowData) {
  const lat = (rowData.latest_submission_status || '').trim().toLowerCase();
  const hc = (rowData.hardcopy_submission_status || '').trim().toLowerCase();
  const tax = (rowData.tax_verification_status || '').trim().toLowerCase();
  const bpm = typeof tentukanStatusBPM === 'function' ? tentukanStatusBPM(rowData) : { updateStatus: '' };
  const upd = (bpm.updateStatus || '').trim().toLowerCase();

  const exactIdx = ATURAN_32_PORTAL_VIP.findIndex(a =>
    a.latest.toLowerCase() === lat &&
    (a.hardcopy || '-').toLowerCase() === (hc || '-') &&
    (a.tax || '-').toLowerCase() === (tax || '-')
  );
  if (exactIdx !== -1) return exactIdx;

  const updLatIdx = ATURAN_32_PORTAL_VIP.findIndex(a =>
    a.update.toLowerCase() === upd && a.latest.toLowerCase() === lat
  );
  if (updLatIdx !== -1) return updLatIdx;

  const updIdx = ATURAN_32_PORTAL_VIP.findIndex(a => a.update.toLowerCase() === upd);
  if (updIdx !== -1) return updIdx;

  return 0;
}

function dapatkanAturanCheckpoint(idx) {
  const aman = Math.max(0, Math.min(ATURAN_32_PORTAL_VIP.length - 1, idx));
  return ATURAN_32_PORTAL_VIP[aman];
}

function dapatkanPasanganKolomBPM(targetUpdateStatus) {
  const low = (targetUpdateStatus || '').trim().toLowerCase();
  const idx = ATURAN_32_PORTAL_VIP.findIndex(a => a.update.toLowerCase() === low);
  const item = ATURAN_32_PORTAL_VIP[idx !== -1 ? idx : 0];
  return {
    no: item.no,
    updateStatus: item.update,
    latest: item.latest,
    hardcopy: item.hardcopy,
    tax: item.tax
  };
}

function cekTahapAksiVendor(updateStatus) {
  const st = (updateStatus || '').trim().toLowerCase();
  if (st.includes('pengajuan tagihan oleh vendor')) {
    return {
      isAksiVendor: true,
      kode: 'PENGAJUAN_VENDOR',
      judulCeklis: 'Saya menyatakan dokumen pengajuan tagihan telah disubmit lengkap di VIP',
      keterangan: 'Centang kotak ini jika Anda sudah menyelesaikan proses submit pengajuan tagihan pada Portal VIP.'
    };
  }
  if (st.includes('ditolak keuangan unit')) {
    return {
      isAksiVendor: true,
      kode: 'REVISI_KEU_UNIT',
      judulCeklis: 'Saya menyatakan berkas yang ditolak Keuangan Unit telah diperbaiki & diajukan kembali',
      keterangan: 'Centang kotak ini setelah perbaikan berkas selesai diunggah ulang untuk diverifikasi kembali oleh Keuangan Unit.'
    };
  }
  if (st.includes('ditolak keuangan pusat')) {
    return {
      isAksiVendor: true,
      kode: 'REVISI_KEU_PUSAT',
      judulCeklis: 'Saya menyatakan berkas yang ditolak Keuangan Pusat telah diperbaiki & diajukan kembali',
      keterangan: 'Centang kotak ini setelah revisi penolakan Keuangan Pusat selesai diajukan kembali.'
    };
  }
  if (st.includes('hardcopy belum diterima di ku')) {
    return {
      isAksiVendor: true,
      kode: 'KIRIM_HARDCOPY',
      judulCeklis: 'Saya menyatakan berkas hardcopy fisik telah dikirim/diserahkan ke loket KU UP3 Muara Bungo',
      keterangan: 'Centang kotak ini jika dokumen fisik (hardcopy) sudah diserahkan ke bagian Keuangan Unit.'
    };
  }
  return { isAksiVendor: false, kode: '', judulCeklis: '', keterangan: '' };
}

function cariNamaStatusApproval(updateStatus, requestor) {
  const st = (updateStatus || '').trim().toLowerCase();
  const req = (requestor || '').trim().toLowerCase();

  if (st.includes('terbayar')) return 'Selesai (Terbayar)';
  if (st.includes('pengajuan tagihan oleh vendor')) return 'Vendor Pelaksana';
  if (st.includes('ditolak keuangan unit')) return 'Vendor (Revisi Keuangan Unit)';
  if (st.includes('ditolak keuangan pusat')) return 'Vendor (Revisi Keuangan Pusat)';
  if (st.includes('verifikasi pln pusat')) return 'PLN Keuangan Pusat';
  if (st.includes('approval uid')) return 'UID S2JB';
  if (st.includes('menunggu pembayaran')) return 'Antrean Pembayaran Pusat';
  if (st.includes('dibatalkan')) return 'Dibatalkan';

  const list = window.dataMasterApproval || [];
  const exactMatch = list.find(m =>
    m.update_status.trim().toLowerCase() === st &&
    m.requestor_user.trim() !== '' &&
    m.requestor_user.trim().toLowerCase() === req
  );
  if (exactMatch) return exactMatch.status_approval;

  const generalMatch = list.find(m =>
    m.update_status.trim().toLowerCase() === st &&
    m.requestor_user.trim() === ''
  );
  if (generalMatch) return generalMatch.status_approval;

  return requestor ? requestor.trim() : 'Menunggu Tindak Lanjut';
}

function sinkronkanFormDenganCheckpoint(rowAsli, idxCPBaru, idxKelokanBaru = 0) {
  indexCheckpointAktif = Math.max(0, Math.min(ATURAN_32_PORTAL_VIP.length - 1, idxCPBaru));
  indexKelokanAktif = Math.max(0, Math.min(2, idxKelokanBaru));
  const aturan = dapatkanAturanCheckpoint(indexCheckpointAktif);

  const elLatest = document.getElementById('ed-vip-latest');
  const elHardcopy = document.getElementById('ed-vip-hardcopy');
  const elTax = document.getElementById('ed-vip-tax');
  const elBerkas = document.getElementById('ed-vip-berkas');
  const elApproval = document.getElementById('ed-vip-approval');
  const reqVal = (document.getElementById('ed-vip-requestor')?.value || rowAsli.requestor || '').trim();

  if (elLatest) elLatest.value = aturan.latest || '-';
  if (elHardcopy) elHardcopy.value = aturan.hardcopy || '-';
  if (elTax) elTax.value = aturan.tax || '-';
  if (elBerkas) elBerkas.value = aturan.update.toLowerCase() === 'terbayar' ? 'Selesai / Terbayar' : aturan.update;
  if (elApproval) elApproval.value = cariNamaStatusApproval(aturan.update, reqVal);

  if (typeof perbaruiPreviewStatusModalVIP === 'function') {
    perbaruiPreviewStatusModalVIP(rowAsli, aturan.update);
  }
  renderGrafikTimelineKontrak(rowAsli.submission_number, rowAsli, aturan);
}

function langkahMajuRoket(rowAsli) {
  if (indexKelokanAktif < 2) {
    sinkronkanFormDenganCheckpoint(rowAsli, indexCheckpointAktif, indexKelokanAktif + 1);
  } else if (indexCheckpointAktif < ATURAN_32_PORTAL_VIP.length - 1) {
    sinkronkanFormDenganCheckpoint(rowAsli, indexCheckpointAktif + 1, 0);
  }
}

function langkahMundurRoket(rowAsli) {
  if (indexKelokanAktif > 0) {
    sinkronkanFormDenganCheckpoint(rowAsli, indexCheckpointAktif, indexKelokanAktif - 1);
  } else if (indexCheckpointAktif > 0) {
    sinkronkanFormDenganCheckpoint(rowAsli, indexCheckpointAktif - 1, 2);
  }
}

// Bangun wilayah-wilayah utama sesuai Update Status (dengan 2 terminal akhir Verifikasi TAX Admin KU)
function bangunWilayahUtamaTerminal() {
  const seen = new Set();
  const wilayah = [];

  ATURAN_32_PORTAL_VIP.forEach((item, idx) => {
    const key = item.update.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      wilayah.push({
        kodeTerminal: `T-${wilayah.length + 1}`,
        noAturan: item.no,
        idxAturan: idx,
        updateStatus: item.update,
        latest: item.latest,
        hardcopy: item.hardcopy,
        tax: item.tax
      });
    }
  });

  return wilayah;
}

// Render Jalur Rel Horizontal Panjang ke Samping + Wilayah Checkpoint Berbendera + Jalur Kelokan Submission + Mobil 🚗
async function renderGrafikTimelineKontrak(submissionNo, row, overrideAturan = null) {
  window._rowVIPAktif = row;
  const container = document.getElementById('roket-lanes-container');
  const listLogEl = document.getElementById('timeline-kontrak-riwayat');
  if (!container) return;

  const isManajemen = userProfile && userProfile.role === 'manajemen';
  const aktif = overrideAturan || dapatkanAturanCheckpoint(indexCheckpointAktif);
  const wilayahList = bangunWilayahUtamaTerminal();

  // Cari wilayah terminal terdekat dengan aturan aktif
  let idxWilayahAktif = wilayahList.findIndex(w => w.noAturan === aktif.no);
  if (idxWilayahAktif === -1) {
    idxWilayahAktif = wilayahList.findIndex(w => w.updateStatus.toLowerCase() === aktif.update.toLowerCase());
  }
  if (idxWilayahAktif === -1) idxWilayahAktif = 0;

  const kelokanItems = [
    { idx: 0, label: 'Kelokan 1 • Latest', val: aktif.latest || '-', xPct: 20, yPct: 26 },
    { idx: 1, label: 'Kelokan 2 • Hardcopy', val: aktif.hardcopy || '-', xPct: 50, yPct: 72 },
    { idx: 2, label: 'Kelokan 3 • Tax', val: aktif.tax || '-', xPct: 80, yPct: 32 }
  ];
  const kelokanAktifObj = kelokanItems[indexKelokanAktif] || kelokanItems[0];

  container.innerHTML = `
    <div class="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 space-y-2.5">
      <!-- Bar Kontrol Atas -->
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
        <div class="text-[10.5px] text-zinc-300 flex flex-wrap items-center gap-1.5">
          <span class="rounded bg-emerald-500/20 border border-emerald-400/40 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-300">
            🚩 ${wilayahList[idxWilayahAktif]?.kodeTerminal || 'T-1'} (#${aktif.no}/32)
          </span>
          <strong class="text-white">${aktif.update}</strong>
          <span class="text-[9.5px] text-amber-300">• ${kelokanAktifObj.label}</span>
        </div>

        ${isManajemen ? `
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" id="btn-cp-mundur"
              class="rounded border border-amber-500/50 bg-amber-950/60 px-2 py-1 text-[10px] font-bold text-amber-300 hover:bg-amber-900/70">
              ⬅ Mundur
            </button>
            <button type="button" id="btn-cp-maju"
              class="rounded bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-500">
              Maju ➡
            </button>
            <select id="sel-cp-langsung"
              class="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-200 max-w-[230px]">
              ${ATURAN_32_PORTAL_VIP.map(a => `
                <option value="${a.no - 1}" ${a.no === aktif.no ? 'selected' : ''}>
                  #${a.no} — ${a.update}
                </option>
              `).join('')}
            </select>
          </div>
        ` : ''}
      </div>

      <!-- WILAYAH AKTIF: JALUR BERKELOK SUBMISSION YANG DILALUI MOBIL 🚗 -->
      <div class="relative rounded-xl border border-emerald-500/35 bg-gradient-to-r from-zinc-950 via-zinc-900/80 to-zinc-950 p-2.5">
        <div class="flex items-center justify-between text-[9.5px] text-zinc-400 mb-1.5">
          <span>🛣️ <strong class="text-emerald-300">Wilayah Jalur Kelokan: ${aktif.update}</strong></span>
          <span>Klik kelokan submission untuk menggeser 🚗</span>
        </div>

        <div class="relative h-28 w-full overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950/90">
          <!-- Kurva Jalur Berkelok SVG -->
          <svg viewBox="0 0 1000 120" preserveAspectRatio="none" class="absolute inset-0 h-full w-full">
            <path d="M 40 60 C 140 12, 240 12, 330 34 C 420 56, 450 96, 540 88 C 630 80, 710 18, 820 38 C 885 50, 930 60, 965 60"
              fill="none" stroke="#27272a" stroke-width="10" stroke-linecap="round" />
            <path d="M 40 60 C 140 12, 240 12, 330 34 C 420 56, 450 96, 540 88 C 630 80, 710 18, 820 38 C 885 50, 930 60, 965 60"
              fill="none" stroke="#10b981" stroke-width="3" stroke-dasharray="8 6" stroke-linecap="round" />
          </svg>

          <!-- Titik Kelokan 1, 2, 3 (Latest, Hardcopy, Tax) -->
          ${kelokanItems.map((k) => {
            const isDipilih = indexKelokanAktif === k.idx;
            return `
              <button type="button"
                style="left: ${k.xPct}%; top: ${k.yPct}%;"
                ${isManajemen ? `onclick="sinkronkanFormDenganCheckpoint(window._rowVIPAktif, ${aktif.no - 1}, ${k.idx})"` : 'disabled'}
                class="absolute -translate-x-1/2 -translate-y-1/2 z-10 rounded-lg border px-2 py-1 text-left transition-all duration-300 max-w-[185px] ${
                  isDipilih
                    ? 'border-emerald-400 bg-zinc-900 shadow-lg shadow-emerald-950/80 ring-1 ring-emerald-400'
                    : 'border-zinc-700 bg-zinc-900/90 opacity-85 hover:opacity-100 hover:border-emerald-500/60'
                } ${isManajemen ? 'cursor-pointer' : ''}">
                <div class="text-[8.5px] font-bold uppercase tracking-wide ${isDipilih ? 'text-emerald-300' : 'text-zinc-400'}">
                  ${k.label}
                </div>
                <div class="text-[9px] text-white truncate" title="${k.val}">${k.val}</div>
              </button>
            `;
          }).join('')}

          <!-- Mobil 🚗 Melaju Mengikuti Kelokan -->
          <div
            style="left: calc(${kelokanAktifObj.xPct}% + 26px); top: calc(${kelokanAktifObj.yPct}% - 14px);"
            class="pointer-events-none z-20 -translate-x-1/2 -translate-y-1/2 text-lg transition-all duration-500 ease-out drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]">
            🚗
          </div>
        </div>
      </div>

      <!-- REL PANJANG KE SAMPING: TERMINAL UPDATE STATUS UTAMA (HINGGA FINISH) -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between text-[9.5px] text-zinc-400">
          <span>🚆 <strong class="text-sky-300">Jalur Rel Terminal Status Utama</strong> (geser ke kanan untuk melihat terminal lanjutan hingga finish)</span>
          <span class="text-zinc-500">Total ${wilayahList.length} terminal</span>
        </div>

        <div class="relative overflow-x-auto pb-2">
          <div class="relative flex items-center gap-3 min-w-max px-2 py-3">
            <!-- Garis Rel Horizontal -->
            <div class="pointer-events-none absolute left-4 right-4 top-1/2 -translate-y-1/2 h-1 bg-zinc-800"></div>
            <div class="pointer-events-none absolute left-4 right-4 top-1/2 -translate-y-1/2 h-0.5 border-t border-dashed border-emerald-500/60"></div>

            ${wilayahList.map((w, idxW) => {
              const isAktif = idxW === idxWilayahAktif;
              const sudahLewat = idxW < idxWilayahAktif;
              const isFinish = idxW === wilayahList.length - 1;

              return `
                <div class="relative z-10 flex flex-col items-center w-40 shrink-0">
                  <!-- Posisi Mobil 🚗 di atas Terminal Aktif -->
                  <div class="h-5 flex items-center justify-center text-sm">
                    ${isAktif ? `<span class="animate-bounce" title="Posisi saat ini">🚗</span>` : ''}
                  </div>

                  <!-- Tiang & Bendera Checkpoint Terminal -->
                  <button type="button"
                    ${isManajemen ? `onclick="sinkronkanFormDenganCheckpoint(window._rowVIPAktif, ${w.idxAturan}, 0)"` : 'disabled'}
                    class="w-full rounded-lg border px-2 py-1.5 text-left transition-all duration-300 ${
                      isAktif
                        ? 'border-emerald-400 bg-emerald-950/60 shadow-md shadow-emerald-950/70'
                        : sudahLewat
                          ? 'border-emerald-700/60 bg-zinc-900 hover:border-emerald-500'
                          : 'border-zinc-800 bg-zinc-900/70 hover:border-zinc-600'
                    } ${isManajemen ? 'cursor-pointer' : ''}">
                    <div class="flex items-center justify-between text-[8.5px]">
                      <span class="font-bold ${isAktif ? 'text-emerald-300' : 'text-zinc-400'}">
                        ${isFinish ? '🏁' : '🚩'} ${w.kodeTerminal} (#${w.noAturan})
                      </span>
                      ${sudahLewat ? `<span class="text-emerald-400">✓</span>` : ''}
                    </div>
                    <div class="mt-0.5 text-[9.5px] font-bold text-white leading-tight line-clamp-2" title="${w.updateStatus}">
                      ${w.updateStatus}
                    </div>
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-cp-mundur')?.addEventListener('click', () => langkahMundurRoket(row));
  document.getElementById('btn-cp-maju')?.addEventListener('click', () => langkahMajuRoket(row));
  document.getElementById('sel-cp-langsung')?.addEventListener('change', (ev) => {
    sinkronkanFormDenganCheckpoint(row, Number(ev.target.value), 0);
  });

  if (listLogEl) {
    const { data: logs } = await db
      .from('audit_log_mbo')
      .select('*')
      .eq('modul', 'VIP')
      .eq('record_key', submissionNo)
      .order('created_at', { ascending: false });

    if (!logs || logs.length === 0) {
      listLogEl.innerHTML = `<div class="text-[10px] text-zinc-500 italic">Belum ada riwayat perubahan tercatat. ${isManajemen ? 'Klik kelokan submission atau terminal rel untuk mengatur posisi mobil 🚗.' : ''}</div>`;
    } else {
      listLogEl.innerHTML = logs.map(l => `
        <div class="flex items-start justify-between gap-2 border-b border-zinc-800/80 py-1 text-[10px]">
          <div class="truncate">
            <span class="font-semibold text-amber-300">${l.field_diubah}:</span>
            <span class="text-zinc-300">${l.nilai_baru || '-'}</span>
            <span class="text-zinc-500">oleh ${l.diubah_oleh}</span>
          </div>
          <span class="font-mono text-[9.5px] text-zinc-400 shrink-0">${new Date(l.created_at).toLocaleString('id-ID')}</span>
        </div>
      `).join('');
    }
  }
}

function bukaPemilihRoketBPM() {
  if (!window._rowVIPAktif) return;
  langkahMajuRoket(window._rowVIPAktif);
}

async function kirimNotifUpdateVIPCerdas(rowLama, rowBaru, perubahanList) {
  if (!perubahanList || perubahanList.length === 0) return;

  const bpmBaru = tentukanStatusBPM(rowBaru);
  const updateStatus = bpmBaru.updateStatus;
  const approverTujuan = cariNamaStatusApproval(updateStatus, rowBaru.requestor);
  const stLow = updateStatus.toLowerCase();
  const waktuWib = new Date().toLocaleString('id-ID', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });

  const isOlehVendor = userProfile.role === 'vendor';
  const cekVendor = cekTahapAksiVendor(updateStatus);

  const semuaVip = window.dataVIP || [];
  const jumlahBerkasApprover = semuaVip.filter(r => {
    const bpm = tentukanStatusBPM(r);
    if (bpm.kategori === 'Terbayar') return false;
    const app = cariNamaStatusApproval(bpm.updateStatus, r.requestor);
    return app.toLowerCase() === approverTujuan.toLowerCase();
  }).length;

  const pengupdate = isOlehVendor
    ? `${rowBaru.vendor_name || userProfile.username} (VENDOR)`
    : `${userProfile.username} (MANAJEMEN)`;

  const rincianText = perubahanList
    .map(p => `  • <b>${p.field}:</b> <code>${p.lama || '-'}</code> ➔ <code>${p.baru || '-'}</code>`)
    .join('\n');

  let blokTindakLanjut = '';
  if (stLow.includes('terbayar')) {
    blokTindakLanjut = `✅ <b>STATUS AKHIR:</b> Tagihan telah <b>TERBAYAR (LUNAS)</b>.`;
  } else if (isOlehVendor) {
    const targetVerifikator = rowBaru.requestor ? rowBaru.requestor : approverTujuan;
    blokTindakLanjut =
      `☑️ <b>KONFIRMASI PROGRES DARI VENDOR:</b> Vendor telah menceklis penyelesaian pada tahap <b>${updateStatus}</b>.\n` +
      `👉 <b>MOHON TINDAK LANJUT VERIFIKASI OLEH: <u>${targetVerifikator}</u></b>`;
  } else if (cekVendor.isAksiVendor) {
    blokTindakLanjut =
      `📣 <b>TINDAK LANJUT VENDOR (${rowBaru.vendor_name || 'Vendor'}):</b>\n` +
      `Status saat ini: <b>${updateStatus}</b>. Silakan login ke Portal Monitoring VIP dan centang konfirmasi progres setelah berkas dilengkapi.`;
  } else {
    blokTindakLanjut =
      `👉 <b>TAHAP SELANJUTNYA KEPADA: <u>${approverTujuan}</u></b>\n` +
      `📌 Menginfokan ada <b>${jumlahBerkasApprover} tagihan</b> di antrean VIP Saudara (<b>${approverTujuan}</b>) yang belum ditindaklanjuti.`;
  }

  const pesanLengkap =
    `🚗 <b>UPDATE PROGRES VIP — UP3 MUARA BUNGO</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `🧾 <b>No Submission:</b> <code>${rowBaru.submission_number}</code>\n` +
    `🏢 <b>Vendor:</b> ${rowBaru.vendor_name || '-'}\n` +
    `👤 <b>Requestor:</b> ${rowBaru.requestor || '-'}\n` +
    `✍️ <b>Diupdate Oleh:</b> ${pengupdate}\n` +
    `📊 <b>Update Status:</b> <b>${updateStatus}</b>\n` +
    `🕒 <b>Waktu:</b> ${waktuWib} WIB\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `${blokTindakLanjut}\n\n` +
    `<b>Rincian Perubahan:</b>\n${rincianText}`;

  await kirimNotifikasiTelegram(pesanLengkap);
}

async function kirimNotifKolektifTelegram(tipe) {
  const data = window.dataVIP || [];
  const belumLunas = data.filter(r => tentukanStatusBPM(r).kategori !== 'Terbayar');

  if (belumLunas.length === 0) {
    alert('Seluruh tagihan VIP sudah lunas. Tidak ada tunggakan untuk dikirim.');
    return;
  }

  if (!confirm(`Kirim rekap pengingat kolektif ${tipe === 'USER' ? 'User Approver' : 'Vendor Pelaksana'} ke Grup Telegram sekarang?`)) {
    return;
  }

  const waktuWib = new Date().toLocaleString('id-ID', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
  let pesan = '';

  if (tipe === 'USER') {
    const mapUser = {};
    belumLunas.forEach(r => {
      const { updateStatus } = tentukanStatusBPM(r);
      const stLow = updateStatus.toLowerCase();
      if (
        stLow.includes('pengajuan tagihan oleh vendor') ||
        stLow.includes('ditolak keuangan') ||
        stLow.includes('pusat') ||
        stLow.includes('uid') ||
        stLow.includes('menunggu pembayaran')
      ) {
        return;
      }
      const approver = cariNamaStatusApproval(updateStatus, r.requestor);
      if (!mapUser[approver]) mapUser[approver] = { count: 0, rincian: {} };
      mapUser[approver].count += 1;
      mapUser[approver].rincian[updateStatus] = (mapUser[approver].rincian[updateStatus] || 0) + 1;
    });

    const entries = Object.entries(mapUser).sort((a, b) => b[1].count - a[1].count);
    if (entries.length === 0) {
      alert('Tidak ada berkas yang sedang menunggu approval di tingkat User/Unit saat ini.');
      return;
    }

    const barisList = entries.map(([nama, info], i) => {
      const detBaris = Object.entries(info.rincian)
        .map(([st, jml]) => `   • ${st}: <b>${jml} berkas</b>`)
        .join('\n');
      return `${i + 1}. <b>${nama}</b> — Total: <b>${info.count} berkas</b>\n${detBaris}`;
    }).join('\n\n');

    pesan =
      `📢 <b>REMINDER APPROVAL VIP — UP3 MUARA BUNGO</b>\n` +
      `🕒 <i>${waktuWib} WIB</i>\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `Mohon bantuan rekan-rekan User/Approver berikut untuk segera menindaklanjuti antrean tagihan VIP yang belum selesai:\n\n` +
      `${barisList}\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `<i>Dikirim oleh: ${userProfile.username}</i>`;
  } else {
    const mapVendor = {};
    belumLunas.forEach(r => {
      const { updateStatus, kategori } = tentukanStatusBPM(r);
      const stLow = updateStatus.toLowerCase();
      const isBottleneckVendor =
        kategori === 'Reject / Revisi' ||
        stLow.includes('pengajuan tagihan oleh vendor') ||
        stLow.includes('hardcopy belum diterima di ku');

      if (!isBottleneckVendor) return;
      const vName = (r.vendor_name || 'Vendor Belum Terdefinisi').trim();
      if (!mapVendor[vName]) mapVendor[vName] = { count: 0, rincian: {} };
      mapVendor[vName].count += 1;
      mapVendor[vName].rincian[updateStatus] = (mapVendor[vName].rincian[updateStatus] || 0) + 1;
    });

    const entries = Object.entries(mapVendor).sort((a, b) => b[1].count - a[1].count);
    if (entries.length === 0) {
      alert('Tidak ada tunggakan/revisi berkas di sisi Vendor saat ini.');
      return;
    }

    const barisList = entries.map(([vName, info], i) => {
      const detBaris = Object.entries(info.rincian)
        .map(([st, jml]) => `   • ${st}: <b>${jml} berkas</b>`)
        .join('\n');
      return `${i + 1}. <b>${vName}</b> — Total: <b>${info.count} berkas</b>\n${detBaris}`;
    }).join('\n\n');

    pesan =
      `⚠️ <b>REMINDER BERKAS VENDOR — UP3 MUARA BUNGO</b>\n` +
      `🕒 <i>${waktuWib} WIB</i>\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `Daftar Vendor dengan tagihan tertahan (Pengajuan Vendor / Hardcopy Belum Diterima di KU / Tagihan Ditolak):\n\n` +
      `${barisList}\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `<i>Mohon segera dilengkapi melalui Portal VIP.\nDikirim oleh: ${userProfile.username}</i>`;
  }

  await kirimNotifikasiTelegram(pesan);
  alert(`✅ Notifikasi kolektif ${tipe === 'USER' ? 'User Approver' : 'Vendor'} berhasil dikirim ke Grup Telegram!`);
}

function renderTabelMasterApproval() {
  const tbody = document.getElementById('tbody-master-approval');
  if (!tbody) return;

  const kw = (document.getElementById('search-master-approval')?.value || '').toLowerCase();
  const list = (window.dataMasterApproval || []).filter(m =>
    !kw || `${m.update_status} ${m.requestor_user} ${m.status_approval}`.toLowerCase().includes(kw)
  );

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="p-6 text-center text-zinc-500">Belum ada data aturan approval.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(m => `
    <tr class="hover:bg-zinc-900/80">
      <td class="p-2.5 font-semibold text-zinc-200">${m.update_status}</td>
      <td class="p-2.5 text-sky-400">${m.requestor_user || '<span class="text-zinc-500 italic">(Semua User / Umum)</span>'}</td>
      <td class="p-2.5 font-bold text-emerald-400">${m.status_approval}</td>
      <td class="p-2.5 flex gap-1.5">
        <button onclick="bukaModalEditApproval(${m.id})" class="rounded bg-amber-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-amber-500">✏️ Edit</button>
        <button onclick="hapusAturanApproval(${m.id})" class="rounded bg-rose-700 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-rose-600">🗑️</button>
      </td>
    </tr>
  `).join('');
}

function bukaModalEditApproval(id = null) {
  const item = id ? (window.dataMasterApproval || []).find(m => m.id === id) : null;
  document.getElementById('edit-modal-title').textContent = item ? 'Edit Aturan User & Status Approval' : 'Tambah Aturan User & Status Approval';

  const statusUnik = [...new Set(ATURAN_32_PORTAL_VIP.map(m => m.update))];
  const form = document.getElementById('edit-modal-form');

  form.innerHTML = `
    <div class="space-y-3">
      <div>
        <label class="text-zinc-400">Update Status (BPM VIP)</label>
        <select id="ap-update-status" required class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white">
          ${statusUnik.map(s => `<option value="${s}" ${item && item.update_status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="text-zinc-400">Nama User / Requestor (Kosongkan jika berlaku untuk semua user pada status ini)</label>
        <input type="text" id="ap-requestor" value="${item ? item.requestor_user : ''}" placeholder="Contoh: CINDHY NATHASYA SIDABUTAR, A.MD"
          class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white uppercase" />
      </div>
      <div>
        <label class="text-zinc-400">Status Approval (Nama Pegawai Tujuan Tindak Lanjut) *</label>
        <input type="text" id="ap-status-approval" required value="${item ? item.status_approval : ''}" placeholder="Contoh: KHAIRUL MUSTAFA"
          class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white uppercase" />
      </div>
      <div class="flex justify-end gap-2 pt-3">
        <button type="button" onclick="tutupEditModal()" class="rounded-lg bg-zinc-800 px-4 py-2 text-zinc-300">Batal</button>
        <button type="submit" class="rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500">Simpan Aturan</button>
      </div>
    </div>
  `;

  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const payload = {
      update_status: document.getElementById('ap-update-status').value.trim(),
      requestor_user: document.getElementById('ap-requestor').value.trim().toUpperCase(),
      status_approval: document.getElementById('ap-status-approval').value.trim().toUpperCase(),
      updated_at: new Date().toISOString()
    };

    const res = item
      ? await db.from('master_approval_vip').update(payload).eq('id', item.id)
      : await db.from('master_approval_vip').insert([payload]);

    if (res.error) { alert('Gagal menyimpan aturan: ' + res.error.message); return; }
    tutupEditModal();
    await muatSemuaData();
  };

  document.getElementById('edit-modal').classList.remove('hidden');
}

async function hapusAturanApproval(id) {
  if (!confirm('Hapus aturan user approval ini?')) return;
  const { error } = await db.from('master_approval_vip').delete().eq('id', id);
  if (error) { alert('Gagal menghapus: ' + error.message); return; }
  await muatSemuaData();
}
