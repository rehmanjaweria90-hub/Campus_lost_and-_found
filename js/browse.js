/* =========================================================================
   BROWSE.JS — search, filter, sort, and render the items grid
   ========================================================================= */

const state = {
  search: '',
  type: 'all',
  category: 'all',
  status: 'all',
  sort: 'newest'
};

function tagCardMarkup(item, i){
  const statusOverlay = item.status === 'resolved' ? `<div class="tag-resolved">Resolved</div>` : '';
  const media = item.image
    ? `<img src="${item.image}" alt="${escapeHtml(item.title)}">`
    : `<div class="no-img">${item.type === 'lost' ? '❓' : '📦'}</div>`;
  return `
    <a href="item.html?id=${item.id}" class="tag-card reveal" style="--i:${i}">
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

function applyFilters(items){
  let out = items.filter(item => {
    if(state.type !== 'all' && item.type !== state.type) return false;
    if(state.category !== 'all' && item.category !== state.category) return false;
    if(state.status !== 'all' && item.status !== state.status) return false;
    if(state.search){
      const q = state.search.toLowerCase();
      const haystack = `${item.title} ${item.category} ${item.location} ${item.description}`.toLowerCase();
      if(!haystack.includes(q)) return false;
    }
    return true;
  });
  out.sort((a, b) => {
    const diff = new Date(b.postedAt) - new Date(a.postedAt);
    return state.sort === 'newest' ? diff : -diff;
  });
  return out;
}

async function renderGrid(){
  const grid = document.getElementById('itemsGrid');
  const empty = document.getElementById('emptyState');
  const meta = document.getElementById('resultsMeta');
  meta.textContent = 'Loading...';
  const items = applyFilters(await DB.getItems());

  meta.textContent = `${items.length} item${items.length === 1 ? '' : 's'} found`;

  if(!items.length){
    grid.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';
  grid.innerHTML = items.map(tagCardMarkup).join('');
  initScrollReveal();
}

function initBrowseControls(){
  const searchInput = document.getElementById('searchInput');
  const categoryFilter = document.getElementById('categoryFilter');
  const statusFilter = document.getElementById('statusFilter');
  const sortFilter = document.getElementById('sortFilter');
  const typeChips = document.querySelectorAll('#typeChips .chip');

  // Pre-fill from query string, e.g. browse.html?type=lost
  const typeParam = getQueryParam('type');
  if(typeParam && ['lost','found'].includes(typeParam)){
    state.type = typeParam;
    typeChips.forEach(c => c.classList.toggle('active', c.dataset.type === typeParam));
  }

  let debounceTimer;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      state.search = e.target.value.trim();
      renderGrid();
    }, 200);
  });

  typeChips.forEach(chip => {
    chip.addEventListener('click', () => {
      typeChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      state.type = chip.dataset.type;
      renderGrid();
    });
  });

  categoryFilter.addEventListener('change', (e) => { state.category = e.target.value; renderGrid(); });
  statusFilter.addEventListener('change', (e) => { state.status = e.target.value; renderGrid(); });
  sortFilter.addEventListener('change', (e) => { state.sort = e.target.value; renderGrid(); });
}

document.addEventListener('DOMContentLoaded', () => {
  initBrowseControls();
  renderGrid();
});
