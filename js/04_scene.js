"use strict";
/* ---------- 場景 ---------- */
const world = $("world"), bgLayer = $("bgLayer"), spr = $("sprites");
async function setBg(name, dur){
  const nd = document.createElement("div"); nd.className = "bg";
  if (name === "black") nd.style.background = "#000";
  else if (name === "bg_wip"){ nd.className = "bg wip"; nd.textContent = "（施工中）"; }
  else nd.style.backgroundImage = `url(img/bg/${name}.webp)`;
  const olds = [...bgLayer.children];
  bgLayer.appendChild(nd);
  const jobs = [];
  if (dur > 0){
    nd.style.opacity = 0; jobs.push(nd.animate([{opacity:0},{opacity:1}], {duration: dur*1000, easing: "linear", fill: "forwards"}).finished);
    if (spr.children.length) jobs.push(spr.animate([{opacity:1},{opacity:0}], {duration: dur*1000, fill: "forwards"}).finished);
    if (lidsOn) jobs.push($("lids").animate([{opacity:1},{opacity:0}], {duration: dur*1000, fill: "forwards"}).finished);
  }
  await Promise.all(jobs);
  nd.style.opacity = 1; olds.forEach(o => o.remove());
  spr.getAnimations().forEach(a => a.cancel()); spr.innerHTML = "";
  if (lidsOn) clearLids();
}
function showSprite(img, tag){
  hideSprite(tag);
  const i = document.createElement("img"); i.className = "sprite"; i.dataset.tag = tag; i.src = `img/sprite/${img}.webp`; i.decoding = "sync"; spr.appendChild(i);
}
function hideSprite(tag){ [...spr.children].forEach(c => { if (c.dataset.tag === tag) c.remove(); }); }
