/* =========================================================================
   DASHBOARD.JS — "My Reports" screen
   Since there's no server auth, we identify "you" by the email you used
   the last time you posted a report (stored locally in clf_profile).
   ========================================================================= */

function renderProfileArea(){
  const area = document.getElementById('profileArea');
  const profile = DB.getProfile();

  if(!profile){
    area.innerHTML = `
      <div class="empty-state" style="padding:60px 20px;">
        <div class="glyph">👋</div>
        <h3>No profile yet</h3>
        <p>Post your first report and we'll remember you on this device — no sign-up needed.</p>
        <a href="report.html" class="btn btn-primary" style="margin-top:18px;">Report an item</a>
      </div>`;
    document.getElementById('dashStats').style.display = 'none';
    return;
  }

  const initials = profile.name.split(' ').map(n => n[0]).slice(0,2).join('').toUpperCase();
  area.innerHTML = `
    <div class="profile-card">
      <div class="avatar">${initials || '🙂'}</div>
      <div style="flex:1;">
        <div style="font-weight:700;">${escapeHtml(profile.name)}</div>
        <div style="font-size:13px; color:var(--ink-soft);">${escapeHtml(profile.email)}</div>
      </div>
      <button class="btn btn-ghost btn-sm" id="switchProfileBtn">Not you? Switch</button>
    </div>`;

  document.getElementById('switchProfileBtn').addEventListener('click', () => {
    const name = prompt('Enter the name you used when reporting:');
    if(!name) return;
    const email = prompt('Enter the email you used when reporting:');
    if(!email || !isValidEmail(email)){ showToast('Enter a valid email to switch profiles.', 'error'); return; }
    DB.saveProfile({ name: name.trim(), email: email.trim(), phone: profile.phone || '' });
    renderDashboard();
  });
}

async function myItems(){
  const profile = DB.getProfile();
  if(!profile) return [];
  const items = await DB.getItems();
  return items.filter(i => i.contactEmail.toLowerCase() === profile.email.toLowerCase());
}

function renderStats(items){
  const statsEl = document.getElementById('dashStats');
  if(!DB.getProfile()){ statsEl.style.display = 'none'; return; }
  statsEl.style.display = 'grid';
  const open = items.filter(i => i.status === 'open').length;
  const resolved = items.filter(i => i.status === 'resolved').length;
  const lost = items.filter(i => i.type === 'lost').length;
  statsEl.innerHTML = `
    <div class="dash-stat"><div class="n">${items.length}</div><div class="l">Total reports</div></div>
    <div class="dash-stat"><div class="n">${open}</div><div class="l">Still open</div></div>
    <div class="dash-stat"><div class="n">${resolved}</div><div class="l">Resolved</div></div>
    <div class="dash-stat"><div class="n">${lost}</div><div class="l">Marked lost</div></div>`;
}

function dashCardMarkup(item){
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
          <div class="tag-meta"><span>📍 ${escapeHtml(item.location)}</span><span>🗓️ ${formatDate(item.date)}</span></div>
        </div>
      </a>
      <div class="tag-perf"></div>
      <div class="tag-footer" style="gap:8px;">
        ${item.status === 'open'
          ? `<button class="btn btn-outline btn-sm" data-action="resolve" data-id="${item.id}">✅ Resolve</button>`
          : `<button class="btn btn-outline btn-sm" data-action="reopen" data-id="${item.id}">↩️ Reopen</button>`}
        <button class="btn btn-danger btn-sm" data-action="delete" data-id="${item.id}">🗑️</button>
      </div>
    </div>`;
}

async function renderMyItems(){
  const grid = document.getElementById('myItemsGrid');
  const empty = document.getElementById('dashEmpty');
  grid.innerHTML = DB.getProfile() ? `<p style="color:var(--ink-soft);">Loading your reports...</p>` : '';
  const items = (await myItems()).sort((a,b) => new Date(b.postedAt) - new Date(a.postedAt));

  renderStats(items);

  if(!DB.getProfile()){ grid.innerHTML = ''; empty.style.display = 'none'; return; }

  if(!items.length){
    grid.innerHTML = '';
    empty.style.display = 'block';
    empty.innerHTML = `
      <div class="glyph">🗂️</div>
      <h3>You haven't posted any reports yet</h3>
      <p>When you report a lost or found item, it'll show up here.</p>
      <a href="report.html" class="btn btn-primary" style="margin-top:18px;">Report an item</a>`;
    return;
  }
  empty.style.display = 'none';
  grid.innerHTML = items.map(dashCardMarkup).join('');

  grid.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if(action === 'resolve'){ await DB.updateItem(id, { status:'resolved' }); showToast('Marked as resolved.', 'success'); }
      if(action === 'reopen'){ await DB.updateItem(id, { status:'open' }); showToast('Report reopened.', 'default'); }
      if(action === 'delete'){
        if(confirm('Delete this report?')){ await DB.deleteItem(id); showToast('Report deleted.', 'default'); }
        else return;
      }
      renderDashboard();
    });
  });
}

function renderDashboard(){
  renderProfileArea();
  renderMyItems();
}

document.addEventListener('DOMContentLoaded', renderDashboard);
