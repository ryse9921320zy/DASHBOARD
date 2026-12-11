const SUPABASE_URL = 'https://zhorrsjhbdfegjqglicr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpob3Jyc2poYmRmZWdqcWdsaWNyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3ODk5MjAsImV4cCI6MjExMjM2NTkyMH0.R6KHEWBfRwMyC03UuqViUtbB0WfWdMTDt5rRfNiJ-Yg';
const DOMAIN_INTERNAL = '@mbo.local';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentUser = null;
let userProfile = { role: 'manajemen', vendor_name: null, username: '' };

let dataVipAsli = [];
let dataVipTampil = [];
let subVipAktif = '';

let dataAiAsli = [];
let dataAiTampil = [];
let subAiAktif = '';

let modeDashboard = 'VIP';
let tabLogsheet = 'VIP';
let chartVipInstance = null;
let chartAiInstance = null;

const formatRp = (n) => 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');

setInterval(() => {
  const el = document.getElementById('clock-realtime');
  if (el) el.textContent = new Date().toLocaleString('id-ID');
}, 1000);

// =====================================================================
// 1. AUTENTIKASI & ROLE (MANAJEMEN VS VENDOR)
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
  document.getElementById('box-upload-vip').classList.toggle('hidden', isVendor);
  document.getElementById('box-upload-ai').classList.toggle('hidden', isVendor);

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
    errBox.textContent = 'Username atau Password salah.';
    errBox.classList.remove('hidden');
    return;
  }

  if (data.user) await muatProfilRole(data.user);
}

async function prosesLogout() {
  await db.auth.signOut();
  dataVipAsli = [];
  dataAiAsli = [];
  document.getElementById('login-password').value = '';
  kunciAplikasi();
}

// =====================================================================
// 2. NAVIGASI SIDEBAR & SUB-MENU
// =====================================================================
function toggleSubmenu(subId, chevId) {
  document.getElementById(subId).classList.toggle('hidden');
  document.getElementById(chevId).classList.toggle('rotate-180');
}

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
    dashboard: modeDashboard === 'AI' ? 'Dashboard • Monitoring AI' : 'Dashboard • Monitoring VIP',
    logsheet: 'Logsheet Edit',
    template: 'Template & Historis Upload',
    bpm: 'BPM & Panduan VIP'
  };
  document.getElementById('breadcrumb-aktif').textContent = labels[nama] || nama;

  if (nama === 'logsheet') renderLogsheetAktif();
}

function gantiModeDashboard(mode) {
  modeDashboard = mode;
  const isAi = mode === 'AI';
  document.getElementById('panel-dash-vip').classList.toggle('hidden', isAi);
  document.getElementById('panel-dash-ai').classList.toggle('hidden', !isAi);

  document.getElementById('tab-dash-vip').className = !isAi
    ? 'bg-sky-600 text-white text-xs font-semibold px-4 py-2 rounded-t-lg transition'
    : 'bg-zinc-900 text-zinc-400 hover:text-white text-xs font-semibold px-4 py-2 rounded-t-lg transition';

  document.getElementById('tab-dash-ai').className = isAi
    ? 'bg-emerald-600 text-white text-xs font-semibold px-4 py-2 rounded-t-lg transition'
    : 'bg-zinc-900 text-zinc-400 hover:text-white text-xs font-semibold px-4 py-2 rounded-t-lg transition';

  document.getElementById('breadcrumb-aktif').textContent = isAi
    ? 'Dashboard • Monitoring AI'
    : 'Dashboard • Monitoring VIP';

  if (isAi) terapkanFilterAi();
  else terapkanFilterVip();
}

function pilihSubVip(jenis, btnEl) {
  subVipAktif = jenis;
  document.querySelectorAll('.sub-vip').forEach(b => b.className = 'sub-vip w-full text-left px-2.5 py-1.5 rounded text-[11px] text-zinc-400 hover:text-white hover:bg-zinc-900');
  document.querySelectorAll('.sub-ai').forEach(b => b.className = 'sub-ai w-full text-left px-2.5 py-1.5 rounded text-[11px] text-zinc-400 hover:text-white hover:bg-zinc-900');
  if (btnEl) btnEl.className = 'sub-vip w-full text-left px-2.5 py-1.5 rounded text-[11px] text-emerald-400 bg-zinc-900/80';

  bukaHalaman('dashboard');
  gantiModeDashboard('VIP');
}

function pilihSubAi(program, btnEl) {
  subAiAktif = program;
  document.querySelectorAll('.sub-vip').forEach(b => b.className = 'sub-vip w-full text-left px-2.5 py-1.5 rounded text-[11px] text-zinc-400 hover:text-white hover:bg-zinc-900');
  document.querySelectorAll('.sub-ai').forEach(b => b.className = 'sub-ai w-full text-left px-2.5 py-1.5 rounded text-[11px] text-zinc-400 hover:text-white hover:bg-zinc-900');
  if (btnEl) btnEl.className = 'sub-ai w-full text-left px-2.5 py-1.5 rounded text-[11px] text-emerald-400 bg-zinc-900/80';

  bukaHalaman('dashboard');
  gantiModeDashboard('AI');
}

function bukaSubTemplate(bagian, btnEl) {
  bukaHalaman('template');

  document.querySelectorAll('.sub-tpl').forEach(b => b.className = 'sub-tpl w-full text-left px-2.5 py-1.5 rounded text-[11px] text-zinc-400 hover:text-white hover:bg-zinc-900');
  if (btnEl) btnEl.className = 'sub-tpl w-full text-left px-2.5 py-1.5 rounded text-[11px] text-emerald-400 bg-zinc-900/80';

  ['vip', 'ai', 'historis'].forEach(k => {
    document.getElementById('sec-tpl-' + k).classList.toggle('hidden', k !== bagian);
    const pill = document.getElementById('pill-tpl-' + k);
    if (pill) {
      pill.className = k === bagian
        ? 'bg-sky-600 text-white text-xs font-semibold px-4 py-2 rounded-lg'
        : 'bg-zinc-900 text-zinc-400 hover:text-white text-xs font-semibold px-4 py-2 rounded-lg';
    }
  });

  if (bagian === 'historis') muatHistorisUpload();
}

// =====================================================================
// 3. MUAT DATA VIP & AI DARI SUPABASE
// =====================================================================
async function muatSemuaData() {
  const [resVip, resAi] = await Promise.all([
    db.from('monitoring_vip_mbo').select('*').order('submission_date', { ascending: false, nullsFirst: false }).order('id', { ascending: false }),
    db.from('monitoring_ai_mbo').select('*').order('no_urut', { ascending: true, nullsFirst: false }).order('id', { ascending: true })
  ]);

  if (resVip.error) {
    document.getElementById('sync-status').textContent = 'Error DB VIP: ' + resVip.error.message;
    return;
  }

  dataVipAsli = resVip.data || [];
  dataAiAsli = resAi.data || [];

  isiDropdownVendorVip(dataVipAsli);
  isiDropdownVendorAi(dataAiAsli);

  terapkanFilterVip();
  terapkanFilterAi();
  renderLogsheetAktif();

  document.getElementById('sync-status').textContent = 'Sync: ' + new Date().toLocaleTimeString('id-ID');
}

// =====================================================================
// 4. LOGIKA DASHBOARD MONITORING VIP
// =====================================================================
function isiDropdownVendorVip(rows) {
  const sel = document.getElementById('dash-filter-vendor');
  const lama = sel.value;
  const list = [...new Set(rows.map(r => r.vendor_name).filter(Boolean))].sort();
  sel.innerHTML = '<option value="">Semua Vendor Pelaksana</option>' + list.map(v => `<option value="${v}">${v}</option>`).join('');
  sel.value = lama;
}

function filterKartuVip(mode) {
  const selStatus = document.getElementById('dash-filter-status');
  if (mode === 'ALL') selStatus.value = '';
  if (mode === 'LUNAS') selStatus.value = 'Pembayaran Lunas';
  if (mode === 'REVISI') selStatus.value = 'Persetujuan User Perlu Diperiksa Kembali';
  terapkanFilterVip();
  gantiTabLogsheet('VIP');
  bukaHalaman('logsheet');
}

function terapkanFilterVip() {
  const vFilter = document.getElementById('dash-filter-vendor').value;
  const sFilter = document.getElementById('dash-filter-status').value;
  const q = document.getElementById('dash-filter-search').value.toLowerCase();

  dataVipTampil = dataVipAsli.filter(r => {
    const okJenis = !subVipAktif || (r.transaction_type || '').toLowerCase().includes(subVipAktif.toLowerCase());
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

  renderKartuVip(dataVipTampil);
  renderGrafikVip(dataVipTampil);
  renderProgressVendorVip(dataVipTampil);
}

function renderKartuVip(rows) {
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
      datasets: [{ label: 'Jumlah Submission', data: counts, backgroundColor: ['#38bdf8', '#f43f5e', '#eab308', '#a855f7', '#10b981'], borderRadius: 6 }]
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

function renderProgressVendorVip(rows) {
  const container = document.getElementById('vendor-progress-list');
  const mapV = {};
  rows.forEach(r => {
    const v = r.vendor_name || 'Internal / Non-Vendor';
    if (!mapV[v]) mapV[v] = { total: 0, lunas: 0, revisi: 0, nilai: 0 };
    mapV[v].total += 1;
    mapV[v].nilai += Number(r.jumlah_tagihan_sesudah_ppn) || 0;
    const st = (r.latest_submission_status || '').toLowerCase();
    if (st === 'pembayaran lunas') mapV[v].lunas += 1;
    if (st.includes('periksa kembali') || st.includes('diperbaharui')) mapV[v].revisi += 1;
  });

  const entries = Object.entries(mapV).sort((a, b) => b[1].nilai - a[1].nilai);
  if (entries.length === 0) {
    container.innerHTML = `<div class="text-xs text-zinc-500 text-center py-8">Belum ada data VIP.</div>`;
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
// 5. LOGIKA DASHBOARD MONITORING AI (SHEET UP3 MBO)
// =====================================================================
function isiDropdownVendorAi(rows) {
  const sel = document.getElementById('ai-filter-vendor');
  const lama = sel.value;
  const list = [...new Set(rows.map(r => r.vendor_name).filter(Boolean))].sort();
  sel.innerHTML = '<option value="">Semua Vendor Kontrak AI</option>' + list.map(v => `<option value="${v}">${v}</option>`).join('');
  sel.value = lama;
}

function terapkanFilterAi() {
  const jFilter = document.getElementById('ai-filter-jenis').value;
  const vFilter = document.getElementById('ai-filter-vendor').value;
  const q = document.getElementById('ai-filter-search').value.toLowerCase();

  dataAiTampil = dataAiAsli.filter(r => {
    const okProg = !subAiAktif || (r.program_utama || '').toLowerCase().includes(subAiAktif.toLowerCase());
    const okJenis = !jFilter || (r.jenis || '').toLowerCase() === jFilter.toLowerCase();
    const okVendor = !vFilter || r.vendor_name === vFilter;
    const okSearch = !q ||
      (r.no_prk || '').toLowerCase().includes(q) ||
      (r.no_kontrak || '').toLowerCase().includes(q) ||
      (r.uraian_pekerjaan || '').toLowerCase().includes(q) ||
      (r.vendor_name || '').toLowerCase().includes(q);
    return okProg && okJenis && okVendor && okSearch;
  });

  renderKartuAi(dataAiTampil);
  renderGrafikAi(dataAiTampil);
  renderProgramAi(dataAiTampil);
}

function renderKartuAi(rows) {
  const totKontrak = rows.reduce((s, r) => s + (Number(r.nilai_kontrak_setelah_amandemen) || Number(r.nilai_kontrak) || 0), 0);
  const totTagih = rows.reduce((s, r) => s + (Number(r.total_nilai_tagihan) || 0), 0);
  const totBayar = rows.reduce((s, r) => s + (Number(r.total_realisasi_bayar) || 0), 0);
  const totOut = rows.reduce((s, r) => s + (Number(r.nilai_outstanding) || Math.max(0, totTagih - totBayar)), 0);
  const totBelumTagih = rows.reduce((s, r) => s + (Number(r.nilai_belum_tertagih) || 0), 0);

  const cntBayar = rows.filter(r => (Number(r.total_realisasi_bayar) || 0) > 0).length;
  const cntTagih = rows.filter(r => (Number(r.total_nilai_tagihan) || 0) > 0).length;
  const avgFisik = rows.length > 0
    ? (rows.reduce((s, r) => s + ((Number(r.progres_fisik_pct) || 0) <= 1 ? (Number(r.progres_fisik_pct) || 0) * 100 : (Number(r.progres_fisik_pct) || 0)), 0) / rows.length)
    : 0;

  const pctBayar = totKontrak > 0 ? (totBayar / totKontrak) * 100 : 0;
  const pctTagih = totKontrak > 0 ? (totTagih / totKontrak) * 100 : 0;

  document.getElementById('ai-card-bayar-rp').textContent = formatRp(totBayar);
  document.getElementById('ai-card-bayar-pkt').textContent = `${cntBayar} KONTRAK TERBAYAR`;
  document.getElementById('ai-card-bayar-pct').textContent = `${pctBayar.toFixed(1)}%`;
  document.getElementById('ai-bar-bayar').style.width = `${Math.min(100, pctBayar)}%`;

  document.getElementById('ai-card-tagih-rp').textContent = formatRp(totTagih);
  document.getElementById('ai-card-tagih-pkt').textContent = `${cntTagih} KONTRAK TERTAGIH`;
  document.getElementById('ai-card-tagih-pct').textContent = `${pctTagih.toFixed(1)}%`;
  document.getElementById('ai-bar-tagih').style.width = `${Math.min(100, pctTagih)}%`;

  document.getElementById('ai-card-kontrak-rp').textContent = formatRp(totKontrak);
  document.getElementById('ai-card-kontrak-pkt').textContent = `${rows.length} PAKET KONTRAK`;
  document.getElementById('ai-card-fisik-pct').textContent = `${avgFisik.toFixed(1)}%`;
  document.getElementById('ai-bar-fisik').style.width = `${Math.min(100, avgFisik)}%`;

  document.getElementById('ai-card-out-rp').textContent = formatRp(totOut);
  document.getElementById('ai-card-belum-rp').textContent = `Belum Tertagih: ${formatRp(totBelumTagih)}`;
}

function renderGrafikAi(rows) {
  const mapP = {};
  rows.forEach(r => {
    const p = r.program_utama || 'Lainnya';
    if (!mapP[p]) mapP[p] = { kontrak: 0, bayar: 0 };
    mapP[p].kontrak += (Number(r.nilai_kontrak_setelah_amandemen) || Number(r.nilai_kontrak) || 0) / 1e9;
    mapP[p].bayar += (Number(r.total_realisasi_bayar) || 0) / 1e9;
  });

  const labels = Object.keys(mapP);
  const ctx = document.getElementById('chart-ai-program');
  if (chartAiInstance) chartAiInstance.destroy();

  chartAiInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Nilai Kontrak (Miliar)', data: labels.map(l => Number(mapP[l].kontrak.toFixed(2))), backgroundColor: '#38bdf8', borderRadius: 5 },
        { label: 'Realisasi Bayar (Miliar)', data: labels.map(l => Number(mapP[l].bayar.toFixed(2))), backgroundColor: '#10b981', borderRadius: 5 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#e4e4e7', font: { size: 11 } } } },
      scales: {
        x: { ticks: { color: '#a1a1aa', font: { size: 11 } }, grid: { display: false } },
        y: { ticks: { color: '#a1a1aa' }, grid: { color: '#27272a' } }
      }
    }
  });
}

function renderProgramAi(rows) {
  const container = document.getElementById('ai-program-list');
  const mapP = {};
  rows.forEach(r => {
    const p = r.program_utama || 'Lainnya';
    if (!mapP[p]) mapP[p] = { jml: 0, kontrak: 0, bayar: 0 };
    mapP[p].jml += 1;
    mapP[p].kontrak += Number(r.nilai_kontrak_setelah_amandemen) || Number(r.nilai_kontrak) || 0;
    mapP[p].bayar += Number(r.total_realisasi_bayar) || 0;
  });

  const entries = Object.entries(mapP).sort((a, b) => b[1].kontrak - a[1].kontrak);
  if (entries.length === 0) {
    container.innerHTML = `<div class="text-xs text-zinc-500 text-center py-8">Belum ada data kontrak AI.</div>`;
    return;
  }

  container.innerHTML = entries.map(([prog, st]) => {
    const pct = st.kontrak > 0 ? Math.round((st.bayar / st.kontrak) * 100) : 0;
    return `
      <div class="bg-black border border-zinc-800 rounded-lg p-3">
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold text-white">${prog} (${st.jml} Kontrak)</span>
          <span class="text-emerald-400 font-mono">${pct}% Terbayar</span>
        </div>
        <div class="flex items-center justify-between text-[11px] text-zinc-400 mt-1">
          <span>Kontrak: ${formatRp(st.kontrak)}</span>
          <span>Bayar: ${formatRp(st.bayar)}</span>
        </div>
        <div class="w-full bg-zinc-900 h-1.5 rounded-full mt-2">
          <div class="bg-sky-500 h-1.5 rounded-full" style="width: ${Math.min(100, pct)}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

function bukaLogsheetAi() {
  bukaHalaman('logsheet');
  gantiTabLogsheet('AI');
}

// =====================================================================
// 6. LOGSHEET EDIT (VIP & AI)
// =====================================================================
function gantiTabLogsheet(tab) {
  tabLogsheet = tab;
  const isAi = tab === 'AI';
  document.getElementById('box-tabel-vip').classList.toggle('hidden', isAi);
  document.getElementById('box-tabel-ai').classList.toggle('hidden', !isAi);

  document.getElementById('tab-log-vip').className = !isAi
    ? 'bg-sky-600 text-white text-xs font-semibold px-3.5 py-2 rounded-lg'
    : 'bg-zinc-900 text-zinc-400 hover:text-white text-xs font-semibold px-3.5 py-2 rounded-lg';

  document.getElementById('tab-log-ai').className = isAi
    ? 'bg-emerald-600 text-white text-xs font-semibold px-3.5 py-2 rounded-lg'
    : 'bg-zinc-900 text-zinc-400 hover:text-white text-xs font-semibold px-3.5 py-2 rounded-lg';

  renderLogsheetAktif();
}

function renderLogsheetAktif() {
  if (tabLogsheet === 'AI') renderTabelLogsheetAi();
  else renderTabelLogsheetVip();
}

function badgeVipStatus(st) {
  const s = (st || '').toLowerCase();
  if (s === 'pembayaran lunas' || s === 'terbayar') return `<span class="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full text-[11px]">${st}</span>`;
  if (s.includes('periksa kembali') || s.includes('diperbaharui') || s.includes('tolak')) return `<span class="bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full text-[11px]">${st}</span>`;
  return `<span class="bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full text-[11px]">${st || '-'}</span>`;
}

function renderTabelLogsheetVip() {
  const q = (document.getElementById('log-search')?.value || '').toLowerCase();
  const tbody = document.getElementById('tbody-logsheet');
  const filtered = dataVipTampil.filter(r =>
    !q ||
    (r.submission_number || '').toLowerCase().includes(q) ||
    (r.vendor_name || '').toLowerCase().includes(q) ||
    (r.reference_agreement_no || '').toLowerCase().includes(q) ||
    (r.work_definition || '').toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="p-8 text-center text-zinc-500">Tidak ada data VIP.</td></tr>`;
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
      </td>
      <td class="p-3 text-center">
        <button onclick="bukaModalEdit(${r.id})" class="bg-amber-600 hover:bg-amber-500 text-white font-semibold px-3 py-1.5 rounded-lg">Edit</button>
      </td>
    </tr>
  `).join('');
}

function renderTabelLogsheetAi() {
  const q = (document.getElementById('log-search')?.value || '').toLowerCase();
  const tbody = document.getElementById('tbody-logsheet-ai');
  const filtered = dataAiTampil.filter(r =>
    !q ||
    (r.no_kontrak || '').toLowerCase().includes(q) ||
    (r.no_prk || '').toLowerCase().includes(q) ||
    (r.vendor_name || '').toLowerCase().includes(q) ||
    (r.uraian_pekerjaan || '').toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="p-8 text-center text-zinc-500">Tidak ada data Monitoring AI (UP3 MBO).</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.slice(0, 250).map(r => {
    const fisik = (Number(r.progres_fisik_pct) || 0) <= 1 ? ((Number(r.progres_fisik_pct) || 0) * 100).toFixed(0) : (Number(r.progres_fisik_pct) || 0).toFixed(0);
    return `
      <tr class="hover:bg-zinc-900/60 transition">
        <td class="p-3 whitespace-nowrap">
          <div class="font-mono text-[11px] text-sky-400">${r.no_prk || '-'}</div>
          <div class="text-[10px] text-emerald-400">${r.program_utama || '-'} (${r.jenis || '-'})</div>
        </td>
        <td class="p-3">
          <div class="font-mono text-[11px] text-white">${r.no_kontrak || '-'}</div>
          <div class="text-[11px] text-zinc-400">${r.vendor_name || '-'}</div>
        </td>
        <td class="p-3 max-w-xs">
          <div class="text-white line-clamp-2">${r.uraian_pekerjaan || '-'}</div>
        </td>
        <td class="p-3 text-right font-mono text-sky-300 whitespace-nowrap">${formatRp(r.nilai_kontrak_setelah_amandemen || r.nilai_kontrak)}</td>
        <td class="p-3 text-center font-bold text-amber-400">${fisik}%</td>
        <td class="p-3 text-right whitespace-nowrap">
          <div class="text-zinc-300 text-[11px]">Tagih: ${formatRp(r.total_nilai_tagihan)}</div>
          <div class="text-emerald-400 font-mono text-[11px]">Bayar: ${formatRp(r.total_realisasi_bayar)}</div>
        </td>
        <td class="p-3">
          <div>${badgeVipStatus(r.proses_vip)}</div>
          <div class="text-[10px] text-zinc-400 mt-0.5">${r.status_berkas || '-'}</div>
        </td>
        <td class="p-3 text-center">
          <button onclick="bukaModalEditAi(${r.id})" class="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-3 py-1.5 rounded-lg">Edit</button>
        </td>
      </tr>
    `;
  }).join('');
}

function bukaModalEdit(id) {
  const r = dataVipAsli.find(item => item.id === id);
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
  if (error) { alert('Gagal menyimpan: ' + error.message); return; }

  tutupModal('modal-edit');
  await muatSemuaData();
}

function bukaModalEditAi(id) {
  const r = dataAiAsli.find(item => item.id === id);
  if (!r) return;
  const isVendor = userProfile.role === 'vendor';

  document.getElementById('ai-edit-id').value = r.id;
  document.getElementById('ai-edit-kontrak-label').textContent = `${r.no_kontrak} • ${r.no_prk || '-'}`;
  document.getElementById('ai-edit-judul-label').textContent = r.uraian_pekerjaan || '-';
  document.getElementById('ai-edit-vendor-label').textContent = `Vendor: ${r.vendor_name || '-'}`;

  const fVal = (Number(r.progres_fisik_pct) || 0) <= 1 ? (Number(r.progres_fisik_pct) || 0) * 100 : (Number(r.progres_fisik_pct) || 0);
  document.getElementById('ai-edit-fisik').value = fVal;
  document.getElementById('ai-edit-bastp').value = r.bastp_nomor || '';
  document.getElementById('ai-edit-subid').value = r.submission_id || '';
  document.getElementById('ai-edit-nilai-kontrak').value = Number(r.nilai_kontrak_setelah_amandemen || r.nilai_kontrak) || 0;
  document.getElementById('ai-edit-tagih').value = Number(r.total_nilai_tagihan) || 0;
  document.getElementById('ai-edit-bayar').value = Number(r.total_realisasi_bayar) || 0;
  document.getElementById('ai-edit-proses').value = r.proses_vip || '';
  document.getElementById('ai-edit-status-berkas').value = r.status_berkas || '';
  document.getElementById('ai-edit-kendala').value = r.kendala || '';

  ['ai-edit-nilai-kontrak', 'ai-edit-bayar'].forEach(fid => {
    const el = document.getElementById(fid);
    el.disabled = isVendor;
    el.classList.toggle('opacity-50', isVendor);
  });

  document.getElementById('modal-edit-ai').classList.remove('hidden');
}

async function simpanEditAi(e) {
  e.preventDefault();
  const id = Number(document.getElementById('ai-edit-id').value);
  const isVendor = userProfile.role === 'vendor';

  const kontrakVal = Number(document.getElementById('ai-edit-nilai-kontrak').value) || 0;
  const tagihVal = Number(document.getElementById('ai-edit-tagih').value) || 0;
  const bayarVal = Number(document.getElementById('ai-edit-bayar').value) || 0;

  const payload = {
    progres_fisik_pct: (Number(document.getElementById('ai-edit-fisik').value) || 0) / 100,
    bastp_nomor: document.getElementById('ai-edit-bastp').value.trim(),
    submission_id: document.getElementById('ai-edit-subid').value.trim(),
    total_nilai_tagihan: tagihVal,
    proses_vip: document.getElementById('ai-edit-proses').value.trim(),
    status_berkas: document.getElementById('ai-edit-status-berkas').value.trim(),
    kendala: document.getElementById('ai-edit-kendala').value.trim(),
    updated_by: userProfile.username,
    updated_at: new Date().toISOString()
  };

  if (!isVendor) {
    payload.nilai_kontrak_setelah_amandemen = kontrakVal;
    payload.total_realisasi_bayar = bayarVal;
    payload.nilai_outstanding = Math.max(0, tagihVal - bayarVal);
    payload.nilai_belum_tertagih = Math.max(0, kontrakVal - tagihVal);
  }

  const { error } = await db.from('monitoring_ai_mbo').update(payload).eq('id', id);
  if (error) { alert('Gagal menyimpan AI: ' + error.message); return; }

  tutupModal('modal-edit-ai');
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
// 7. UPLOAD & DOWNLOAD EXCEL VIP + AI + HISTORIS UPLOAD
// =====================================================================
const HEADER_TEMPLATE_VIP = [
  'Submission Number', 'Transaction Type', 'Vendor Name', 'Requestor', 'Pihak Berkontrak',
  'Dirpek', 'Latest Submission Status', 'Hardcopy Submission Status', 'Tax Verification Status',
  'Submission Date', 'Invoice No', 'Reference Agreement No', 'Reference Agreement Name',
  'Work Definition', '', 'Jumlah Tagihan Sesudah PPN', 'Tanggal Pembayaran', 'Sumber Dana',
  'Status Pemberkasan', 'Status Approval'
];

const HEADER_TEMPLATE_AI = [
  'NO', 'UNIT PRK', 'USER', 'NO PRK', 'PROGRAM UTAMA', 'JENIS', 'STATUS', 'NO KONTRAK',
  'TANGGAL AWAL KONTRAK', 'TANGGAL AKHIR KONTRAK', 'URAIAN PEKERJAAN', 'VENDOR',
  'NOMOR SAP VENDOR', 'NILAI KONTRAK', 'NILAI KONTRAK SETELAH AMANDEMEN', 'PROGRES FISIK (%)',
  'BASTP/BAPP', 'TOTAL NILAI TAGIHAN', 'TOTAL NILAI REALISASI BAYAR', 'NILAI OUTSTANDING',
  'NILAI BELUM TERTAGIH', 'PROSES VIP', 'SUBMISSION ID', 'STATUS BERKAS', 'KENDALA'
];

function konversiTanggalExcel(val) {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val)) return val.toISOString().slice(0, 10);
  if (typeof val === 'number' && val > 20000 && val < 90000) {
    const d = new Date(Math.floor(val - 25569) * 86400 * 1000);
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
  banner.textContent = `Membaca file VIP "${file.name}"...`;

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
      keterangan: 'Sync Upsert MON VIP berhasil'
    }]);

    banner.textContent = `✅ Berhasil mengimpor ${rowsToUpsert.length} data VIP dari "${file.name}".`;
    await muatSemuaData();
  } catch (err) {
    banner.textContent = `❌ Gagal upload VIP: ${err.message}`;
  } finally {
    event.target.value = '';
  }
}

async function prosesUploadAi(event) {
  const file = event.target.files[0];
  if (!file) return;
  const banner = document.getElementById('upload-banner');
  banner.classList.remove('hidden');
  banner.textContent = `Membaca file AI "${file.name}" (Sheet UP3 MBO)...`;

  try {
    const buffer = await file.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);
    const ws = wb.getWorksheet('UP3 MBO') || wb.worksheets[0];
    const mapUnik = new Map();

    ws.eachRow((row, rowNumber) => {
      if (rowNumber <= 3) return;
      const noKontrak = String(row.getCell(8).text || '').trim();
      if (!noKontrak) return;

      const nKontrak = bersihkanAngka(row.getCell(14).value);
      const nAmandemen = bersihkanAngka(row.getCell(15).value);
      const nSetelah = bersihkanAngka(row.getCell(19).value) || nAmandemen || nKontrak;
      const nTagih = bersihkanAngka(row.getCell(50).value);
      const nBayar = bersihkanAngka(row.getCell(51).value);

      mapUnik.set(noKontrak, {
        no_urut: Number(row.getCell(1).value) || rowNumber - 3,
        unit_prk: String(row.getCell(2).text || 'DSJB').trim(),
        user_unit: String(row.getCell(3).text || 'UP3 MUARA BUNGO').trim(),
        no_prk: String(row.getCell(4).text || '').trim() || null,
        program_utama: String(row.getCell(5).text || '').trim() || null,
        jenis: String(row.getCell(6).text || '').trim() || null,
        status_kontrak: String(row.getCell(7).text || '').trim() || null,
        no_kontrak: noKontrak,
        tgl_awal_kontrak: konversiTanggalExcel(row.getCell(9).value),
        tgl_akhir_kontrak: konversiTanggalExcel(row.getCell(10).value),
        uraian_pekerjaan: String(row.getCell(11).text || '').trim() || null,
        vendor_name: String(row.getCell(12).text || '').trim() || null,
        nomor_sap_vendor: String(row.getCell(13).text || '').trim() || null,
        nilai_kontrak: nKontrak,
        nilai_amandemen: nAmandemen,
        no_amandemen: String(row.getCell(16).text || '').trim() || null,
        nilai_kontrak_setelah_amandemen: nSetelah,
        target_fisik: bersihkanAngka(row.getCell(20).value),
        satuan_fisik: String(row.getCell(21).text || '').trim() || null,
        realisasi_fisik: bersihkanAngka(row.getCell(22).value),
        progres_fisik_pct: bersihkanAngka(row.getCell(23).value),
        bastp_nomor: String(row.getCell(24).text || '').trim() || null,
        total_nilai_tagihan: nTagih,
        total_realisasi_bayar: nBayar,
        progress_pembayaran_pct: bersihkanAngka(row.getCell(52).value),
        nilai_outstanding: bersihkanAngka(row.getCell(53).value) || Math.max(0, nTagih - nBayar),
        nilai_belum_tertagih: bersihkanAngka(row.getCell(54).value) || Math.max(0, nSetelah - nTagih),
        mdu_jasa: String(row.getCell(55).text || '').trim() || null,
        proses_vip: String(row.getCell(56).text || '').trim() || null,
        keterangan_vip: String(row.getCell(57).text || '').trim() || null,
        submission_id: String(row.getCell(59).text || '').trim() || null,
        progress_berkas: String(row.getCell(64).text || '').trim() || null,
        status_berkas: String(row.getCell(66).text || '').trim() || null,
        kendala: String(row.getCell(69).text || '').trim() || null,
        updated_by: userProfile.username,
        updated_at: new Date().toISOString()
      });
    });

    const rowsToUpsert = Array.from(mapUnik.values());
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
      keterangan: 'Sync Upsert Sheet UP3 MBO berhasil'
    }]);

    banner.textContent = `✅ Berhasil mengimpor ${rowsToUpsert.length} kontrak AI dari "${file.name}".`;
    await muatSemuaData();
  } catch (err) {
    banner.textContent = `❌ Gagal upload AI: ${err.message}`;
  } finally {
    event.target.value = '';
  }
}

async function muatHistorisUpload() {
  const tbody = document.getElementById('tbody-historis');
  const { data, error } = await db.from('upload_history').select('*').order('id', { ascending: false }).limit(50);

  if (error || !data || data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-zinc-500">Belum ada riwayat upload file Excel.</td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(h => `
    <tr class="hover:bg-zinc-900/50">
      <td class="p-3 font-mono text-zinc-400">${new Date(h.created_at).toLocaleString('id-ID')}</td>
      <td class="p-3"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${(h.modul || 'VIP') === 'AI' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-sky-500/20 text-sky-400'}">${h.modul || 'VIP'}</span></td>
      <td class="p-3 font-medium text-white">${h.nama_file}</td>
      <td class="p-3 text-center font-bold text-emerald-400">${h.jumlah_baris} Baris</td>
      <td class="p-3 text-zinc-200">${h.diupload_oleh}</td>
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

  if (!hanyaTemplateKosong && dataVipTampil.length > 0) {
    dataVipTampil.forEach(r => {
      ws.addRow([
        r.submission_number || '', r.transaction_type || '', r.vendor_name || '', r.requestor || '',
        r.pihak_berkontrak || 'UID S2JB', r.dirpek || 'UID S2JB (UP3 Muara Bungo)',
        r.latest_submission_status || '', r.hardcopy_submission_status || '',
        r.tax_verification_status || '', r.submission_date || '', r.invoice_no || '',
        r.reference_agreement_no || '', r.reference_agreement_name || '', r.work_definition || '',
        r.currency || 'IDR', Number(r.jumlah_tagihan_sesudah_ppn) || 0, r.tanggal_pembayaran || '',
        r.sumber_dana || '', r.status_pemberkasan || '', r.status_approval || ''
      ]);
    });
  }

  ws.columns.forEach(col => { col.width = 24; });
  const buffer = await wb.xlsx.writeBuffer();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  link.download = hanyaTemplateKosong ? 'TEMPLATE_VIP_UP3_MBO.xlsx' : `REKAP_MON_VIP_${new Date().toISOString().slice(0, 10)}.xlsx`;
  link.click();
}

async function unduhExcelAi(hanyaTemplateKosong = false) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('UP3 MBO');
  const headerRow = ws.addRow(HEADER_TEMPLATE_AI);
  headerRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  });

  if (!hanyaTemplateKosong && dataAiTampil.length > 0) {
    dataAiTampil.forEach((r, idx) => {
      ws.addRow([
        r.no_urut || idx + 1, r.unit_prk || 'DSJB', r.user_unit || 'UP3 MUARA BUNGO',
        r.no_prk || '', r.program_utama || '', r.jenis || '', r.status_kontrak || '',
        r.no_kontrak || '', r.tgl_awal_kontrak || '', r.tgl_akhir_kontrak || '',
        r.uraian_pekerjaan || '', r.vendor_name || '', r.nomor_sap_vendor || '',
        Number(r.nilai_kontrak) || 0, Number(r.nilai_kontrak_setelah_amandemen) || 0,
        Number(r.progres_fisik_pct) || 0, r.bastp_nomor || '',
        Number(r.total_nilai_tagihan) || 0, Number(r.total_realisasi_bayar) || 0,
        Number(r.nilai_outstanding) || 0, Number(r.nilai_belum_tertagih) || 0,
        r.proses_vip || '', r.submission_id || '', r.status_berkas || '', r.kendala || ''
      ]);
    });
  }

  ws.columns.forEach(col => { col.width = 24; });
  const buffer = await wb.xlsx.writeBuffer();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  link.download = hanyaTemplateKosong ? 'TEMPLATE_AI_UP3_MBO.xlsx' : `REKAP_MON_AI_${new Date().toISOString().slice(0, 10)}.xlsx`;
  link.click();
}

cekSesiLogin();
// Sembunyikan menu selain Dashboard, Monitoring VIP, dan BPM jika login sebagai 'vendor'
function terapkanTampilanVendor(role) {
  if (role !== 'vendor') return;

  // 1. Sembunyikan elemen spesifik berdasarkan ID (jika ada)
  ['nav-logsheet', 'tab-log-ai', 'nav-ai', 'nav-upload'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  // 2. Sembunyikan menu di dalam sidebar secara selektif (hanya elemen akhir tanpa membungkus seluruh sidebar)
  const sidebar = document.querySelector('aside');
  if (sidebar) {
    // Pastikan container utama sidebar tetap tampil
    sidebar.style.display = '';
    sidebar.querySelectorAll('div, nav').forEach(box => {
      if (box.querySelector('aside')) return;
    });

    sidebar.querySelectorAll('button, a, div, span, p').forEach(el => {
      // Lewati elemen yang memiliki banyak anak menu (pembungkus utama sidebar)
      if (el.querySelectorAll('button, a').length > 6) return;

      const teks = (el.textContent || '').trim().toUpperCase();
      if (
        teks === 'MONITORING AI' ||
        teks === 'TEMPLATE & HISTORIS' ||
        teks === 'LOGSHEET EDIT' ||
        teks === 'LOGSHEET EDIT EDIT' ||
        teks === 'PEMASARAN' ||
        teks === 'LISDES' ||
        teks === 'EFISIENSI DISTRIBUSI' ||
        teks === 'EVAKUASI DAYA & JTM' ||
        teks === 'KEANDALAN' ||
        teks === 'SEMUA PROGRAM AI' ||
        teks.startsWith('TEMPLATE & UPLOAD') ||
        teks.startsWith('HISTORIS UPLOAD')
      ) {
        const item = el.closest('button, a') || el;
        item.style.display = 'none';
        // Jika ini judul grup menu (seperti MONITORING AI), sembunyikan daftar submenu tepat di bawahnya
        if (
          (teks === 'MONITORING AI' || teks === 'TEMPLATE & HISTORIS') &&
          item.nextElementSibling &&
          item.nextElementSibling.querySelectorAll('button, a').length <= 6
        ) {
          item.nextElementSibling.style.display = 'none';
        }
      }
    });
  }

  // 3. Sembunyikan tab Monitoring AI & Logsheet AI di area konten utama (main)
  document.querySelectorAll('main button').forEach(btn => {
    const teks = (btn.textContent || '').trim().toUpperCase();
    if (
      teks.includes('MONITORING AI (ANGGARAN INVESTASI)') ||
      teks.includes('LOGSHEET MONITORING AI') ||
      teks.includes('LOGSHEET EDIT')
    ) {
      btn.style.display = 'none';
    }
  });

  // 4. Pastikan tab aktif dikunci ke Monitoring VIP
  const tabVip = Array.from(document.querySelectorAll('main button')).find(b =>
    b.textContent.toUpperCase().includes('MONITORING VIP (CENTRALIZED PAYMENT)')
  );
  if (tabVip) tabVip.click();
}

// Jalankan otomatis setiap kali userProfile sudah termuat
const cekRoleVendorInterval = setInterval(() => {
  if (typeof userProfile !== 'undefined' && userProfile && userProfile.role) {
    terapkanTampilanVendor(userProfile.role);
    clearInterval(cekRoleVendorInterval);
  }
}, 200);
