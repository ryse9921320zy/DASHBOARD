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

// Generate atau ambil Device ID unik perangkat browser ini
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

// Pembersih teks aman untuk mencegah nilai [object Object]
function cleanVal(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') {
    if (v.result !== undefined) return String(v.result).trim();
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

// Jam Digital Real-time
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
  document.getElementById('info-vendor').textContent = data.role === 'vendor' ? `Khusus: ${data.vendor_name}` : 'Akses Penuh Manajemen'; document.getElementById('info-device').textContent = `Device: ${devId}`;

  // Isolasi tampilan khusus Vendor: sembunyikan seluruh elemen manajemen-only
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

  // 1. Muat Data VIP (Otomatis terfilter oleh RLS Supabase jika role = vendor)
  const resVip = await db.from('monitoring_vip_mbo').select('*').order('submission_date', { ascending: false });
  if (!resVip.error) window.dataVIP = resVip.data || [];

  renderDashboardVIP();
  renderTabelVIP();

  // 2. Muat Data AI, Audit Log & Upload History (Khusus Manajemen)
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
  ['dashboard', 'vip-list', 'ai-list', 'logsheet', 'template', 'bpm'].forEach(v => {
    const sec = document.getElementById(`view-${v}`); if (sec) sec.classList.add('hidden'); });  const target = document.getElementById(`view-${page}`);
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
  }
}

// ==================== EDIT MODAL, AUDIT LOGSHEET & TELEGRAM BOT ====================

async function kirimNotifikasiTelegram(pesanHtml) {
  if (!TELEGRAM_BOT_TOKEN || TELEGRAM_BOT_TOKEN.includes('MASUKKAN')) return;
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: pesanHtml, parse_mode: 'HTML' }) }); } catch (e) { console.warn('Gagal kirim notifikasi Telegram:', e); } }  async function catatAuditDanNotif(modul, recordKey, vendorName, perubahanList) { if (perubahanList.length === 0) return; const devId = getDeviceId(); const ua = navigator.userAgent.slice(0, 100);  const rowsLog = perubahanList.map(p => ({ modul, record_key: recordKey, vendor_name: vendorName \vert{}\vert{} '-', aksi: 'EDIT', field_diubah: p.field, nilai_lama: String(p.lama ?? '-'), nilai_baru: String(p.baru ?? '-'), diubah_oleh: userProfile.username, role_pengubah: userProfile.role, device_id: devId, user_agent: ua }));  await db.from('audit_log_mbo').insert(rowsLog);  const rincianText = perubahanList.map(p => `• <b>${p.field}</b>: <code>${p.lama \vert{}\vert{} '-'}</code> ➔ <code>${p.baru || '-'}</code>`).join('\n');
  const waktuWib = new Date().toLocaleString('id-ID');
  const pesanTg =
    `🔔 <b>UPDATE MONITORING ${modul} - UP3 MUARA BUNGO</b>\n` +
    `📌 <b>No Ref:</b> <code>${recordKey}</code>\n` + `🏢 <b>Vendor:</b> ${vendorName || '-'}\n` +
    `👤 <b>Oleh:</b> ${userProfile.username} (${userProfile.role.toUpperCase()})\n` +
    `💻 <b>Device ID:</b> <code>${devId}</code>\n` + `🕒 <b>Waktu:</b> ${waktuWib} WIB\n\n` +
    `<b>Perubahan Data:</b>\n${rincianText}`;

  await kirimNotifikasiTelegram(pesanTg);
}

function tutupEditModal() {
  document.getElementById('edit-modal').classList.add('hidden');
}

// Modal Edit VIP (Menampilkan Nama Status Approval BPM & Posisi Approver saat ini)
function bukaModalEditVIP(submissionNo) {
  const row = window.dataVIP.find(r => r.submission_number === submissionNo);
  if (!row) return;

  const isVendor = userProfile.role === 'vendor';
  const { updateStatus } = tentukanStatusBPM(row);

  // Tentukan nama/posisi Approver berdasarkan Status BPM
  const lowSt = updateStatus.toLowerCase();
  let posisiApproval = 'Vendor Pelaksana';
  if (lowSt.includes('terbayar')) posisiApproval = 'Selesai (Keuangan Pusat — Lunas)';
  else if (lowSt.includes('pusat')) posisiApproval = 'Keuangan Pusat';
  else if (lowSt.includes('uid')) posisiApproval = 'Approval UID S2JB';
  else if (lowSt.includes('mup3')) posisiApproval = 'Manager UP3 (MUP3)';
  else if (lowSt.includes('asman')) posisiApproval = 'Asman Terkait / Asman KU';
  else if (lowSt.includes('tax')) posisiApproval = 'Tax Admin (Keuangan Unit)';
  else if (lowSt.includes('user tl') || lowSt.includes('persetujuan user')) posisiApproval = 'User TL / Pengawas Pekerjaan';
  else if (lowSt.includes('hardcopy')) posisiApproval = 'Loket Keuangan Unit (KU)';

  document.getElementById('edit-modal-title').textContent = `Edit Transaksi VIP: ${submissionNo}`;
  const form = document.getElementById('edit-modal-form');

  form.innerHTML = `
    <div class="rounded-xl border border-sky-500/40 bg-sky-950/30 p-3.5 mb-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-[10px] font-bold uppercase tracking-wider text-sky-400">Nama Status Approval (BPM VIP)</div>
          <div class="mt-0.5 text-sm font-extrabold text-white">${
