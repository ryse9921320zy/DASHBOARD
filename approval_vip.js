// ============================================================================
// MODUL APPROVAL VIP, NOTIFIKASI KOLEKTIF TELEGRAM & KELOLA USER APPROVER
// ============================================================================

window.dataMasterApproval = [];

// 1. Cari Nama Pegawai (Status Approval) berdasarkan kombinasi Update Status + Requestor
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

  // Cocok persis: Update Status + Requestor
  const exactMatch = list.find(m =>
    m.update_status.trim().toLowerCase() === st &&
    m.requestor_user.trim() !== '' &&
    m.requestor_user.trim().toLowerCase() === req
  );
  if (exactMatch) return exactMatch.status_approval;

  // Aturan umum untuk Update Status tersebut (MUP3 / Tax Admin / Asman KU)
  const generalMatch = list.find(m =>
    m.update_status.trim().toLowerCase() === st &&
    m.requestor_user.trim() === ''
  );
  if (generalMatch) return generalMatch.status_approval;

  return requestor ? requestor.trim() : 'Menunggu Tindak Lanjut';
}

// 2. Logika Notifikasi Real-time saat Vendor atau Manajemen Update Status VIP
async function kirimNotifUpdateVIPCerdas(rowLama, rowBaru, perubahanList) {
  if (!perubahanList || perubahanList.length === 0) return;

  const bpmLama = tentukanStatusBPM(rowLama);
  const bpmBaru = tentukanStatusBPM(rowBaru);
  const updateStatus = bpmBaru.updateStatus;
  const approverTujuan = cariNamaStatusApproval(updateStatus, rowBaru.requestor);
  const stLow = updateStatus.toLowerCase();
  const waktuWib = new Date().toLocaleString('id-ID', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });

  // 4 status khusus yang juga wajib diketahui oleh Vendor
  const statusUntukVendor = [
    'pengajuan tagihan oleh vendor',
    'tagihan ditolak keuangan unit',
    'tagihan di tolak keuangan pusat',
    'tagihan ditolak keuangan pusat',
    'hardcopy belum diterima di ku'
  ];
  const isNotifVendor = statusUntukVendor.some(s => stLow.includes(s));

  // Hitung total berkas tertunggak di antrean Approver tujuan saat ini
  const semuaVip = window.dataVIP || [];
  const jumlahBerkasApprover = semuaVip.filter(r => {
    const bpm = tentukanStatusBPM(r);
    if (bpm.kategori === 'Terbayar') return false;
    const app = cariNamaStatusApproval(bpm.updateStatus, r.requestor);
    return app.toLowerCase() === approverTujuan.toLowerCase();
  }).length;

  const isOlehVendor = userProfile.role === 'vendor';
  const pengupdate = isOlehVendor
    ? `${rowBaru.vendor_name || userProfile.username} (VENDOR)`
    : `${userProfile.username} (MANAJEMEN)`;

  const rincianText = perubahanList
    .map(p => `  • <b>${p.field}:</b> <code>${p.lama || '-'}</code> ➔ <code>${p.baru || '-'}</code>`)
    .join('\n');

  let blokTindakLanjut = '';
  if (stLow.includes('terbayar')) {
    blokTindakLanjut = `✅ <b>STATUS AKHIR:</b> Tagihan telah <b>TERBAYAR (LUNAS)</b>.`;
  } else if (isNotifVendor) {
    blokTindakLanjut =
      `📣 <b>TINDAK LANJUT VENDOR (${rowBaru.vendor_name || 'Vendor'}):</b>\n` +
      `Mohon segera melengkapi/memperbaiki berkas pada tahap <b>${updateStatus}</b>.`;
  } else {
    blokTindakLanjut =
      `👉 <b>TAHAP SELANJUTNYA KEPADA: <u>${approverTujuan}</u></b>\n` +
      `📌 Menginfokan ada <b>${jumlahBerkasApprover} tagihan</b> di antrean VIP Saudara (<b>${approverTujuan}</b>) yang belum ditindaklanjuti.`;
  }

  const pesanLengkap =
    `🔔 <b>UPDATE PROGRES VIP — UP3 MUARA BUNGO</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `🧾 <b>No Submission:</b> <code>${rowBaru.submission_number}</code>\n` +
    `🏢 <b>Vendor:</b> ${rowBaru.vendor_name || '-'}\n` +
    `👤 <b>Requestor:</b> ${rowBaru.requestor || '-'}\n` +
    `✍️ <b>Diupdate Oleh:</b> ${pengupdate}\n` +
    `📊 <b>Status Saat Ini:</b> <b>${updateStatus}</b>\n` +
    `🕒 <b>Waktu:</b> ${waktuWib} WIB\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `${blokTindakLanjut}\n\n` +
    `<b>Rincian Perubahan:</b>\n${rincianText}`;

  await kirimNotifikasiTelegram(pesanLengkap);
}

// 3. Kirim Notifikasi Kolektif ke Telegram (Tanpa Rupiah & Format Lebih Rapi)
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

// 4. Render & Kelola Halaman Master User & Status Approval (Khusus Manajemen)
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
        <button onclick="hapusAturanApproval(${m.id})" class="rounded bg-rose-700 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-600">🗑️</button>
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
