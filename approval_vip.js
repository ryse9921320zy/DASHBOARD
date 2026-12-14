// ============================================================================
// MODUL APPROVAL VIP, 32 ATURAN PORTAL VIP, ARENA FLAPPY ROKET & NOTIFIKASI
// ============================================================================

window.dataMasterApproval = [];
let chartTimelineKontrakInstance = null;
let indexCheckpointAktif = 0; // 0..31 (mengacu ke No. 1 s.d. No. 32 pada tabel BPM VIP)

// 32 Aturan Resmi Monitoring Proses Tagihan di Vendor Invoicing Portal (No. 1 s.d. No. 32)
const ATURAN_32_PORTAL_VIP = [
  { no: 1, update: "Hardcopy Belum diterima di KU", latest: "Persetujuan User Sudah Disetujui", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 2, update: "Hardcopy Belum diterima di KU", latest: "Rekomendasi Pembayaran Sudah Diverifikasi", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 3, update: "Menunggu Pembayaran", latest: "Tagihan sudah Diverifikasi di Keuangan Pusat", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 4, update: "Menunggu Pembayaran", latest: "Rekomendasi Pembayaran Sudah Disetujui", hardcopy: "Hardcopy Tagihan Sudah Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 5, update: "Menunggu Pembayaran", latest: "Rekomendasi Pembayaran Sudah Disetujui", hardcopy: "Hardcopy Tagihan Sudah Diverifikasi", tax: "Informasi Pajak Sudah Diverifikasi" },
  { no: 6, update: "Menunggu Persetujuan Harcopy (User TL Keu)", latest: "Rekomendasi Pembayaran Sudah Disetujui", hardcopy: "Hardcopy Tagihan Belum Diterima di Loket", tax: "Informasi Pajak Sudah Diverifikasi" },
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

const URUTAN_UPDATE_STATUS_BPM = ATURAN_32_PORTAL_VIP.map(a => a.update);

function cariIndexCheckpointTerdekat(rowData) {
  const lat = (rowData.latest_submission_status || '').trim().toLowerCase();
  const hc = (rowData.hardcopy_submission_status || '').trim().toLowerCase();
  const tax = (rowData.tax_verification_status || '').trim().toLowerCase();
  const bpm = typeof tentukanStatusBPM === 'function' ? tentukanStatusBPM(rowData) : { updateStatus: '' };
  const upd = (bpm.updateStatus || '').trim().toLowerCase();

  const exactIdx = ATURAN_32_PORTAL_VIP.findIndex(a =>
    a.latest.toLowerCase() === lat &&
    a.hardcopy.toLowerCase() === hc &&
    a.tax.toLowerCase() === tax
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

function buatIkonRoketCanvas() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  ctx.font = '24px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🚀', 16, 17);
  return c;
}

function sinkronkanFormDenganCheckpoint(rowAsli, idxBaru) {
  indexCheckpointAktif = Math.max(0, Math.min(ATURAN_32_PORTAL_VIP.length - 1, idxBaru));
  const aturan = dapatkanAturanCheckpoint(indexCheckpointAktif);

  const elLatest = document.getElementById('ed-vip-latest');
  const elHardcopy = document.getElementById('ed-vip-hardcopy');
  const elTax = document.getElementById('ed-vip-tax');
  const elBerkas = document.getElementById('ed-vip-berkas');
  const elApproval = document.getElementById('ed-vip-approval');
  const reqVal = (document.getElementById('ed-vip-requestor')?.value || rowAsli.requestor || '').trim();

  if (elLatest) elLatest.value = aturan.latest;
  if (elHardcopy) elHardcopy.value = aturan.hardcopy;
  if (elTax) elTax.value = aturan.tax;
  if (elBerkas) elBerkas.value = aturan.update.toLowerCase() === 'terbayar' ? 'Selesai / Terbayar' : aturan.update;
  if (elApproval) elApproval.value = cariNamaStatusApproval(aturan.update, reqVal);

  if (typeof perbaruiPreviewStatusModalVIP === 'function') {
    perbaruiPreviewStatusModalVIP(rowAsli, aturan.update);
  }
  renderGrafikTimelineKontrak(rowAsli.submission_number, rowAsli, aturan);
}

// Arena Jalur Pipa & Persimpangan Checkpoint ala Flappy Bird (No. 1 -> No. 32)
function renderJalurCheckpointFlappy(row, aturanAktif = null) {
  const container = document.getElementById('roket-lanes-container');
  if (!container) return;

  const isManajemen = userProfile && userProfile.role === 'manajemen';
  const aktif = aturanAktif || dapatkanAturanCheckpoint(indexCheckpointAktif);
  const idxAktif = aktif.no - 1;

  // Tampilkan 6 kolom checkpoint bergulir sepanjang jalur 1..32
  const startIdx = Math.max(0, Math.min(ATURAN_32_PORTAL_VIP.length - 6, idxAktif - 1));
  const kolomPipa = ATURAN_32_PORTAL_VIP.slice(startIdx, startIdx + 6);
  const akhir32 = ATURAN_32_PORTAL_VIP[ATURAN_32_PORTAL_VIP.length - 1];

  // Tinggi celah (gap) bervariasi tiap nomor checkpoint agar terasa seperti jalur/persimpangan Flappy Bird
  const posisiGapPersen = (no) => {
    const pola = [38, 52, 32, 48, 58, 35, 46, 55];
    return pola[(no - 1) % pola.length];
  };

  container.innerHTML = `
    <div class="rounded-2xl border border-sky-500/40 bg-zinc-950 p-3 space-y-3">
      <!-- Bar Atas: Info Checkpoint Aktif + Tombol Mundur / Maju / Pilih No 1..32 -->
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2.5">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="rounded-md bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
              CP #${aktif.no} / 32
            </span>
            <span class="text-xs font-extrabold text-white truncate">${aktif.update}</span>
          </div>
          <div class="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10.5px]">
            <span class="text-sky-300"><strong>Latest:</strong> ${aktif.latest || '-'}</span>
            <span class="text-amber-300"><strong>Hardcopy:</strong> ${aktif.hardcopy || '-'}</span>
            <span class="text-purple-300"><strong>Tax:</strong> ${aktif.tax || '-'}</span>
          </div>
        </div>

        ${isManajemen ? `
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" id="btn-cp-mundur"
              class="rounded-lg border border-amber-500/50 bg-amber-950/60 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-900/70">
              ⬅ Mundur
            </button>
            <button type="button" id="btn-cp-maju"
              class="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500">
              Maju ➡
            </button>
            <select id="sel-cp-langsung" title="Pilih langsung nomor aturan #1-#32"
              class="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] text-white">
              ${ATURAN_32_PORTAL_VIP.map(a => `
                <option value="${a.no - 1}" ${a.no === aktif.no ? 'selected' : ''}>
                  #${a.no} — ${a.update.slice(0, 28)} (${(a.latest || '-').slice(0, 18)})
                </option>
              `).join('')}
            </select>
          </div>
        ` : ''}
      </div>

      <!-- ARENA JALUR FLAPPY BIRD (PIPA ATAS & BAWAH + PERSIMPANGAN SUBMISSION + ROKET 🚀) -->
      <div class="relative h-64 w-full overflow-x-auto rounded-xl border-2 border-sky-400/30 bg-gradient-to-b from-sky-900/80 via-sky-950/90 to-emerald-950/90 select-none">
        <div class="relative h-full min-w-[660px] grid grid-cols-6">
          <!-- Garis Jalur Submission Horizontal di Latar Belakang -->
          <div class="pointer-events-none absolute inset-x-0 top-[22%] border-t border-dashed border-sky-400/25 flex items-center px-2">
            <span class="rounded bg-sky-950/90 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">JALUR LATEST</span>
          </div>
          <div class="pointer-events-none absolute inset-x-0 top-[50%] border-t border-dashed border-amber-400/25 flex items-center px-2">
            <span class="rounded bg-amber-950/90 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">JALUR HARDCOPY</span>
          </div>
          <div class="pointer-events-none absolute inset-x-0 top-[78%] border-t border-dashed border-purple-400/25 flex items-center px-2">
            <span class="rounded bg-purple-950/90 px-1.5 py-0.5 text-[9px] font-bold text-purple-300">JALUR TAX</span>
          </div>

          ${kolomPipa.map((cp) => {
            const isAktif = cp.no === aktif.no;
            const gapTop = posisiGapPersen(cp.no); // posisi celah pipa (%)
            const gapHeight = 24; // tinggi celah persimpangan (%)
            const atasHeight = Math.max(8, gapTop - gapHeight / 2);
            const bawahTop = Math.min(92, gapTop + gapHeight / 2);

            return `
              <div
                ${isManajemen ? `onclick="sinkronkanFormDenganCheckpoint(window._rowVIPAktif, ${cp.no - 1})"` : ''}
                class="group relative h-full border-x border-white/5 flex flex-col items-center justify-between ${isManajemen ? 'cursor-pointer' : ''}"
              >
                <!-- Pipa Atas Ala Flappy Bird -->
                <div
                  style="height: ${atasHeight}%"
                  class="w-11 rounded-b-md border-x-2 border-b-2 ${isAktif ? 'border-emerald-300 bg-gradient-to-r from-emerald-600 via-emerald-400 to-emerald-700 shadow-[0_0_15px_rgba(52,211,153,0.5)]' : 'border-emerald-700/70 bg-gradient-to-r from-emerald-800/80 via-emerald-600/80 to-emerald-900/80 group-hover:border-emerald-400'} transition-all duration-500 flex items-end justify-center pb-1"
                >
                  <span class="rounded bg-black/60 px-1 text-[9px] font-extrabold text-white">#${cp.no}</span>
                </div>

                <!-- Label Persimpangan di Celah Pipa -->
                <div
                  style="top: ${gapTop}%"
                  class="pointer-events-none z-10 -translate-y-1/2 w-[92%] rounded-md px-1.5 py-1 text-center transition-all duration-500 ${
                    isAktif
                      ? 'bg-zinc-950/95 border border-emerald-400 shadow-md'
                      : 'bg-zinc-950/75 border border-zinc-700/70 opacity-80 group-hover:opacity-100'
                  }"
                >
                  <div class="text-[9.5px] font-extrabold leading-tight ${isAktif ? 'text-emerald-300' : 'text-zinc-200'} line-clamp-2">
                    ${cp.update}
                  </div>
                  <div class="mt-0.5 text-[8px] text-sky-300 truncate">${cp.latest || '-'}</div>
                  <div class="text-[8px] text-amber-300 truncate">${cp.hardcopy || '-'}</div>
                  <div class="text-[8px] text-purple-300 truncate">${cp.tax || '-'}</div>
                </div>

                <!-- Pipa Bawah Ala Flappy Bird -->
                <div
                  style="height: ${Math.max(8, 100 - bawahTop)}%"
                  class="w-11 rounded-t-md border-x-2 border-t-2 ${isAktif ? 'border-emerald-300 bg-gradient-to-r from-emerald-600 via-emerald-400 to-emerald-700 shadow-[0_0_15px_rgba(52,211,153,0.5)]' : 'border-emerald-700/70 bg-gradient-to-r from-emerald-800/80 via-emerald-600/80 to-emerald-900/80 group-hover:border-emerald-400'} transition-all duration-500"
                ></div>

                <!-- Roket 🚀 Meluncur Mulus di Checkpoint Aktif -->
                ${isAktif ? `
                  <div
                    style="top: ${gapTop}%"
                    class="pointer-events-none z-20 -translate-y-1/2 text-2xl drop-shadow-[0_0_12px_rgba(251,191,36,0.95)] transition-all duration-500 ease-out animate-bounce"
                  >
                    🚀
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Ujung Jalur (#32) -->
      <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-[10.5px]">
        <div class="text-zinc-300">
          <span class="font-extrabold text-emerald-400">🏁 Ujung Jalur (#32):</span>
          <strong class="text-white">${akhir32.update}</strong> —
          <span class="text-sky-300">Latest: ${akhir32.latest}</span> |
          <span class="text-amber-300">Hardcopy: ${akhir32.hardcopy || '-'}</span> |
          <span class="text-purple-300">Tax: ${akhir32.tax}</span>
        </div>
        ${isManajemen ? `
          <button type="button" onclick="sinkronkanFormDenganCheckpoint(window._rowVIPAktif, 31)"
            class="rounded bg-zinc-800 border border-zinc-700 px-2 py-0.5 text-[10px] font-bold text-emerald-300 hover:bg-zinc-700">
            Ke #32
          </button>
        ` : ''}
      </div>
    </div>
  `;

  document.getElementById('btn-cp-mundur')?.addEventListener('click', () => {
    sinkronkanFormDenganCheckpoint(row, indexCheckpointAktif - 1);
  });
  document.getElementById('btn-cp-maju')?.addEventListener('click', () => {
    sinkronkanFormDenganCheckpoint(row, indexCheckpointAktif + 1);
  });
  document.getElementById('sel-cp-langsung')?.addEventListener('change', (ev) => {
    sinkronkanFormDenganCheckpoint(row, Number(ev.target.value));
  });
}

async function renderGrafikTimelineKontrak(submissionNo, row, overrideAturan = null) {
  window._rowVIPAktif = row;
  const aktif = overrideAturan || dapatkanAturanCheckpoint(indexCheckpointAktif);
  renderJalurCheckpointFlappy(row, aktif);

  const canvas = document.getElementById('chartTimelineKontrak');
  const listLogEl = document.getElementById('timeline-kontrak-riwayat');
  if (!canvas) return;

  const isManajemen = userProfile && userProfile.role === 'manajemen';

  const { data: logs } = await db
    .from('audit_log_mbo')
    .select('*')
    .eq('modul', 'VIP')
    .eq('record_key', submissionNo)
    .order('created_at', { ascending: true });

  const titikWaktu = [];
  const titikNoAturan = [];
  const titikTooltip = [];

  const tglAwal = row.submission_date
    ? new Date(row.submission_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Awal';
  titikWaktu.push(tglAwal);
  titikNoAturan.push(9);
  titikTooltip.push('No. 9 — Pengajuan Tagihan Oleh Vendor (Awal Masuk)');

  (logs || []).forEach(l => {
    const fLow = (l.field_diubah || '').toLowerCase();
    if (!['update_status', 'latest_submission_status', 'hardcopy_submission_status', 'tax_verification_status', 'status_pemberkasan'].includes(fLow)) {
      return;
    }
    const wkt = new Date(l.created_at).toLocaleString('id-ID', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    });
    const idxLog = cariIndexCheckpointTerdekat({ ...row, [l.field_diubah]: l.nilai_baru });
    const atLog = dapatkanAturanCheckpoint(idxLog);
    titikWaktu.push(wkt);
    titikNoAturan.push(atLog.no);
    titikTooltip.push(`#${atLog.no} ${atLog.update} (L: ${atLog.latest} | H: ${atLog.hardcopy || '-'} | T: ${atLog.tax})`);
  });

  const wktKini = overrideAturan
    ? `CP #${aktif.no} 🚀`
    : (row.updated_at
        ? new Date(row.updated_at).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
        : 'Terkini');

  titikWaktu.push(wktKini);
  titikNoAturan.push(aktif.no);
  titikTooltip.push(`🚀 #${aktif.no} ${aktif.update} — Latest: ${aktif.latest} | Hardcopy: ${aktif.hardcopy || '-'} | Tax: ${aktif.tax}`);

  const ikonRoket = buatIkonRoketCanvas();
  const pointStyles = titikNoAturan.map((_, i) => (i === titikNoAturan.length - 1 ? ikonRoket : 'circle'));
  const pointRadii = titikNoAturan.map((_, i) => (i === titikNoAturan.length - 1 ? 15 : 4));

  if (chartTimelineKontrakInstance) chartTimelineKontrakInstance.destroy();
  chartTimelineKontrakInstance = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels: titikWaktu,
      datasets: [{
        label: 'No. Aturan Portal VIP (1-32)',
        data: titikNoAturan,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.16)',
        borderWidth: 2.5,
        pointStyle: pointStyles,
        pointRadius: pointRadii,
        pointHoverRadius: titikNoAturan.map((_, i) => (i === titikNoAturan.length - 1 ? 18 : 6)),
        pointBackgroundColor: '#38bdf8',
        pointBorderColor: '#ffffff',
        fill: true,
        tension: 0.25
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      onClick: (evt, elements) => {
        if (!isManajemen) return;
        if (elements.length > 0 && elements[0].index === titikNoAturan.length - 1) {
          sinkronkanFormDenganCheckpoint(row, indexCheckpointAktif + 1);
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => titikTooltip[ctx.dataIndex] || `#${ctx.parsed.y}`
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(39, 39, 42, 0.6)' },
          ticks: { color: '#a1a1aa', font: { size: 9.5 } }
        },
        y: {
          min: 1,
          max: 32,
          grid: { color: 'rgba(39, 39, 42, 0.7)' },
          ticks: {
            stepSize: 4,
            color: '#d4d4d8',
            font: { size: 9.5 },
            callback: (val) => {
              const item = ATURAN_32_PORTAL_VIP.find(a => a.no === Number(val));
              return item ? `#${item.no} ${item.update.slice(0, 26)}` : `#${val}`;
            }
          }
        }
      }
    }
  });

  if (listLogEl) {
    if (!logs || logs.length === 0) {
      listLogEl.innerHTML = `<div class="text-[11px] text-zinc-500 italic">Belum ada riwayat perpindahan status tercatat. ${isManajemen ? 'Gunakan tombol Maju/Mundur atau klik jalur pipa #1..#32.' : ''}</div>`;
    } else {
      listLogEl.innerHTML = logs.slice().reverse().map(l => `
        <div class="flex items-start justify-between gap-2 border-b border-zinc-800/80 py-1.5 text-[11px]">
          <div>
            <span class="font-semibold text-amber-300">${l.field_diubah}:</span>
            <span class="text-zinc-300">${l.nilai_baru || '-'}</span>
            <span class="text-[10px] text-zinc-500">oleh ${l.diubah_oleh} (${l.role_pengubah})</span>
          </div>
          <span class="font-mono text-[10px] text-zinc-400 shrink-0">${new Date(l.created_at).toLocaleString('id-ID')}</span>
        </div>
      `).join('');
    }
  }
}

function bukaPemilihRoketBPM() {
  if (!window._rowVIPAktif) return;
  sinkronkanFormDenganCheckpoint(window._rowVIPAktif, indexCheckpointAktif + 1);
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
    `🚀 <b>UPDATE PROGRES VIP — UP3 MUARA BUNGO</b>\n` +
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
