/* =========================================================================
   ITEM.JS — renders a single item's detail page
   ========================================================================= */

function isOwner(item){
  const profile = DB.getProfile();
  return !!(profile && profile.email && item.contactEmail &&
    profile.email.toLowerCase() === item.contactEmail.toLowerCase());
}

function renderNotFound(){
  document.getElementById('itemRoot').innerHTML = `
    <div class="empty-state">
      <div class="glyph">🔎</div>
      <h3>We couldn't find that item</h3>
      <p>It may have been removed, or the link is incorrect.</p>
      <a href="browse.html" class="btn btn-primary" style="margin-top:18px;">Back to the board</a>
    </div>`;
}

function renderItem(item){
  const root = document.getElementById('itemRoot');
  const owner = isOwner(item);
  const media = item.image
    ? `<img src="${item.image}" alt="${escapeHtml(item.title)}">`
    : `<div class="no-img">${item.type === 'lost' ? '❓' : '📦'}</div>`;

  root.innerHTML = `
    <div style="margin-bottom:20px;">
      <a href="browse.html" class="btn btn-ghost btn-sm">← Back to board</a>
    </div>

    <div class="item-detail">
      <div>
        <div class="item-media-lg">${media}</div>
        <div style="display:flex; gap:10px; margin-top:16px; flex-wrap:wrap;">
          <span class="tag-status ${item.type}" style="position:static;">${item.type}</span>
          <span class="tag-cat">${escapeHtml(item.category)}</span>
          ${item.status === 'resolved' ? `<span class="tag-cat" style="background:var(--teal-soft); color:var(--teal); border-color:transparent;">Resolved</span>` : ''}
        </div>
        <h1 style="margin-top:18px; font-size:1.8rem;">${escapeHtml(item.title)}</h1>
        <p style="color:var(--ink-soft); margin-top:12px; line-height:1.7;">${escapeHtml(item.description)}</p>
      </div>

      <div>
        <div class="info-card">
          <h3 style="font-size:16px; margin-bottom:10px;">Item details</h3>
          <div class="info-row"><span class="k">Tag ID</span><span class="v" style="font-family:var(--font-mono);">${item.id}</span></div>
          <div class="info-row"><span class="k">Status</span><span class="v">${item.status === 'open' ? 'Open' : 'Resolved'}</span></div>
          <div class="info-row"><span class="k">Location</span><span class="v">${escapeHtml(item.location)}</span></div>
          <div class="info-row"><span class="k">Date</span><span class="v">${formatDate(item.date)}</span></div>
          <div class="info-row"><span class="k">Posted</span><span class="v">${timeAgo(item.postedAt)}</span></div>

          <div class="contact-reveal" id="contactBox">
            <button class="btn btn-primary btn-block" id="revealBtn">📞 Reveal contact info</button>
          </div>
        </div>

        ${owner ? `
        <div class="info-card" style="margin-top:18px;">
          <h3 style="font-size:16px; margin-bottom:12px;">Manage your report</h3>
          <div style="display:flex; flex-direction:column; gap:10px;">
            ${item.status === 'open'
              ? `<button class="btn btn-outline btn-block" id="resolveBtn">✅ Mark as resolved</button>`
              : `<button class="btn btn-outline btn-block" id="reopenBtn">↩️ Reopen report</button>`}
            <button class="btn btn-danger btn-block" id="deleteBtn">🗑️ Delete report</button>
          </div>
        </div>` : ''}
      </div>
    </div>`;

  document.getElementById('revealBtn').addEventListener('click', () => {
    document.getElementById('contactBox').innerHTML = `
      <div class="info-row"><span class="k">Name</span><span class="v">${escapeHtml(item.contactName)}</span></div>
      <div class="info-row"><span class="k">Email</span><span class="v"><a href="mailto:${item.contactEmail}">${escapeHtml(item.contactEmail)}</a></span></div>
      ${item.contactPhone ? `<div class="info-row"><span class="k">Phone</span><span class="v"><a href="tel:${item.contactPhone}">${escapeHtml(item.contactPhone)}</a></span></div>` : ''}
    `;
  });

  if(owner){
    const resolveBtn = document.getElementById('resolveBtn');
    const reopenBtn = document.getElementById('reopenBtn');
    const deleteBtn = document.getElementById('deleteBtn');
    if(resolveBtn) resolveBtn.addEventListener('click', async () => {
      await DB.updateItem(item.id, { status: 'resolved' });
      showToast('Marked as resolved — glad it found its way back!', 'success');
      renderItem(await DB.getItem(item.id));
    });
    if(reopenBtn) reopenBtn.addEventListener('click', async () => {
      await DB.updateItem(item.id, { status: 'open' });
      showToast('Report reopened.', 'default');
      renderItem(await DB.getItem(item.id));
    });
    if(deleteBtn) deleteBtn.addEventListener('click', async () => {
      if(confirm('Delete this report? This cannot be undone.')){
        await DB.deleteItem(item.id);
        showToast('Report deleted.', 'default');
        setTimeout(() => window.location.href = 'dashboard.html', 500);
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const id = getQueryParam('id');
  const item = id ? await DB.getItem(id) : null;
  if(!item){ renderNotFound(); return; }
  renderItem(item);
  if(sessionStorage.getItem('clf_last_action') === 'posted'){
    showToast('Your item was posted to the board!', 'success');
    sessionStorage.removeItem('clf_last_action');
  }
});
