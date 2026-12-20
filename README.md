# 🏷️ Campus Find — Campus Lost & Found Board

A fully working lost-and-found board for a college or university campus, built with
**plain HTML, CSS, and JavaScript — no framework, no backend, no build step.**
It's a real, usable app: post lost/found items, search and filter the board,
reveal contact info, and manage your own reports — all data is saved permanently
in the visitor's browser (`localStorage`), so it keeps working after refresh or
after closing the tab.

---

## ✨ Features

- **Report lost or found items** — short validated form, optional photo upload (stored as base64, no server needed)
- **Browse & search the board** — live search, filter by lost/found, category, status, and sort by date
- **Item detail page** — click-to-reveal contact info (keeps emails/phone numbers off the public feed)
- **My Reports dashboard** — tracks everything *you've* posted (identified by the email you used), lets you mark items resolved or delete them
- **Light & dark mode**, saved across visits
- **Fully responsive** — phone, tablet, and desktop
- **Cinematic hero, scroll-reveal animations, animated counters, glassmorphism navbar** — no external animation library required
- **Signature visual identity**: every item is displayed as a physical "claim tag" (punch hole + perforation), matching how campus security offices actually label lost property
- Zero dependencies, zero API keys, zero cost to run

---

## 📁 Folder structure

```
campus-lost-found/
├── index.html          # Landing page (hero, features, how-it-works, recent items)
├── browse.html          # Full board with search/filter/sort
├── report.html           # "Report an item" form
├── item.html              # Single item detail page (?id=CLF-XXXXX)
├── dashboard.html          # "My Reports" — items you've personally posted
├── admin.html                # Coordinator moderation panel (passcode gated)
├── css/
│   └── style.css               # All styling: design tokens, layout, animations, dark mode
├── js/
│   ├── firebase-config.js       # Your Firebase keys go here to enable cloud mode
│   ├── app.js                    # Shared: dual-mode data layer, theme, navbar, footer, toasts, scroll-reveal
│   ├── home.js                    # Homepage stats + recent items
│   ├── browse.js                   # Search/filter/sort logic for the board
│   ├── report.js                    # Form validation + image upload + submission
│   ├── item.js                       # Item detail rendering, contact reveal, owner actions
│   ├── dashboard.js                   # "My Reports" logic
│   └── admin.js                        # Coordinator panel logic
└── README.md
```

---

## 🗄️ How data is stored — two modes

The app runs in one of two modes automatically, based on whether `js/firebase-config.js`
has real keys in it:

**1. Local demo mode (default, zero setup)**
Items are stored in that browser's `localStorage`. Great for testing the app
instantly, but **not shared** — a friend opening the same link on their own
laptop sees an empty board, not yours. Demo items are seeded automatically so
it doesn't look empty while you're testing.

**2. Cloud mode (shared campus board — see setup below)**
Items live in a free Firebase Firestore database. Every student who opens the
site — on any phone or laptop, anywhere — sees and posts to the exact same
live board. This is what you want for real campus-wide use.

In both modes, "My Reports" identifies you by the email you typed into the
report form (saved locally as your device's "profile") — no password needed
for students.

---

## 🎓 Go live for your whole campus (free, ~10 minutes)

This turns the app from a single-device demo into a real board every student
can share. No credit card required.

### Step 1 — Create a free Firebase project
1. Go to [console.firebase.google.com](https://console.firebase.google.com) and sign in with any Google account
2. Click **Add project**, give it a name (e.g. "campus-find"), and finish the wizard (you can skip Google Analytics)

### Step 2 — Turn on Firestore
1. In the left sidebar, click **Build → Firestore Database**
2. Click **Create database**
3. Choose **Start in test mode** (this lets students post without logging in — see the security note below)
4. Pick the region closest to your campus → **Enable**

### Step 3 — Get your config keys
1. Click the ⚙️ gear icon → **Project settings**
2. Scroll to **Your apps** → click the **`</>`** (web) icon
3. Give the app a nickname → **Register app**
4. Copy the `firebaseConfig` object it shows you

### Step 4 — Paste your keys into the project
Open `js/firebase-config.js` and replace the placeholder values:
```js
const FIREBASE_CONFIG = {
  apiKey: "AIzaSy...",              // ← paste your real values here
  authDomain: "campus-find.firebaseapp.com",
  projectId: "campus-find",
  storageBucket: "campus-find.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```
Save the file. The local-mode banner at the bottom of the screen will disappear —
that's how you know cloud mode is active.

### Step 5 — (Optional but recommended) Tighten Firestore's security rules
"Test mode" from Step 2 allows anyone to read/write for 30 days, then locks
everything. Before that happens, go to **Firestore Database → Rules** and set:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /items/{itemId} {
      allow read: if true;
      allow create: if true;
      allow update, delete: if true;
    }
  }
}
```
This keeps the board fully open (no student accounts needed to post), which
matches how the app works today. If you want tighter control later — e.g.
only the original poster or the coordinator can edit an item — that requires
adding Firebase Authentication, noted under "Future improvements" below.

### Step 6 — Deploy and share the link
Deploy the whole folder using any of the free hosting options above (Netlify,
GitHub Pages, or Vercel). Once it's live, share **one link** with your
campus — in the class group chat, on a poster with a QR code, wherever
students already look. No app to install, no account to create.

---

## 👩‍💼 How the coordinator uses it

There's a separate, unlisted page at **`admin.html`** (linked quietly at the
bottom of every page's footer as "Coordinator login") that gives whoever runs
lost & found:

- A live view of **every** report on the board (not just their own)
- Filters for Open vs Resolved
- One-click **Resolve**, **Reopen**, or **Remove** on any item — useful for
  clearing spam, closing out items that were returned in person, or tidying
  up duplicate posts

It's protected by a simple passcode. **Change it before you deploy**, in
`js/admin.js`:
```js
const ADMIN_PASSCODE = 'campus2026'; // 👈 set your own here
```

⚠️ Be aware this is a lightweight client-side gate, not real authentication —
fine for keeping casual visitors out of the moderation tools, but a
technically determined person could get around it. If your campus needs
stronger access control (e.g. tied to a real coordinator login), see
"Future improvements" below for adding Firebase Authentication.

---

## 🚀 Running it locally

No build tools, no `npm install`. Just serve the folder statically:

**Option A — VS Code Live Server**
1. Open the `campus-lost-found` folder in VS Code
2. Install the "Live Server" extension
3. Right-click `index.html` → "Open with Live Server"

**Option B — Python (built into most computers)**
```bash
cd campus-lost-found
python3 -m http.server 8000
# then open http://localhost:8000 in your browser
```

**Option C — just double-click `index.html`**
It will work in most browsers, though some browsers restrict file uploads
slightly differently over `file://` — a local server (Option A or B) is recommended.

---

## 🌍 Deploying for free

Any static hosting service works since there's no server code. Easiest options:

### Netlify (drag-and-drop, easiest)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop)
2. Drag the whole `campus-lost-found` folder into the browser window
3. Done — you get a free `.netlify.app` URL instantly

### GitHub Pages (best if you want version control)
1. Create a new GitHub repository and push this folder to it
2. Go to **Settings → Pages**
3. Set source to the `main` branch, root folder
4. Your site will be live at `https://<username>.github.io/<repo-name>/`

### Vercel
1. Go to [vercel.com/new](https://vercel.com/new)
2. Import the GitHub repo (or drag-and-drop the folder)
3. Framework preset: "Other" — no build command needed
4. Deploy

All three are completely free for a project like this.

---

## 🔧 Customizing

- **Categories**: edit the `<option>` lists in `report.html` and `browse.html`
- **Brand name/colors**: update `--amber`, `--coral`, `--teal`, `--navy` in `css/style.css` (`:root` block)
- **Campus name**: search-and-replace "Campus Find" across the HTML files
- **Reset demo data**: open the browser console and run `localStorage.clear()`, then refresh

---

## 🔮 Future improvements

- **Real authentication** (Firebase Auth) so students log in instead of being identified by typed email, and so Firestore rules can verify *who* is editing an item instead of trusting the client
- **Real-time live updates** — swap the one-time `.get()` calls in `app.js` for Firestore's `.onSnapshot()` listeners so the board updates instantly for everyone without a refresh
- **Email notifications** when someone reveals contact info on your item
- **Image compression** before upload, so photos load faster on mobile data
- **PWA support** (installable on phones, offline caching) via a simple manifest + service worker
- **Map view** of item locations using a free tier of Mapbox or Leaflet + OpenStreetMap

---

Built as a real, deployable student tool — not a demo. Feel free to fork it for your own campus.
