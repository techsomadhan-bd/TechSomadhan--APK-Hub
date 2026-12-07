"use strict";
let allApps = [], currentCategory = "All", searchQuery = "";
const $ = id => document.getElementById(id);
const appsGrid=$("appsGrid"), heroSection=$("heroSection"), appCountBadge=$("appCountBadge"), gridTitle=$("gridTitle"), emptyState=$("emptyState"), searchInput=$("searchInput"), clearSearch=$("clearSearch"), appModal=$("appModal"), modalBody=$("modalBody");
$("year").textContent = new Date().getFullYear();
function esc(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function safeUrl(v){try{const u=new URL(String(v||""),location.href);return ["http:","https:"].includes(u.protocol)?u.href:"";}catch(e){return "";}}
function validApp(a){return a&&typeof a==="object"&&typeof a.id==="string"&&typeof a.name==="string"&&a.id.length<160;}
async function loadSiteSettings(){
 try{
  const r=await fetch("settings.json?t="+Date.now());if(!r.ok)return;
  const s=await r.json();if(!s||typeof s!=="object"||Array.isArray(s))return;
  if(s.siteTitle)document.title=String(s.siteTitle);
  if(s.brandFirst&&s.brandSecond)document.querySelectorAll(".brand-text").forEach(el=>{el.innerHTML=esc(s.brandFirst)+"<span>"+esc(s.brandSecond)+"</span>";});
  if(s.footerDesc){const el=document.querySelector(".footer-brand p");if(el)el.textContent=String(s.footerDesc);}
  const tg=$("telegramLink"),tgUrl=safeUrl(s.telegramUrl||s.telegram);if(tg&&tgUrl)tg.href=tgUrl;
  const contact=String(s.contactEmail||s.contact||"");const em=$("footerContact");if(em&&contact)em.textContent=contact;
  if(s.dmcaText||s.dmca)window.customDmca=String(s.dmcaText||s.dmca);
 }catch(e){console.error("Settings load failed",e);}
}
async function loadApps(){
 try{
  const r=await fetch("apps.json?t="+Date.now());if(!r.ok)throw new Error("HTTP "+r.status);
  const data=await r.json();if(!Array.isArray(data))throw new Error("Invalid catalogue");
  allApps=data.filter(validApp).map(a=>({...a,category:String(a.category||""),shortDesc:String(a.shortDesc||""),features:Array.isArray(a.features)?a.features:[],screenshots:Array.isArray(a.screenshots)?a.screenshots:[]}));
  renderHero();renderApps();checkUrlHash();
 }catch(e){appsGrid.textContent="Failed to load apps.json. Please refresh the page.";console.error(e);}
}
function renderHero(){
 const a=allApps.find(x=>x.featured)||allApps[0];if(!a){heroSection.replaceChildren();return;}
 heroSection.innerHTML='<div class="hero-card"><div class="hero-info"><span class="featured-tag"><i class="fa-solid fa-fire"></i> Featured Release</span><h1>'+esc(a.name)+' <span style="font-size:1rem;color:var(--accent)">('+esc(a.version)+')</span></h1><p>'+esc(a.shortDesc)+'</p><div class="hero-meta"><span><i class="fa-solid fa-hard-drive"></i> '+esc(a.size)+'</span><span><i class="fa-brands fa-android"></i> '+esc(a.androidReq)+'</span><span><i class="fa-solid fa-star text-accent"></i> '+esc(a.rating)+'</span></div><button class="btn-primary" data-open-app="'+esc(a.id)+'"><i class="fa-solid fa-download"></i> Download APK Now</button></div><img src="'+esc(safeUrl(a.icon))+'" alt="'+esc(a.name)+'" class="hero-icon"></div>';
}
function renderApps(){
 const q=searchQuery.toLowerCase();
 const filtered=allApps.filter(a=>(currentCategory==="All"||a.category===currentCategory)&&[a.name,a.category,a.shortDesc].some(v=>String(v||"").toLowerCase().includes(q)));
 appCountBadge.textContent=filtered.length+" "+(filtered.length===1?"App":"Apps");
 gridTitle.textContent=currentCategory==="All"?"Latest & Popular Apps":currentCategory;
 if(!filtered.length){appsGrid.replaceChildren();emptyState.classList.remove("hidden");return;}
 emptyState.classList.add("hidden");
 appsGrid.innerHTML=filtered.map(a=>'<div class="app-card" data-open-app="'+esc(a.id)+'" tabindex="0" role="button"><div class="app-card-top"><img src="'+esc(safeUrl(a.icon))+'" alt="'+esc(a.name)+'" class="app-icon" loading="lazy"><div class="app-details"><span class="app-cat">'+esc(a.category)+'</span><h3>'+esc(a.name)+'</h3><div class="app-meta-row"><span>'+esc(a.version)+'</span><span>•</span><span>'+esc(a.size)+'</span>'+(a.modBadge?'<span class="mod-tag">'+esc(a.modBadge)+'</span>':"")+'</div></div></div><div class="app-card-footer"><span class="rating"><i class="fa-solid fa-star"></i> '+esc(a.rating)+'</span><span class="btn-primary"><i class="fa-solid fa-arrow-down"></i> Get APK</span></div></div>').join("");
}
function openAppDetails(id){
 const a=allApps.find(x=>x.id===id);if(!a)return;
 history.replaceState(null,"","#app="+encodeURIComponent(a.id));
 const shots=a.screenshots.map(src=>'<img src="'+esc(safeUrl(src))+'" alt="Screenshot" loading="lazy">').join("");
 const features=a.features.map(x=>"<li>"+esc(x)+"</li>").join("");
 modalBody.innerHTML='<div class="modal-header-info"><img src="'+esc(safeUrl(a.icon))+'" alt="'+esc(a.name)+'"><div><span class="app-cat">'+esc(a.category)+'</span><h2>'+esc(a.name)+'</h2><p style="color:var(--text-secondary);font-size:.9rem">By '+esc(a.developer)+' • Updated '+esc(a.updated)+'</p></div></div><div class="specs-grid"><div class="spec-item"><span>Version</span><strong>'+esc(a.version)+'</strong></div><div class="spec-item"><span>File Size</span><strong>'+esc(a.size)+'</strong></div><div class="spec-item"><span>Requires</span><strong>'+esc(a.androidReq)+'</strong></div><div class="spec-item"><span>Download status</span><strong class="text-accent">Not independently verified</strong></div></div>'+(shots?'<h4>Screenshots</h4><div class="screenshots-row">'+shots+'</div>':"")+'<h4>About this App</h4><p style="color:var(--text-secondary);font-size:.94rem;margin:8px 0 16px">'+esc(a.description)+'</p>'+(features?'<h4>Key Features</h4><ul class="features-list">'+features+'</ul>':"")+'<div class="download-box" id="downloadArea"><p style="font-size:.88rem;margin-bottom:12px">Download links are provided by the site administrator and are not independently scanned.</p>'+(safeUrl(a.downloadUrl)?'<button class="btn-primary full-width" data-download-url="'+esc(safeUrl(a.downloadUrl))+'" data-download-name="'+esc(a.name)+'"><i class="fa-solid fa-cloud-arrow-down"></i> Download '+esc(a.name)+' ('+esc(a.size)+')</button>':'<p role="status">Download currently unavailable. The administrator has not supplied a verified link.</p>')+'</div>';
 appModal.classList.remove("hidden");
}
function startDownload(url,name){
 const target=safeUrl(url),area=$("downloadArea");if(!target){area.textContent="This download link is invalid or unsupported.";return;}
 const p=document.createElement("p");p.textContent="Opening download for "+name+"...";area.replaceChildren(p);
 const a=document.createElement("a");a.href=target;a.className="btn-primary full-width";a.textContent="Continue to download";a.rel="noopener noreferrer";area.append(a);
 window.location.href=target;
}
appsGrid.addEventListener("click",e=>{const el=e.target.closest("[data-open-app]");if(el)openAppDetails(el.dataset.openApp);});
appsGrid.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){const el=e.target.closest("[data-open-app]");if(el){e.preventDefault();openAppDetails(el.dataset.openApp);}}});
heroSection.addEventListener("click",e=>{const el=e.target.closest("[data-open-app]");if(el)openAppDetails(el.dataset.openApp);});
modalBody.addEventListener("click",e=>{const b=e.target.closest("[data-download-url]");if(b)startDownload(b.dataset.downloadUrl,b.dataset.downloadName||"app");});
document.getElementById("categoryList").addEventListener("click",e=>{const b=e.target.closest(".cat-pill");if(!b)return;document.querySelectorAll(".cat-pill").forEach(x=>x.classList.remove("active"));b.classList.add("active");currentCategory=b.dataset.category;renderApps();});
searchInput.addEventListener("input",e=>{searchQuery=e.target.value.trim();clearSearch.classList.toggle("hidden",!searchQuery);renderApps();});
clearSearch.addEventListener("click",()=>{searchInput.value="";searchQuery="";clearSearch.classList.add("hidden");renderApps();});
$("closeModal").addEventListener("click",()=>{appModal.classList.add("hidden");history.replaceState(null,"",location.pathname+location.search);});
appModal.addEventListener("click",e=>{if(e.target===appModal){appModal.classList.add("hidden");history.replaceState(null,"",location.pathname+location.search);}});
const dmcaLink=$("dmcaLink");
if(dmcaLink)dmcaLink.addEventListener("click",e=>{e.preventDefault();alert(window.customDmca||"For copyright or content concerns, contact the site administrator using the contact details shown on this page.");});
const requestModal=$("requestModal");
$("requestAppBtn").addEventListener("click",()=>requestModal.classList.remove("hidden"));
$("closeRequestModal").addEventListener("click",()=>requestModal.classList.add("hidden"));
$("requestForm").addEventListener("submit",e=>{e.preventDefault();alert("The request form is not connected to a server, so this request cannot be saved yet.");e.target.reset();requestModal.classList.add("hidden");});
const themeToggle=$("themeToggle");
themeToggle.addEventListener("click",()=>{const html=document.documentElement,isDark=html.getAttribute("data-theme")==="dark";html.setAttribute("data-theme",isDark?"light":"dark");themeToggle.innerHTML=isDark?'<i class="fa-solid fa-moon"></i>':'<i class="fa-solid fa-sun"></i>';});
function checkUrlHash(){const h=location.hash;if(h.startsWith("#app=")){let id="";try{id=decodeURIComponent(h.slice(5));}catch(e){return;}openAppDetails(id);}}
function resetHome(e){if(e)e.preventDefault();currentCategory="All";searchQuery="";searchInput.value="";document.querySelectorAll(".cat-pill").forEach(b=>b.classList.remove("active"));const all=document.querySelector('[data-category="All"]');if(all)all.classList.add("active");renderApps();}
loadSiteSettings();loadApps();