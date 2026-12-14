// ============================================================================
// CORE ENGINE: AUTH, ROLE ISOLATION, LOGSHEET AUDIT, TELEGRAM BOT & EXCEL
// ============================================================================

const SUPABASE_URL = 'https://zhorrsjhbdfegjqglicr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpob3Jyc2poYmRmZWdqcWdsaWNyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3ODk5MjAsImV4cCI6MjExMjM2NTkyMH0.R6KHEWBfRwMyC03UuqViUtbB0WfWdMTDt5rRfNiJ-Yg'; //

// Konfigurasi Notifikasi Grup Telegram (Isi Token & Chat ID grup Anda)
const TELEGRAM_BOT_TOKEN = '9252825392:AAFSibPKQk7A6QzO8fYPgyWTprfYgvy0qJw';
const TELEGRAM_CHAT_ID = '-1005830916892';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let userProfile = null;
window.dataVIP = [];
window.dataAI = [];
let dataAuditLog = [];
let dataUploadHistory = [];

function getDeviceId() {
  let devId = localStorage.getItem('mbo_device_id');
  if (!devId) {
    devId = 'DEV-' + Math.random().toString(36).substring(2, 8).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
    localStorage.setItem('mbo_device_id', devId);
  }
  return devId;
}

function formatRupiah(angka) {
  const num = Number(angka) || 0;
  return 'Rp ' + num.toLocaleString('id-ID');
}

function cleanVal(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'object') {
    if (v.result !== undefined) return cleanVal(v.result);
    if (v.text !== undefined) return String(v.text).trim();
    if (Array.isArray(v.richText)) return v.richText.map(t => t.text).join('').trim();
    return '';
  }
  const str = String(v).trim();
  return str === '[object Object]' ? '' : str;
}

function bacaTeksSel(cell) {
  return cleanVal(cell?.value);
}

function parseTanggalExcel(cell) {
  const val = cell?.value;
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  const str = cleanVal(val);
  if (!str) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const m = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

setInterval(() => {
  const el = document.getElementById('live-clock');
  if (el) {
    el.textContent = new Date().toLocaleString('id-ID', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }
}, 1000);

// ==================== AUTENTIKASI & HAK AKSES ROLE ====================

async function cekSesiLogin() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) {
    document.getElementById('login-modal').classList.remove('hidden');
    return;
  }
  await muatProfilUser(session.user.id, session.user.email);
}

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const rawUser = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const email = rawUser.includes('@') ? rawUser : `${rawUser}@mbo.local`;
  const errBox = document.getElementById('login-error');

  errBox.classList.add('hidden');
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) {
    errBox.textContent = 'Username atau Password salah.';
    errBox.classList.remove('hidden');
    return;
  }
  await muatProfilUser(data.user.id, data.user.email);
});

async function muatProfilUser(userId, email) {
  const { data, error } = await db.from('user_roles').select('*').eq('user_id', userId).single();
  if (error || !data) {
    alert('Akun belum terdaftar di tabel user_roles. Hubungi Admin UP3 Muara Bungo.');
    return;
  }

  userProfile = data;
  document.getElementById('login-modal').classList.add('hidden');

  const devId = getDeviceId();
  document.getElementById('badge-role').textContent = data.role;
  document.getElementById('info-username').textContent = data.username || email.split('@')[0];
  document.getElementById('info-vendor').textContent = data.role === 'vendor' ? `Khusus: ${data.vendor_name}` : 'Akses Penuh Manajemen';
  document.getElementById('info-device').textContent = `Device: ${devId}`;

  const isVendor = data.role === 'vendor';
  document.querySelectorAll('.manajemen-only').forEach(el => {
    el.style.display = isVendor ? 'none' : '';
  });

  renderTabelMatrixBPM();
  await muatSemuaData();
}

async function logoutSistem() {
  await db.auth.signOut();
  location.reload();
}

// ==================== PEMUATAN DATA DARI SUPABASE ====================

async function muatSemuaData() {
  if (!userProfile) return;

  const [resMasterApp, resVip] = await Promise.all([
    db.from('master_approval_vip').select('*').order('id', { ascending: true }),
    db.from('monitoring_vip_mbo').select('*').order('submission_date', { ascending: false })
  ]);

  if (!resMasterApp.error) window.dataMasterApproval = resMasterApp.data || [];
  if (!resVip.error) window.dataVIP = resVip.data || [];

  renderDashboardVIP();
  renderTabelVIP();

  if (userProfile.role === 'manajemen') {
    const [resAi, resLog, resHist] = await Promise.all([
      db.from('monitoring_ai_mbo').select('*').order('no_urut', { ascending: true }),
      db.from('audit_log_mbo').select('*').order('created_at', { ascending: false }).limit(300),
      db.from('upload_history').select('*').order('created_at', { ascending: false }).limit(50)
    ]);
    if (!resAi.error) window.dataAI = resAi.data || [];
    if (!resLog.error) dataAuditLog = resLog.data || [];
    if (!resHist.error) dataUploadHistory = resHist.data || [];

    renderDashboardAI();
    renderTabelAI();
    renderLogsheet();
    renderUploadHistory();
    if (typeof renderTabelMasterApproval === 'function') renderTabelMasterApproval();
  }

  document.getElementById('sync-time').textContent = 'Sync: ' + new Date().toLocaleTimeString('id-ID');
}

// ==================== NAVIGASI HALAMAN & SUBMENU ====================

function toggleSubmenu(id) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('hidden');
}

function switchDashboardTab(tab) {
  const isAi = (tab === 'ai');
  document.getElementById('panel-dash-vip').classList.toggle('hidden', isAi);
  document.getElementById('panel-dash-ai').classList.toggle('hidden', !isAi);

  document.getElementById('tab-dash-vip').className = isAi
    ? 'rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-zinc-300'
    : 'rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-white shadow';

  document.getElementById('tab-dash-ai').className = isAi
    ? 'manajemen-only rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow'
    : 'manajemen-only rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-zinc-300';
}

function bukaDashboardAI() {
  toggleSubmenu('submenu-ai');
  bukaHalaman('dashboard');
  switchDashboardTab('ai');
}

function bukaHalaman(page, subFilter = 'ALL') {
  ['dashboard', 'vip-list', 'ai-list', 'logsheet', 'template', 'master-approval', 'bpm'].forEach(v => {
    const sec = document.getElementById(`view-${v}`);
    if (sec) sec.classList.add('hidden');
  });

  const target = document.getElementById(`view-${page}`);
  if (target) target.classList.remove('hidden');

  document.getElementById('breadcrumb').innerHTML = `Home / <span class="text-white font-semibold uppercase">${page.replace('-', ' ')}</span>`;

  if (page === 'vip-list') {
    vipSubFilterAktif = subFilter;
    renderTabelVIP();
  } else if (page === 'ai-list') {
    aiJenisSubFilter = subFilter;
    const selJenis = document.getElementById('ai-table-filter-jenis');
    if (selJenis && (subFilter === 'Murni' || subFilter === 'Lanjutan')) selJenis.value = subFilter;
    renderTabelAI();
  } else if (page === 'master-approval') {
    renderTabelMasterApproval();
  }
}

// ==================== EDIT MODAL, AUDIT LOGSHEET & TELEGRAM BOT ====================

async function kirimNotifikasiTelegram(pesanHtml) {
  if (!TELEGRAM_BOT_TOKEN || TELEGRAM_BOT_TOKEN.includes('MASUKKAN')) return;
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: pesanHtml,
        parse_mode: 'HTML'
      })
    });
  } catch (e) {
    console.warn('Gagal kirim notifikasi Telegram:', e);
  }
}

async function catatAuditLog(modul, recordKey, vendorName, perubahanList) {
  if (perubahanList.length === 0) return;
  const devId = getDeviceId();
  const ua = navigator.userAgent.slice(0, 100);

  const rowsLog = perubahanList.map(p => ({
    modul,
    record_key: recordKey,
    vendor_name: vendorName || '-',
    aksi: 'EDIT',
    field_diubah: p.field,
    nilai_lama: String(p.lama ?? '-'),
    nilai_baru: String(p.baru ?? '-'),
    diubah_oleh: userProfile.username,
    role_pengubah: userProfile.role,
    device_id: devId,
    user_agent: ua
  }));

  await db.from('audit_log_mbo').insert(rowsLog);
}

function tutupEditModal() {
  document.getElementById('edit-modal').classList.add('hidden');
}

function perbaruiPreviewStatusModalVIP(rowAsli, forcedUpdateStatus = null) {
  const reqEl = document.getElementById('ed-vip-requestor');
  const latEl = document.getElementById('ed-vip-latest');
  const hcEl = document.getElementById('ed-vip-hardcopy');
  const taxEl = document.getElementById('ed-vip-tax');
  const berkasEl = document.getElementById('ed-vip-berkas');

  if (!reqEl || !latEl) return;

  const previewRow = {
    ...rowAsli,
    requestor: reqEl.value.trim(),
    latest_submission_status: latEl.value.trim(),
    hardcopy_submission_status: hcEl ? hcEl.value.trim() : rowAsli.hardcopy_submission_status,
    tax_verification_status: taxEl ? taxEl.value.trim() : rowAsli.tax_verification_status,
    status_pemberkasan: berkasEl ? berkasEl.value.trim() : rowAsli.status_pemberkasan
  };

  const bpm = tentukanStatusBPM(previewRow);
  const statusFinal = forcedUpdateStatus || bpm.updateStatus;
  const approverBaru = cariNamaStatusApproval(statusFinal, previewRow.requestor);
  const isTerbayar = statusFinal.toLowerCase().includes('terbayar');

  const bannerBox = document.getElementById('vip-modal-status-banner');
  const txtStatus = document.getElementById('vip-modal-bpm-status');
  const txtApp = document.getElementById('vip-modal-bpm-approver');
  const inputApp = document.getElementById('ed-vip-approval');

  if (txtStatus) txtStatus.textContent = statusFinal;
  if (txtApp) {
    txtApp.textContent = approverBaru;
    txtApp.className = isTerbayar ? 'mt-0.5 text-xs font-extrabold text-emerald-300' : 'mt-0.5 text-xs font-extrabold text-amber-200';
  }
  if (bannerBox) {
    bannerBox.className = isTerbayar
      ? 'rounded-xl border border-emerald-500/50 bg-emerald-950/40 p-3.5 mb-3 transition'
      : 'rounded-xl border border-sky-500/40 bg-sky-950/30 p-3.5 mb-3 transition';
  }
  if (inputApp) {
    inputApp.value = approverBaru;
  }
}

function bukaModalEditVIP(submissionNo) {
  const row = window.dataVIP.find(r => r.submission_number === submissionNo);
  if (!row) return;

  const isVendor = userProfile.role === 'vendor';
  const { updateStatus, kategori } = tentukanStatusBPM(row);
  const namaApprover = cariNamaStatusApproval(updateStatus, row.requestor);
  const isTerbayar = kategori === 'Terbayar';
  const infoAksiVendor = cekTahapAksiVendor(updateStatus);

  document.getElementById('edit-modal-title').textContent = isVendor
    ? `Detail & Konfirmasi Progres VIP: ${submissionNo}`
    : `Edit Transaksi VIP: ${submissionNo}`;

  const form = document.getElementById('edit-modal-form');

  // === TAMPILAN KHUSUS ROLE VENDOR ===
  if (isVendor) {
    const sudahPernahCeklis = (row.status_pemberkasan || '').includes(`[KONFIRMASI VENDOR: ${infoAksiVendor.kode}]`);

    const blokCeklisVendor = infoAksiVendor.isAksiVendor
      ? `
        <div class="rounded-xl border border-amber-500/50 bg-amber-950/30 p-4 space-y-3">
          <div class="text-xs font-bold uppercase tracking-wider text-amber-400">Tindak Lanjut Diperlukan dari Vendor</div>
          <label class="flex items-start gap-3 cursor-pointer select-none">
            <input type="checkbox" id="vendor-check-progres" ${sudahPernahCeklis ? 'checked' : ''}
              class="mt-0.5 h-5 w-5 rounded border-amber-500 bg-zinc-950 text-emerald-500 focus:ring-emerald-500" />
            <div>
              <div class="text-xs font-bold text-white">${infoAksiVendor.judulCeklis}</div>
              <div class="mt-0.5 text-[11px] text-zinc-400">${infoAksiVendor.keterangan}</div>
            </div>
          </label>
          <div>
            <label class="text-zinc-400 text-[11px]">Keterangan Tambahan Vendor (Opsional, misal tgl kirim hardcopy / no resi)</label>
            <input type="text" id="vendor-catatan-progres" value="${cleanVal(row.catatan_tambahan)}"
              placeholder="Contoh: Hardcopy sudah diserahkan ke loket KU tgl 13/12/2026"
              class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white" />
          </div>
        </div>
      `
      : `
        <div class="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5 text-xs text-zinc-300">
          ℹ️ Saat ini tagihan berada pada tahap <strong>${updateStatus}</strong> (${namaApprover}). Tidak ada tindak lanjut yang perlu diceklis dari sisi Vendor.
        </div>
      `;

    form.innerHTML = `
      <div class="rounded-xl border ${isTerbayar ? 'border-emerald-500/50 bg-emerald-950/40' : 'border-sky-500/40 bg-sky-950/30'} p-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-[10px] font-bold uppercase tracking-wider text-sky-400">Update Status VIP Saat Ini</div>
            <div class="mt-0.5 text-sm font-extrabold text-white">${updateStatus}</div>
          </div>
          <div class="text-right">
            <div class="text-[10px] font-bold uppercase tracking-wider text-amber-400">Posisi Tindak Lanjut</div>
            <div class="mt-0.5 text-xs font-extrabold ${isTerbayar ? 'text-emerald-300' : 'text-amber-200'}">${namaApprover}</div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 text-[11px]">
        <div><span class="text-zinc-500">Vendor:</span> <strong class="text-white">${cleanVal(row.vendor_name) || '-'}</strong></div>
        <div><span class="text-zinc-500">No Kontrak:</span> <strong class="text-zinc-200 font-mono">${cleanVal(row.reference_agreement_no) || '-'}</strong></div>
        <div><span class="text-zinc-500">Requestor PLN:</span> <strong class="text-zinc-200">${cleanVal(row.requestor) || '-'}</strong></div>
        <div><span class="text-zinc-500">Nilai Tagihan:</span> <strong class="text-emerald-400">${formatRupiah(row.jumlah_tagihan_sesudah_ppn)}</strong></div>
        <div class="md:col-span-2"><span class="text-zinc-500">Uraian:</span> <span class="text-zinc-300">${cleanVal(row.work_definition) || '-'}</span></div>
      </div>

      ${blokCeklisVendor}

      <!-- JALUR ANIMASI HORIZONTAL & GRAFIK TIMELINE UPDATE STATUS BPM -->
      <div class="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold uppercase tracking-wider text-emerald-400">🚀 Jalur & Grafik Timeline Update Status VIP</span>
          <span class="text-[10px] text-zinc-500">Posisi Roket = Progres Terkini</span>
        </div>
        <div id="roket-lanes-container"></div>
        <div class="h-56 w-full"><canvas id="chartTimelineKontrak"></canvas></div>
        <div id="timeline-kontrak-riwayat" class="max-h-24 overflow-y-auto pt-1"></div>
      </div>

      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="tutupEditModal()" class="rounded-lg bg-zinc-800 px-4 py-2 text-zinc-300">Tutup</button>
        ${infoAksiVendor.isAksiVendor
          ? `<button type="submit" class="rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500">Simpan Ceklis & Kirim Notif</button>`
          : ''}
      </div>
    `;

    renderGrafikTimelineKontrak(submissionNo, row);

    form.onsubmit = async (ev) => {
      ev.preventDefault();
      if (!infoAksiVendor.isAksiVendor) { tutupEditModal(); return; }

      const isChecked = document.getElementById('vendor-check-progres')?.checked;
      if (!isChecked) {
        alert('Silakan centang kotak konfirmasi progres terlebih dahulu sebelum menyimpan.');
        return;
      }

      const ketVendor = (document.getElementById('vendor-catatan-progres')?.value || '').trim();
      const labelKonfirmasi = `[KONFIRMASI VENDOR: ${infoAksiVendor.kode}] Sudah Berprogres (${new Date().toLocaleDateString('id-ID')})`;

      const updates = {
        status_pemberkasan: labelKonfirmasi,
        catatan_tambahan: ketVendor || cleanVal(row.catatan_tambahan),
        updated_by: userProfile.username,
        updated_at: new Date().toISOString()
      };

      const perubahan = [];
      if (cleanVal(row.status_pemberkasan) !== updates.status_pemberkasan) {
        perubahan.push({ field: 'Konfirmasi Progres Vendor', lama: cleanVal(row.status_pemberkasan) || 'Belum dikonfirmasi', baru: labelKonfirmasi });
      }
      if (ketVendor && cleanVal(row.catatan_tambahan) !== ketVendor) {
        perubahan.push({ field: 'Catatan Vendor', lama: cleanVal(row.catatan_tambahan), baru: ketVendor });
      }

      if (perubahan.length === 0) {
        alert('Konfirmasi progres untuk tahap ini sudah tercatat sebelumnya.');
        tutupEditModal();
        return;
      }

      const { error } = await db.from('monitoring_vip_mbo').update(updates).eq('submission_number', submissionNo);
      if (error) { alert('Gagal menyimpan konfirmasi: ' + error.message); return; }

      const rowPreview = { ...row, ...updates };
      await catatAuditLog('VIP', submissionNo, row.vendor_name, perubahan);
      await muatSemuaData();
      await kirimNotifUpdateVIPCerdas(row, rowPreview, perubahan);
      tutupEditModal();
    };

    document.getElementById('edit-modal').classList.remove('hidden');
    return;
  }

  // === TAMPILAN KHUSUS ROLE MANAJEMEN (JALUR ANIMASI HORIZONTAL + ROKET 🚀 + OTOMATIS TERISI) ===
  const statusLama = updateStatus;
  const pasanganAwal = dapatkanPasanganKolomBPM(updateStatus);
  const latestAwal = cleanVal(row.latest_submission_status) || pasanganAwal.latest;
  const hardcopyAwal = cleanVal(row.hardcopy_submission_status) || pasanganAwal.hardcopy;
  const taxAwal = cleanVal(row.tax_verification_status) || pasanganAwal.tax;
  const berkasAwal = cleanVal(row.status_pemberkasan) || (isTerbayar ? 'Selesai / Terbayar' : updateStatus);

  form.innerHTML = `
    <div id="vip-modal-status-banner" class="rounded-xl border ${isTerbayar ? 'border-emerald-500/50 bg-emerald-950/40' : 'border-sky-500/40 bg-sky-950/30'} p-3.5 mb-3 transition">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-[10px] font-bold uppercase tracking-wider text-sky-400">Update Status (BPM VIP)</div>
          <div id="vip-modal-bpm-status" class="mt-0.5 text-sm font-extrabold text-white">${updateStatus}</div>
        </div>
        <div class="text-right">
          <div class="text-[10px] font-bold uppercase tracking-wider text-amber-400">Status Approval (Tujuan Tindak Lanjut)</div>
          <div id="vip-modal-bpm-approver" class="mt-0.5 text-xs font-extrabold ${isTerbayar ? 'text-emerald-300' : 'text-amber-200'}">${namaApprover}</div>
        </div>
      </div>
    </div>

    <!-- JALUR ANIMASI HORIZONTAL (LATEST, HARDCOPY, TAX) + GRAFIK TIMELINE ROKET 🚀 -->
    <div class="rounded-xl border border-emerald-500/40 bg-zinc-950/85 p-3.5 space-y-3 mb-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span class="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">🚀 Jalur & Timeline Progres VIP</span>
          <p class="text-[10px] text-zinc-400">Menampilkan posisi roket pada jalur <strong>Latest</strong>, <strong>Hardcopy</strong>, dan <strong>Tax</strong> secara mengarah ke samping</p>
        </div>
        <button type="button" onclick="bukaPemilihRoketBPM()"
          class="rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-extrabold text-zinc-950 hover:bg-amber-400 shadow">
          🚀 Majukan Tahap Status
        </button>
      </div>

      <!-- Panel Pemilih Update Status saat Roket 🚀 diklik -->
      <div id="roket-quick-updater-panel" class="hidden rounded-xl border border-amber-500/50 bg-amber-950/30 p-3 space-y-2">
        <label class="block text-[11px] font-bold text-amber-300">Pilih Update Status Baru (Otomatis mengisi jalur Latest, Hardcopy, Tax & data di bawah):</label>
        <div class="flex flex-col sm:flex-row gap-2">
          <select id="roket-target-update-status" class="flex-1 rounded-lg border border-amber-500/50 bg-zinc-950 p-2 text-xs font-semibold text-white">
            ${URUTAN_UPDATE_STATUS_BPM.map(st => `<option value="${st}" ${st.toLowerCase() === updateStatus.toLowerCase() ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
          <button type="button" id="btn-terapkan-roket"
            class="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-500 shrink-0">
            Terapkan ke 🚀
          </button>
        </div>
      </div>

      <!-- 3 Jalur Animasi Mengarah ke Samping -->
      <div id="roket-lanes-container"></div>

      <!-- Grafik Garis Riwayat -->
      <div class="h-56 w-full pt-1"><canvas id="chartTimelineKontrak"></canvas></div>
      <div id="timeline-kontrak-riwayat" class="max-h-24 overflow-y-auto pt-1"></div>
    </div>

    <!-- BAGIAN BAWAH: OTOMATIS TERISI DARI DATA & PILIHAN ROKET (KECUALI CATATAN PROGRES) -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div>
        <label class="text-zinc-400">Requestor (User Submit • Otomatis)</label>
        <input type="text" id="ed-vip-requestor" readonly value="${cleanVal(row.requestor)}" class="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900/80 p-2 text-zinc-300 cursor-not-allowed" />
      </div>
      <div>
        <label class="text-zinc-400">Status Approval (Tujuan • Otomatis)</label>
        <input type="text" id="ed-vip-approval" readonly value="${namaApprover}" class="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900/80 p-2 text-amber-300 font-semibold cursor-not-allowed" />
      </div>
      <div>
        <label class="text-zinc-400">Vendor Name (Otomatis)</label>
        <input type="text" id="ed-vip-vendor" readonly value="${cleanVal(row.vendor_name)}" class="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900/80 p-2 text-zinc-300 cursor-not-allowed" />
      </div>
      <div>
        <label class="text-zinc-400">Jumlah Tagihan Sesudah PPN (Otomatis)</label>
        <input type="number" id="ed-vip-nilai" readonly value="${Number(row.jumlah_tagihan_sesudah_ppn) || 0}" class="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900/80 p-2 text-emerald-400 font-semibold cursor-not-allowed" />
      </div>
      <div>
        <label class="text-zinc-400">Latest Submission Status (Otomatis dari 🚀)</label>
        <input type="text" id="ed-vip-latest" readonly value="${latestAwal}" class="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900/80 p-2 text-sky-300 cursor-not-allowed" />
      </div>
      <div>
        <label class="text-zinc-400">Hardcopy Submission Status (Otomatis dari 🚀)</label>
        <input type="text" id="ed-vip-hardcopy" readonly value="${hardcopyAwal}" class="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900/80 p-2 text-amber-300 cursor-not-allowed" />
      </div>
      <div>
        <label class="text-zinc-400">Tax Verification Status (Otomatis dari 🚀)</label>
        <input type="text" id="ed-vip-tax" readonly value="${taxAwal}" class="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900/80 p-2 text-purple-300 cursor-not-allowed" />
      </div>
      <div>
        <label class="text-zinc-400">Status Pemberkasan / Tahap Aktif (Otomatis)</label>
        <input type="text" id="ed-vip-berkas" readonly value="${berkasAwal}" class="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900/80 p-2 text-emerald-300 cursor-not-allowed" />
      </div>
    </div>

    <!-- CATATAN PROGRES TETAP DAPAT DIISI BEBAS -->
    <div>
      <label class="text-emerald-400 font-semibold">Catatan Progres / Keterangan Tambahan (Dapat Ditulis Manual)</label>
      <textarea id="ed-vip-catatan" rows="2" placeholder="Tulis catatan progres, kendala, atau keterangan tambahan bila diperlukan..."
        class="mt-1 w-full rounded-lg border border-emerald-500/40 bg-zinc-950 p-2 text-white focus:border-emerald-400 focus:outline-none">${cleanVal(row.catatan_tambahan)}</textarea>
    </div>

    <div class="flex justify-end gap-2 pt-3">
      <button type="button" onclick="tutupEditModal()" class="rounded-lg bg-zinc-800 px-4 py-2 text-zinc-300">Batal</button>
      <button type="submit" class="rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500">Simpan & Kirim Notif</button>
    </div>
  `;

  renderGrafikTimelineKontrak(submissionNo, row);

  document.getElementById('btn-terapkan-roket')?.addEventListener('click', () => terapkanPilihanRoketBPM(row));

  ['ed-vip-berkas', 'ed-vip-latest', 'ed-vip-hardcopy', 'ed-vip-tax', 'ed-vip-requestor'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', () => {
        perbaruiPreviewStatusModalVIP(row);
        const previewBpm = tentukanStatusBPM({
          ...row,
          latest_submission_status: document.getElementById('ed-vip-latest').value.trim(),
          hardcopy_submission_status: document.getElementById('ed-vip-hardcopy').value.trim(),
          tax_verification_status: document.getElementById('ed-vip-tax').value.trim(),
          status_pemberkasan: document.getElementById('ed-vip-berkas').value.trim()
        });
        renderGrafikTimelineKontrak(submissionNo, row, previewBpm.updateStatus);
      });
    }
  });

  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const updates = {
      requestor: document.getElementById('ed-vip-requestor').value.trim(),
      vendor_name: document.getElementById('ed-vip-vendor').value.trim(),
      jumlah_tagihan_sesudah_ppn: Number(document.getElementById('ed-vip-nilai').value) || 0,
      latest_submission_status: document.getElementById('ed-vip-latest').value.trim(),
      hardcopy_submission_status: document.getElementById('ed-vip-hardcopy').value.trim(),
      tax_verification_status: document.getElementById('ed-vip-tax').value.trim(),
      status_pemberkasan: document.getElementById('ed-vip-berkas').value.trim(),
      catatan_tambahan: document.getElementById('ed-vip-catatan').value.trim(),
      updated_by: userProfile.username,
      updated_at: new Date().toISOString()
    };

    const rowPreview = { ...row, ...updates };
    const bpmBaru = tentukanStatusBPM(rowPreview);

    if (bpmBaru.kategori === 'Terbayar') {
      updates.status_approval = 'Selesai (Terbayar)';
    } else {
      updates.status_approval = document.getElementById('ed-vip-approval').value.trim() || cariNamaStatusApproval(bpmBaru.updateStatus, rowPreview.requestor);
    }

    const perubahan = [];
    if (statusLama !== bpmBaru.updateStatus) {
      perubahan.push({ field: 'update_status', lama: statusLama, baru: bpmBaru.updateStatus });
    }
    Object.keys(updates).forEach(k => {
      if (k !== 'updated_by' && k !== 'updated_at' && String(cleanVal(row[k])) !== String(updates[k] ?? '')) {
        perubahan.push({ field: k, lama: cleanVal(row[k]), baru: updates[k] });
      }
    });

    const { error } = await db.from('monitoring_vip_mbo').update(updates).eq('submission_number', submissionNo);
    if (error) { alert('Gagal menyimpan: ' + error.message); return; }

    await catatAuditLog('VIP', submissionNo, rowPreview.vendor_name, perubahan);
    await muatSemuaData();
    await kirimNotifUpdateVIPCerdas(row, rowPreview, perubahan);
    tutupEditModal();
  };

  document.getElementById('edit-modal').classList.remove('hidden');
}

function bukaModalEditAI(noKontrak) {
  const row = window.dataAI.find(r => r.no_kontrak === noKontrak);
  if (!row) return;

  document.getElementById('edit-modal-title').textContent = `Edit Kontrak AI: ${noKontrak}`;
  const form = document.getElementById('edit-modal-form');

  form.innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div>
        <label class="text-zinc-400">Jenis Kontrak</label>
        <select id="ed-ai-jenis" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white">
          <option value="Murni" ${row.jenis === 'Murni' ? 'selected' : ''}>Murni</option>
          <option value="Lanjutan" ${row.jenis === 'Lanjutan' ? 'selected' : ''}>Lanjutan</option>
        </select>
      </div>
      <div>
        <label class="text-zinc-400">Status Kontrak</label>
        <select id="ed-ai-status" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white">
          <option value="TERKONTRAK" ${(row.status_kontrak || '').toUpperCase().includes('TERKONTRAK') ? 'selected' : ''}>TERKONTRAK</option>
          <option value="PROSES KONTRAK" ${!(row.status_kontrak || '').toUpperCase().includes('TERKONTRAK') ? 'selected' : ''}>PROSES KONTRAK</option>
        </select>
      </div>
      <div>
        <label class="text-zinc-400">Program Utama</label>
        <input type="text" id="ed-ai-program" value="${cleanVal(row.program_utama)}" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white" />
      </div>
      <div>
        <label class="text-zinc-400">Vendor Pelaksana</label>
        <input type="text" id="ed-ai-vendor" value="${cleanVal(row.vendor_name)}" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white" />
      </div>
      <div>
        <label class="text-zinc-400">Nilai Kontrak Setelah Amandemen (Rp)</label>
        <input type="number" id="ed-ai-kontrak" value="${Number(row.nilai_kontrak_setelah_amandemen || row.nilai_kontrak) || 0}" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white" />
      </div>
      <div>
        <label class="text-zinc-400">Total Nilai Tagihan (Rp)</label>
        <input type="number" id="ed-ai-tagihan" value="${Number(row.total_nilai_tagihan) || 0}" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white" />
      </div>
      <div>
        <label class="text-zinc-400">Total Realisasi Bayar (Rp)</label>
        <input type="number" id="ed-ai-bayar" value="${Number(row.total_realisasi_bayar) || 0}" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white" />
      </div>
      <div>
        <label class="text-zinc-400">Proses VIP</label>
        <select id="ed-ai-proses" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white">
          <option value="">(Blanks / Belum VIP)</option>
          <option value="IPMS" ${row.proses_vip === 'IPMS' ? 'selected' : ''}>IPMS</option>
          <option value="Proses VIP" ${row.proses_vip === 'Proses VIP' ? 'selected' : ''}>Proses VIP</option>
          <option value="On Progress" ${row.proses_vip === 'On Progress' ? 'selected' : ''}>On Progress</option>
          <option value="Pemberkasan Vendor" ${row.proses_vip === 'Pemberkasan Vendor' ? 'selected' : ''}>Pemberkasan Vendor</option>
          <option value="Terbayar" ${row.proses_vip === 'Terbayar' ? 'selected' : ''}>Terbayar</option>
        </select>
      </div>
      <div>
        <label class="text-zinc-400">Tanggal Akhir Kontrak</label>
        <input type="date" id="ed-ai-tglakhir" value="${row.tgl_akhir_kontrak || ''}" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white" />
      </div>
      <div>
        <label class="text-zinc-400">Status Berkas / Kendala</label>
        <input type="text" id="ed-ai-berkas" value="${cleanVal(row.status_berkas)}" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white" />
      </div>
    </div>
    <div class="flex justify-end gap-2 pt-3">
      <button type="button" onclick="tutupEditModal()" class="rounded-lg bg-zinc-800 px-4 py-2 text-zinc-300">Batal</button>
      <button type="submit" class="rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500">Simpan Perubahan AI</button>
    </div>
  `;

  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const updates = {
      jenis: document.getElementById('ed-ai-jenis').value,
      status_kontrak: document.getElementById('ed-ai-status').value,
      program_utama: document.getElementById('ed-ai-program').value.trim(),
      vendor_name: document.getElementById('ed-ai-vendor').value.trim(),
      nilai_kontrak_setelah_amandemen: Number(document.getElementById('ed-ai-kontrak').value) || 0,
      total_nilai_tagihan: Number(document.getElementById('ed-ai-tagihan').value) || 0,
      total_realisasi_bayar: Number(document.getElementById('ed-ai-bayar').value) || 0,
      proses_vip: document.getElementById('ed-ai-proses').value,
      tgl_akhir_kontrak: document.getElementById('ed-ai-tglakhir').value || null,
      status_berkas: document.getElementById('ed-ai-berkas').value.trim(),
      updated_by: userProfile.username,
      updated_at: new Date().toISOString()
    };

    const perubahan = [];
    Object.keys(updates).forEach(k => {
      if (k !== 'updated_by' && k !== 'updated_at' && String(cleanVal(row[k])) !== String(updates[k] ?? '')) {
        perubahan.push({ field: k, lama: cleanVal(row[k]), baru: updates[k] });
      }
    });

    const { error } = await db.from('monitoring_ai_mbo').update(updates).eq('no_kontrak', noKontrak);
    if (error) { alert('Gagal menyimpan AI: ' + error.message); return; }

    await catatAuditLog('AI', noKontrak, updates.vendor_name, perubahan);
    if (perubahan.length > 0) {
      const rincianText = perubahan.map(p => `• <b>${p.field}</b>: <code>${p.lama || '-'}</code> ➔ <code>${p.baru || '-'}</code>`).join('\n');
      await kirimNotifikasiTelegram(
        `🔔 <b>UPDATE MONITORING AI - UP3 MUARA BUNGO</b>\n` +
        `📌 <b>No Kontrak:</b> <code>${noKontrak}</code>\n` +
        `🏢 <b>Vendor:</b> ${updates.vendor_name}\n` +
        `👤 <b>Oleh:</b> ${userProfile.username}\n\n${rincianText}`
      );
    }
    tutupEditModal();
    await muatSemuaData();
  };

  document.getElementById('edit-modal').classList.remove('hidden');
}

// ==================== RENDER LOGSHEET & TEMPLATE ====================

function renderLogsheet() {
  const kw = (document.getElementById('logsheet-search')?.value || '').toLowerCase();
  const filtered = dataAuditLog.filter(l =>
    !kw || `${l.record_key} ${l.vendor_name} ${l.diubah_oleh} ${l.device_id} ${l.field_diubah}`.toLowerCase().includes(kw)
  );

  const tbody = document.getElementById('tbody-logsheet');
  if (!tbody) return;
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="p-6 text-center text-zinc-500">Belum ada riwayat perubahan data.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(l => `
    <tr class="hover:bg-zinc-900/90">
      <td class="p-2.5 text-zinc-400 font-mono">${new Date(l.created_at).toLocaleString('id-ID')}</td>
      <td class="p-2.5 font-bold ${l.modul === 'VIP' ? 'text-sky-400' : 'text-emerald-400'}">${l.modul}</td>
      <td class="p-2.5 font-mono text-white">${l.record_key}</td>
      <td class="p-2.5 text-zinc-300">${l.vendor_name || '-'}</td>
      <td class="p-2.5 font-semibold text-amber-300">${l.field_diubah}</td>
      <td class="p-2.5 text-rose-400 line-through">${l.nilai_lama || '-'}</td>
      <td class="p-2.5 text-emerald-400 font-semibold">${l.nilai_baru || '-'}</td>
      <td class="p-2.5 text-white">${l.diubah_oleh} <span class="text-[10px] text-zinc-400">(${l.role_pengubah})</span></td>
      <td class="p-2.5 font-mono text-[10px] text-zinc-400">${l.device_id}</td>
    </tr>
  `).join('');
}

function renderUploadHistory() {
  const tbody = document.getElementById('tbody-upload-history');
  if (!tbody) return;
  tbody.innerHTML = dataUploadHistory.map(h => `
    <tr class="hover:bg-zinc-900/80">
      <td class="p-2.5 text-zinc-400">${new Date(h.created_at).toLocaleString('id-ID')}</td>
      <td class="p-2.5 font-bold text-sky-400">${h.modul || 'VIP'}</td>
      <td class="p-2.5 text-white font-semibold">${h.nama_file}</td>
      <td class="p-2.5 text-zinc-300">${h.jumlah_baris} baris</td>
      <td class="p-2.5 text-zinc-300">${h.diupload_oleh || '-'}</td>
      <td class="p-2.5">
        ${h.file_data_json
          ? `<button onclick="downloadUlangHistoris(${h.id})" class="rounded bg-emerald-600/80 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-500">⬇ Download Kembali</button>`
          : `<span class="text-zinc-500 text-[10px]">Arsip lama</span>`}
      </td>
    </tr>
  `).join('');
}

async function downloadUlangHistoris(historyId) {
  const item = dataUploadHistory.find(h => h.id === historyId);
  if (!item || !item.file_data_json) return;

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(item.modul === 'AI' ? 'UP3 MBO' : 'VIP REKAP');
  const rows = item.file_data_json;
  if (rows.length > 0) {
    ws.addRow(Object.keys(rows[0]));
    rows.forEach(r => ws.addRow(Object.values(r)));
  }
  const buf = await wb.xlsx.writeBuffer();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = `ARSIP_${item.nama_file}`;
  a.click();
}

// ==================== EKSPOR & IMPOR EXCEL VIP (21 KOLOM) & AI ====================

async function downloadExcelVIP(kosong = false) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('TEMPLATE VIP');
  ws.addRow([
    'Submission Number', 'Transaction Type', 'Vendor Name', 'Requestor', 'Pihak Berkontrak',
    'Dirpek', 'Latest Submission Status', 'Hardcopy Submission Status', 'Tax Verification Status',
    'Submission Date', 'Invoice No', 'Reference Agreement No', 'Reference Agreement Name',
    'Work Definition', 'Currency', 'Jumlah Tagihan Sesudah PPN', 'Tanggal Pembayaran',
    'Sumber Dana', 'Status Pemberkasan', 'Catatan Tambahan', 'Status Approval'
  ]);
  if (!kosong) {
    window.dataVIP.forEach(r => {
      const bpm = tentukanStatusBPM(r);
      const appName = cleanVal(r.status_approval) || cariNamaStatusApproval(bpm.updateStatus, r.requestor);
      ws.addRow([
        cleanVal(r.submission_number), cleanVal(r.transaction_type), cleanVal(r.vendor_name), cleanVal(r.requestor), cleanVal(r.pihak_berkontrak),
        cleanVal(r.dirpek), cleanVal(r.latest_submission_status), cleanVal(r.hardcopy_submission_status), cleanVal(r.tax_verification_status),
        r.submission_date, cleanVal(r.invoice_no), cleanVal(r.reference_agreement_no), cleanVal(r.reference_agreement_name),
        cleanVal(r.work_definition), cleanVal(r.currency), Number(r.jumlah_tagihan_sesudah_ppn) || 0, r.tanggal_pembayaran,
        cleanVal(r.sumber_dana), cleanVal(r.status_pemberkasan), cleanVal(r.catatan_tambahan), appName
      ]);
    });
  }
  const buf = await wb.xlsx.writeBuffer();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = kosong ? 'TEMPLATE_VIP_MBO.xlsx' : `REKAP_VIP_MBO_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
}

async function prosesUploadVIP(event) {
  const file = event.target.files[0];
  if (!file) return;
  const banner = document.getElementById('upload-banner');
  banner.classList.remove('hidden');
  banner.textContent = '⏳ Membaca & mengunggah file VIP (memetakan Status Approval otomatis)...';

  try {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    const ws = wb.worksheets[0];
    const mapUnik = new Map();

    ws.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const subNo = bacaTeksSel(row.getCell(1));
      if (!subNo) return;

      const reqName = bacaTeksSel(row.getCell(4));
      const latestSt = bacaTeksSel(row.getCell(7));
      const hardcopySt = bacaTeksSel(row.getCell(8));
      const taxSt = bacaTeksSel(row.getCell(9));
      const approvalExcel = bacaTeksSel(row.getCell(21));

      const bpm = tentukanStatusBPM({
        latest_submission_status: latestSt,
        hardcopy_submission_status: hardcopySt,
        tax_verification_status: taxSt,
        status_pemberkasan: bacaTeksSel(row.getCell(19)),
        tanggal_pembayaran: parseTanggalExcel(row.getCell(17))
      });

      mapUnik.set(subNo, {
        submission_number: subNo,
        transaction_type: bacaTeksSel(row.getCell(2)),
        vendor_name: bacaTeksSel(row.getCell(3)),
        requestor: reqName,
        pihak_berkontrak: bacaTeksSel(row.getCell(5)) || 'UID S2JB',
        dirpek: bacaTeksSel(row.getCell(6)) || 'UID S2JB (UP3 Muara Bungo)',
        latest_submission_status: latestSt,
        hardcopy_submission_status: hardcopySt,
        tax_verification_status: taxSt,
        submission_date: parseTanggalExcel(row.getCell(10)),
        invoice_no: bacaTeksSel(row.getCell(11)),
        reference_agreement_no: bacaTeksSel(row.getCell(12)),
        reference_agreement_name: bacaTeksSel(row.getCell(13)),
        work_definition: bacaTeksSel(row.getCell(14)),
        currency: bacaTeksSel(row.getCell(15)) || 'IDR',
        jumlah_tagihan_sesudah_ppn: Number(bacaTeksSel(row.getCell(16)).replace(/[^0-9.-]/g, '')) || 0,
        tanggal_pembayaran: parseTanggalExcel(row.getCell(17)),
        sumber_dana: bacaTeksSel(row.getCell(18)),
        status_pemberkasan: bacaTeksSel(row.getCell(19)),
        catatan_tambahan: bacaTeksSel(row.getCell(20)),
        status_approval: approvalExcel || cariNamaStatusApproval(bpm.updateStatus, reqName),
        updated_by: userProfile.username
      });
    });

    const rowsToUpsert = Array.from(mapUnik.values());
    for (let i = 0; i < rowsToUpsert.length; i += 100) {
      const { error } = await db.from('monitoring_vip_mbo').upsert(rowsToUpsert.slice(i, i + 100), { onConflict: 'submission_number' });
      if (error) throw error;
    }

    await db.from('upload_history').insert([{
      modul: 'VIP',
      nama_file: file.name,
      jumlah_baris: rowsToUpsert.length,
      diupload_oleh: userProfile.username,
      role_pengupload: userProfile.role,
      file_data_json: rowsToUpsert
    }]);

    banner.textContent = `✅ Berhasil mengimpor ${rowsToUpsert.length} data VIP beserta Status Approval dari "${file.name}".`;
    await muatSemuaData();
  } catch (err) {
    banner.textContent = `❌ Gagal upload VIP: ${err.message}`;
  } finally {
    event.target.value = '';
  }
}

async function downloadExcelAI(kosong = false) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('UP3 MBO');
  ws.addRow([
    'NO', 'UNIT PRK', 'USER UNIT', 'NO PRK', 'PROGRAM UTAMA', 'JENIS', 'STATUS KONTRAK',
    'NO KONTRAK', 'TGL AWAL KONTRAK', 'TGL AKHIR KONTRAK', 'URAIAN PEKERJAAN', 'VENDOR', 'NO SAP VENDOR',
    'NILAI KONTRAK', 'NILAI KONTRAK SETELAH AMANDEMEN', 'PROGRES FISIK (%)', 'NO BASTP',
    'TOTAL NILAI TAGIHAN', 'TOTAL REALISASI BAYAR', 'NILAI OUTSTANDING', 'PROSES VIP', 'STATUS BERKAS'
  ]);
  if (!kosong) {
    window.dataAI.forEach((r, idx) => ws.addRow([
      idx + 1, cleanVal(r.unit_prk), cleanVal(r.user_unit), cleanVal(r.no_prk), cleanVal(r.program_utama), cleanVal(r.jenis), cleanVal(r.status_kontrak),
      cleanVal(r.no_kontrak), r.tgl_awal_kontrak, r.tgl_akhir_kontrak, cleanVal(r.uraian_pekerjaan), cleanVal(r.vendor_name), cleanVal(r.nomor_sap_vendor),
      Number(r.nilai_kontrak) || 0, Number(r.nilai_kontrak_setelah_amandemen) || 0,
      Number(r.progres_fisik_pct) || 0, cleanVal(r.bastp_nomor), Number(r.total_nilai_tagihan) || 0,
      Number(r.total_realisasi_bayar) || 0, Number(r.nilai_outstanding) || 0, cleanVal(r.proses_vip), cleanVal(r.status_berkas)
    ]));
  }
  const buf = await wb.xlsx.writeBuffer();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = kosong ? 'TEMPLATE_AI_UP3_MBO.xlsx' : `REKAP_AI_MBO_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
}

async function prosesUploadAI(event) {
  const file = event.target.files[0];
  if (!file) return;
  const banner = document.getElementById('upload-banner');
  banner.classList.remove('hidden');
  banner.textContent = '⏳ Membaca & mengunggah file AI (Sheet UP3 MBO)...';

  try {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    const ws = wb.getWorksheet('UP3 MBO') || wb.worksheets[0];
    const mapUnik = new Map();

    let headerRowIdx = 1;
    for (let r = 1; r <= Math.min(10, ws.rowCount); r++) {
      const row = ws.getRow(r);
      const teksBaris = [];
      row.eachCell({ includeEmpty: false }, (cell) => {
        teksBaris.push(cleanVal(cell.value).toUpperCase());
      });
      const joined = teksBaris.join(' ');
      if (joined.includes('PROGRAM UTAMA') || joined.includes('NO KONTRAK') || joined.includes('URAIAN PEKERJAAN')) {
        headerRowIdx = r;
        break;
      }
    }

    const headerMap = {};
    ws.getRow(headerRowIdx).eachCell({ includeEmpty: false }, (cell, colNumber) => {
      const namaKolom = cleanVal(cell.value).toUpperCase().replace(/\s+/g, ' ');
      if (namaKolom) headerMap[namaKolom] = colNumber;
    });

    const cariKolom = (kataKunciArr, fallbackIdx) => {
      for (const kw of kataKunciArr) {
        const ketemu = Object.keys(headerMap).find(h => h.includes(kw));
        if (ketemu) return headerMap[ketemu];
      }
      return fallbackIdx;
    };

    const cUnitPrk = cariKolom(['UNIT PRK'], 2);
    const cUserUnit = cariKolom(['USER UNIT'], 3);
    const cNoPrk = cariKolom(['NO PRK', 'PRK'], 4);
    const cProgram = cariKolom(['PROGRAM UTAMA'], 5);
    const cJenis = cariKolom(['JENIS'], 6);
    const cStatusKontrak = cariKolom(['STATUS KONTRAK'], 7);
    const cNoKontrak = cariKolom(['NO KONTRAK', 'NOMOR KONTRAK'], 8);
    const cTglAwal = cariKolom(['TGL AWAL', 'TANGGAL AWAL'], 9);
    const cTglAkhir = cariKolom(['TGL AKHIR', 'TANGGAL AKHIR'], 10);
    const cUraian = cariKolom(['URAIAN PEKERJAAN', 'URAIAN'], 11);
    const cVendor = cariKolom(['VENDOR'], 12);
    const cSapVendor = cariKolom(['NO SAP', 'SAP VENDOR'], 13);
    const cNilaiKontrak = cariKolom(['NILAI KONTRAK'], 14);
    const cAmandemen = cariKolom(['AMANDEMEN'], 15);
    const cProgresFisik = cariKolom(['PROGRES FISIK', 'FISIK'], 16);
    const cBastp = cariKolom(['BASTP'], 17);
    const cTotalTagihan = cariKolom(['TOTAL NILAI TAGIHAN', 'NILAI TAGIHAN'], 18);
    const cRealisasiBayar = cariKolom(['REALISASI BAYAR'], 19);
    const cOutstanding = cariKolom(['OUTSTANDING'], 20);
    const cProsesVip = cariKolom(['PROSES VIP'], 21);
    const cStatusBerkas = cariKolom(['STATUS BERKAS'], 22);

    ws.eachRow((row, rIdx) => {
      if (rIdx <= headerRowIdx) return;
      const noKontrak = bacaTeksSel(row.getCell(cNoKontrak));
      if (!noKontrak || noKontrak.toUpperCase() === 'NO KONTRAK') return;

      const nilaiKontrak = Number(bacaTeksSel(row.getCell(cNilaiKontrak)).replace(/[^0-9.-]/g, '')) || 0;
      const nilaiAmandemen = Number(bacaTeksSel(row.getCell(cAmandemen)).replace(/[^0-9.-]/g, '')) || nilaiKontrak;
      const totalTagihan = Number(bacaTeksSel(row.getCell(cTotalTagihan)).replace(/[^0-9.-]/g, '')) || 0;
      const realisasiBayar = Number(bacaTeksSel(row.getCell(cRealisasiBayar)).replace(/[^0-9.-]/g, '')) || 0;
      const outstandingExcel = Number(bacaTeksSel(row.getCell(cOutstanding)).replace(/[^0-9.-]/g, ''));

      mapUnik.set(noKontrak, {
        no_kontrak: noKontrak,
        unit_prk: bacaTeksSel(row.getCell(cUnitPrk)),
        user_unit: bacaTeksSel(row.getCell(cUserUnit)),
        no_prk: bacaTeksSel(row.getCell(cNoPrk)),
        program_utama: bacaTeksSel(row.getCell(cProgram)),
        jenis: bacaTeksSel(row.getCell(cJenis)) || 'Murni',
        status_kontrak: bacaTeksSel(row.getCell(cStatusKontrak)) || 'TERKONTRAK',
        tgl_awal_kontrak: parseTanggalExcel(row.getCell(cTglAwal)),
        tgl_akhir_kontrak: parseTanggalExcel(row.getCell(cTglAkhir)),
        uraian_pekerjaan: bacaTeksSel(row.getCell(cUraian)),
        vendor_name: bacaTeksSel(row.getCell(cVendor)),
        nomor_sap_vendor: bacaTeksSel(row.getCell(cSapVendor)),
        nilai_kontrak: nilaiKontrak,
        nilai_kontrak_setelah_amandemen: nilaiAmandemen,
        progres_fisik_pct: Number(bacaTeksSel(row.getCell(cProgresFisik)).replace(/[^0-9.-]/g, '')) || 0,
        bastp_nomor: bacaTeksSel(row.getCell(cBastp)),
        total_nilai_tagihan: totalTagihan,
        total_realisasi_bayar: realisasiBayar,
        nilai_outstanding: !isNaN(outstandingExcel) && outstandingExcel > 0 ? outstandingExcel : Math.max(0, nilaiAmandemen - realisasiBayar),
        proses_vip: bacaTeksSel(row.getCell(cProsesVip)),
        status_berkas: bacaTeksSel(row.getCell(cStatusBerkas)),
        updated_by: userProfile.username
      });
    });

    const rowsToUpsert = Array.from(mapUnik.values());
    if (rowsToUpsert.length === 0) {
      throw new Error('Tidak ditemukan baris data kontrak yang valid. Pastikan kolom NO KONTRAK terisi.');
    }

    for (let i = 0; i < rowsToUpsert.length; i += 100) {
      const { error } = await db.from('monitoring_ai_mbo').upsert(rowsToUpsert.slice(i, i + 100), { onConflict: 'no_kontrak' });
      if (error) throw error;
    }

    await db.from('upload_history').insert([{
      modul: 'AI',
      nama_file: file.name,
      jumlah_baris: rowsToUpsert.length,
      diupload_oleh: userProfile.username,
      role_pengupload: userProfile.role,
      file_data_json: rowsToUpsert
    }]);

    banner.textContent = `✅ Berhasil mengimpor ${rowsToUpsert.length} kontrak AI dari "${file.name}".`;
    await muatSemuaData();
  } catch (err) {
    banner.textContent = `❌ Gagal upload AI: ${err.message}`;
  } finally {
    event.target.value = '';
  }
}

cekSesiLogin();
