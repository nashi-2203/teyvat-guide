"use strict";
(()=>{
 const KEY="polaris-guide-cms-test-v1";
 let data=null;try{data=JSON.parse(localStorage.getItem(KEY)||"null");}catch{}
 if(!data||!Array.isArray(data.pages)||!Array.isArray(data.tiles)||!Array.isArray(data.blocks))return;
 const nav=document.querySelector(".topbar nav"),hub=document.querySelector(".feature-hub");
 const esc=s=>String(s??"");
 data.pages.filter(p=>p.visible!==false&&p.type==="tab"&&!["home","journey"].includes(p.id)).forEach(p=>{const a=document.createElement("a");a.href="page.html?id="+encodeURIComponent(p.id);a.textContent=p.name;nav?.insertBefore(a,nav.querySelector("#theme-toggle"));});
 if(hub){
  hub.replaceChildren();
  data.tiles.filter(t=>t.visible!==false).forEach(t=>{
   const a=document.createElement("a");a.className="feature-tile";let href="#";
   if(t.kind==="url"&&/^https?:\/\//i.test(t.destination))href=t.destination;
   else if(t.kind==="page"){const map={journey:"#regions",lore:"lore.html",builds:"builds.html",paimon:"paimon.html"};href=map[t.destination]||("page.html?id="+encodeURIComponent(t.destination));}
   else if(t.kind==="tiles")href="page.html?collection="+encodeURIComponent(t.id);
   else href="page.html?tile="+encodeURIComponent(t.id);
   a.href=href;if(t.kind==="url"){a.target="_blank";a.rel="noopener";}
   const icon=document.createElement("span");icon.className="feature-tile-icon";icon.textContent="✦";
   if(t.image){icon.style.backgroundImage='url("'+t.image.replace(/"/g,"%22")+'")';icon.style.backgroundSize="cover";icon.style.backgroundPosition="center";icon.textContent="";}
   const copy=document.createElement("span");copy.className="feature-tile-copy";
   const kicker=document.createElement("span");kicker.className="eyebrow";kicker.textContent=t.kind==="page"?"EXPLORE PAGE":t.kind==="tiles"?"COLLECTION":"FIELD ARCHIVE";
   const name=document.createElement("strong");name.textContent=t.name;
   const description=document.createElement("span");description.textContent=t.description||"Open this section of the guide.";
   copy.append(kicker,name,description);const arrow=document.createElement("span");arrow.className="feature-tile-arrow";arrow.textContent="↗";a.append(icon,copy,arrow);hub.append(a);
  });
  if(!hub.children.length){const p=document.createElement("p");p.className="empty-state";p.textContent="No published tiles yet.";hub.append(p);}
 }
 const homeBlocks=data.blocks.filter(b=>b.page==="home");
 if(homeBlocks.length){const section=document.createElement("section");section.className="cms-home-content";section.style.padding="0 0 70px";homeBlocks.forEach(b=>{const card=document.createElement("article");card.className="gate-card";const body=document.createElement("div");const h=document.createElement("h3");h.textContent=b.title||"";const p=document.createElement("p");p.textContent=b.body||"";body.append(h,p);card.append(body);section.append(card);});document.querySelector("main")?.append(section);}
})();
