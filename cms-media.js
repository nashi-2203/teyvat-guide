"use strict";
(()=>{
 const DB="polaris-guide-media-v1",STORE="images";
 function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
 async function save(file){
  if(!file||!file.type.startsWith("image/"))throw new Error("Choose a valid image file.");
  if(file.size>12*1024*1024)throw new Error("Please use an image smaller than 12 MB.");
  const form=new FormData();form.append("file",file);
  const response=await fetch("/guide/api/admin/upload",{method:"POST",body:form,credentials:"same-origin"});
  const result=await response.json();if(!response.ok)throw new Error(result.detail||"Image upload failed.");
  return result.url.startsWith("/uploads/")?"/guide"+result.url:result.url;
 }
 async function resolve(src){
  if(!src)return src;
  if(src.startsWith("/uploads/"))return "/guide"+src;
  if(!src.startsWith("polaris-local:"))return src;
  const db=await open(),id=src.slice("polaris-local:".length),blob=await new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});db.close();return blob?URL.createObjectURL(blob):"";
 }
 async function apply(el,src,mode){const url=await resolve(src);if(!url)return;if(mode==="background"||!(el instanceof HTMLImageElement))el.style.backgroundImage='linear-gradient(0deg,#06122266,#06122222),url("'+url.replace(/"/g,"%22")+'")';else el.src=url;}
 window.PolarisMedia={save,resolve,apply};
})();
