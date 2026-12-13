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
  // Format YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  // Format DD/MM/YYYY atau DD-MM-YYYY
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

function bukaModalEditVIP(submissionNo) {
  const row = window.dataVIP.find(r => r.submission_number === submissionNo);
  if (!row) return;

  const isVendor = userProfile.role === 'vendor';
  const { updateStatus } = tentukanStatusBPM(row);
  const namaApprover = cariNamaStatusApproval(updateStatus, row.requestor);

  document.getElementById('edit-modal-title').textContent = `Edit Transaksi VIP: ${submissionNo}`;
  const form = document.getElementById('edit-modal-form');

  form.innerHTML = `
    <div class="rounded-xl border border-sky-500/40 bg-sky-950/30 p-3.5 mb-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-[10px] font-bold uppercase tracking-wider text-sky-400">Update Status (BPM VIP)</div>
          <div class="mt-0.5 text-sm font-extrabold text-white">${updateStatus}</div>
        </div>
        <div class="text-right">
          <div class="text-[10px] font-bold uppercase tracking-wider text-amber-400">Status Approval (Tujuan Tindak Lanjut)</div>
          <div class="mt-0.5 text-xs font-extrabold text-amber-200">${namaApprover}</div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div>
        <label class="text-zinc-400">Requestor (User Submit)</label>
        <input type="text" id="ed-vip-requestor" value="${cleanVal(row.requestor)}" ${isVendor ? 'disabled' : ''} class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white disabled:opacity-50" />
      </div>
      <div>
        <label class="text-zinc-400">Status Approval (Tujuan)</label>
        <input type="text" id="ed-vip-approval" value="${cleanVal(row.status_approval) || namaApprover}" ${isVendor ? 'disabled' : ''} class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-amber-300 font-semibold disabled:opacity-60" />
      </div>
      <div>
        <label class="text-zinc-400">Vendor Name</label>
        <input type="text" id="ed-vip-vendor" value="${cleanVal(row.vendor_name)}" ${isVendor ? 'disabled' : ''} class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white disabled:opacity-50" />
      </div>
      <div>
        <label class="text-zinc-400">Jumlah Tagihan Sesudah PPN (Rp)</label>
        <input type="number" id="ed-vip-nilai" value="${Number(row.jumlah_tagihan_sesudah_ppn) || 0}" ${isVendor ? 'disabled' : ''} class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white disabled:opacity-50" />
      </div>
      <div>
        <label class="text-zinc-400">Latest Submission Status</label>
        <input type="text" id="ed-vip-latest" value="${cleanVal(row.latest_submission_status)}" ${isVendor ? 'disabled' : ''} class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white disabled:opacity-50" />
      </div>
      <div>
        <label class="text-zinc-400">Hardcopy Submission Status</label>
        <input type="text" id="ed-vip-hardcopy" value="${cleanVal(row.hardcopy_submission_status)}" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white" />
      </div>
      <div>
        <label class="text-zinc-400">Tax Verification Status</label>
        <input type="text" id="ed-vip-tax" value="${cleanVal(row.tax_verification_status)}" ${isVendor ? 'disabled' : ''} class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white disabled:opacity-50" />
      </div>
      <div>
        <label class="text-zinc-400">Status Pemberkasan Vendor</label>
        <select id="ed-vip-berkas" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white">
          <option value="${cleanVal(row.status_pemberkasan)}">${cleanVal(row.status_pemberkasan) || '-- Pilih Status Pemberkasan --'}</option>
          <option value="Lengkap & Sudah Diserahkan">Lengkap & Sudah Diserahkan</option>
          <option value="Proses Perbaikan Berkas">Proses Perbaikan Berkas</option>
          <option value="Menunggu TTD / BASTP">Menunggu TTD / BASTP</option>
          <option value="Selesai / Terbayar">Selesai / Terbayar</option>
        </select>
      </div>
    </div>
    <div>
      <label class="text-zinc-400">Catatan Progres / Keterangan Tambahan</label>
      <textarea id="ed-vip-catatan" rows="2" class="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-white">${cleanVal(row.catatan_tambahan)}</textarea>
    </div>
    <div class="flex justify-end gap-2 pt-3">
      <button type="button" onclick="tutupEditModal()" class="rounded-lg bg-zinc-800 px-4 py-2 text-zinc-300">Batal</button>
      <button type="submit" class="rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500">Simpan & Kirim Notif</button>
    </div>
  `;

  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const updates = {
      hardcopy_submission_status: document.getElementById('ed-vip-hardcopy').value.trim(),
      status_pemberkasan: document.getElementById('ed-vip-berkas').value.trim(),
      catatan_tambahan: document.getElementById('ed-vip-catatan').value.trim(),
      updated_by: userProfile.username,
      updated_at: new Date().toISOString()
    };

    if (!isVendor) {
      updates.requestor = document.getElementById('ed-vip-requestor').value.trim();
      updates.vendor_name = document.getElementById('ed-vip-vendor').value.trim();
      updates.jumlah_tagihan_sesudah_ppn = Number(document.getElementById('ed-vip-nilai').value) || 0;
      updates.latest_submission_status = document.getElementById('ed-vip-latest').value.trim();
      updates.tax_verification_status = document.getElementById('ed-vip-tax').value.trim();
    }

    const rowPreview = { ...row, ...updates };
    const bpmBaru = tentukanStatusBPM(rowPreview);
    updates.status_approval = !isVendor
      ? (document.getElementById('ed-vip-approval').value.trim() || cariNamaStatusApproval(bpmBaru.updateStatus, rowPreview.requestor))
      : cariNamaStatusApproval(bpmBaru.updateStatus, rowPreview.requestor);

    const perubahan = [];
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
        tax_verification_status: taxSt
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

    // Deteksi baris header dengan aman (menghindari elemen undefined di ExcelJS)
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

    // Pemetaan indeks kolom (1-based) secara aman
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
