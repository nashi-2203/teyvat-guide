"use strict";
(()=>{
 const form=document.querySelector("#login-form");if(!form)return;
 const error=document.querySelector("#login-error"),submit=document.querySelector("#account-submit");
 const title=document.querySelector("#account-title"),description=document.querySelector("#account-description");
 const switchPrompt=document.querySelector("#switch-prompt"),switchButton=document.querySelector("#switch-mode");
 const username=document.querySelector("#username"),password=document.querySelector("#password");
 let creating=false;
 function setMode(next){
  creating=next;error.textContent="";
  title.textContent=creating?"Create your account.":"Sign in.";
  description.textContent=creating?"Create a traveler account to access the Polaris Guide.":"Sign in to continue to the Polaris Guide.";
  submit.innerHTML=creating?"Create account <span>→</span>":"Continue <span>→</span>";
  password.autocomplete=creating?"new-password":"current-password";
  switchPrompt.textContent=creating?"Already have an account?":"New to Polaris Guide?";
  switchButton.textContent=creating?"Sign in":"Create an account";
 }
 switchButton.addEventListener("click",()=>setMode(!creating));
 form.addEventListener("submit",async event=>{
  event.preventDefault();error.textContent="";submit.disabled=true;submit.textContent=creating?"Creating account…":"Signing in…";
  const credentials={username:username.value.trim(),password:password.value};
  try{
   if(creating){
    const registration=await fetch("/guide/api/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify(credentials)});
    const registered=await registration.json();if(!registration.ok)throw new Error(registered.detail||"Unable to create account.");
   }
   const response=await fetch("/guide/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify(credentials)});
   const result=await response.json();if(!response.ok)throw new Error(result.detail||"Unable to sign in.");
   sessionStorage.setItem("polaris-site-session","active");sessionStorage.setItem("polaris-user-role",result.user.role);sessionStorage.setItem("polaris-username",result.user.username);
   let target=result.user.role==="admin"?"admin.html":"index.html";
   const requested=new URLSearchParams(location.search).get("next");
   if(requested){try{const url=new URL(requested,location.href);if(url.origin===location.origin&&url.pathname.endsWith(".html")){const page=url.pathname.split("/").pop();if(result.user.role==="admin"||page!=="admin.html")target=page+url.search+url.hash;}}catch{}}
   location.replace(target);
  }catch(err){error.textContent=err.message;password.value="";}
  finally{submit.disabled=false;setMode(creating);}
 });
})();
