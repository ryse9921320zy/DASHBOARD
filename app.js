const SUPABASE_URL = 'https://zhorrsjhbdfegjqglicr.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpob3Jyc2poYmRmZWdqcWdsaWNyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY4NzQ2MDAsImV4cCI6MjA4MjQ1MDYwMH0.gQ7B5Z8B3W6d8S4k2L9m0N7p3Q1r5T8v2W4x6Y9z1A';

const db =
  typeof window.supabase !== 'undefined'
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : undefined;

window.dataVIP = [];
window.dataAI = [];
window.dataApproval = [];
window.dataLogsheet = [];
window.dataUploadHistory = [];
window.currentSession = {
  loggedIn: true,
  username: '14mbo.ku',
  role: 'manajemen',
  vendor_name: 'Akses Penuh Manajemen'
};
window.activeVipSubFilter = 'ALL';
window.activeAiSubFilter = 'ALL';

function getDeviceId() {
  let id = localStorage.getItem('ryse_vip_device_id');
  if (!id) {
    id = 'DEV-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    localStorage.setItem('ryse_vip_device_id', id);
  }
  return id;
}

function escAppJs(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function updateSessionUI() {
  const s = window.currentSession || {};
  const role = String(s.role || 'manajemen').toLowerCase();
  const isVendor = role === 'vendor';

  const badgeRole = document.getElementById('badge-role');
  const infoUser = document.getElementById('info-username');
  const infoVendor = document.getElementById('info-vendor');
  const infoDevice = document.getElementById('info-device');

  if (badgeRole) badgeRole.textContent = role.toUpperCase();
  if (infoUser) infoUser.textContent = s.username || '-';
  if (infoVendor) infoVendor.textContent = s.vendor_name || '-';
  if (infoDevice) infoDevice.textContent = `Device: ${getDeviceId()}`;

  document.querySelectorAll('.manajemen-only').forEach((el) => {
    if (isVendor) el.classList.add('hidden');
    else el.classList.remove('hidden');
  });

  const loginModal = document.getElementById('login-modal');
  if (loginModal && s.loggedIn) {
    loginModal.classList.add('hidden');
  }
}

function toggleSubmenu(id) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('hidden');
}

function bukaHalaman(pageKey, subFilter = null) {
  const views = [
    'view-dashboard',
    'view-vip-list',
    'view-ai-list',
    'view-logsheet',
    'view-template',
    'view-master-approval',
    'view-bpm'
  ];
  views.forEach((v) => document.getElementById(v)?.classList.add('hidden'));

  const targetMap = {
    dashboard: 'view-dashboard',
    'vip-list': 'view-vip-list',
    'ai-list': 'view-ai-list',
    logsheet: 'view-logsheet',
    template: 'view-template',
    'master-approval': 'view-master-approval',
    bpm: 'view-bpm'
  };

  const targetViewId = targetMap[pageKey] || 'view-dashboard';
  document.getElementById(targetViewId)?.classList.remove('hidden');

  const bc = document.getElementById('breadcrumb');
  if (bc) bc.innerHTML = `Home / <span class="text-white font-semibold">${escAppJs(pageKey.toUpperCase())}</span>`;

  if (pageKey === 'vip-list') {
    if (subFilter !== null) window.activeVipSubFilter = subFilter;
    const titleEl = document.getElementById('vip-list-title');
    if (titleEl) {
      titleEl.textContent =
        subFilter && subFilter !== 'ALL' && !subFilter.startsWith('FILTER_')
          ? `Detail Transaksi VIP • ${subFilter}`
          : 'Detail Transaksi Monitoring VIP';
    }
    if (typeof renderTabelVIP === 'function') renderTabelVIP();
  } else if (pageKey === 'ai-list') {
    if (subFilter !== null) window.activeAiSubFilter = subFilter;
    if (typeof renderTabelAI === 'function') renderTabelAI();
  } else if (pageKey === 'logsheet') {
    renderLogsheet();
  } else if (pageKey === 'master-approval') {
    if (typeof renderTabelMasterApproval === 'function') renderTabelMasterApproval();
  } else if (pageKey === 'bpm') {
    if (typeof renderBpmMatrixTable === 'function') renderBpmMatrixTable();
  } else if (pageKey === 'dashboard') {
    if (typeof renderDashboardVIP === 'function') renderDashboardVIP();
    if (typeof renderDashboardAI === 'function') renderDashboardAI();
  }
}

function switchDashboardTab(tab) {
  const vipPanel = document.getElementById('panel-dash-vip');
  const aiPanel = document.getElementById('panel-dash-ai');
  const btnVip = document.getElementById('tab-dash-vip');
  const btnAi = document.getElementById('tab-dash-ai');

  if (tab === 'ai') {
    vipPanel?.classList.add('hidden');
    aiPanel?.classList.remove('hidden');
    btnAi?.classList.remove('bg-zinc-900', 'text-zinc-300');
    btnAi?.classList.add('bg-sky-500', 'text-white');
    btnVip?.classList.remove('bg-sky-500', 'text-white');
    btnVip?.classList.add('bg-zinc-900', 'text-zinc-300');
    if (typeof renderDashboardAI === 'function') renderDashboardAI();
  } else {
    aiPanel?.classList.add('hidden');
    vipPanel?.classList.remove('hidden');
    btnVip?.classList.remove('bg-zinc-900', 'text-zinc-300');
    btnVip?.classList.add('bg-sky-500', 'text-white');
    btnAi?.classList.remove('bg-sky-500', 'text-white');
    btnAi?.classList.add('bg-zinc-900', 'text-zinc-300');
    if (typeof renderDashboardVIP === 'function') renderDashboardVIP();
  }
}

function bukaDashboardAI() {
  bukaHalaman('dashboard');
  switchDashboardTab('ai');
}

function tutupEditModal() {
  if (typeof sembunyikanVipRocketWorkspace === 'function') sembunyikanVipRocketWorkspace();
  const modal = document.getElementById('edit-modal');
  const form = document.getElementById('edit-modal-form');
  if (modal) modal.classList.add('hidden');
  if (form) {
    form.innerHTML = '';
    form.onsubmit = null;
  }
}

function logoutSistem() {
  window.currentSession = { loggedIn: false, username: '-', role: '-', vendor_name: '-' };
  document.getElementById('login-modal')?.classList.remove('hidden');
}

async function catatLogsheet(modul, refNo, vendorName, kolom, nilaiLama, nilaiBaru) {
  const entry = {
    waktu_wib: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
    modul,
    ref_no: refNo || '-',
    vendor_name: vendorName || '-',
    kolom_diubah: kolom || '-',
    nilai_lama: String(nilaiLama ?? '-'),
    nilai_baru: String(nilaiBaru ?? '-'),
    user_role: `${window.currentSession?.username || '-'} (${window.currentSession?.role || '-'})`,
    device_info: `${getDeviceId()} • ${navigator.platform || 'Web'}`
  };
  window.dataLogsheet.unshift(entry);
  if (typeof db !== 'undefined') {
    await db.from('logsheet_audit_mbo').insert([entry]).catch(() => {});
  }
}

function renderLogsheet() {
  const tbody = document.getElementById('tbody-logsheet');
  if (!tbody) return;
  const q = String(document.getElementById('logsheet-search')?.value || '').trim().toLowerCase();

  const rows = (window.dataLogsheet || []).filter((r) => {
    if (!q) return true;
    return Object.values(r).join(' ').toLowerCase().includes(q);
  });

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="p-5 text-center text-zinc-400">Belum ada log perubahan tercatat.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr class="hover:bg-zinc-800/40">
        <td class="p-3 font-mono text-zinc-400">${escAppJs(r.waktu_wib || '-')}</td>
        <td class="p-3 font-semibold text-sky-300">${escAppJs(r.modul || '-')}</td>
        <td class="p-3 font-mono text-zinc-200">${escAppJs(r.ref_no || '-')}</td>
        <td class="p-3 text-zinc-300">${escAppJs(r.vendor_name || '-')}</td>
        <td class="p-3 text-amber-300">${escAppJs(r.kolom_diubah || '-')}</td>
        <td class="p-3 text-rose-300">${escAppJs(r.nilai_lama || '-')}</td>
        <td class="p-3 text-emerald-300">${escAppJs(r.nilai_baru || '-')}</td>
        <td class="p-3 text-zinc-300">${escAppJs(r.user_role || '-')}</td>
        <td class="p-3 font-mono text-zinc-500">${escAppJs(r.device_info || '-')}</td>
      </tr>
    `
    )
    .join('');
}

async function kirimNotifKolektifTelegram(tipe) {
  const statusEl = document.getElementById('notif-telegram-status');
  if (statusEl) statusEl.textContent = `Mengirim notifikasi ${tipe} ke Telegram...`;
  try {
    const res = await fetch('https://zhorrsjhbdfegjqglicr.supabase.co/functions/v1/telegram-ryse-bot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'notif_kolektif', target: tipe })
    });
    if (statusEl) {
      statusEl.textContent = res.ok
        ? `Notifikasi kolektif ${tipe} terkirim.`
        : `Gagal mengirim notifikasi ${tipe}.`;
    }
  } catch (err) {
    if (statusEl) statusEl.textContent = `Error notif ${tipe}: ${err.message}`;
  }
}

async function muatSemuaData(silent = false) {
  if (!db) return;
  try {
    const [vipRes, aiRes, appRes, logRes] = await Promise.allSettled([
      db.from('monitoring_vip_mbo').select('*').order('submission_date', { ascending: false }),
      db.from('monitoring_ai_mbo').select('*'),
      db.from('master_approval_vip').select('*'),
      db.from('logsheet_audit_mbo').select('*').limit(100)
    ]);

    if (vipRes.status === 'fulfilled' && !vipRes.value.error) {
      window.dataVIP = vipRes.value.data || [];
    }
    if (aiRes.status === 'fulfilled' && !aiRes.value.error) {
      window.dataAI = aiRes.value.data || [];
    }
    if (appRes.status === 'fulfilled' && !appRes.value.error) {
      window.dataApproval = appRes.value.data || [];
    }
    if (logRes.status === 'fulfilled' && !logRes.value.error && Array.isArray(logRes.value.data)) {
      window.dataLogsheet = logRes.value.data;
    }

    if (typeof renderDashboardVIP === 'function') renderDashboardVIP();
    if (typeof renderDashboardAI === 'function') renderDashboardAI();
    if (typeof renderTabelVIP === 'function') renderTabelVIP();
    if (typeof renderTabelAI === 'function') renderTabelAI();
    if (typeof renderTabelMasterApproval === 'function') renderTabelMasterApproval();
    if (typeof renderBpmMatrixTable === 'function') renderBpmMatrixTable();
    renderLogsheet();

    const syncEl = document.getElementById('sync-time');
    if (syncEl) {
      const nowWib = new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' });
      syncEl.textContent = `Sync: ${nowWib} WIB`;
    }
  } catch (err) {
    if (!silent) console.error('Gagal memuat data:', err);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  updateSessionUI();

  const clockEl = document.getElementById('live-clock');
  if (clockEl) {
    const tick = () => {
      clockEl.textContent = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
    };
    tick();
    setInterval(tick, 1000);
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const uname = document.getElementById('login-username')?.value.trim() || '14mbo.ku';
      window.currentSession = {
        loggedIn: true,
        username: uname,
        role: uname.toLowerCase().includes('vendor') ? 'vendor' : 'manajemen',
        vendor_name: uname.toLowerCase().includes('vendor') ? uname : 'Akses Penuh Manajemen'
      };
      updateSessionUI();
      muatSemuaData();
    });
  }

  muatSemuaData();
});
