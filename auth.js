"use strict";
(()=>{
 const path=location.pathname.split("/").pop()||"index.html";
 const KEY="polaris-guide-cms-test-v1";
 const nativeGet=Storage.prototype.getItem,nativeSet=Storage.prototype.setItem;
 let cached,loaded=false;
 function loadSiteData(){
  if(loaded)return cached;
  loaded=true;
  try{
   const xhr=new XMLHttpRequest();xhr.open("GET","/guide/api/site-data",false);xhr.send();
   if(xhr.status===200){const value=JSON.parse(xhr.responseText).value;if(value){cached=JSON.stringify(value);return cached;}}
  }catch(error){console.warn("Polaris CMS data is temporarily unavailable:",error);}
  cached=nativeGet.call(localStorage,KEY);
  return cached;
 }
 Storage.prototype.getItem=function(key){
  if(this===localStorage&&key===KEY)return loadSiteData();
  return nativeGet.call(this,key);
 };
 Storage.prototype.setItem=function(key,value){
  nativeSet.call(this,key,value);
  if(this!==localStorage||key!==KEY)return;
  cached=String(value);loaded=true;
  try{
   const xhr=new XMLHttpRequest();xhr.open("PUT","/guide/api/site-data",false);
   xhr.setRequestHeader("Content-Type","application/json");xhr.send(JSON.stringify({value:JSON.parse(cached)}));
   if(xhr.status<200||xhr.status>=300)console.error("Polaris CMS save failed:",xhr.status,xhr.responseText);
  }catch(error){console.error("Polaris CMS save failed:",error);}
 };
 function getUser(){
  const xhr=new XMLHttpRequest();
  try{xhr.open("GET","/guide/api/auth/me",false);xhr.send();}catch{return null;}
  if(xhr.status!==200)return null;
  try{return JSON.parse(xhr.responseText).user||null;}catch{return null;}
 }
 const user=getUser();
 if(!user){
  sessionStorage.removeItem("polaris-site-session");
  sessionStorage.removeItem("polaris-user-role");
  sessionStorage.removeItem("polaris-username");
  if(path==="admin.html"){
   const next=location.pathname+location.search+location.hash;
   location.replace("/guide/login.html?next="+encodeURIComponent(next));
   return;
  }
  if(path!=="login.html"){
   const nav=document.querySelector(".topbar nav");
   if(nav&&!nav.querySelector("#site-login-link")){const a=document.createElement("a");a.id="site-login-link";a.href="login.html";a.textContent="Sign in";nav.insertBefore(a,nav.querySelector("#theme-toggle"));}
  }
  return;
 }
 sessionStorage.setItem("polaris-site-session","active");
 sessionStorage.setItem("polaris-user-role",user.role);
 sessionStorage.setItem("polaris-username",user.username);
 if(path==="admin.html"&&user.role!=="admin"){location.replace("/guide/index.html");return;}
 if(user.role==="admin"){
  try{
   const xhr=new XMLHttpRequest();xhr.open("GET","/guide/api/site-data",false);xhr.send();
   if(xhr.status===200&&JSON.parse(xhr.responseText).value===null){
    const legacy=nativeGet.call(localStorage,KEY);
    if(legacy){
     const save=new XMLHttpRequest();save.open("PUT","/guide/api/site-data",false);
     save.setRequestHeader("Content-Type","application/json");
     save.send(JSON.stringify({value:JSON.parse(legacy)}));
     if(save.status>=200&&save.status<300){cached=legacy;loaded=true;}
    }
   }
  }catch(error){console.error("Could not migrate local CMS draft:",error);}
 }
 const nav=document.querySelector(".topbar nav");
 if(nav){
  if(user.role==="admin"&&!nav.querySelector("#site-admin-link")){
   const a=document.createElement("a");a.id="site-admin-link";a.href="admin.html";a.textContent="Admin Studio";nav.append(a);
  }
  if(!nav.querySelector("#site-logout")){
   const b=document.createElement("button");b.id="site-logout";b.type="button";b.className="theme-toggle";
   b.textContent="Log out";b.style.cssText="font-size:11px;width:auto;padding:8px 12px;border-radius:999px";
   b.addEventListener("click",async()=>{
    try{await fetch("/guide/api/auth/logout",{method:"POST",credentials:"same-origin"});}catch(error){console.warn("Logout request failed:",error);}
    sessionStorage.clear();location.replace("/guide/index.html");
   });
   nav.append(b);
  }
 }
})();