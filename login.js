"use strict";
(()=>{
 const accounts={
  admin:{password:"PolarisTest2026!",role:"admin"},
  traveler:{password:"Traveler2026!",role:"user"}
 };
 const form=document.querySelector("#login-form");
 if(!form)return;
 if(sessionStorage.getItem("polaris-site-session")==="active"){
  const role=sessionStorage.getItem("polaris-user-role");
  location.replace(role==="admin"?"admin.html":"index.html");
  return;
 }
 form.addEventListener("submit",event=>{
  event.preventDefault();
  const username=document.querySelector("#username").value.trim().toLowerCase();
  const password=document.querySelector("#password").value;
  const account=accounts[username],error=document.querySelector("#login-error");
  if(!account||account.password!==password){
   error.textContent="That username or password is incorrect.";
   document.querySelector("#password").value="";
   return;
  }
  sessionStorage.setItem("polaris-site-session","active");
  sessionStorage.setItem("polaris-user-role",account.role);
  sessionStorage.setItem("polaris-demo-admin",account.role==="admin"?"yes":"no");
  let target=account.role==="admin"?"admin.html":"index.html";
  const requested=new URLSearchParams(location.search).get("next");
  if(requested){
   try{
    const url=new URL(requested,location.href);
    if(url.origin===location.origin&&url.pathname.endsWith(".html")){
     const requestedPage=url.pathname.split("/").pop();
     if(account.role==="admin"||requestedPage!=="admin.html")target=requestedPage+url.search+url.hash;
    }
   }catch{}
  }
  location.replace(target==="login.html"?"index.html":target);
 });
})();