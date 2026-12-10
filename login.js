"use strict";
const DEMO_USER="admin",DEMO_PASS="PolarisTest2026!";
if(sessionStorage.getItem("polaris-site-session")==="active"&&sessionStorage.getItem("polaris-demo-admin")==="yes"){location.replace("admin.html");}
const form=document.querySelector("#login-form");
form.addEventListener("submit",e=>{
 e.preventDefault();
 const u=document.querySelector("#username").value.trim(),p=document.querySelector("#password").value;
 const err=document.querySelector("#login-error");
 if(u===DEMO_USER&&p===DEMO_PASS){
  sessionStorage.setItem("polaris-site-session","active");
  sessionStorage.setItem("polaris-demo-admin","yes");
  const requested=new URLSearchParams(location.search).get("next")||"index.html";
  const safe=requested.startsWith("/")||(!requested.startsWith("http")&&!requested.startsWith("//"))?requested:"index.html";
  location.replace(safe==="login.html"?"index.html":safe);
 }else{
  err.textContent="Incorrect username or password.";
  document.querySelector("#password").value="";
 }
});
