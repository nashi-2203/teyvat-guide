"use strict";
(function(){
  const key="polaris-site-session";
  const path=location.pathname.split("/").pop()||"index.html";
  if(path==="login.html") return;
  if(sessionStorage.getItem(key)!=="active"){
    const next=location.pathname+location.search+location.hash;
    location.replace("login.html?next="+encodeURIComponent(next));
    return;
  }
  const nav=document.querySelector(".topbar nav");
  if(nav&&!document.querySelector("#site-logout")){
    const b=document.createElement("button");
    b.id="site-logout";b.type="button";b.className="theme-toggle";b.textContent="Log out";
    b.style.cssText="font-size:11px;width:auto;padding:8px 12px;border-radius:999px";
    b.addEventListener("click",()=>{sessionStorage.removeItem(key);sessionStorage.removeItem("polaris-demo-admin");location.replace("login.html");});
    nav.append(b);
  }
})();