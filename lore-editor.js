"use strict";
(()=> {
  if(sessionStorage.getItem("polaris-site-session")!=="active"||sessionStorage.getItem("polaris-user-role")!=="admin")return;
  const KEY="polaris-guide-cms-test-v1";
  const read=()=>{try{const d=JSON.parse(localStorage.getItem(KEY)||"{}");d.pages=Array.isArray(d.pages)?d.pages:[];d.tiles=Array.isArray(d.tiles)?d.tiles:[];d.blocks=Array.isArray(d.blocks)?d.blocks:[];return d;}catch{return{pages:[],tiles:[],blocks:[]}}};
  const write=d=>localStorage.setItem(KEY,JSON.stringify(d));
  let data=read();
  const css=document.createElement("style");
  css.textContent=`
  #lore-admin-tools{position:fixed;z-index:10050;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 24px);padding:10px 13px;border:1px solid #d8bd80;border-radius:13px;background:#09182af2;color:#fff;box-shadow:0 8px 30px #0008;font:12px Arial}
  #lore-admin-tools button,.lore-admin-control{border:1px solid #526983;border-radius:8px;padding:8px 11px;background:#18304a;color:#fff;cursor:pointer}
  .lore-admin-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px;margin:24px 0 90px}
  .lore-admin-card{position:relative;min-height:220px;display:flex;flex-direction:column;justify-content:end;overflow:hidden;padding:22px;border:1px solid #536982;border-radius:14px;background:#10243a;color:#fff;background-size:cover;background-position:center;text-decoration:none}
  .lore-admin-card:before{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#061222ed,transparent 85%)}
  .lore-admin-card>*{position:relative}.lore-admin-card strong{font:700 20px Manrope,Arial}.lore-admin-card p{font:13px Arial;color:#d4deeb;margin:8px 0 0}
  .lore-admin-card-tools{position:absolute!important;top:10px;right:10px;z-index:3;display:flex;gap:6px}
  .lore-admin-card-tools button{border:1px solid #d8bd80;border-radius:8px;padding:6px 9px;background:#09182a;color:#fff;cursor:pointer}
  .lore-admin-article{position:relative;margin:16px 0;padding:22px;border:1px solid var(--line,#526983);border-radius:12px;background:var(--panel,#10243a)}
  .lore-admin-article p{white-space:pre-wrap}
  #lore-admin-modal{position:fixed;z-index:10060;inset:0;background:#020914e8;display:grid;place-items:center;padding:16px}
  #lore-admin-modal form{width:min(580px,100%);max-height:90vh;overflow:auto;padding:22px;border:1px solid #526983;border-radius:14px;background:#0d1d32;color:#edf4ff;font:14px Arial;display:grid;gap:12px}
  #lore-admin-modal label{display:grid;gap:6px;color:#c7d5e5;font-size:12px}
  #lore-admin-modal input,#lore-admin-modal textarea{box-sizing:border-box;width:100%;padding:10px;border:1px solid #344d68;border-radius:7px;background:#08172a;color:#edf4ff}
  #lore-admin-modal textarea{min-height:130px;resize:vertical}
  #lore-admin-modal .actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
  #lore-admin-modal button{padding:9px 13px;border:1px solid #526983;border-radius:8px;background:#18304a;color:#fff;cursor:pointer}
  @media(max-width:560px){#lore-admin-tools{left:8px;right:8px;transform:none} .lore-admin-grid{grid-template-columns:1fr}}
  `;
  document.head.append(css);
  const main=document.querySelector("main");if(!main)return;
  main.querySelectorAll(":scope > section:not(.hero)").forEach(section=>{if(section.querySelector("[data-cms-tile-id],[data-cms-block-id]")||section.querySelector(".gate-card"))section.remove()});
  let grid=document.querySelector("#lore-admin-grid");
  if(!grid){grid=document.createElement("section");grid.id="lore-admin-grid";grid.className="lore-admin-grid";main.append(grid);}
  let articleRoot=document.querySelector("#lore-admin-articles");
  if(!articleRoot){articleRoot=document.createElement("div");articleRoot.id="lore-admin-articles";main.append(articleRoot);}
  const tools=document.createElement("div");tools.id="lore-admin-tools";
  const title=document.createElement("strong");title.textContent="Lore archive editor";tools.append(title);
  const addTile=document.createElement("button");addTile.textContent="+ Create lore tile";addTile.onclick=()=>editTile(null);tools.append(addTile);
  const addArticle=document.createElement("button");addArticle.textContent="+ Add lore article";addArticle.onclick=()=>editArticle(null);tools.append(addArticle);
  const editIntro=document.createElement("button");editIntro.textContent="Edit page introduction";editIntro.onclick=()=>editPage();tools.append(editIntro);
  document.body.append(tools);
  function modal(titleText,fields,values,onSave,onDelete){
    document.querySelector("#lore-admin-modal")?.remove();
    const overlay=document.createElement("div");overlay.id="lore-admin-modal";
    const form=document.createElement("form");const h=document.createElement("h2");h.textContent=titleText;form.append(h);
    const controls={};
    fields.forEach(([key,label,type])=>{const l=document.createElement("label");l.textContent=label;let el=document.createElement(type==="area"?"textarea":"input");if(type==="file"){el.type="file";el.accept="image/*"}else{el.value=values[key]||"";el.type="text"}l.append(el);form.append(l);controls[key]=el;});
    const actions=document.createElement("div");actions.className="actions";
    if(onDelete){const del=document.createElement("button");del.type="button";del.textContent="Delete";del.onclick=()=>{if(confirm("Delete this item and its nested content?"))onDelete()};actions.append(del)}
    const cancel=document.createElement("button");cancel.type="button";cancel.textContent="Cancel";cancel.onclick=()=>overlay.remove();
    const save=document.createElement("button");save.type="submit";save.textContent="Save";actions.append(cancel,save);form.append(actions);
    form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const v={};for(const [key,,type] of fields){if(type==="file"){const f=controls[key].files[0];if(f){if(!window.PolarisMedia)throw new Error("Image upload is not ready; refresh and retry.");v.image=await window.PolarisMedia.save(f)}}else v[key]=controls[key].value.trim()}onSave(v);overlay.remove()}catch(err){alert(err.message);save.disabled=false}};
    overlay.append(form);overlay.onclick=e=>{if(e.target===overlay)overlay.remove()};document.body.append(overlay);
  }
  function editTile(tile){
    const current=tile||{name:"",description:"",image:"",kind:"text",destination:""};
    modal(tile?"Edit lore tile":"Create lore tile",[["name","Tile title"],["description","Short description","area"],["image","Image URL"],["upload","Upload cover image","file"]],current,v=>{
      data=read();if(tile){const found=data.tiles.find(x=>x.id===tile.id);if(found)Object.assign(found,v)}else{const id="lore-entry-"+Date.now();data.tiles.push({id,parentId:"lore",destination:id,kind:"text",visible:true,...v})}write(data);render();
    },tile?()=>{data=read();removeTree(tile.id);write(data);render()}:null);
  }
  function removeTree(id){const ids=new Set([id]);let changed=true;while(changed){changed=false;data.tiles.forEach(t=>{if(ids.has(t.parentId)&&!ids.has(t.id)){ids.add(t.id);changed=true}})}data.tiles=data.tiles.filter(t=>!ids.has(t.id));data.blocks=data.blocks.filter(b=>!ids.has(b.parentId)&&!ids.has(b.page));}
  function editArticle(block){
    const current=block||{title:"",body:""};
    modal(block?"Edit lore article":"Add lore article",[["title","Article heading"],["body","Lore text","area"]],current,v=>{
      data=read();if(block){const found=data.blocks.find(x=>x.id===block.id);if(found)Object.assign(found,v)}else data.blocks.push({id:"lore-article-"+Date.now(),page:"lore",parentId:"lore",type:"text",...v});write(data);render();
    },block?()=>{data=read();data.blocks=data.blocks.filter(x=>x.id!==block.id);write(data);render()}:null);
  }
  function editPage(){
    const hero=main.querySelector(".hero"),e=hero?.querySelector(".eyebrow"),h=hero?.querySelector("h1"),p=hero?.querySelector(".hero-copy");
    modal("Edit Lore page introduction",[["eyebrow","Eyebrow"],["title","Main heading"],["description","Introduction","area"]],{eyebrow:e?.textContent,title:h?.textContent,description:p?.textContent},v=>{data=read();data.staticPages=data.staticPages||{};data.staticPages.lore={...(data.staticPages.lore||{}),...v};write(data);location.reload()});
  }
  function render(){
    data=read();grid.replaceChildren();articleRoot.replaceChildren();
    const tiles=data.tiles.filter(t=>(t.parentId==="lore"||t.destination==="lore")&&t.visible!==false);
    tiles.forEach(t=>{
      const card=document.createElement("a");card.className="lore-admin-card";card.href="page.html?tile="+encodeURIComponent(t.id)+"&cmsEditor=1";if(t.image&&window.PolarisMedia)window.PolarisMedia.resolve(t.image).then(url=>{card.style.backgroundImage=url?"linear-gradient(0deg,#06122255,#06122255),url("+JSON.stringify(url)+")":"";});else card.style.backgroundImage=t.image?"linear-gradient(0deg,#06122255,#06122255),url("+JSON.stringify(t.image)+")":"";
      const name=document.createElement("strong");name.textContent=t.name;const desc=document.createElement("p");desc.textContent=t.description||"";card.append(name,desc);
      const controls=document.createElement("span");controls.className="lore-admin-card-tools";
      const edit=document.createElement("button");edit.type="button";edit.textContent="Edit";edit.onclick=e=>{e.preventDefault();e.stopPropagation();editTile(t)};
      const del=document.createElement("button");del.type="button";del.textContent="Delete";del.onclick=e=>{e.preventDefault();e.stopPropagation();if(confirm("Delete this lore tile and its contents?")){data=read();removeTree(t.id);write(data);render()}};
      controls.append(edit,del);card.append(controls);grid.append(card);
    });
    data.blocks.filter(b=>b.page==="lore"||b.parentId==="lore").forEach(b=>{
      const article=document.createElement("article");article.className="lore-admin-article";
      const h=document.createElement("h2");h.textContent=b.title||"Lore article";const p=document.createElement("p");p.textContent=b.body||"";const edit=document.createElement("button");edit.className="lore-admin-control";edit.type="button";edit.textContent="Edit article";edit.onclick=()=>editArticle(b);article.append(h,p,edit);articleRoot.append(article);
    });
  }
  render();
})();