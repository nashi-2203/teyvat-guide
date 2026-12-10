"use strict";
const THEME_KEY="polaris-teyvat-theme";
function setTheme(theme){const light=theme==="light";document.documentElement.dataset.theme=light?"light":"dark";const b=document.querySelector("#theme-toggle");if(b){b.setAttribute("aria-label",light?"Switch to dark mode":"Switch to light mode");const i=b.querySelector(".theme-icon"),l=b.querySelector(".theme-label");if(i)i.textContent=light?"☾":"☼";if(l)l.textContent=light?"Dark mode":"Light mode";}}
setTheme(localStorage.getItem(THEME_KEY)||"dark");
document.querySelector("#theme-toggle")?.addEventListener("click",()=>{const next=document.documentElement.dataset.theme==="dark"?"light":"dark";localStorage.setItem(THEME_KEY,next);setTheme(next);});
