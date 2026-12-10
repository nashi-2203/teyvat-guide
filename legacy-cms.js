"use strict";
(()=>{
 const KEY="polaris-guide-cms-test-v1";let data=null;try{data=JSON.parse(localStorage.getItem(KEY)||"null");}catch{}
 if(!data||!Array.isArray(data.blocks)||!Array.isArray(data.tiles))return;
 const file=location.pathname.split("/").pop(),pageId=file==="lore.html"?"lore":file==="builds.html"?"builds":file==="paimon.html"?"paimon":null;
 if(!pageId)return;
 const main=document.querySelector("main");if(!main)return;
 const blocks=data.blocks.filter(b=>b.page===pageId),tiles=data.tiles.filter(t=>t.destination===pageId&&t.visible!==false);
 if(!blocks.length&&!tiles.length)return;
 const section=document.createElement("section");section.style.cssText="padding:0 0 80px";
 blocks.forEach(b=>{const card=document.createElement("article");card.className="gate-card";card.style.margin="18px 0";const body=document.createElement("div");const h=document.createElement("h2");h.textContent=b.title||"";h.style.cssText="font:700 20px Manrope;margin:0 0 8px";body.append(h);
 if(b.type==="image"&&b.image){const img=document.createElement("img");img.src=b.image;img.alt=b.title||"";img.style.cssText="max-width:100%;max-height:480px;object-fit:contain";body.append(img);}else{const p=document.createElement("p");p.textContent=b.body||"";p.style.color="var(--muted)";body.append(p);}card.append(body);section.append(card);});
 if(tiles.length){const grid=document.createElement("div");grid.className="feature-hub";tiles.forEach(t=>{const a=document.createElement("a");a.className="feature-tile";let href=t.kind==="url"&&/^https?:\/\//i.test(t.destination)?t.destination:t.kind==="page"?({lore:"lore.html",builds:"builds.html",paimon:"paimon.html"}[t.destination]||("page.html?id="+encodeURIComponent(t.destination))):t.kind==="tiles"?"page.html?collection="+encodeURIComponent(t.id):"page.html?tile="+encodeURIComponent(t.id);a.href=href;const copy=document.createElement("span");copy.className="feature-tile-copy";const name=document.createElement("strong");name.textContent=t.name;const p=document.createElement("span");p.textContent=t.description||"";copy.append(name,p);a.append(copy);grid.append(a);});section.append(grid);}
 main.append(section);
})();