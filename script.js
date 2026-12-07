let allApps = [];
let currentCategory = "All";
let searchQuery = "";

const appsGrid = document.getElementById("appsGrid");
const heroSection = document.getElementById("heroSection");
const appCountBadge = document.getElementById("appCountBadge");
const gridTitle = document.getElementById("gridTitle");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const clearSearch = document.getElementById("clearSearch");
const appModal = document.getElementById("appModal");
const modalBody = document.getElementById("modalBody");

document.getElementById("year").textContent = new Date().getFullYear();
function esc(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/\x27/g,"&#39;");}
function safeHttpUrl(v){try{const u=new URL(String(v||""),location.href);return (u.protocol==="https:"||u.protocol==="http:")?u.href:"";}catch(e){return "";}}

async function loadSiteSettings() {
  try {
    const res = await fetch("settings.json?t=" + Date.now());
    if (!res.ok) return;
    const s = await res.json();
    if (s.siteTitle) document.title = s.siteTitle;
    if (s.brandFirst && s.brandSecond) {
      document.querySelectorAll(".brand-text").forEach(el => {
        el.innerHTML = `${${esc(s.brandFirst)}<span>${esc(s.brandSecond)}</span>`;
      });
    }
    if (s.footerDesc) {
      const fb = document.querySelector(".footer-brand p");
      if (fb) fb.textContent = s.footerDesc;
    }
    if (s.telegramUrl || s.telegram) {
      const tg = document.getElementById("telegramLink");
      if (tg) tg.href = s.telegramUrl || s.telegram;
    }
    if (s.contactEmail || s.contact) {
      const em = document.getElementById("footerContact");
      if (em) {
        em.textContent = s.contactEmail || s.contact;
      }
    }
    if (s.dmcaText || s.dmca) {
      window.customDmca = s.dmcaText || s.dmca;
    }
  } catch (e) {}
}

async function loadApps() {
  try {
    const response = await fetch("apps.json?t=" + Date.now());
    if (!response.ok) throw new Error("HTTP " + response.status);
    allApps = await response.json();
    if (!Array.isArray(allApps)) throw new Error("Invalid apps.json format.");
    renderHero();
    renderApps();
    checkUrlHash();
  } catch (error) {
    appsGrid.textContent = "Failed to load apps.json. Please refresh the page.";
  }
}

function renderHero() {
  const featured = allApps.find(app => app.featured) || allApps[0];
  if (!featured) {
    heroSection.innerHTML = "";
    return;
  }

  heroSection.innerHTML = `
    <div class="hero-card">
      <div class="hero-info">
        <span class="featured-tag"><i class="fa-solid fa-fire"></i> Featured Release</span>
        <h1>${esc(featured.name)} <span style="font-size:1rem; color:var(--accent);">(${esc(featured.version)})</span></h1>
        <p>${esc(featured.shortDesc)}</p>
        <div class="hero-meta">
          <span><i class="fa-solid fa-hard-drive"></i> ${esc(featured.size)}</span>
          <span><i class="fa-brands fa-android"></i> ${esc(featured.androidReq)}</span>
          <span><i class="fa-solid fa-star text-accent"></i> ${esc(featured.rating)}</span>
        </div>
        <button class="btn-primary" onclick="openAppDetails('${featured.id}')">
          <i class="fa-solid fa-download"></i> Download APK Now
        </button>
      </div>
      <img src="${esc(safeHttpUrl(featured.icon))}" alt="${esc(featured.name)}" class="hero-icon" />
    </div>
  `;
}

function renderApps() {
  const filtered = allApps.filter(app => {
    const matchesCat = currentCategory === "All" || app.category === currentCategory;
    const matchesSearch =
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.shortDesc.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  appCountBadge.textContent = `${filtered.length} ${filtered.length === 1 ? "App" : "Apps"}`;
  gridTitle.textContent = currentCategory === "All" ? "Latest & Popular Apps" : `${currentCategory}`;

  if (filtered.length === 0) {
    appsGrid.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  appsGrid.innerHTML = filtered.map(app => `
    <div class="app-card" onclick="openAppDetails('${app.id}')">
      <div class="app-card-top">
        <img src="${esc(safeHttpUrl(app.icon))}" alt="${esc(app.name)}" class="app-icon" loading="lazy" />
        <div class="app-details">
          <span class="app-cat">${esc(app.category)}</span>
          <h3>${esc(app.name)}</h3>
          <div class="app-meta-row">
            <span>${esc(app.version)}</span>
            <span>•</span>
            <span>${esc(app.size)}</span>
            ${app.modBadge ? `<span class="mod-tag">${esc(app.modBadge)}</span>` : ""}
          </div>
        </div>
      </div>
      <div class="app-card-footer">
        <span class="rating"><i class="fa-solid fa-star"></i> ${esc(app.rating)}</span>
        <button class="btn-primary">
          <i class="fa-solid fa-arrow-down"></i> Get APK
        </button>
      </div>
    </div>
  `).join("");
}

function openAppDetails(appId) {
  const app = allApps.find(item => item.id === appId);
  if (!app) return;

  window.location.hash = `app=${app.id}`;

  const screenshotsHtml = (app.screenshots || [])
    .map(src => `<img src="${esc(safeHttpUrl(src))}" alt="Screenshot" loading="lazy" />`)
    .join("");

  const featuresHtml = (app.features || [])
    .map(feat => `<li>${esc(feat)}</li>`)
    .join("");

  modalBody.innerHTML = `
    <div class="modal-header-info">
      <img src="${esc(safeHttpUrl(app.icon))}" alt="${esc(app.name)}" />
      <div>
        <span class="app-cat">${esc(app.category)}</span>
        <h2>${esc(app.name)}</h2>
        <p style="color:var(--text-secondary); font-size:0.9rem;">By ${esc(app.developer)} • Updated ${esc(app.updated)}</p>
      </div>
    </div>

    <div class="specs-grid">
      <div class="spec-item"><span>Version</span><strong>${esc(app.version)}</strong></div>
      <div class="spec-item"><span>File Size</span><strong>${esc(app.size)}</strong></div>
      <div class="spec-item"><span>Requires</span><strong>${esc(app.androidReq)}</strong></div>
      <div class="spec-item"><span>Status</span><strong class="text-accent">${app.modBadge || "Not independently verified"}</strong></div>
    </div>

    ${screenshotsHtml ? `<h4>Screenshots</h4><div class="screenshots-row">${screenshotsHtml}</div>` : ""}

    <h4>About this App</h4>
    <p style="color:var(--text-secondary); font-size:0.94rem; margin: 8px 0 16px;">${esc(app.description)}</p>

    ${featuresHtml ? `<h4>Key & Mod Features</h4><ul class="features-list">${featuresHtml}</ul>` : ""}

    <div class="download-box" id="downloadArea">
      <p style="font-size:0.88rem; margin-bottom:12px;"><i class="fa-solid fa-shield-check text-accent"></i> Download link provided by the uploader</p>
      <button class="btn-primary full-width" onclick="startSafeDownload('${app.downloadUrl}', '${esc(app.name)}')">
        <i class="fa-solid fa-cloud-arrow-down"></i> Download ${esc(app.name)} (${esc(app.size)})
      </button>
    </div>
  `;

  appModal.classList.remove("hidden");
}

function startSafeDownload(url, appName) {
  const downloadArea = document.getElementById("downloadArea");
  let seconds = 3;

  downloadArea.innerHTML = `<p style="font-weight:700; color:var(--accent);">Generating secure download link in ${seconds}s...</p>`;

  const timer = setInterval(() => {
    seconds--;
    if (seconds > 0) {
      downloadArea.innerHTML = `<p style="font-weight:700; color:var(--accent);">Generating secure download link in ${seconds}s...</p>`;
    } else {
      clearInterval(timer);
      downloadArea.innerHTML = `
        <p style="margin-bottom:10px; font-weight:600;">Your download for <strong>${appName}</strong> is ready!</p>
        <a href="${url}" class="btn-primary full-width" download>
          <i class="fa-solid fa-download"></i> Click Here If Download Doesn't Start
        </a>
      `;
      window.location.href = url;
    }
  }, 1000);
}

document.getElementById("categoryList").addEventListener("click", (e) => {
  if (!e.target.classList.contains("cat-pill")) return;
  document.querySelectorAll(".cat-pill").forEach(btn => btn.classList.remove("active"));
  e.target.classList.add("active");
  currentCategory = e.target.dataset.category;
  renderApps();
});

searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value.trim();
  clearSearch.classList.toggle("hidden", searchQuery === "");
  renderApps();
});

clearSearch.addEventListener("click", () => {
  searchInput.value = "";
  searchQuery = "";
  clearSearch.classList.add("hidden");
  renderApps();
});

document.getElementById("closeModal").addEventListener("click", () => {
  appModal.classList.add("hidden");
  history.pushState("", document.title, window.location.pathname);
});

appModal.addEventListener("click", (e) => {
  if (e.target === appModal) {
    appModal.classList.add("hidden");
    history.pushState("", document.title, window.location.pathname);
  }
});

const requestModal = document.getElementById("requestModal");
document.getElementById("requestAppBtn").addEventListener("click", () => requestModal.classList.remove("hidden"));
document.getElementById("closeRequestModal").addEventListener("click", () => requestModal.classList.add("hidden"));

document.getElementById("requestForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("reqAppName").value;
  alert(`Thank you! Your request for "${name}" has been received.`);
  e.target.reset();
  requestModal.classList.add("hidden");
});

const themeToggle = document.getElementById("themeToggle");
themeToggle.addEventListener("click", () => {
  const html = document.documentElement;
  const isDark = html.getAttribute("data-theme") === "dark";
  html.setAttribute("data-theme", isDark ? "light" : "dark");
  themeToggle.innerHTML = isDark ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-sun"></i>';
});

function checkUrlHash() {
  const hash = window.location.hash;
  if (hash.startsWith("#app=")) {
    const id = hash.replace("#app=", "");
    openAppDetails(id);
  }
}

function resetHome(e) {
  e.preventDefault();
  currentCategory = "All";
  searchQuery = "";
  searchInput.value = "";
  document.querySelectorAll(".cat-pill").forEach(btn => btn.classList.remove("active"));
  document.querySelector('[data-category="All"]').classList.add("active");
  renderApps();
}

loadSiteSettings();
loadApps();
