const SUPABASE_URL = 'https://zhorrsjhbdfegjqglicr.supabase.co';
const SUPABASE_ANON_KEY = 'PASTE_LEGACY_ANON_KEY_EYJ_ANDA_DISINI';
const DOMAIN_INTERNAL = '@mbo.local';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentUser = null;
let userProfile = { role: 'manajemen', vendor_name: null, username: '' };
let dataAsli = [];
let dataTampil = [];
let jenisSidebarAktif = '';
let chartVipInstance = null;

const formatRp = (n) => 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');

setInterval(() => {
  const el = document.getElementById('clock-realtime');
  if (el) el.textContent = new Date().toLocaleString('id-ID');
}, 1000);

// =====================================================================
// 1. AUTENTIKASI & HAK AKSES (MANAJEMEN VS VENDOR)
// =====================================================================
async function cekSesiLogin() {
  const { data: { session } } = await db.auth.getSession();
  if (session && session.user) {
    await muatProfilRole(session.user);
  } else {
    kunciAplikasi();
  }
}

function kunciAplikasi() {
  document.getElementById('modal-login').classList.remove('hidden');
  document.getElementById('app-shell').classList.add('blur-sm', 'pointer-events-none', 'select-none');
}

async function muatProfilRole(user) {
  currentUser = user;
  const uname = (user.email || '').split('@')[0];

  const { data: roleRow } = await db
    .from('user_roles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  userProfile = roleRow || { role: 'manajemen', vendor_name: null, username: uname };

  const isVendor = userProfile.role === 'vendor';
  document.getElementById('badge-role').textContent = isVendor ? 'VENDOR' : 'MANAJEMEN';
  document.getElementById('badge-role').className = isVendor
    ? 'text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300'
    : 'text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400';

  document.getElementById('sidebar-username').textContent = userProfile.username || uname;
  document.getElementById('sidebar-vendor-info').textContent = isVendor
    ? `Khusus: ${userProfile.vendor_name || '-'}`
    : 'Akses Penuh • Semua Vendor';

  document.getElementById('btn-tambah-sub').classList.toggle('hidden', isVendor);
  document.getElementById('box-upload-template').classList.toggle('hidden', isVendor);

  document.getElementById('modal-login').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('blur-sm', 'pointer-events-none', 'select-none');

  await muatSemuaData();
}

async function prosesLogin(e) {
  e.preventDefault();
  const rawUser = document.getElementById('login-username').value.trim().toLowerCase();
  const email = rawUser.includes('@') ? rawUser : `${rawUser}${DOMAIN_INTERNAL}`;
  const password = document.getElementById('login-password').value;
  const errBox = document.getElementById('login-error');
  const btn = document.getElementById('btn-login');

  errBox.classList.add('hidden');
  btn.disabled = true;
  btn.textContent = 'Memverifikasi...';

  const { data, error } = await db.auth.signInWithPassword({ email, password });

  btn.disabled = false;
  btn.textContent = 'Masuk ke Sistem';

  if (error) {
    errBox.textContent = 'Username atau Password salah. Periksa kembali akun Anda.';
    errBox.classList.remove('hidden');
    return;
  }

  if (data.user) await muatProfilRole(data.user);
}

async function prosesLogout() {
  await db.auth.signOut();
  dataAsli = [];
  dataTampil = [];
  document.getElementById('login-password').value = '';
  kunciAplikasi();
}

// =====================================================================
// 2. NAVIGASI SIDEBAR KIRI
// =====================================================================
function bukaHalaman(nama) {
  ['dashboard', 'logsheet', 'template', 'bpm'].forEach(v => {
    document.getElementById('view-' + v).classList.add('hidden');
    const nav = document.getElementById('nav-' + v);
    if (nav) nav.className = 'nav-item w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-zinc-300 hover:bg-zinc-900 transition';
  });

  document.getElementById('view-' + nama).classList.remove('hidden');
  const aktifNav = document.getElementById('nav-' + nama);
  if (aktifNav) aktifNav.className = 'nav-item w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-emerald-600/15 text-emerald-400 border border-emerald-500/30 transition';

  const labels = {
    dashboard: 'Dashboard',
    logsheet: 'Logsheet Edit',
    template: 'Template VIP & Historis Upload',
    bpm: 'BPM & Panduan VIP'
  };
  document.getElementById('breadcrumb-aktif').textContent = labels[nama] || nama;

  if (nama === 'template') muatHistorisUpload();
  if (nama === 'logsheet') renderTabelLogsheet();
}

function toggleSubmenuProgram() {
  document.getElementById('submenu-program').classList.toggle('hidden');
  document.getElementById('icon-chevron-prog').classList.toggle('rotate-180');
}

function pilihProgramSidebar(jenis, btnEl) {
  jenisSidebarAktif = jenis;
  document.querySelectorAll('.prog-sub').forEach(b => {
    b.className = 'prog-sub w-full text-left px-2.5 py-1.5 rounded text-[11px] text-zinc-400 hover:text-white hover:bg-zinc-900';
  });
  if (btnEl) btnEl.className = 'prog-sub w-full text-left px-2.5 py-1.5 rounded text-[11px] text-emerald-400 bg-zinc-900/80';
  bukaHalaman('dashboard');
  terapkanFilter();
}

// =====================================================================
// 3. MUAT DATA MON VIP & RENDER KPI + GRAFIK
// =====================================================================
async function muatSemuaData() {
  const { data, error } = await db
    .from('monitoring_vip_mbo')
    .select('*')
    .order('submission_date', { ascending: false, nullsFirst: false })
    .order('id', { ascending: false });

  if (error) {
    document.getElementById('sync-status').textContent = 'Error DB: ' + error.message;
    return;
  }

  dataAsli = data || [];
  isiDropdownVendor(dataAsli);
  terapkanFilter();
  renderTabelLogsheet();
  document.getElementById('sync-status').textContent = 'Sync: ' + new Date().toLocaleTimeString('id-ID');
}

function isiDropdownVendor(rows) {
  const sel = document.getElementById('dash-filter-vendor');
  const lama = sel.value;
  const list = [...new Set(rows.map(r => r.vendor_name).filter(Boolean))].sort();
  sel.innerHTML = '<option value="">Semua Vendor Pelaksana</option>' +
    list.map(v => `<option value="${v}">${v}</option>`).join('');
  sel.value = lama;
}

function filterKartu(mode) {
  const selStatus = document.getElementById('dash-filter-status');
  if (mode === 'ALL') selStatus.value = '';
  if (mode === 'LUNAS') selStatus.value = 'Pembayaran Lunas';
  if (mode === 'REVISI') selStatus.value = 'Persetujuan User Perlu Diperiksa Kembali';
  terapkanFilter();
  bukaHalaman('logsheet');
}

function terapkanFilter() {
  const vFilter = document.getElementById('dash-filter-vendor').value;
  const sFilter = document.getElementById('dash-filter-status').value;
  const q = document.getElementById('dash-filter-search').value.toLowerCase();

  dataTampil = dataAsli.filter(r => {
    const okJenis = !jenisSidebarAktif || (r.transaction_type || '').toLowerCase().includes(jenisSidebarAktif.toLowerCase());
    const okVendor = !vFilter || r.vendor_name === vFilter;
    const okStatus = !sFilter || (r.latest_submission_status || '') === sFilter;
    const okSearch = !q ||
      (r.submission_number || '').toLowerCase().includes(q) ||
      (r.vendor_name || '').toLowerCase().includes(q) ||
      (r.invoice_no || '').toLowerCase().includes(q) ||
      (r.reference_agreement_no || '').toLowerCase().includes(q) ||
      (r.work_definition || '').toLowerCase().includes(q);
    return okJenis && okVendor && okStatus && okSearch;
  });

  renderKartuKPI(dataTampil);
  renderGrafikVip(dataTampil);
  renderProgressVendor(dataTampil);
}

function renderKartuKPI(rows) {
  const totNilai = rows.reduce((s, r) => s + (Number(r.jumlah_tagihan_sesudah_ppn) || 0), 0);

  const rowsLunas = rows.filter(r => (r.latest_submission_status || '').toLowerCase() === 'pembayaran lunas');
  const nilaiLunas = rowsLunas.reduce((s, r) => s + (Number(r.jumlah_tagihan_sesudah_ppn) || 0), 0);

  const rowsRevisi = rows.filter(r => {
    const st = (r.latest_submission_status || '').toLowerCase();
    const pb = (r.status_pemberkasan || '').toLowerCase();
    return st.includes('periksa kembali') || st.includes('diperbaharui') || pb.includes('tolak') || pb.includes('periksa kembali');
  });
  const nilaiRevisi = rowsRevisi.reduce((s, r) => s + (Number(r.jumlah_tagihan_sesudah_ppn) || 0), 0);

  const rowsProses = rows.filter(r => !rowsLunas.includes(r) && !rowsRevisi.includes(r));
  const nilaiProses = rowsProses.reduce((s, r) => s + (Number(r.jumlah_tagihan_sesudah_ppn) || 0), 0);

  const rowsTaxOk = rows.filter(r => (r.tax_verification_status || '').toLowerCase().includes('sudah diverifikasi'));

  const pctLunas = totNilai > 0 ? (nilaiLunas / totNilai) * 100 : 0;
  const pctProses = totNilai > 0 ? (nilaiProses / totNilai) * 100 : 0;
  const pctTax = rows.length > 0 ? (rowsTaxOk.length / rows.length) * 100 : 0;

  document.getElementById('card-lunas-rp').textContent = formatRp(nilaiLunas);
  document.getElementById('card-lunas-pkt').textContent = `${rowsLunas.length} SUBMISSION LUNAS`;
  document.getElementById('card-lunas-pct').textContent = `${pctLunas.toFixed(1)}%`;
  document.getElementById('bar-lunas').style.width = `${Math.min(100, pctLunas)}%`;

  document.getElementById('card-proses-rp').textContent = formatRp(nilaiProses);
  document.getElementById('card-proses-pkt').textContent = `${rowsProses.length} BERKAS ON PROCESS`;
  document.getElementById('card-proses-pct').textContent = `${pctProses.toFixed(1)}%`;
  document.getElementById('bar-proses').style.width = `${Math.min(100, pctProses)}%`;

  document.getElementById('card-total-rp').textContent = formatRp(totNilai);
  document.getElementById('card-total-pkt').textContent = `${rows.length} TOTAL SUBMISSION`;
  document.getElementById('card-tax-pct').textContent = `${pctTax.toFixed(1)}%`;
  document.getElementById('bar-tax').style.width = `${Math.min(100, pctTax)}%`;

  document.getElementById('card-revisi-pkt').textContent = rowsRevisi.length;
  document.getElementById('card-revisi-rp').textContent = `${formatRp(nilaiRevisi)} Perlu Revisi`;
}

function renderGrafikVip(rows) {
  const kategori = [
    { label: '1. Submit/Draft', match: ['Dokumen Tagihan Sudah Disubmit', 'Persetujuan User Sedang Didraf', 'Persetujuan User Sudah Didraf'] },
    { label: '2. Revisi/Tolak', match: ['Persetujuan User Perlu Diperiksa Kembali', 'Persetujuan User Perlu Diperbaharui'] },
    { label: '3. Verif/Setuju User', match: ['Persetujuan User Sudah Diverifikasi', 'Persetujuan User Sudah Disetujui', 'Rekomendasi Pembayaran Sudah Disetujui'] },
    { label: '4. Pusat & Settlement', match: ['Tagihan sudah Diverifikasi di Keuangan Pusat', 'Settlement Berhasil Diposting'] },
    { label: '5. Lunas', match: ['Pembayaran Lunas'] }
  ];

  const counts = kategori.map(k => rows.filter(r => k.match.includes(r.latest_submission_status)).length);

  const ctx = document.getElementById('chart-vip-status');
  if (chartVipInstance) chartVipInstance.destroy();

  chartVipInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: kategori.map(k => k.label),
      datasets: [{
        label: 'Jumlah Submission',
        data: counts,
        backgroundColor: ['#38bdf8', '#f43f5e', '#eab308', '#a855f7', '#10b981'],
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#a1a1aa', font: { size: 11 } }, grid: { display: false } },
        y: { ticks: { color: '#a1a1aa' }, grid: { color: '#27272a' } }
      }
    }
  });
}

function renderProgressVendor(rows) {
  const container = document.getElementById('vendor-progress-list');
  const mapV = {};

  rows.forEach(r => {
    const v = r.vendor_name || 'Internal / Non-Vendor (Kas Kecil & Restitusi)';
    if (!mapV[v]) mapV[v] = { total: 0, lunas: 0, revisi: 0, nilai: 0 };
    mapV[v].total += 1;
    mapV[v].nilai += Number(r.jumlah_tagihan_sesudah_ppn) || 0;
    const st = (r.latest_submission_status || '').toLowerCase();
    if (st === 'pembayaran lunas') mapV[v].lunas += 1;
    if (st.includes('periksa kembali') || st.includes('diperbaharui')) mapV[v].revisi += 1;
  });

  const entries = Object.entries(mapV).sort((a, b) => b[1].nilai - a[1].nilai);
  if (entries.length === 0) {
    container.innerHTML = `<div class="text-xs text-zinc-500 text-center py-8">Belum ada data pengajuan VIP.</div>`;
    return;
  }

  container.innerHTML = entries.map(([nama, stat]) => {
    const pct = stat.total > 0 ? Math.round((stat.lunas / stat.total) * 100) : 0;
    return `
      <div class="bg-black border border-zinc-800/90 rounded-lg p-3">
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold text-white truncate max-w-[60%]">${nama}</span>
          <span class="text-emerald-400 font-mono">${stat.lunas}/${stat.total} Lunas (${pct}%)</span>
        </div>
        <div class="flex items-center justify-between text-[11px] text-zinc-400 mt-1">
          <span>Total: ${formatRp(stat.nilai)}</span>
          <span class="${stat.revisi > 0 ? 'text-rose-400 font-semibold' : ''}">Revisi: ${stat.revisi} berkas</span>
        </div>
        <div class="w-full bg-zinc-900 h-1.5 rounded-full mt-2">
          <div class="bg-emerald-500 h-1.5 rounded-full" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

// =====================================================================
// 4. LOGSHEET EDIT (HAK AKSES VENDOR VS MANAJEMEN)
// =====================================================================
function badgeVipStatus(st) {
  const s = (st || '').toLowerCase();
  if (s === 'pembayaran lunas') return `<span class="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full text-[11px]">${st}</span>`;
  if (s.includes('periksa kembali') || s.includes('diperbaharui')) return `<span class="bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full text-[11px]">${st}</span>`;
  if (s.includes('settlement') || s.includes('pusat') || s.includes('disetujui')) return `<span class="bg-sky-500/20 text-sky-300 border border-sky-500/30 px-2 py-0.5 rounded-full text-[11px]">${st}</span>`;
  return `<span class="bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full text-[11px]">${st || '-'}</span>`;
}

function renderTabelLogsheet() {
  const q = (document.getElementById('log-search')?.value || '').toLowerCase();
  const tbody = document.getElementById('tbody-logsheet');

  const baseRows = dataTampil.length > 0 || document.getElementById('dash-filter-status').value || document.getElementById('dash-filter-vendor').value || jenisSidebarAktif
    ? dataTampil
    : dataAsli;

  const filtered = baseRows.filter(r =>
    !q ||
    (r.submission_number || '').toLowerCase().includes(q) ||
    (r.vendor_name || '').toLowerCase().includes(q) ||
    (r.reference_agreement_no || '').toLowerCase().includes(q) ||
    (r.work_definition || '').toLowerCase().includes(q) ||
    (r.invoice_no || '').toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="p-8 text-center text-zinc-500">Tidak ada baris VIP yang sesuai filter atau hak akses Anda.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.slice(0, 250).map(r => `
    <tr class="hover:bg-zinc-900/60 transition">
      <td class="p-3 whitespace-nowrap">
        <div class="font-mono text-[11px] text-sky-400">${r.submission_number || '-'}</div>
        <div class="text-[10px] text-zinc-500 mt-0.5">${r.submission_date || '-'}</div>
      </td>
      <td class="p-3">
        <div class="font-semibold text-zinc-200">${r.vendor_name || 'Internal / Non-Vendor'}</div>
        <div class="text-[10px] text-emerald-400">${r.transaction_type || '-'}</div>
      </td>
      <td class="p-3 max-w-xs">
        <div class="font-medium text-white line-clamp-2">${r.work_definition || r.reference_agreement_name || '-'}</div>
        <div class="text-[10px] font-mono text-zinc-500 mt-0.5">Inv: ${r.invoice_no || '-'} | Kontrak: ${r.reference_agreement_no || '-'}</div>
      </td>
      <td class="p-3 text-right font-mono text-emerald-400 whitespace-nowrap">${formatRp(r.jumlah_tagihan_sesudah_ppn)}</td>
      <td class="p-3 whitespace-nowrap">${badgeVipStatus(r.latest_submission_status)}</td>
      <td class="p-3">
        <div class="text-[11px] text-zinc-300">HC: ${r.hardcopy_submission_status || '-'}</div>
        <div class="text-[10px] text-zinc-400">Tax: ${r.tax_verification_status || '-'}</div>
      </td>
      <td class="p-3 max-w-[200px]">
        <div class="text-[11px] text-zinc-300 line-clamp-2">${r.status_pemberkasan || '-'}</div>
        <div class="text-[10px] text-amber-400">${r.status_approval ? 'PIC: ' + r.status_approval : ''}</div>
      </td>
      <td class="p-3 text-center">
        <button onclick="bukaModalEdit(${r.id})" class="bg-amber-600 hover:bg-amber-500 text-white font-semibold px-3 py-1.5 rounded-lg transition">
          Edit
        </button>
      </td>
    </tr>
  `).join('');
}

function bukaModalEdit(id) {
  const r = dataAsli.find(item => item.id === id);
  if (!r) return;

  const isVendor = userProfile.role === 'vendor';

  document.getElementById('edit-id').value = r.id;
  document.getElementById('edit-sub-label').textContent = `${r.submission_number || '-'} • ${r.transaction_type || '-'}`;
  document.getElementById('edit-judul-label').textContent = r.work_definition || r.reference_agreement_name || '-';
  document.getElementById('edit-vendor-label').textContent = `Vendor: ${r.vendor_name || '-'}`;

  document.getElementById('edit-invoice').value = r.invoice_no || '';
  document.getElementById('edit-kontrak').value = r.reference_agreement_no || '';
  document.getElementById('edit-latest-status').value = r.latest_submission_status || 'Dokumen Tagihan Sudah Disubmit';
  document.getElementById('edit-pemberkasan').value = r.status_pemberkasan || '';
  document.getElementById('edit-hardcopy').value = r.hardcopy_submission_status || '';
  document.getElementById('edit-tax').value = r.tax_verification_status || '';
  document.getElementById('edit-nilai').value = Number(r.jumlah_tagihan_sesudah_ppn) || 0;
  document.getElementById('edit-tgl-bayar').value = r.tanggal_pembayaran || '';
  document.getElementById('edit-approval').value = r.status_approval || '';
  document.getElementById('edit-catatan').value = r.catatan_tambahan || '';

  ['edit-nilai', 'edit-tgl-bayar', 'edit-approval'].forEach(fid => {
    const el = document.getElementById(fid);
    el.disabled = isVendor;
    el.classList.toggle('opacity-50', isVendor);
  });

  document.getElementById('modal-edit').classList.remove('hidden');
}

async function simpanEditLogsheet(e) {
  e.preventDefault();
  const id = Number(document.getElementById('edit-id').value);
  const isVendor = userProfile.role === 'vendor';

  const payload = {
    invoice_no: document.getElementById('edit-invoice').value.trim(),
    reference_agreement_no: document.getElementById('edit-kontrak').value.trim(),
    latest_submission_status: document.getElementById('edit-latest-status').value,
    status_pemberkasan: document.getElementById('edit-pemberkasan').value.trim(),
    hardcopy_submission_status: document.getElementById('edit-hardcopy').value || null,
    tax_verification_status: document.getElementById('edit-tax').value || null,
    catatan_tambahan: document.getElementById('edit-catatan').value.trim(),
    updated_by: userProfile.username,
    updated_at: new Date().toISOString()
  };

  if (!isVendor) {
    payload.jumlah_tagihan_sesudah_ppn = Number(document.getElementById('edit-nilai').value) || 0;
    payload.tanggal_pembayaran = document.getElementById('edit-tgl-bayar').value || null;
    payload.status_approval = document.getElementById('edit-approval').value.trim();
  }

  const { error } = await db.from('monitoring_vip_mbo').update(payload).eq('id', id);
  if (error) {
    alert('Gagal menyimpan perubahan: ' + error.message);
    return;
  }

  tutupModal('modal-edit');
  await muatSemuaData();
}

function bukaModalTambah() { document.getElementById('modal-tambah').classList.remove('hidden'); }
function tutupModal(id) { document.getElementById(id).classList.add('hidden'); }

async function simpanPengajuanBaru(e) {
  e.preventDefault();
  const payload = {
    submission_number: document.getElementById('add-sub').value.trim(),
    transaction_type: document.getElementById('add-type').value,
    vendor_name: document.getElementById('add-vendor').value.trim() || null,
    work_definition: document.getElementById('add-work').value.trim(),
    reference_agreement_name: document.getElementById('add-work').value.trim(),
    jumlah_tagihan_sesudah_ppn: Number(document.getElementById('add-nilai').value) || 0,
    submission_date: new Date().toISOString().slice(0, 10),
    latest_submission_status: 'Dokumen Tagihan Sudah Disubmit',
    status_pemberkasan: 'Pengajuan Tagihan Oleh Vendor',
    updated_by: userProfile.username
  };

  const { error } = await db.from('monitoring_vip_mbo').insert([payload]);
  if (error) { alert('Gagal menambah data: ' + error.message); return; }

  tutupModal('modal-tambah');
  e.target.reset();
  await muatSemuaData();
}

// =====================================================================
// 5. UPLOAD & DOWNLOAD TEMPLATE VIP (20 HEADER ASLI) + HISTORIS UPLOAD
// =====================================================================
const HEADER_TEMPLATE_VIP = [
  'Submission Number',
  'Transaction Type',
  'Vendor Name',
  'Requestor',
  'Pihak Berkontrak',
  'Dirpek',
  'Latest Submission Status',
  'Hardcopy Submission Status',
  'Tax Verification Status',
  'Submission Date',
  'Invoice No',
  'Reference Agreement No',
  'Reference Agreement Name',
  'Work Definition',
  '',
  'Jumlah Tagihan Sesudah PPN',
  'Tanggal Pembayaran',
  'Sumber Dana',
  'Status Pemberkasan',
  'Status Approval'
];

function konversiTanggalExcel(val) {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val)) return val.toISOString().slice(0, 10);
  if (typeof val === 'number' && val > 20000) {
    const utcDays = Math.floor(val - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    return !isNaN(d) ? d.toISOString().slice(0, 10) : null;
  }
  const str = String(val).trim();
  const parts = str.split(/[\/\-]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
    return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }
  return null;
}

function bersihkanAngka(val) {
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && val.result !== undefined) return Number(val.result) || 0;
  return Number(String(val || '0').replace(/[^0-9.-]/g, '')) || 0;
}

async function prosesUploadVip(event) {
  const file = event.target.files[0];
  if (!file) return;

  const banner = document.getElementById('upload-banner');
  banner.classList.remove('hidden');
  banner.textContent = `Membaca file "${file.name}"...`;

  try {
    const buffer = await file.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);

    const ws = wb.getWorksheet('Sheet1') || wb.worksheets[0];
    const mapUnik = new Map();

    ws.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const subNo = String(row.getCell(1).text || '').trim();
      if (!subNo) return;

      mapUnik.set(subNo, {
        submission_number: subNo,
        transaction_type: String(row.getCell(2).text || '').trim() || null,
        vendor_name: String(row.getCell(3).text || '').trim() || null,
        requestor: String(row.getCell(4).text || '').trim() || null,
        pihak_berkontrak: String(row.getCell(5).text || 'UID S2JB').trim(),
        dirpek: String(row.getCell(6).text || 'UID S2JB (UP3 Muara Bungo)').trim(),
        latest_submission_status: String(row.getCell(7).text || '').trim() || null,
        hardcopy_submission_status: String(row.getCell(8).text || '').trim() || null,
        tax_verification_status: String(row.getCell(9).text || '').trim() || null,
        submission_date: konversiTanggalExcel(row.getCell(10).value),
        invoice_no: String(row.getCell(11).text || '').trim() || null,
        reference_agreement_no: String(row.getCell(12).text || '').trim() || null,
        reference_agreement_name: String(row.getCell(13).text || '').trim() || null,
        work_definition: String(row.getCell(14).text || '').trim() || null,
        currency: String(row.getCell(15).text || 'IDR').trim() || 'IDR',
        jumlah_tagihan_sesudah_ppn: bersihkanAngka(row.getCell(16).value),
        tanggal_pembayaran: konversiTanggalExcel(row.getCell(17).value),
        sumber_dana: String(row.getCell(18).text || '').trim() || null,
        status_pemberkasan: String(row.getCell(19).text || '').trim() || null,
        status_approval: String(row.getCell(20).text || '').trim() || null,
        updated_by: userProfile.username,
        updated_at: new Date().toISOString()
      });
    });

    const rowsToUpsert = Array.from(mapUnik.values());
    if (rowsToUpsert.length === 0) {
      banner.textContent = '⚠️ Tidak ditemukan data valid dengan Submission Number pada file tersebut.';
      return;
    }

    for (let i = 0; i < rowsToUpsert.length; i += 100) {
      const batch = rowsToUpsert.slice(i, i + 100);
      const { error } = await db
        .from('monitoring_vip_mbo')
        .upsert(batch, { onConflict: 'submission_number' });
      if (error) throw error;
    }

    await db.from('upload_history').insert([{
      nama_file: file.name,
      jumlah_baris: rowsToUpsert.length,
      diupload_oleh: userProfile.username,
      role_pengupload: userProfile.role,
      keterangan: 'Sync Upsert MON VIP berhasil'
    }]);

    banner.textContent = `✅ Berhasil menyinkronkan ${rowsToUpsert.length} baris dari "${file.name}" dan mencatat ke Historis Upload.`;
    await muatSemuaData();
    await muatHistorisUpload();
  } catch (err) {
    banner.textContent = `❌ Gagal upload file: ${err.message}`;
  } finally {
    event.target.value = '';
  }
}

async function muatHistorisUpload() {
  const tbody = document.getElementById('tbody-historis');
  const { data, error } = await db
    .from('upload_history')
    .select('*')
    .order('id', { ascending: false })
    .limit(50);

  if (error || !data || data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-zinc-500">Belum ada riwayat upload file Excel.</td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(h => `
    <tr class="hover:bg-zinc-900/50">
      <td class="p-3 font-mono text-zinc-400">${new Date(h.created_at).toLocaleString('id-ID')}</td>
      <td class="p-3 font-medium text-white">${h.nama_file}</td>
      <td class="p-3 text-center font-bold text-emerald-400">${h.jumlah_baris} Baris</td>
      <td class="p-3 text-zinc-200">${h.diupload_oleh}</td>
      <td class="p-3 uppercase text-[10px] text-sky-400">${h.role_pengupload || '-'}</td>
      <td class="p-3 text-zinc-400">${h.keterangan || '-'}</td>
    </tr>
  `).join('');
}

async function unduhExcelVip(hanyaTemplateKosong = false) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Sheet1');

  const headerRow = ws.addRow(HEADER_TEMPLATE_VIP);
  headerRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E4E79' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  });

  if (!hanyaTemplateKosong && dataTampil.length > 0) {
    dataTampil.forEach(r => {
      const row = ws.addRow([
        r.submission_number || '',
        r.transaction_type || '',
        r.vendor_name || '',
        r.requestor || '',
        r.pihak_berkontrak || 'UID S2JB',
        r.dirpek || 'UID S2JB (UP3 Muara Bungo)',
        r.latest_submission_status || '',
        r.hardcopy_submission_status || '',
        r.tax_verification_status || '',
        r.submission_date || '',
        r.invoice_no || '',
        r.reference_agreement_no || '',
        r.reference_agreement_name || '',
        r.work_definition || '',
        r.currency || 'IDR',
        Number(r.jumlah_tagihan_sesudah_ppn) || 0,
        r.tanggal_pembayaran || '',
        r.sumber_dana || '',
        r.status_pemberkasan || '',
        r.status_approval || ''
      ]);
      row.getCell(16).numFmt = '#,##0';
    });
  }

  ws.columns.forEach(col => { col.width = 24; });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = hanyaTemplateKosong
    ? 'TEMPLATE_VIP_UP3_MBO.xlsx'
    : `REKAP_MON_VIP_UP3_MBO_${new Date().toISOString().slice(0, 10)}.xlsx`;
  link.click();
}

cekSesiLogin();
