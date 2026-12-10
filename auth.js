"use strict";
(()=>{
 const path=location.pathname.split("/").pop()||"index.html";
 const role=sessionStorage.getItem("polaris-user-role");
 const signedIn=sessionStorage.getItem("polaris-site-session")==="active";
 if(path==="login.html")return;
 if(!signedIn){const next=location.pathname+location.search+location.hash;location.replace("login.html?next="+encodeURIComponent(next));return;}
 if(path==="admin.html"&&role!=="admin"){location.replace("index.html");return;}
 const nav=document.querySelector(".topbar nav");
 if(nav){
  if(role==="admin"&&!nav.querySelector("#site-admin-link")){
   const a=document.createElement("a");a.id="site-admin-link";a.href="admin.html";a.textContent="Admin Studio";nav.append(a);
  }
  if(!nav.querySelector("#site-logout")){
   const b=document.createElement("button");b.id="site-logout";b.type="button";b.className="theme-toggle";b.textContent="Log out";
   b.style.cssText="font-size:11px;width:auto;padding:8px 12px;border-radius:999px";
   b.addEventListener("click",()=>{sessionStorage.clear();location.replace("login.html");});nav.append(b);
  }
 }
})();