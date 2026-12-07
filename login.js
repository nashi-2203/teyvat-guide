"use strict";
const DEMO_USER="admin",DEMO_PASS="PolarisTest2026!";
document.querySelector("#login-form").addEventListener("submit",e=>{e.preventDefault();const u=document.querySelector("#username").value.trim(),p=document.querySelector("#password").value;const err=document.querySelector("#login-error");if(u===DEMO_USER&&p===DEMO_PASS){sessionStorage.setItem("polaris-demo-admin","yes");location.href="admin.html";}else{err.textContent="Incorrect username or password.";document.querySelector("#password").value="";}});
