"use strict";
(()=>{
 const form=document.querySelector("#login-form");if(!form)return;
 const error=document.querySelector("#login-error"),submit=form.querySelector('button[type="submit"]');
 form.addEventListener("submit",async event=>{
  event.preventDefault();error.textContent="";submit.disabled=true;submit.textContent="Signing in…";
  try{
   const response=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({username:document.querySelector("#username").value.trim(),password:document.querySelector("#password").value})});
   const result=await response.json();if(!response.ok)throw new Error(result.detail||"Unable to sign in.");
   sessionStorage.setItem("polaris-site-session","active");sessionStorage.setItem("polaris-user-role",result.user.role);sessionStorage.setItem("polaris-username",result.user.username);
   let target=result.user.role==="admin"?"admin.html":"index.html";
   const requested=new URLSearchParams(location.search).get("next");
   if(requested){try{const url=new URL(requested,location.href);if(url.origin===location.origin&&url.pathname.endsWith(".html")){const page=url.pathname.split("/").pop();if(result.user.role==="admin"||page!=="admin.html")target=page+url.search+url.hash;}}catch{}}
   location.replace(target);
  }catch(err){error.textContent=err.message;document.querySelector("#password").value="";}
  finally{submit.disabled=false;submit.textContent="Continue →";}
 });
})();
