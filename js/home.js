/* =========================================================================
   HOME.JS — populates live stats and the "recently posted" preview grid
   ========================================================================= */

function renderTagCard(item){
  const statusOverlay = item.status === 'resolved'
    ? `<div class="tag-resolved">Resolved</div>` : '';
  const media = item.image
    ? `<img src="${item.image}" alt="${escapeHtml(item.title)}">`
    : `<div class="no-img">${item.type === 'lost' ? '❓' : '📦'}</div>`;

  return `
    <a href="item.html?id=${item.id}" class="tag-card">
      <div class="tag-media">
        ${media}
        <span class="tag-status ${item.type}">${item.type}</span>
        ${statusOverlay}
      </div>
      <div class="tag-body">
        <h3>${escapeHtml(item.title)}</h3>
        <div class="tag-meta">
          <span>📍 ${escapeHtml(item.location)}</span>
          <span>🗓️ ${formatDate(item.date)}</span>
        </div>
      </div>
      <div class="tag-perf"></div>
      <div class="tag-footer">
        <span class="tag-id">${item.id}</span>
        <span class="tag-cat">${escapeHtml(item.category)}</span>
      </div>
    </a>`;
}

async function loadHomeStats(){
  const items = await DB.getItems();
  const total = items.length;
  const resolved = items.filter(i => i.status === 'resolved').length;
  const totalEl = document.getElementById('statTotal');
  const resolvedEl = document.getElementById('statResolved');
  if(totalEl) totalEl.dataset.counter = total;
  if(resolvedEl) resolvedEl.dataset.counter = resolved;
}

async function loadRecentItems(){
  const grid = document.getElementById('recentItems');
  if(!grid) return;
  grid.innerHTML = `<p style="color:var(--ink-soft);">Loading recent items...</p>`;
  const items = (await DB.getItems()).slice(0, 6);
  if(!items.length){
    grid.innerHTML = `<div class="empty-state"><div class="glyph">🗂️</div><h3>No items posted yet</h3><p>Be the first to report a lost or found item.</p></div>`;
    return;
  }
  grid.innerHTML = items.map(renderTagCard).join('');
  grid.querySelectorAll('.tag-card').forEach((el, i) => {
    el.classList.add('reveal');
    el.style.setProperty('--i', i);
  });
  initScrollReveal();
}

document.addEventListener('DOMContentLoaded', () => {
  loadHomeStats();
  loadRecentItems();
  // re-run counters after stats are set (counters init in app.js runs on DOMContentLoaded too,
  // so we re-trigger observation for the two stat elements specifically)
  document.querySelectorAll('[data-counter]').forEach(el => {
    const target = parseInt(el.dataset.counter, 10) || 0;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if(entry.isIntersecting){ animateCounter(entry.target, target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.4 });
    io.observe(el);
  });
});
