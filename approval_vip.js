// ============================================================================
// MODUL APPROVAL VIP, CEKLIS VENDOR, TIMELINE BPM ROKET & TELEGRAM
// ============================================================================

window.dataMasterApproval = [];
let chartTimelineKontrakInstance = null;

// Urutan resmi tahapan unik Update Status dari Tabel 32 Aturan BPM VIP
const URUTAN_UPDATE_STATUS_BPM = [
  "Dokumen Tagihan Dibatalkan",
  "Tagihan Ditolak keuangan Unit",
  "Tagihan Ditolak keuangan Pusat",
  "Pengajuan Tagihan Oleh Vendor",
  "Persetujuan User Sedang di Draft (User TL - Berkas tagihan baru)",
  "Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)",
  "Persetujuan User Perlu Di periksa kembali",
  "Persetujuan User Sudah Didraf (Menunggu Approve Asman Terkait)",
  "Verifikasi TAX Admin (KU)",
  "Menunggu Persetujuan MUP3",
  "Hardcopy Belum diterima di KU",
  "Menunggu Persetujuan Harcopy (User TL Keu)",
  "Persetujuan Asman KU",
  "Menunggu Verifikasi PLN Pusat",
  "Menunggu Approval UID",
  "Menunggu Pembayaran",
  "Terbayar"
];

// Bobot progres mulus (0% - 100%) per tahap agar roket tidak terasa kaku
const PROGRES_PERSEN_BPM = {
  "dokumen tagihan dibatalkan": 0,
  "tagihan ditolak keuangan unit": 12,
  "tagihan ditolak keuangan pusat": 18,
  "pengajuan tagihan oleh vendor": 22,
  "persetujuan user sedang di draft (user tl - berkas tagihan baru)": 30,
  "persetujuan user sedang di draft (user tl - pembaharuan berkas yang di tolak)": 28,
  "persetujuan user perlu di periksa kembali": 34,
  "persetujuan user sudah didraf (menunggu approve asman terkait)": 44,
  "verifikasi tax admin (ku)": 54,
  "menunggu persetujuan mup3": 63,
  "hardcopy belum diterima di ku": 68,
  "menunggu persetujuan harcopy (user tl keu)": 74,
  "persetujuan asman ku": 80,
  "menunggu verifikasi pln pusat": 87,
  "menunggu approval uid": 92,
  "menunggu pembayaran": 96,
  "terbayar": 100
};

// Pemetaan otomatis 1 Update Status -> pasangan Latest, Hardcopy, dan Tax sesuai tabel
function dapatkanPasanganKolomBPM(targetUpdateStatus) {
  const targetLow = (targetUpdateStatus || '').trim().toLowerCase();
  const barisCocok = (typeof MATRIX_BPM_VIP !== 'undefined' ? MATRIX_BPM_VIP : []).find(
    m => m.update.trim().toLowerCase() === targetLow
  );
  if (barisCocok) {
    return {
      updateStatus: barisCocok.update,
      latest: barisCocok.latest,
      hardcopy: barisCocok.hardcopy,
      tax: barisCocok.tax
    };
  }
  return { updateStatus: targetUpdateStatus, latest: targetUpdateStatus, hardcopy: '', tax: '' };
}

function indeksTahapBPM(updateStatusText) {
  const low = (updateStatusText || '').trim().toLowerCase();
  const idx = URUTAN_UPDATE_STATUS_BPM.findIndex(u => u.toLowerCase() === low);
  if (idx !== -1) return idx;
  if (low.includes('terbayar') || low.includes('lunas')) return URUTAN_UPDATE_STATUS_BPM.indexOf('Terbayar');
  if (low.includes('menunggu pembayaran')) return URUTAN_UPDATE_STATUS_BPM.indexOf('Menunggu Pembayaran');
  if (low.includes('pusat')) return URUTAN_UPDATE_STATUS_BPM.indexOf('Menunggu Verifikasi PLN Pusat');
  if (low.includes('tax')) return URUTAN_UPDATE_STATUS_BPM.indexOf('Verifikasi TAX Admin (KU)');
  if (low.includes('hardcopy belum diterima')) return URUTAN_UPDATE_STATUS_BPM.indexOf('Hardcopy Belum diterima di KU');
  if (low.includes('ditolak keuangan pusat')) return URUTAN_UPDATE_STATUS_BPM.indexOf('Tagihan Ditolak keuangan Pusat');
  if (low.includes('ditolak keuangan unit')) return URUTAN_UPDATE_STATUS_BPM.indexOf('Tagihan Ditolak keuangan Unit');
  return 3; // Default: Pengajuan Tagihan Oleh Vendor
}

function hitungPersenRoketBPM(updateStatusText) {
  const low = (updateStatusText || '').trim().toLowerCase();
  if (PROGRES_PERSEN_BPM[low] !== undefined) return PROGRES_PERSEN_BPM[low];
  const idx = indeksTahapBPM(updateStatusText);
  const maxIdx = Math.max(1, URUTAN_UPDATE_STATUS_BPM.length - 1);
  return Math.max(5, Math.min(100, Math.round((idx / maxIdx) * 100)));
}

// Menghitung status & persentase jalur Latest, Hardcopy, dan Tax dari data baris
function analisisJalurSubmission(rowData) {
  const bpm = tentukanStatusBPM(rowData);
  const pasangan = dapatkanPasanganKolomBPM(bpm.updateStatus);

  const latestVal = (rowData.latest_submission_status || pasangan.latest || '-').trim();
  const hardcopyVal = (rowData.hardcopy_submission_status || pasangan.hardcopy || 'Belum Ada / Belum Diterima').trim();
  const taxVal = (rowData.tax_verification_status || pasangan.tax || 'Belum Diverifikasi').trim();

  const latestLow = latestVal.toLowerCase();
  const hardcopyLow = hardcopyVal.toLowerCase();
  const taxLow = taxVal.toLowerCase();

  // Progres jalur Latest (0 - 100%)
  let latestPct = 20;
  let latestJalurAktif = false;
  if (latestLow.includes('lunas') || latestLow.includes('terbayar')) {
    latestPct = 100;
  } else if (latestLow.includes('pembayaran') || latestLow.includes('keuangan pusat') || latestLow.includes('uid')) {
    latestPct = 85;
  } else if (latestLow.includes('disetujui') || latestLow.includes('diverifikasi')) {
    latestPct = 65;
  } else if (latestLow.includes('didraf') || latestLow.includes('diperiksa') || latestLow.includes('diperbaharui') || latestLow.includes('ditolak')) {
    latestPct = 42;
    latestJalurAktif = true;
  } else if (latestLow.includes('disubmit')) {
    latestPct = 28;
  }

  // Progres jalur Hardcopy (0 - 100%)
  let hardcopyPct = 10;
  let hardcopyJalurAktif = false;
  if (hardcopyLow.includes('sudah diverifikasi')) {
    hardcopyPct = 100;
  } else if (hardcopyLow.includes('sudah diterima')) {
    hardcopyPct = 72;
  } else if (hardcopyLow.includes('belum diterima') || hardcopyLow.includes('ditolak')) {
    hardcopyPct = 35;
    hardcopyJalurAktif = true;
  }

  // Progres jalur Tax (0 - 100%)
  let taxPct = 10;
  let taxJalurAktif = false;
  if (taxLow.includes('sudah diverifikasi')) {
    taxPct = 100;
  } else if (taxLow.includes('sedang diverifikasi')) {
    taxPct = 65;
    taxJalurAktif = true;
  } else if (taxLow.includes('ditolak')) {
    taxPct = 30;
    taxJalurAktif = true;
  } else if (taxLow.includes('belum diverifikasi')) {
    taxPct = 25;
    taxJalurAktif = true;
  }

  const roketPct = hitungPersenRoketBPM(bpm.updateStatus);

  // Menentukan jalur mana yang paling disorot saat ini
  let jalurSorotan = 'LATEST';
  let labelJalurSorotan = 'Latest Submission';
  if (bpm.updateStatus.toLowerCase().includes('hardcopy')) {
    jalurSorotan = 'HARDCOPY';
    labelJalurSorotan = 'Hardcopy Submission';
  } else if (bpm.updateStatus.toLowerCase().includes('tax') || bpm.updateStatus.toLowerCase().includes('pajak')) {
    jalurSorotan = 'TAX';
    labelJalurSorotan = 'Tax Verification';
  } else if (hardcopyJalurAktif && !latestJalurAktif && roketPct >= 60) {
    jalurSorotan = 'HARDCOPY';
    labelJalurSorotan = 'Hardcopy Submission';
  } else if (taxJalurAktif && roketPct >= 40 && roketPct < 65) {
    jalurSorotan = 'TAX';
    labelJalurSorotan = 'Tax Verification';
  }

  return {
    bpm,
    latestVal,
    hardcopyVal,
    taxVal,
    latestPct,
    hardcopyPct,
    taxPct,
    roketPct,
    jalurSorotan,
    labelJalurSorotan
  };
}

// 1. Cek apakah status VIP berada di 4 tahap yang memerlukan aksi Vendor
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

// 2. Cari Nama Pegawai (Status Approval) berdasarkan kombinasi Update Status + Requestor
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

// Membuat elemen canvas ikon Roket 🚀 untuk titik ujung grafik timeline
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

// Render Jalur Animasi Horizontal (Latest, Hardcopy, Tax) & Posisi Roket 🚀
function renderJalurAnimasiSubmission(row, overrideUpdateStatus = null) {
  const container = document.getElementById('roket-lanes-container');
  if (!container) return;

  const isManajemen = userProfile && userProfile.role === 'manajemen';
  const baseRow = overrideUpdateStatus
    ? {
        ...row,
        ...(() => {
          const p = dapatkanPasanganKolomBPM(overrideUpdateStatus);
          return {
            latest_submission_status: p.latest,
            hardcopy_submission_status: p.hardcopy,
            tax_verification_status: p.tax
          };
        })()
      }
    : row;

  const info = analisisJalurSubmission(baseRow);
  const statusAktif = overrideUpdateStatus || info.bpm.updateStatus;

  const renderLane = ({ kode, judul, nilaiTeks, pct, isSorotan, warnaBar, warnaBadge }) => {
    const clampedPct = Math.max(6, Math.min(100, pct));
    const roketDiLaneIni = info.jalurSorotan === kode;

    return `
      <div class="rounded-xl border ${isSorotan ? 'border-emerald-400/60 bg-zinc-900/95 shadow-md shadow-emerald-950/30' : 'border-zinc-800/90 bg-zinc-950/80'} p-3 transition-all duration-500">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="rounded px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${warnaBadge}">${judul}</span>
            ${isSorotan ? `<span class="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[9px] font-bold text-emerald-300 animate-pulse">🚀 Posisi Roket</span>` : ''}
          </div>
          <span class="text-[11px] font-bold text-zinc-200 truncate max-w-full sm:max-w-md" title="${nilaiTeks}">${nilaiTeks}</span>
        </div>

        <div class="relative h-6 w-full flex items-center">
          <!-- Jalur Lintasan Dasar -->
          <div class="h-2.5 w-full rounded-full bg-zinc-800 overflow-hidden border border-zinc-700/60">
            <div class="h-full ${warnaBar} transition-all duration-700 ease-out rounded-full" style="width: ${clampedPct}%"></div>
          </div>

          <!-- Penanda Titik & Roket Mengarah ke Samping -->
          <div
            ${isManajemen && roketDiLaneIni ? `onclick="bukaPemilihRoketBPM()" title="Klik 🚀 untuk mengubah tahap status"` : ''}
            class="absolute -translate-x-1/2 transition-all duration-700 ease-out flex items-center justify-center ${isManajemen && roketDiLaneIni ? 'cursor-pointer hover:scale-125' : ''}"
            style="left: ${clampedPct}%"
          >
            ${roketDiLaneIni
              ? `<span class="text-xl drop-shadow-[0_0_8px_rgba(16,185,129,0.85)] select-none">🚀</span>`
              : `<span class="h-3 w-3 rounded-full bg-white border-2 border-emerald-400 shadow"></span>`
            }
          </div>
        </div>

        <div class="mt-1 flex items-center justify-between text-[10px] text-zinc-400">
          <span>Tahap: <strong class="text-zinc-200">${statusAktif}</strong></span>
          <span class="font-mono font-bold text-emerald-400">${clampedPct}%</span>
        </div>
      </div>
    `;
  };

  container.innerHTML = `
    <div class="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-zinc-900/90 border border-zinc-800 px-3 py-2 text-[11px]">
      <div>
        <span class="text-zinc-400">Lintasan Aktif Roket:</span>
        <strong class="ml-1 text-emerald-400">${info.labelJalurSorotan}</strong>
        <span class="text-zinc-500">•</span>
        <span class="text-zinc-300">${statusAktif}</span>
      </div>
      <div class="flex items-center gap-2">
        <span class="font-mono text-xs font-extrabold text-amber-300">Progres ${info.roketPct}%</span>
        ${isManajemen
          ? `<button type="button" onclick="bukaPemilihRoketBPM()" class="rounded bg-emerald-600/30 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-bold text-emerald-300 hover:bg-emerald-600/50">Ubah Jalur 🚀</button>`
          : ''}
      </div>
    </div>

    <div class="space-y-2.5">
      ${renderLane({
        kode: 'LATEST',
        judul: '1. Latest Submission',
        nilaiTeks: info.latestVal,
        pct: info.latestPct,
        isSorotan: info.jalurSorotan === 'LATEST',
        warnaBar: 'bg-gradient-to-r from-sky-500 to-emerald-400',
        warnaBadge: 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
      })}

      ${renderLane({
        kode: 'HARDCOPY',
        judul: '2. Hardcopy Submission',
        nilaiTeks: info.hardcopyVal,
        pct: info.hardcopyPct,
        isSorotan: info.jalurSorotan === 'HARDCOPY',
        warnaBar: 'bg-gradient-to-r from-amber-500 to-emerald-400',
        warnaBadge: 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
      })}

      ${renderLane({
        kode: 'TAX',
        judul: '3. Tax Verification',
        nilaiTeks: info.taxVal,
        pct: info.taxPct,
        isSorotan: info.jalurSorotan === 'TAX',
        warnaBar: 'bg-gradient-to-r from-purple-500 to-emerald-400',
        warnaBadge: 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
      })}
    </div>
  `;
}

// 3. Render Grafik Garis Waktu Horizontal (Mengacu ke Kolom Update Status BPM + Jalur Submission + Roket 🚀)
async function renderGrafikTimelineKontrak(submissionNo, row, overrideUpdateStatus = null) {
  renderJalurAnimasiSubmission(row, overrideUpdateStatus);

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
  const titikIndexY = [];
  const titikTooltip = [];

  // Titik awal pengajuan
  const tglAwal = row.submission_date
    ? new Date(row.submission_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Awal';
  titikWaktu.push(tglAwal);
  titikIndexY.push(indeksTahapBPM('Pengajuan Tagihan Oleh Vendor'));
  titikTooltip.push('Pengajuan Tagihan Oleh Vendor (Awal Masuk)');

  // Titik riwayat perubahan dari audit log
  (logs || []).forEach(l => {
    const fLow = (l.field_diubah || '').toLowerCase();
    if (!['update_status', 'latest_submission_status', 'hardcopy_submission_status', 'tax_verification_status', 'status_pemberkasan'].includes(fLow)) {
      return;
    }
    const wkt = new Date(l.created_at).toLocaleString('id-ID', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    });
    const statusTerkait = fLow === 'update_status' ? l.nilai_baru : tentukanStatusBPM({
      ...row,
      [l.field_diubah]: l.nilai_baru
    }).updateStatus;

    const infoTitik = analisisJalurSubmission({ ...row, [l.field_diubah]: l.nilai_baru });
    titikWaktu.push(wkt);
    titikIndexY.push(indeksTahapBPM(statusTerkait));
    titikTooltip.push(
      `${statusTerkait} | Latest: ${infoTitik.latestVal} | Hardcopy: ${infoTitik.hardcopyVal} | Tax: ${infoTitik.taxVal} (oleh ${l.diubah_oleh})`
    );
  });

  // Titik ujung terkini (Ikon Roket 🚀)
  const bpmSaatIni = tentukanStatusBPM(row);
  const statusAkhir = overrideUpdateStatus || bpmSaatIni.updateStatus;
  const infoAkhir = analisisJalurSubmission(
    overrideUpdateStatus
      ? { ...row, ...dapatkanPasanganKolomBPM(overrideUpdateStatus) }
      : row
  );
  const wktKini = overrideUpdateStatus
    ? 'Preview Baru 🚀'
    : (row.updated_at
        ? new Date(row.updated_at).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
        : 'Terkini');

  titikWaktu.push(wktKini);
  titikIndexY.push(indeksTahapBPM(statusAkhir));
  titikTooltip.push(
    `🚀 ${statusAkhir} — [Latest: ${infoAkhir.latestVal} | Hardcopy: ${infoAkhir.hardcopyVal} | Tax: ${infoAkhir.taxVal}]` +
    (isManajemen ? ' (Klik roket untuk ubah tahap)' : '')
  );

  const ikonRoket = buatIkonRoketCanvas();
  const pointStyles = titikIndexY.map((_, i) => (i === titikIndexY.length - 1 ? ikonRoket : 'circle'));
  const pointRadii = titikIndexY.map((_, i) => (i === titikIndexY.length - 1 ? 15 : 4));

  if (chartTimelineKontrakInstance) chartTimelineKontrakInstance.destroy();
  chartTimelineKontrakInstance = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels: titikWaktu,
      datasets: [{
        label: 'Update Status BPM',
        data: titikIndexY,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.16)',
        borderWidth: 2.5,
        pointStyle: pointStyles,
        pointRadius: pointRadii,
        pointHoverRadius: titikIndexY.map((_, i) => (i === titikIndexY.length - 1 ? 18 : 6)),
        pointBackgroundColor: '#38bdf8',
        pointBorderColor: '#ffffff',
        fill: true,
        tension: 0.35
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      onClick: (evt, elements) => {
        if (!isManajemen) return;
        if (elements.length > 0 && elements[0].index === titikIndexY.length - 1) {
          bukaPemilihRoketBPM();
        }
      },
      onHover: (evt, elements) => {
        if (!isManajemen) return;
        const isRocket = elements.length > 0 && elements[0].index === titikIndexY.length - 1;
        evt.native.target.style.cursor = isRocket ? 'pointer' : 'default';
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => titikTooltip[ctx.dataIndex] || URUTAN_UPDATE_STATUS_BPM[ctx.parsed.y]
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(39, 39, 42, 0.6)' },
          ticks: { color: '#a1a1aa', font: { size: 9.5 } }
        },
        y: {
          min: 0,
          max: URUTAN_UPDATE_STATUS_BPM.length - 1,
          grid: { color: 'rgba(39, 39, 42, 0.7)' },
          ticks: {
            stepSize: 1,
            autoSkip: false,
            color: '#d4d4d8',
            font: { size: 9.5 },
            callback: (val) => {
              const label = URUTAN_UPDATE_STATUS_BPM[val] || '';
              return label.length > 48 ? label.slice(0, 46) + '...' : label;
            }
          }
        }
      }
    }
  });

  if (listLogEl) {
    if (!logs || logs.length === 0) {
      listLogEl.innerHTML = `<div class="text-[11px] text-zinc-500 italic">Belum ada riwayat perpindahan status tercatat. ${isManajemen ? 'Klik ikon 🚀 di jalur/grafik untuk memperbarui tahap.' : ''}</div>`;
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

// Membuka/menutup panel cepat saat Ikon Roket 🚀 diklik
function bukaPemilihRoketBPM() {
  const panel = document.getElementById('roket-quick-updater-panel');
  if (!panel) return;
  panel.classList.toggle('hidden');
  const sel = document.getElementById('roket-target-update-status');
  if (sel && !panel.classList.contains('hidden')) sel.focus();
}

// Menerapkan Update Status dari pilihan Roket 🚀 -> otomatis isi Latest, Hardcopy, Tax & field bawah!
function terapkanPilihanRoketBPM(rowAsli) {
  const sel = document.getElementById('roket-target-update-status');
  if (!sel || !sel.value) return;

  const pasangan = dapatkanPasanganKolomBPM(sel.value);
  const elLatest = document.getElementById('ed-vip-latest');
  const elHardcopy = document.getElementById('ed-vip-hardcopy');
  const elTax = document.getElementById('ed-vip-tax');
  const elBerkas = document.getElementById('ed-vip-berkas');
  const elApproval = document.getElementById('ed-vip-approval');
  const reqVal = (document.getElementById('ed-vip-requestor')?.value || rowAsli.requestor || '').trim();

  if (elLatest) elLatest.value = pasangan.latest;
  if (elHardcopy) elHardcopy.value = pasangan.hardcopy;
  if (elTax) elTax.value = pasangan.tax;

  if (elBerkas) {
    elBerkas.value = pasangan.updateStatus.toLowerCase() === 'terbayar'
      ? 'Selesai / Terbayar'
      : pasangan.updateStatus;
  }

  if (elApproval) {
    elApproval.value = cariNamaStatusApproval(pasangan.updateStatus, reqVal);
  }

  // Perbarui banner status & gambar ulang jalur + grafik dengan posisi Roket 🚀 baru
  if (typeof perbaruiPreviewStatusModalVIP === 'function') {
    perbaruiPreviewStatusModalVIP(rowAsli, pasangan.updateStatus);
  }
  renderGrafikTimelineKontrak(rowAsli.submission_number, rowAsli, pasangan.updateStatus);

  const panel = document.getElementById('roket-quick-updater-panel');
  if (panel) panel.classList.add('hidden');
}

// 4. Logika Notifikasi Real-time saat Vendor Ceklis Progres atau Manajemen Update Status VIP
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

// 5. Kirim Notifikasi Kolektif ke Telegram (Tanpa Rupiah & Format Rapi)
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

// 6. Render & Kelola Halaman Master User & Status Approval (Khusus Manajemen)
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

  const statusUnik = [...new Set(MATRIX_BPM_VIP.map(m => m.update))];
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
