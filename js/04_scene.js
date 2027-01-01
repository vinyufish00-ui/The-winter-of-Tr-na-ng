"use strict";
/* ---------- 場景 ---------- */
const world = $("world"), bgLayer = $("bgLayer"), spr = $("sprites");
/* 回憶效果：不在遊戲中即時模糊（太吃效能），改成事先把圖縮小、去色、變暗做成「回憶版」，要用時直接換圖。
   縮小 1/3 再放大，看起來就是柔焦的模糊。 */
const MEMBAKE = {};
async function bakeMem(src){
  if (MEMBAKE[src]) return;
  try {
    const im = await loadImg(src); if (!im.naturalWidth) return;
    const w = Math.max(1, Math.round(im.naturalWidth / 3)), h = Math.max(1, Math.round(im.naturalHeight / 3));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4){
      const g = .299*p[i] + .587*p[i+1] + .114*p[i+2];
      p[i] = (g + (p[i]-g)*.3)*.9; p[i+1] = (g + (p[i+1]-g)*.3)*.9; p[i+2] = (g + (p[i+2]-g)*.3)*.9;
    }
    x.putImageData(d, 0, 0);
    const b = await new Promise(r => c.toBlob(r, "image/png")); if (b) MEMBAKE[src] = URL.createObjectURL(b);
  } catch(e){ console.warn("bakeMem fail", src, e); }
}
const memUrl = src => (inMemory && MEMBAKE[src]) || src;
/* 把畫面上現有的背景／立繪換成回憶版（toMem=true）或換回原圖，dur 秒內淡入淡出 */
async function memSwap(toMem, dur){
  const jobs = [];
  spr.style.transition = dur > 0 ? `filter ${dur}s linear` : "none"; spr.style.filter = toMem ? "saturate(.3) brightness(.9)" : "none";   // 人物只變灰變暗，不模糊
  [...bgLayer.children].forEach(el => {
    const src = el.dataset.src; if (!src) return;
    const target = toMem ? MEMBAKE[src] : src; if (!target) return;
    const apply = e => { if (e.tagName === "IMG") e.src = target; else e.style.backgroundImage = `url(${target})`; };
    if (!(dur > 0)){ apply(el); return; }
    const cl = el.cloneNode(false); apply(cl); cl.style.opacity = 0; el.after(cl);
    jobs.push(cl.animate([{opacity:0},{opacity:1}], {duration: dur*1000, easing: "linear", fill: "forwards"}).finished.then(() => { apply(el); cl.remove(); }));
  });
  await Promise.all(jobs);
}
async function setBg(name, dur){
  const g0 = gen;
  const nd = document.createElement("div"); nd.className = "bg";
  if (name === "black") nd.style.background = "#000";
  else if (name === "bg_wip"){ nd.className = "bg wip"; nd.textContent = "（施工中）"; }
  else { nd.dataset.src = `img/bg/${name}.webp`; nd.style.backgroundImage = `url(${memUrl(nd.dataset.src)})`; }
  const olds = [...bgLayer.children];
  bgLayer.appendChild(nd);
  const jobs = [];
  if (dur > 0 && lidsOn){
    // 眼皮還闔著時（整個畫面其實是黑的）：舊背景和人物直接收掉，只讓眼皮慢慢淡出、露出新背景，
    // 不然眼皮淡出的途中會透出一下舊畫面（像眨眼時閃一下模糊的背景）
    olds.forEach(o => o.style.opacity = 0); spr.style.opacity = 0;
    jobs.push($("lids").animate([{opacity:1},{opacity:0}], {duration: dur*1000, fill: "forwards"}).finished);
  } else if (dur > 0){
    nd.style.opacity = 0; jobs.push(nd.animate([{opacity:0},{opacity:1}], {duration: dur*1000, easing: "linear", fill: "forwards"}).finished);
    if (spr.children.length) jobs.push(spr.animate([{opacity:1},{opacity:0}], {duration: dur*1000, fill: "forwards"}).finished);
  }
  await Promise.all(jobs);
  if (g0 !== gen){ nd.remove(); return; }   // 這一輪已被取消（回顧、讀檔），不要動新的畫面
  nd.style.opacity = 1; olds.forEach(o => o.remove());
  spr.getAnimations().forEach(a => a.cancel()); spr.innerHTML = ""; spr.style.opacity = "";
  if (lidsOn) clearLids();
}
function showSprite(img, tag){
  hideSprite(tag);
  const i = document.createElement("img"); i.className = "sprite"; i.dataset.tag = tag; i.src = `img/sprite/${img}.webp`; i.decoding = "sync"; spr.appendChild(i);
}
function hideSprite(tag){ [...spr.children].forEach(c => { if (c.dataset.tag === tag) c.remove(); }); }
