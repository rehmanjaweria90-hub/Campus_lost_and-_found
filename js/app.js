/* =========================================================================
   APP.JS — shared across every page
   - Data layer (localStorage, acting as our free "database")
   - Theme (light/dark) system
   - Navbar interactions (mobile menu, active link, scroll shadow)
   - Toasts, scroll-reveal animation engine, small utilities
   ========================================================================= */

/* ---------------------------------------------------------------------
   1) DATA LAYER — dual mode
   Every DB method is async and returns the same shape either way, so the
   rest of the app never needs to know which mode it's running in.

   • LOCAL DEMO MODE (default, zero setup): items live in this browser's
     localStorage under "clf_items". Great for testing, but NOT shared
     between different students' devices.

   • CLOUD MODE (once js/firebase-config.js has real keys): items live in
     a free Firebase Firestore "items" collection, so every student who
     opens the site sees the same live board.

   Item shape (identical in both modes):
   {
     id, type: 'lost'|'found', title, category, description, location,
     date, contactName, contactEmail, contactPhone,
     image (base64 dataURL or null), status: 'open'|'resolved',
     postedAt (ISO string)
   }
   "clf_profile" (local identity — who "you" are on this device) always
   stays in localStorage, in both modes, since it's just a convenience
   for the "My Reports" screen, not shared data.
--------------------------------------------------------------------- */
const CLOUD_MODE = (typeof FIREBASE_CONFIG !== 'undefined')
  && FIREBASE_CONFIG.apiKey
  && FIREBASE_CONFIG.apiKey !== 'YOUR_API_KEY'
  && typeof firebase !== 'undefined';

let firestoreDb = null;
if(CLOUD_MODE){
  firebase.initializeApp(FIREBASE_CONFIG);
  firestoreDb = firebase.firestore();
}

const DB = {
  ITEMS_KEY: 'clf_items',
  PROFILE_KEY: 'clf_profile',

  async getItems(){
    if(CLOUD_MODE){
      const snap = await firestoreDb.collection('items').orderBy('postedAt', 'desc').get();
      return snap.docs.map(d => d.data());
    }
    try{ return JSON.parse(localStorage.getItem(this.ITEMS_KEY)) || []; }
    catch(e){ return []; }
  },
  saveItemsLocal(items){
    localStorage.setItem(this.ITEMS_KEY, JSON.stringify(items));
  },
  async addItem(item){
    if(CLOUD_MODE){
      await firestoreDb.collection('items').doc(item.id).set(item);
      return item;
    }
    const items = await this.getItems();
    items.unshift(item);
    this.saveItemsLocal(items);
    return item;
  },
  async updateItem(id, patch){
    if(CLOUD_MODE){
      await firestoreDb.collection('items').doc(id).update(patch);
      return this.getItem(id);
    }
    const items = await this.getItems();
    const idx = items.findIndex(i => i.id === id);
    if(idx === -1) return null;
    items[idx] = { ...items[idx], ...patch };
    this.saveItemsLocal(items);
    return items[idx];
  },
  async deleteItem(id){
    if(CLOUD_MODE){
      await firestoreDb.collection('items').doc(id).delete();
      return;
    }
    const items = (await this.getItems()).filter(i => i.id !== id);
    this.saveItemsLocal(items);
  },
  async getItem(id){
    if(CLOUD_MODE){
      const doc = await firestoreDb.collection('items').doc(id).get();
      return doc.exists ? doc.data() : null;
    }
    return (await this.getItems()).find(i => i.id === id) || null;
  },

  getProfile(){
    try{ return JSON.parse(localStorage.getItem(this.PROFILE_KEY)); }
    catch(e){ return null; }
  },
  saveProfile(profile){
    localStorage.setItem(this.PROFILE_KEY, JSON.stringify(profile));
  }
};

/* Small banner so whoever's testing the site knows which mode it's in */
function renderModeBanner(){
  if(CLOUD_MODE) return; // live campus board — no banner needed
  if(sessionStorage.getItem('clf_banner_dismissed')) return;
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:999;background:#1B1E2B;color:#F2EFE6;font-size:13px;padding:10px 16px;display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap;font-family:sans-serif;';
  bar.innerHTML = `<span>🔒 Local demo mode — items are only saved on this device. See README.md to connect a free shared database for your whole campus.</span><button style="background:#F2A93B;border:none;color:#1B1E2B;padding:6px 12px;border-radius:999px;font-weight:600;cursor:pointer;">Got it</button>`;
  bar.querySelector('button').addEventListener('click', () => {
    sessionStorage.setItem('clf_banner_dismissed', '1');
    bar.remove();
  });
  document.body.appendChild(bar);
}

/* Generates a short, human-friendly ticket-style ID e.g. CLF-3F9K2 */
function makeId(){
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for(let i=0;i<5;i++) s += chars[Math.floor(Math.random()*chars.length)];
  return 'CLF-' + s;
}

/* ---------------------------------------------------------------------
   2) SEED DATA — only runs once, so the app feels alive on first visit
--------------------------------------------------------------------- */
function seedDemoData(){
  if(CLOUD_MODE) return; // never auto-seed a real shared board
  if(localStorage.getItem('clf_seeded')) return;
  const now = Date.now();
  const day = 86400000;
  const demo = [
    {
      id: makeId(), type:'found', title:'Black North Face Backpack', category:'Bags',
      description:'Found near the library steps after the 4pm study session. Has a laptop sleeve and a keychain with a small blue whale charm attached to the zipper.',
      location:'Main Library, Ground Floor', date:new Date(now-1*day).toISOString().slice(0,10),
      contactName:'Aisha Raza', contactEmail:'aisha.raza@campus.edu', contactPhone:'0301-2345678',
      image:null, status:'open', postedAt:new Date(now-1*day).toISOString()
    },
    {
      id: makeId(), type:'lost', title:'Silver iPhone 14 with cracked case', category:'Electronics',
      description:'Lost somewhere between the cafeteria and Block C. Lock screen shows a photo of a cat. Reward offered if returned!',
      location:'Cafeteria to Block C path', date:new Date(now-2*day).toISOString().slice(0,10),
      contactName:'Bilal Ahmed', contactEmail:'bilal.ahmed@campus.edu', contactPhone:'0333-1122334',
      image:null, status:'open', postedAt:new Date(now-2*day).toISOString()
    },
    {
      id: makeId(), type:'found', title:'Student ID Card - "M. Fatima"', category:'IDs & Cards',
      description:'Picked up outside the exam hall. Handed it to the front desk description here in case they check the app first.',
      location:'Exam Hall B, Entrance', date:new Date(now-3*day).toISOString().slice(0,10),
      contactName:'Front Desk (Zainab)', contactEmail:'security@campus.edu', contactPhone:'051-9876543',
      image:null, status:'resolved', postedAt:new Date(now-3*day).toISOString()
    },
    {
      id: makeId(), type:'lost', title:'Blue Hydro Flask Water Bottle', category:'Other',
      description:'Has a dent on the bottom and a "Chemistry Dept" sticker. Left it in the chemistry lab, gone when I came back.',
      location:'Chemistry Lab 2', date:new Date(now-1*day).toISOString().slice(0,10),
      contactName:'Hamza Khan', contactEmail:'hamza.khan@campus.edu', contactPhone:'0345-6677889',
      image:null, status:'open', postedAt:new Date(now-1*day).toISOString()
    },
    {
      id: makeId(), type:'found', title:'Pair of Prescription Glasses', category:'Accessories',
      description:'Found on a bench in the courtyard, black rectangular frame, in a maroon hard case.',
      location:'Courtyard near Fountain', date:new Date(now-4*day).toISOString().slice(0,10),
      contactName:'Sara Malik', contactEmail:'sara.malik@campus.edu', contactPhone:'0312-4455667',
      image:null, status:'open', postedAt:new Date(now-4*day).toISOString()
    },
    {
      id: makeId(), type:'lost', title:'Car Keys with Red Lanyard', category:'Keys',
      description:'Toyota key with a red "Debate Society" lanyard. Last seen at the parking lot near Gate 2.',
      location:'Parking Lot, Gate 2', date:new Date(now-5*day).toISOString().slice(0,10),
      contactName:'Usman Tariq', contactEmail:'usman.tariq@campus.edu', contactPhone:'0300-9988776',
      image:null, status:'open', postedAt:new Date(now-5*day).toISOString()
    }
  ];
  DB.saveItems(demo);
  localStorage.setItem('clf_seeded', '1');
}

/* ---------------------------------------------------------------------
   3) THEME SYSTEM
--------------------------------------------------------------------- */
function initTheme(){
  const saved = localStorage.getItem('clf_theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved || (prefersDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
  updateThemeIcon(theme);
}
function toggleTheme(){
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('clf_theme', next);
  updateThemeIcon(next);
}
function updateThemeIcon(theme){
  const btn = document.getElementById('themeToggle');
  if(btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

/* ---------------------------------------------------------------------
   4) NAVBAR (shared markup injected into #navbarRoot on every page)
--------------------------------------------------------------------- */
function renderNavbar(activePage){
  const root = document.getElementById('navbarRoot');
  if(!root) return;
  root.innerHTML = `
    <nav class="navbar">
      <div class="wrap">
        <a href="index.html" class="brand">
          <span class="brand-mark">🏷️</span> Campus Find
        </a>
        <ul class="nav-links" id="navLinks">
          <li><a href="index.html" data-page="index">Home</a></li>
          <li><a href="browse.html" data-page="browse">Browse Items</a></li>
          <li><a href="report.html" data-page="report">Report Item</a></li>
          <li><a href="dashboard.html" data-page="dashboard">My Reports</a></li>
        </ul>
        <div class="nav-actions">
          <button class="theme-toggle" id="themeToggle" aria-label="Toggle dark mode">🌙</button>
          <a href="report.html" class="btn btn-amber btn-sm" style="display:none" id="navReportBtn">+ Report</a>
          <button class="nav-burger" id="navBurger" aria-label="Menu"><span></span><span></span><span></span></button>
        </div>
      </div>
    </nav>`;

  root.querySelectorAll(`[data-page="${activePage}"]`).forEach(a => a.classList.add('active'));
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);
  document.getElementById('navBurger').addEventListener('click', () => {
    document.getElementById('navLinks').classList.toggle('open');
  });
  const navReportBtn = document.getElementById('navReportBtn');
  if(window.innerWidth > 860 && navReportBtn) navReportBtn.style.display = 'inline-flex';
}

/* ---------------------------------------------------------------------
   5) FOOTER
--------------------------------------------------------------------- */
function renderFooter(){
  const root = document.getElementById('footerRoot');
  if(!root) return;
  root.innerHTML = `
    <footer class="footer">
      <div class="wrap">
        <div class="footer-grid">
          <div>
            <a href="index.html" class="brand" style="margin-bottom:12px;"><span class="brand-mark">🏷️</span> Campus Find</a>
            <p style="color:var(--ink-soft); font-size:14.5px; max-width:34ch; margin-top:10px;">
              A free, student-run lost &amp; found board — because "posted on the class group chat" isn't a search engine.
            </p>
          </div>
          <div>
            <h4>Navigate</h4>
            <ul>
              <li><a href="browse.html">Browse items</a></li>
              <li><a href="report.html">Report lost item</a></li>
              <li><a href="report.html">Report found item</a></li>
              <li><a href="dashboard.html">My reports</a></li>
            </ul>
          </div>
          <div>
            <h4>How it works</h4>
            <ul>
              <li><a href="index.html#how">Post in 60 seconds</a></li>
              <li><a href="index.html#how">Match with owner</a></li>
              <li><a href="index.html#how">Arrange pickup safely</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© ${new Date().getFullYear()} Campus Find. Built for students, by students.</span>
          <span>${CLOUD_MODE ? 'Shared campus board · ' : ''}<a href="admin.html" style="text-decoration:underline;">Coordinator login</a></span>
        </div>
      </div>
    </footer>`;
}

/* ---------------------------------------------------------------------
   6) TOASTS
--------------------------------------------------------------------- */
function ensureToastStack(){
  let stack = document.querySelector('.toast-stack');
  if(!stack){
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
  }
  return stack;
}
function showToast(message, type = 'default'){
  const stack = ensureToastStack();
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icon = type === 'success' ? '✅' : type === 'error' ? '⚠️' : '🔔';
  toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
  stack.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = 'opacity .3s, transform .3s';
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

/* ---------------------------------------------------------------------
   7) SCROLL REVEAL + COUNTERS
--------------------------------------------------------------------- */
function initScrollReveal(){
  const els = document.querySelectorAll('.reveal');
  if(!('IntersectionObserver' in window)){
    els.forEach(el => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  els.forEach(el => io.observe(el));
}

function animateCounter(el, target, duration = 1400){
  const start = 0;
  const startTime = performance.now();
  function tick(now){
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(start + (target - start) * eased);
    if(progress < 1) requestAnimationFrame(tick);
    else el.textContent = target;
  }
  requestAnimationFrame(tick);
}
function initCounters(){
  const counters = document.querySelectorAll('[data-counter]');
  if(!counters.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        animateCounter(entry.target, parseInt(entry.target.dataset.counter, 10));
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });
  counters.forEach(c => io.observe(c));
}

/* ---------------------------------------------------------------------
   8) PAGE LOADER
--------------------------------------------------------------------- */
function initPageLoader(){
  const loader = document.getElementById('pageLoader');
  if(!loader) return;
  window.addEventListener('load', () => {
    setTimeout(() => loader.classList.add('hide'), 300);
  });
}

/* ---------------------------------------------------------------------
   9) SMALL UTILITIES
--------------------------------------------------------------------- */
function escapeHtml(str = ''){
  return str.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}
function timeAgo(iso){
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if(mins < 1) return 'just now';
  if(mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if(hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if(days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}
function formatDate(dateStr){
  if(!dateStr) return '—';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' });
}
function getQueryParam(name){
  return new URLSearchParams(window.location.search).get(name);
}
function isValidEmail(email){
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* ---------------------------------------------------------------------
   10) BOOTSTRAP — runs on every page
--------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  seedDemoData();
  initPageLoader();
  const page = document.body.dataset.page || '';
  renderNavbar(page);
  renderFooter();
  initScrollReveal();
  initCounters();
  renderModeBanner();
});
