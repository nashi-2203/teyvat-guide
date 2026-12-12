"use strict";
(()=>{
 const KEY="polaris-guide-cms-test-v1";
 let data={pages:[],tiles:[],blocks:[]};
 try{const saved=JSON.parse(localStorage.getItem(KEY)||"null");if(saved&&Array.isArray(saved.pages)&&Array.isArray(saved.tiles)&&Array.isArray(saved.blocks))data=saved;}catch{}
 const params=new URLSearchParams(location.search),pageId=params.get("id"),tileId=params.get("tile"),collection=params.get("collection");
 const page=data.pages.find(p=>p.id===pageId),tile=data.tiles.find(t=>t.id===tileId),collectionTile=data.tiles.find(t=>t.id===collection);
 const title=document.querySelector("#cms-title"),desc=document.querySelector("#cms-description"),tilesRoot=document.querySelector("#cms-tiles"),content=document.querySelector("#cms-content");
 function openTile(t){
  if(t.kind==="url"&&/^https?:\/\//i.test(t.destination)){location.href=t.destination;return;}
  const editor=params.get("cmsEditor")==="1";
  if(t.kind==="page"){const map={lore:"lore.html",builds:"builds.html",paimon:"paimon.html",journey:"index.html#regions"};const dest=map[t.destination]||("page.html?id="+encodeURIComponent(t.destination));const u=new URL(dest,location.href);if(editor)u.searchParams.set("cmsEditor","1");location.href=u.pathname+u.search+u.hash;return;}
  const u=new URL(t.kind==="tiles"?"page.html?collection="+encodeURIComponent(t.id):"page.html?tile="+encodeURIComponent(t.id),location.href);if(editor)u.searchParams.set("cmsEditor","1");location.href=u.pathname+u.search+u.hash;
 }
 function renderTiles(items){tilesRoot.replaceChildren();items.filter(t=>t.visible!==false).forEach(t=>{const b=document.createElement("button");b.className="cms-tile";b.dataset.cmsTileId=t.id;b.type="button";if(t.image)b.style.backgroundImage='linear-gradient(0deg,#06122255,#06122222),url("'+t.image.replace(/"/g,"%22")+'")';const h=document.createElement("strong");h.textContent=t.name;const p=document.createElement("span");p.textContent=t.description||"";b.append(h,p);b.addEventListener("click",()=>openTile(t));tilesRoot.append(b);});}
 function renderBlocks(blocks){content.replaceChildren();blocks.forEach(b=>{if(b.type==="tiles"){const grid=document.createElement("section");grid.className="cms-tiles";grid.dataset.cmsBlockId=b.id;const items=data.tiles.filter(t=>(t.parentId===b.id||t.parentId===b.page||t.destination===b.page)&&t.visible!==false);items.forEach(t=>{const card=document.createElement("button");card.className="cms-tile";card.type="button";if(t.image)card.style.backgroundImage='linear-gradient(0deg,#06122255,#06122222),url("'+t.image.replace(/"/g,"%22")+'")';const h=document.createElement("strong");h.textContent=t.name;const p=document.createElement("span");p.textContent=t.description||"";card.append(h,p);card.addEventListener("click",()=>openTile(t));grid.append(card);});content.append(grid);return;}
  const section=document.createElement("section");section.className="cms-block";section.dataset.cmsBlockId=b.id;const h=document.createElement("h2");h.textContent=b.title||"";section.append(h);
  if(b.type==="image"&&b.image){const img=document.createElement("img");img.src=b.image;img.alt=b.title||"";section.append(img);}
  else if(b.type==="link"){const a=document.createElement("a");a.className="primary-link";a.href=/^https?:\/\//i.test(b.body||"")?b.body:"#";a.textContent=b.title||"Open link";section.append(a);}
  else{const p=document.createElement("p");p.textContent=b.body||"";section.append(p);}content.append(section);
 });}
 if(collectionTile){title.textContent=collectionTile.name;desc.textContent=collectionTile.description||"Explore this collection.";renderBlocks(data.blocks.filter(b=>b.parentId===collectionTile.id||b.page===collectionTile.id));renderTiles(data.tiles.filter(t=>t.parentId===collectionTile.id||(t.destination===collectionTile.id&&t.id!==collectionTile.id)));}
 else if(tile){title.textContent=tile.name;desc.textContent=tile.description||"";renderBlocks(data.blocks.filter(b=>b.parentId===tile.id||b.page===tile.id||b.page===tile.destination));renderTiles(data.tiles.filter(t=>t.parentId===tile.id||t.destination===tile.id));if(!content.children.length&&!tilesRoot.children.length){const p=document.createElement("p");p.className="cms-empty";p.textContent="This content page is ready for blocks. Add content from the visual editor.";content.append(p);}}
 else if(page){title.textContent=page.name;desc.textContent=page.description||"";renderBlocks(data.blocks.filter(b=>b.parentId===page.id||b.page===page.id));renderTiles(data.tiles.filter(t=>(t.parentId===page.id||t.destination===page.id)&&t.visible!==false));if(!content.children.length&&!tilesRoot.children.length){const p=document.createElement("p");p.className="cms-empty";p.textContent="This page is ready for content. Add text, images, or tiles from Admin Studio.";content.append(p);}}
 else{title.textContent="Page not found";desc.textContent="This page may have been removed or is not available.";const p=document.createElement("p");p.className="cms-empty";p.textContent="Return to the homepage or choose another page.";content.append(p);}
 document.body.dataset.cmsContainerId=page? page.id : tile? tile.id : collectionTile? collectionTile.id : "";
 const nav=document.querySelector(".topbar nav");data.pages.filter(p=>p.visible!==false&&p.type==="tab"&&!["home","journey"].includes(p.id)).forEach(p=>{const a=document.createElement("a");a.href="page.html?id="+encodeURIComponent(p.id);a.textContent=p.name;nav.insertBefore(a,nav.querySelector("#theme-toggle"));});
})();
