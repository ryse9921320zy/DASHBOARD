// ============================================================================
// MODUL APPROVAL VIP, 32 ATURAN PORTAL VIP, REL KERETA U-TURN TOP-DOWN (1-32)
// ============================================================================

window.dataMasterApproval = [];
let indexCheckpointAktif = 0; // 0..31 (mengacu ke No. 1 s.d. No. 32 pada tabel BPM VIP)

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
  { no: 31, update: "Verifikasi TAX Admin (KU)", latest: "Persetujuan User Sudah Diverifikasi", hardcopy: "-", tax: "Informasi Pajak Belum Diverifikasi" },
  { no: 32, update: "Verifikasi TAX Admin (KU)", latest: "Persetujuan User Sudah Diverifikasi", hardcopy: "-", tax: "Informasi Pajak Sedang Diverifikasi" }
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

function sinkronkanFormDenganCheckpoint(rowAsli, idxCPBaru) {
  indexCheckpointAktif = Math.max(0, Math.min(ATURAN_32_PORTAL_VIP.length - 1, idxCPBaru));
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

// Hitung koordinat 32 titik tikungan petak U-turn (4 baris x 8 kolom serpentine dalam 1 layar)
function hitungKoordinat32PetakU() {
  const titik = [];
  const cols = 8;
  const xStart = 72;
  const xStep = 122; // 72 .. 926 dalam viewBox 1000
  const yRows = [52, 132, 212, 292]; // 4 jalur U-turn dalam viewBox 344

  for (let i = 0; i < 32; i++) {
    const row = Math.floor(i / cols);
    const colInRow = i % cols;
    const col = row % 2 === 0 ? colInRow : (cols - 1 - colInRow);
    const arah = row % 2 === 0 ? 1 : -1;
    titik.push({
      idx: i,
      no: i + 1,
      x: xStart + col * xStep,
      y: yRows[row],
      row,
      arah
    });
  }
  return titik;
}

// Bangun SVG path petak huruf U siku-melengkung rapi dari 1 sampai 32
function bangunPathRelPetakU(titikList) {
  if (!titikList.length) return '';
  let d = `M ${titikList[0].x} ${titikList[0].y}`;
  for (let i = 1; i < titikList.length; i++) {
    const prev = titikList[i - 1];
    const curr = titikList[i];
    if (prev.row === curr.row) {
      d += ` L ${curr.x} ${curr.y}`;
    } else {
      const offsetU = prev.arah === 1 ? 38 : -38;
      const midY = (prev.y + curr.y) / 2;
      d += ` L ${prev.x + offsetU} ${prev.y} Q ${prev.x + offsetU + (prev.arah * 14)} ${midY}, ${curr.x + offsetU} ${curr.y} L ${curr.x} ${curr.y}`;
    }
  }
  return d;
}

// Render Animasi Kereta Api Top-Down Panjang di atas Rel Tikungan Petak Huruf U (1 s.d. 32) + Persentase Bar
async function renderGrafikTimelineKontrak(submissionNo, row, overrideAturan = null) {
  window._rowVIPAktif = row;
  const container = document.getElementById('roket-lanes-container');
  const listLogEl = document.getElementById('timeline-kontrak-riwayat');
  if (!container) return;

  const isManajemen = userProfile && userProfile.role === 'manajemen';
  const aktif = overrideAturan || dapatkanAturanCheckpoint(indexCheckpointAktif);
  const idxAktif = aktif.no - 1;
  const persen = Math.round((aktif.no / 32) * 100);

  const titik32 = hitungKoordinat32PetakU();
  const pathFullD = bangunPathRelPetakU(titik32);
  const pathDilaluiD = bangunPathRelPetakU(titik32.slice(0, idxAktif + 1));
  const titikKereta = titik32[idxAktif];
  const rotasiKereta = titikKereta.arah === 1 ? 0 : 180;
  // Tempatkan rangkaian kereta di jalur sejajar sedikit di atas titik aktif agar angka checkpoint tetap terlihat jelas
  const offsetYKereta = titikKereta.row === 0 ? 22 : -22;

  container.innerHTML = `
    <div class="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 space-y-2.5">
      <!-- Bar Atas: Status Checkpoint Angka Biasa + Tombol Mundur / Maju -->
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
        <div class="flex flex-wrap items-center gap-2 text-[11px]">
          <span class="rounded bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
            STEP ${aktif.no} / 32 (${persen}%)
          </span>
          <strong class="text-white">${aktif.update}</strong>
          <span class="text-[10px] text-zinc-400">
            [L: <span class="text-sky-300">${aktif.latest || '-'}</span> • H: <span class="text-amber-300">${aktif.hardcopy || '-'}</span> • T: <span class="text-purple-300">${aktif.tax || '-'}</span>]
          </span>
        </div>

        ${isManajemen ? `
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" id="btn-cp-mundur"
              class="rounded border border-amber-500/50 bg-amber-950/60 px-2.5 py-1 text-[10px] font-bold text-amber-300 hover:bg-amber-900/70">
              ⬅ Mundur
            </button>
            <button type="button" id="btn-cp-maju"
              class="rounded bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-500">
              Maju ➡
            </button>
            <select id="sel-cp-langsung"
              class="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] text-zinc-200 max-w-[240px]">
              ${ATURAN_32_PORTAL_VIP.map(a => `
                <option value="${a.no - 1}" ${a.no === aktif.no ? 'selected' : ''}>
                  ${a.no}. ${a.update}
                </option>
              `).join('')}
            </select>
          </div>
        ` : ''}
      </div>

      <!-- PERSENTASE BAR PERJALANAN KERETA (1 -> 32) -->
      <div class="space-y-1">
        <div class="flex items-center justify-between text-[10px]">
          <span class="font-semibold text-zinc-400">Jarak Tempuh Kereta: <strong class="text-emerald-300">Step ${aktif.no}</strong> dari <strong class="text-white">32</strong></span>
          <span class="font-mono font-extrabold text-emerald-400">${persen}%</span>
        </div>
        <div class="h-2.5 w-full overflow-hidden rounded-full bg-zinc-900 border border-zinc-800 p-0.5">
          <div class="h-full rounded-full bg-gradient-to-r from-sky-500 via-emerald-400 to-amber-300 transition-all duration-500"
            style="width: ${persen}%"></div>
        </div>
      </div>

      <!-- PETA TOP-DOWN 1 LAYAR PENUH: REL PETAK HURUF U (1 SAMPAI 32) + RANGKAIAN KERETA API PANJANG -->
      <div class="relative w-full rounded-xl border border-zinc-800 bg-[#090d12] p-1.5">
        <svg viewBox="0 0 1000 344" class="w-full h-auto max-h-[300px] select-none">
          <defs>
            <pattern id="gridTopDown" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" stroke-width="1"/>
            </pattern>
            <filter id="glowKereta" x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="4.5" result="blur"/>
              <feMerge>
                <feMergeNode in="blur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          <!-- Latar Peta Top-Down -->
          <rect x="0" y="0" width="1000" height="344" rx="10" fill="url(#gridTopDown)" />

          <!-- Bantalan Rel Kayu & Rel Baja -->
          <path d="${pathFullD}" fill="none" stroke="#27272a" stroke-width="22" stroke-linejoin="round" stroke-linecap="round" />
          <path d="${pathFullD}" fill="none" stroke="#52525b" stroke-width="16" stroke-dasharray="3 7" stroke-linejoin="round" />
          <path d="${pathFullD}" fill="none" stroke="#3f3f46" stroke-width="8" stroke-linejoin="round" stroke-linecap="round" />
          <path d="${pathFullD}" fill="none" stroke="#090d12" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" />

          <!-- Jalur Rel yang Sudah Dilalui Kereta -->
          <path d="${pathDilaluiD}" fill="none" stroke="#10b981" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" opacity="0.85" />

          <!-- 32 Titik Tikungan / Checkpoint Angka Biasa 1 s.d. 32 -->
          ${titik32.map((pt) => {
            const isAktif = pt.idx === idxAktif;
            const sudahLewat = pt.idx < idxAktif;
            const aturanPt = ATURAN_32_PORTAL_VIP[pt.idx];

            return `
              <g ${isManajemen ? `onclick="sinkronkanFormDenganCheckpoint(window._rowVIPAktif, ${pt.idx})" style="cursor:pointer;"` : ''}>
                <title>Step ${pt.no} — ${aturanPt.update} (L: ${aturanPt.latest} | H: ${aturanPt.hardcopy} | T: ${aturanPt.tax})</title>
                <circle cx="${pt.x}" cy="${pt.y}" r="${isAktif ? 16 : 13}"
                  fill="${isAktif ? '#064e3b' : sudahLewat ? '#052e16' : '#18181b'}"
                  stroke="${isAktif ? '#34d399' : sudahLewat ? '#10b981' : '#52525b'}"
                  stroke-width="${isAktif ? 2.5 : 1.5}" />
                <text x="${pt.x}" y="${pt.y + 3.5}" text-anchor="middle"
                  font-size="9.5"
                  font-weight="800"
                  font-family="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fill="${isAktif ? '#6ee7b7' : sudahLewat ? '#34d399' : '#e4e4e7'}">
                  ${pt.no}
                </text>
              </g>
            `;
          }).join('')}

          <!-- RANGKAIAN KERETA API PANJANG DILIHAT DARI ATAS (LOKOMOTIF + 3 GERBONG) -->
          <g transform="translate(${titikKereta.x}, ${titikKereta.y + offsetYKereta}) rotate(${rotasiKereta})" filter="url(#glowKereta)">
            <!-- Gerbong 3 (Ekor) -->
            <rect x="-76" y="-6.5" width="18" height="13" rx="2.5" fill="#0369a1" stroke="#bae6fd" stroke-width="1.2" />
            <line x1="-70" y1="0" x2="-64" y2="0" stroke="#7dd3fc" stroke-width="1.5" />
            <line x1="-58" y1="0" x2="-54" y2="0" stroke="#fbbf24" stroke-width="2.2" />

            <!-- Gerbong 2 -->
            <rect x="-54" y="-6.5" width="18" height="13" rx="2.5" fill="#0284c7" stroke="#bae6fd" stroke-width="1.2" />
            <line x1="-48" y1="0" x2="-42" y2="0" stroke="#7dd3fc" stroke-width="1.5" />
            <line x1="-36" y1="0" x2="-32" y2="0" stroke="#fbbf24" stroke-width="2.2" />

            <!-- Gerbong 1 -->
            <rect x="-32" y="-6.5" width="18" height="13" rx="2.5" fill="#0ea5e9" stroke="#e0f2fe" stroke-width="1.2" />
            <line x1="-26" y1="0" x2="-20" y2="0" stroke="#e0f2fe" stroke-width="1.5" />
            <line x1="-14" y1="0" x2="-10" y2="0" stroke="#fbbf24" stroke-width="2.2" />

            <!-- Lokomotif Utama Top-Down -->
            <rect x="-10" y="-8" width="28" height="16" rx="4" fill="#10b981" stroke="#ecfdf5" stroke-width="1.6" />
            <rect x="-4" y="-5" width="13" height="10" rx="2" fill="#064e3b" />
            <line x1="-2" y1="0" x2="7" y2="0" stroke="#6ee7b7" stroke-width="1.5" />

            <!-- Sorotan Lampu Depan Kereta -->
            <polygon points="18,-4.5 32,-10 32,10 18,4.5" fill="#fde047" opacity="0.5" />
            <circle cx="18" cy="-4" r="1.5" fill="#fef08a" />
            <circle cx="18" cy="4" r="1.5" fill="#fef08a" />
          </g>
        </svg>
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

  if (listLogEl) {
    const { data: logs } = await db
      .from('audit_log_mbo')
      .select('*')
      .eq('modul', 'VIP')
      .eq('record_key', submissionNo)
      .order('created_at', { ascending: false });

    if (!logs || logs.length === 0) {
      listLogEl.innerHTML = `<div class="text-[10px] text-zinc-500 italic">Belum ada riwayat perubahan tercatat. ${isManajemen ? 'Klik angka 1–32 pada tikungan rel atau gunakan tombol Maju/Mundur.' : ''}</div>`;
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
    `🚆 <b>UPDATE PROGRES VIP — UP3 MUARA BUNGO</b>\n` +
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
