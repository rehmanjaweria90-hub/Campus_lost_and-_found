/* =========================================================================
   ADMIN.JS — Coordinator moderation panel
   Change ADMIN_PASSCODE below to whatever you want your coordinator(s)
   to use. This is a simple client-side gate (fine for keeping casual
   visitors out) — it is NOT real authentication. Don't put anything you
   wouldn't want a determined student to see behind it.
   ========================================================================= */

const ADMIN_PASSCODE = 'demo123'; // 👈 change this to your own passcode
const ADMIN_SESSION_KEY = 'clf_admin_unlocked';

let currentStatusFilter = 'all';

function checkPasscode(){
  const input = document.getElementById('passcodeInput');
  const errEl = document.getElementById('errPasscode');
  if(input.value === ADMIN_PASSCODE){
    sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    unlockPanel();
  } else {
    errEl.style.display = 'block';
    input.closest('.field').classList.add('error');
  }
}

function unlockPanel(){
  document.getElementById('gateArea').style.display = 'none';
  document.getElementById('panelArea').style.display = 'block';
  loadAdminBoard();
}

function adminCardMarkup(item){
  const media = item.image
    ? `<img src="${item.image}" alt="${escapeHtml(item.title)}">`
    : `<div class="no-img">${item.type === 'lost' ? '❓' : '📦'}</div>`;
  const statusOverlay = item.status === 'resolved' ? `<div class="tag-resolved">Resolved</div>` : '';
  return `
    <div class="tag-card">
      <a href="item.html?id=${item.id}" style="display:contents;">
        <div class="tag-media">${media}<span class="tag-status ${item.type}">${item.type}</span>${statusOverlay}</div>
        <div class="tag-body">
          <h3>${escapeHtml(item.title)}</h3>
          <div class="tag-meta">
            <span>📍 ${escapeHtml(item.location)}</span>
            <span>🗓️ ${formatDate(item.date)}</span>
          </div>
          <div class="tag-meta" style="margin-top:6px;">
            <span>👤 ${escapeHtml(item.contactName)} (${escapeHtml(item.contactEmail)})</span>
          </div>
        </div>
      </a>
      <div class="tag-perf"></div>
      <div class="tag-footer" style="gap:8px;">
        ${item.status === 'open'
          ? `<button class="btn btn-outline btn-sm" data-action="resolve" data-id="${item.id}">✅ Resolve</button>`
          : `<button class="btn btn-outline btn-sm" data-action="reopen" data-id="${item.id}">↩️ Reopen</button>`}
        <button class="btn btn-danger btn-sm" data-action="delete" data-id="${item.id}">🗑️ Remove</button>
      </div>
    </div>`;
}

async function loadAdminBoard(){
  const grid = document.getElementById('adminGrid');
  const empty = document.getElementById('adminEmpty');
  const statsEl = document.getElementById('adminStats');

  grid.innerHTML = `<p style="color:var(--ink-soft);">Loading the full board...</p>`;

  const all = await DB.getItems();
  const open = all.filter(i => i.status === 'open').length;
  const resolved = all.filter(i => i.status === 'resolved').length;
  statsEl.innerHTML = `
    <div class="dash-stat"><div class="n">${all.length}</div><div class="l">Total reports</div></div>
    <div class="dash-stat"><div class="n">${open}</div><div class="l">Open</div></div>
    <div class="dash-stat"><div class="n">${resolved}</div><div class="l">Resolved</div></div>
    <div class="dash-stat"><div class="n">${all.filter(i=>i.type==='lost').length}</div><div class="l">Marked lost</div></div>`;

  const items = currentStatusFilter === 'all' ? all : all.filter(i => i.status === currentStatusFilter);

  if(!items.length){
    grid.innerHTML = '';
    empty.style.display = 'block';
    empty.innerHTML = `<div class="glyph">🗂️</div><h3>Nothing here</h3><p>No reports match this filter.</p>`;
    return;
  }
  empty.style.display = 'none';
  grid.innerHTML = items.map(adminCardMarkup).join('');

  grid.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if(action === 'resolve'){ await DB.updateItem(id, { status:'resolved' }); showToast('Marked as resolved.', 'success'); }
      if(action === 'reopen'){ await DB.updateItem(id, { status:'open' }); showToast('Report reopened.', 'default'); }
      if(action === 'delete'){
        if(!confirm('Remove this report from the board?')) return;
        await DB.deleteItem(id); showToast('Report removed.', 'default');
      }
      loadAdminBoard();
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('unlockBtn').addEventListener('click', checkPasscode);
  document.getElementById('passcodeInput').addEventListener('keydown', (e) => {
    if(e.key === 'Enter') checkPasscode();
  });
  document.querySelectorAll('#adminChips .chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#adminChips .chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      currentStatusFilter = chip.dataset.status;
      loadAdminBoard();
    });
  });

  if(sessionStorage.getItem(ADMIN_SESSION_KEY) === '1') unlockPanel();
});
