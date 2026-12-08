"use strict";
let allApps = [], currentCategory = "All", searchQuery = "";
let activeNotices = [], activeNoticeIndex = 0;
const $ = id => document.getElementById(id);
const appsGrid=$("appsGrid"), heroSection=$("heroSection"), appCountBadge=$("appCountBadge"), gridTitle=$("gridTitle"), emptyState=$("emptyState"), searchInput=$("searchInput"), clearSearch=$("clearSearch"), appModal=$("appModal"), modalBody=$("modalBody");
$("year").textContent = new Date().getFullYear();

function esc(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function safeUrl(v){try{const u=new URL(String(v||""),location.href);return ["http:","https:"].includes(u.protocol)?u.href:"";}catch(e){return "";}}
function validApp(a){return a&&typeof a==="object"&&typeof a.id==="string"&&typeof a.name==="string"&&a.id.length<160;}
function iconMarkup(url,name,kind="app-icon"){
 const src=safeUrl(url);
 return src?'<img src="'+esc(src)+'" alt="'+esc(name)+'" class="'+kind+'" loading="lazy">':'<div class="'+kind+' icon-fallback" role="img" aria-label="'+esc(name)+'"><i class="fa-solid fa-cube" aria-hidden="true"></i></div>';
}
function setTheme(theme){
 const dark=theme!=="light";
 document.documentElement.setAttribute("data-theme",dark?"dark":"light");
 const toggle=$("themeToggle");
 if(toggle){toggle.innerHTML=dark?'<i class="fa-solid fa-sun" aria-hidden="true"></i>':'<i class="fa-solid fa-moon" aria-hidden="true"></i>';toggle.setAttribute("aria-label",dark?"Switch to light theme":"Switch to dark theme");}
}
async function loadSiteSettings(){
 try{
  const r=await fetch("settings.json?t="+Date.now());if(!r.ok)return;
  const s=await r.json();if(!s||typeof s!=="object"||Array.isArray(s))return;
  if(s.siteTitle)document.title=String(s.siteTitle);
  if(s.brandFirst&&s.brandSecond)document.querySelectorAll(".brand-text").forEach(el=>{el.innerHTML=esc(s.brandFirst)+"<span>"+esc(s.brandSecond)+"</span>";});
  if(s.footerDesc){const el=$("footerDesc");if(el)el.textContent=String(s.footerDesc);}
  const tg=$("telegramLink"),tgUrl=safeUrl(s.telegramUrl||s.telegram);
  if(tg&&tgUrl&&tgUrl!=="https://t.me/")tg.href=tgUrl;else if(tg)tg.hidden=true;
  const contact=String(s.contactEmail||s.contact||"");const em=$("footerContact");
  if(em&&contact){em.textContent=contact;if(contact.includes("@"))em.href="mailto:"+contact;else em.removeAttribute("href");em.hidden=false;}
  if(s.dmcaText||s.dmca)window.customDmca=String(s.dmcaText||s.dmca);
  window.siteNotices=(Array.isArray(s.notices)?s.notices:[]).filter(n=>n&&n.enabled===true&&String(n.title||"").trim()&&String(n.message||"").trim()).slice(0,2);
 }catch(e){console.error("Settings load failed",e);}
}
function showNoticePopup(){
 try{if(sessionStorage.getItem("techsomadhan-notices-seen")==="1")return;}catch(e){}
 activeNotices=Array.isArray(window.siteNotices)?window.siteNotices.slice(0,2):[];
 if(!activeNotices.length)return;
 activeNoticeIndex=0;
 window.setTimeout(renderActiveNotice,700);
}
function renderActiveNotice(){
 const item=activeNotices[activeNoticeIndex];
 if(!item){finishNotices();return;}
 $("noticeTitle").textContent=String(item.title||"TechSomadhan update");
 $("noticeMessage").textContent=String(item.message||"");
 const action=$("noticeAction");
 const app=allApps.find(a=>a.id===item.appId);
 action.classList.toggle("hidden",!app);
 action.textContent=String(item.buttonText||"Explore app");
 $("noticeModal").classList.remove("hidden");
}
function finishNotices(){
 $("noticeModal").classList.add("hidden");
 try{sessionStorage.setItem("techsomadhan-notices-seen","1");}catch(e){}
}
function advanceNotice(){
 activeNoticeIndex++;
 if(activeNoticeIndex<activeNotices.length)renderActiveNotice();else finishNotices();
}
async function loadApps(){
 try{
  const r=await fetch("apps.json?t="+Date.now());if(!r.ok)throw new Error("HTTP "+r.status);
  const data=await r.json();if(!Array.isArray(data))throw new Error("Invalid catalogue");
  allApps=data.filter(validApp).map(a=>({...a,category:String(a.category||"Other"),shortDesc:String(a.shortDesc||""),features:Array.isArray(a.features)?a.features:[],screenshots:Array.isArray(a.screenshots)?a.screenshots:[]}));
  renderCategories();renderHero();renderApps();checkUrlHash();
 }catch(e){appsGrid.textContent="The app catalogue could not be loaded. Please refresh the page.";console.error(e);}
}
function renderCategories(){
 const box=$("categoryList"),defaultCategories=["Games","Tools","Photo & Video","Social","Mod Apps"],categories=["All",...new Set([...defaultCategories,...allApps.map(a=>a.category).filter(Boolean)])];
 box.replaceChildren();
 categories.forEach(category=>{
  const b=document.createElement("button");b.type="button";b.className="cat-pill"+(category===currentCategory?" active":"");
  b.dataset.category=category;b.textContent=category==="All"?"All Apps":category;
  b.setAttribute("aria-pressed",String(category===currentCategory));
  box.append(b);
 });
}
function renderHero(){
 const a=allApps.find(x=>x.featured)||allApps[0];if(!a){heroSection.replaceChildren();heroSection.classList.add("empty-hero");return;}
 heroSection.classList.remove("empty-hero");
 heroSection.innerHTML='<div class="hero-card"><div class="hero-info"><span class="featured-tag"><i class="fa-solid fa-sparkles" aria-hidden="true"></i> Featured Release</span><h1>'+esc(a.name)+' <span class="hero-version">'+esc(a.version)+'</span></h1><p>'+esc(a.shortDesc)+'</p><div class="hero-meta"><span><i class="fa-solid fa-hard-drive" aria-hidden="true"></i> '+esc(a.size)+'</span><span><i class="fa-brands fa-android" aria-hidden="true"></i> '+esc(a.androidReq)+'</span><span><i class="fa-solid fa-star" aria-hidden="true"></i> '+esc(a.rating)+'</span></div><button class="btn-primary" type="button" data-open-app="'+esc(a.id)+'"><i class="fa-solid fa-arrow-down-to-bracket" aria-hidden="true"></i> View app & download</button></div>'+iconMarkup(a.icon,a.name,"hero-icon")+'</div>';
}
function renderApps(){
 const q=searchQuery.toLowerCase();
 const filtered=allApps.filter(a=>(currentCategory==="All"||a.category===currentCategory)&&[a.name,a.category,a.shortDesc,a.developer].some(v=>String(v||"").toLowerCase().includes(q)));
 appCountBadge.textContent=filtered.length+" "+(filtered.length===1?"App":"Apps");
 gridTitle.textContent=currentCategory==="All"?"Available Apps":currentCategory;
 if(!filtered.length){
  appsGrid.replaceChildren();emptyState.classList.remove("hidden");
  const title=emptyState.querySelector("h3"),desc=emptyState.querySelector("p");
  if(title)title.textContent=allApps.length?"No matching apps":"Our app collection is growing";
  if(desc)desc.textContent=allApps.length?"Try another search or category.":"New Android apps will appear here as soon as they are published.";
  return;
 }
 emptyState.classList.add("hidden");
 appsGrid.innerHTML=filtered.map(a=>'<article class="app-card" data-open-app="'+esc(a.id)+'" tabindex="0" role="button" aria-label="View '+esc(a.name)+' details"><div class="app-card-top">'+iconMarkup(a.icon,a.name)+'<div class="app-details"><span class="app-cat">'+esc(a.category)+'</span><h3>'+esc(a.name)+'</h3><div class="app-meta-row"><span>'+esc(a.version)+'</span><span aria-hidden="true">•</span><span>'+esc(a.size)+'</span></div></div></div><p class="app-card-description">'+esc(a.shortDesc)+'</p><div class="app-card-footer"><span class="rating"><i class="fa-solid fa-star" aria-hidden="true"></i> '+esc(a.rating)+'</span><span class="card-action">View details <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span></div></article>').join("");
}
function closeAppDetails(){
 appModal.classList.add("hidden");history.replaceState(null,"",location.pathname+location.search);
}
function openAppDetails(id){
 const a=allApps.find(x=>x.id===id);if(!a)return;
 history.replaceState(null,"","#app="+encodeURIComponent(a.id));
 const shots=a.screenshots.map(src=>{const u=safeUrl(src);return u?'<img src="'+esc(u)+'" alt="'+esc(a.name)+' screenshot" loading="lazy">':"";}).join("");
 const features=a.features.map(x=>"<li>"+esc(x)+"</li>").join("");
 const download=safeUrl(a.downloadUrl);
 const requestedType=download?new URL(download).pathname.toLowerCase().split(".").pop():"app";
 const downloadType=["apk","xapk","apkm","apks"].includes(requestedType)?requestedType:"app";
 const installHint=downloadType==="apk"?"Install this APK using Android package installer.":"Install TechSomadhan Installer first, then open this split package.";
 modalBody.innerHTML='<div class="modal-header-info">'+iconMarkup(a.icon,a.name,"modal-app-icon")+'<div><span class="app-cat">'+esc(a.category)+'</span><h2>'+esc(a.name)+'</h2><p class="modal-developer">By '+esc(a.developer)+' · Updated '+esc(a.updated)+'</p></div></div><div class="specs-grid"><div class="spec-item"><span>Version</span><strong>'+esc(a.version)+'</strong></div><div class="spec-item"><span>File size</span><strong>'+esc(a.size)+'</strong></div><div class="spec-item"><span>Android</span><strong>'+esc(a.androidReq)+'</strong></div><div class="spec-item"><span>Listing</span><strong>Official site listing</strong></div></div>'+(shots?'<h4>Screenshots</h4><div class="screenshots-row">'+shots+'</div>':"")+'<h4>About this app</h4><p class="app-description">'+esc(a.description||a.shortDesc)+'</p>'+(features?'<h4>Key features</h4><ul class="features-list">'+features+'</ul>':"")+'<div class="download-box"><div class="download-symbol"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i></div><h3>Download '+esc(a.name)+'</h3><p>Check the app details and Android version before installing. Only download apps you trust.</p><p class="install-hint">'+esc(installHint)+'</p>'+(download?'<a class="btn-primary full-width" href="'+esc(download)+'" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-download" aria-hidden="true"></i> Download '+esc(downloadType.toUpperCase())+' · '+esc(a.size)+'</a>':'<p role="status">Download link is not available yet.</p>')+'</div>';
 appModal.classList.remove("hidden");$("closeModal").focus();
}
appsGrid.addEventListener("click",e=>{const el=e.target.closest("[data-open-app]");if(el)openAppDetails(el.dataset.openApp);});
appsGrid.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){const el=e.target.closest("[data-open-app]");if(el){e.preventDefault();openAppDetails(el.dataset.openApp);}}});
heroSection.addEventListener("click",e=>{const el=e.target.closest("[data-open-app]");if(el)openAppDetails(el.dataset.openApp);});
$("categoryList").addEventListener("click",e=>{
 const b=e.target.closest(".cat-pill");if(!b)return;
 currentCategory=b.dataset.category;
 document.querySelectorAll(".cat-pill").forEach(x=>{const active=x===b;x.classList.toggle("active",active);x.setAttribute("aria-pressed",String(active));});
 renderApps();
});
searchInput.addEventListener("input",e=>{searchQuery=e.target.value.trim();clearSearch.classList.toggle("hidden",!searchQuery);renderApps();});
clearSearch.addEventListener("click",()=>{searchInput.value="";searchQuery="";clearSearch.classList.add("hidden");renderApps();searchInput.focus();});
$("closeModal").addEventListener("click",closeAppDetails);
appModal.addEventListener("click",e=>{if(e.target===appModal)closeAppDetails();});
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"){if(!appModal.classList.contains("hidden"))closeAppDetails();else if(!$("noticeModal").classList.contains("hidden"))advanceNotice();}
});
$("noticeClose").addEventListener("click",advanceNotice);
$("noticeDismiss").addEventListener("click",advanceNotice);
$("noticeModal").addEventListener("click",e=>{if(e.target===$("noticeModal"))advanceNotice();});
$("noticeAction").addEventListener("click",()=>{const app=allApps.find(a=>a.id===activeNotices[activeNoticeIndex]?.appId);finishNotices();if(app)openAppDetails(app.id);});
const dmcaLink=$("dmcaLink");
if(dmcaLink)dmcaLink.addEventListener("click",e=>{e.preventDefault();alert(window.customDmca||"App information and download links are provided by the site administrator. Always review permissions and install only software from sources you trust.");});
$("themeToggle").addEventListener("click",()=>{
 const next=document.documentElement.getAttribute("data-theme")==="light"?"dark":"light";
 setTheme(next);try{localStorage.setItem("techsomadhan-theme",next);}catch(e){}
});
function checkUrlHash(){const h=location.hash;if(h.startsWith("#app=")){let id="";try{id=decodeURIComponent(h.slice(5));}catch(e){return;}openAppDetails(id);}}
function resetHome(e){
 if(e)e.preventDefault();currentCategory="All";searchQuery="";searchInput.value="";clearSearch.classList.add("hidden");renderCategories();renderApps();window.scrollTo({top:0,behavior:"smooth"});
}
try{setTheme(localStorage.getItem("techsomadhan-theme")||"dark");}catch(e){setTheme("dark");}
Promise.all([loadSiteSettings(),loadApps()]).then(showNoticePopup);
