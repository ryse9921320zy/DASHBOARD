const BPM_MATRIX_32 = [
  { update: 'Hardcopy Belum diterima di KU', latest: 'Persetujuan User Sudah Disetujui', hardcopy: 'Hardcopy Tagihan Belum Diterima di Loket', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Hardcopy Belum diterima di KU', latest: 'Rekomendasi Pembayaran Sudah Diverifikasi', hardcopy: 'Hardcopy Tagihan Belum Diterima di Loket', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Menunggu Pembayaran', latest: 'Tagihan sudah Diverifikasi di Keuangan Pusat', hardcopy: 'Hardcopy Tagihan Sudah Diverifikasi', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Menunggu Pembayaran', latest: 'Rekomendasi Pembayaran Sudah Disetujui', hardcopy: 'Hardcopy Tagihan Sudah Diterima di Loket', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Menunggu Pembayaran', latest: 'Rekomendasi Pembayaran Sudah Disetujui', hardcopy: 'Hardcopy Tagihan Sudah Diverifikasi', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Menunggu Persetujuan Harcopy (User TL Keu)', latest: 'Rekomendasi Pembayaran Sudah Disetujui', hardcopy: 'Hardcopy Tagihan Belum Diterima di Loket', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Menunggu Persetujuan MUP3', latest: 'Persetujuan User Sudah Diverifikasi', hardcopy: '', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Menunggu Verifikasi PLN Pusat', latest: 'Persetujuan User Sudah Disetujui', hardcopy: 'Hardcopy Tagihan Sudah Diverifikasi', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Pengajuan Tagihan Oleh Vendor', latest: 'Dokumen Tagihan Sudah Disubmit', hardcopy: '', tax: '' },
  { update: 'Pengajuan Tagihan Oleh Vendor', latest: 'Dokumen Tagihan Sedang Didraf', hardcopy: '', tax: '' },
  { update: 'Persetujuan User Perlu Di periksa kembali', latest: 'Persetujuan User Perlu Diperiksa Kembali', hardcopy: 'Hardcopy Tagihan Belum Diterima di Loket', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Persetujuan User Sedang di Draft (User TL - Berkas tagihan baru)', latest: 'Persetujuan User Sedang Didraf', hardcopy: '', tax: '' },
  { update: 'Persetujuan User Sedang di Draft (User TL - Berkas tagihan baru)', latest: 'Persetujuan User Sedang Didraf', hardcopy: '', tax: 'Informasi Pajak Belum Diverifikasi' },
  { update: 'Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)', latest: 'Persetujuan User Perlu Diperbaharui', hardcopy: 'Hardcopy Tagihan Belum Diterima di Loket', tax: 'Informasi Pajak Ditolak' },
  { update: 'Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)', latest: 'Persetujuan User Sedang Didraf', hardcopy: 'Hardcopy Tagihan Sudah Diverifikasi', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)', latest: 'Persetujuan User Perlu Diperbaharui', hardcopy: '', tax: 'Informasi Pajak Ditolak' },
  { update: 'Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)', latest: 'Tagihan Ditolak di Keuangan Pusat', hardcopy: 'Hardcopy Tagihan Sudah Diverifikasi', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)', latest: 'Persetujuan User Perlu Diperbaharui', hardcopy: '', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)', latest: 'Dokumen Tagihan Perlu Diperbaharui', hardcopy: '', tax: '' },
  { update: 'Persetujuan User Sudah Didraf (Menunggu Approve Asman Terkait)', latest: 'Persetujuan User Sudah Didraf', hardcopy: '', tax: 'Informasi Pajak Belum Diverifikasi' },
  { update: 'Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)', latest: 'Dokumen Tagihan Ditolak', hardcopy: '', tax: '' },
  { update: 'Tagihan Ditolak keuangan Pusat', latest: 'Tagihan Ditolak di Keuangan Pusat', hardcopy: 'Hardcopy Tagihan Belum Diterima di Loket', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Tagihan Ditolak keuangan Unit', latest: 'Tagihan Ditolak di Keuangan Pusat', hardcopy: 'Hardcopy Tagihan Ditolak', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Persetujuan Asman KU', latest: 'Persetujuan User Sudah Disetujui', hardcopy: 'Hardcopy Tagihan Sudah Diterima di Loket', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Menunggu Approval UID', latest: 'Rekomendasi Pembayaran Sudah Didraf', hardcopy: 'Hardcopy Tagihan Belum Diterima di Loket', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Persetujuan User Sedang di Draft (User TL - Pembaharuan berkas yang di tolak)', latest: 'Persetujuan User Perlu Diperiksa Kembali', hardcopy: 'Hardcopy Tagihan Sudah Diverifikasi', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Verifikasi TAX Admin (KU)', latest: 'Persetujuan User Sudah Diverifikasi', hardcopy: 'Hardcopy Tagihan Sudah Diverifikasi', tax: 'Informasi Pajak Belum Diverifikasi' },
  { update: 'Dokumen Tagihan Dibatalkan', latest: 'Dokumen Tagihan Dibatalkan', hardcopy: '', tax: '' },
  { update: 'Terbayar', latest: 'Pembayaran Lunas', hardcopy: 'Hardcopy Tagihan Sudah Diverifikasi', tax: 'Informasi Pajak Sudah Diverifikasi' },
  { update: 'Terbayar', latest: 'Pembayaran Lunas', hardcopy: '', tax: '' },
  { update: 'Verifikasi TAX Admin (KU)', latest: 'Persetujuan User Sudah Diverifikasi', hardcopy: '', tax: 'Informasi Pajak Belum Diverifikasi' },
  { update: 'Verifikasi TAX Admin (KU)', latest: 'Persetujuan User Sudah Diverifikasi', hardcopy: '', tax: 'Informasi Pajak Sedang Diverifikasi' }
];

function escApp(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escAppAttr(val) {
  return escApp(val).replace(/"/g, '&quot;');
}

function renderBpmMatrixTable() {
  const tbody = document.getElementById('tbody-bpm-matrix');
  if (!tbody) return;

  tbody.innerHTML = BPM_MATRIX_32
    .map(
      (m, i) => `
      <tr class="hover:bg-zinc-800/40">
        <td class="p-2.5 font-mono text-zinc-500">${i + 1}</td>
        <td class="p-2.5 font-semibold text-emerald-300">${escApp(m.update)}</td>
        <td class="p-2.5 text-zinc-300">${escApp(m.latest || '-')}</td>
        <td class="p-2.5 text-zinc-400">${escApp(m.hardcopy || '-')}</td>
        <td class="p-2.5 text-zinc-400">${escApp(m.tax || '-')}</td>
      </tr>
    `
    )
    .join('');
}

function renderTabelMasterApproval() {
  const tbody = document.getElementById('tbody-master-approval');
  if (!tbody) return;

  const list = Array.isArray(window.dataApproval) ? window.dataApproval : [];
  const q = String(document.getElementById('search-master-approval')?.value || '').trim().toLowerCase();

  const filtered = list.filter((item) => {
    if (!q) return true;
    return [item.update_status, item.requestor_user, item.status_approval]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="p-5 text-center text-zinc-400">Belum ada aturan approval.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map((item) => `
      <tr class="hover:bg-zinc-800/40">
        <td class="p-3 text-zinc-200">${escApp(item.update_status || '-')}</td>
        <td class="p-3 text-zinc-300">${escApp(item.requestor_user || '-')}</td>
        <td class="p-3 font-semibold text-emerald-300">${escApp(item.status_approval || '-')}</td>
        <td class="p-3 space-x-2">
          <button type="button" onclick="bukaModalEditApproval('${escAppAttr(item.id)}')"
            class="rounded bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/30">Edit</button>
          <button type="button" onclick="hapusAturanApproval('${escAppAttr(item.id)}')"
            class="rounded bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/30">Hapus</button>
        </td>
      </tr>
    `)
    .join('');
}

function bukaModalEditApproval(idOrNull) {
  const list = Array.isArray(window.dataApproval) ? window.dataApproval : [];
  const item = idOrNull ? list.find((x) => String(x.id) === String(idOrNull)) : null;

  if (typeof sembunyikanVipRocketWorkspace === 'function') sembunyikanVipRocketWorkspace();
  const modal = document.getElementById('edit-modal');
  const title = document.getElementById('edit-modal-title');
  const form = document.getElementById('edit-modal-form');
  if (!modal || !form) return;

  if (title) title.textContent = item ? 'Edit Aturan Approval' : 'Tambah Aturan Approval';
  modal.classList.remove('hidden');

  form.innerHTML = `
    <div class="space-y-3">
      <div>
        <label class="block text-zinc-400 mb-1">Update Status (BPM VIP)</label>
        <input type="text" id="ap-update-status" required value="${escAppAttr(item?.update_status || '')}"
          class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white" />
      </div>
      <div>
        <label class="block text-zinc-400 mb-1">User / Requestor</label>
        <input type="text" id="ap-requestor" value="${escAppAttr(item?.requestor_user || '')}"
          class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white" />
      </div>
      <div>
        <label class="block text-zinc-400 mb-1">Status Approval (Pegawai Tujuan)</label>
        <input type="text" id="ap-status-approval" required value="${escAppAttr(item?.status_approval || '')}"
          class="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white" />
      </div>
    </div>
    <div class="flex justify-end gap-2 pt-3">
      <button type="button" onclick="tutupEditModal()" class="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-300">Batal</button>
      <button type="submit" class="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500">Simpan</button>
    </div>
  `;

  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const payload = {
      update_status: document.getElementById('ap-update-status')?.value.trim() || '',
      requestor_user: document.getElementById('ap-requestor')?.value.trim() || '',
      status_approval: document.getElementById('ap-status-approval')?.value.trim().toUpperCase() || '',
      updated_at: new Date().toISOString()
    };

    if (typeof db !== 'undefined') {
      const res = item
        ? await db.from('master_approval_vip').update(payload).eq('id', item.id)
        : await db.from('master_approval_vip').insert([payload]);
      if (res.error) {
        alert('Gagal menyimpan aturan approval: ' + res.error.message);
        return;
      }
    }

    tutupEditModal();
    if (typeof muatSemuaData === 'function') await muatSemuaData(true);
  };
}

async function hapusAturanApproval(id) {
  if (!confirm('Hapus aturan user approval ini?')) return;
  if (typeof db !== 'undefined') {
    const { error } = await db.from('master_approval_vip').delete().eq('id', id);
    if (error) {
      alert('Gagal menghapus: ' + error.message);
      return;
    }
  }
  if (typeof muatSemuaData === 'function') await muatSemuaData(true);
}
