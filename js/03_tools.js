"use strict";
/* ---------- FPS ---------- */
(function(){ let f = 0, t0 = performance.now(), on = false;
  $("bFps").onclick = e => { e.stopPropagation(); on = !on; $("fps").style.display = on ? "block" : "none"; };
  (function loop(t){ f++; if (t - t0 >= 1000){ if (on) $("fps").textContent = f + " FPS"; f = 0; t0 = t; } requestAnimationFrame(loop); })(t0);
})();
/* ---------- 讀取素材 ---------- */
function loadImg(src){ return new Promise(res => { const i = new Image(); i.onload = i.onerror = () => { (i.decode ? i.decode().catch(()=>{}) : Promise.resolve()).then(() => res(i)); }; i.src = src; }); }
async function preload(){
  const EXTRA = ["bg","overlay","bar","thumb","thumb_h","radio","radio_on","check","check_on","slot","slot_h"].map(n => `img/ui/gm/${n}.png`).concat(["img/ui/setting.png","img/ui/namebox_mid.png","img/ui/lid_top.png","img/ui/lid_bot.png","img/ui/confirm_box.png","img/ui/confirm_overlay.webp"]);   // 選單用的圖也先載好，開設定時才不會卡
  const list = ASSETS.images.concat(EXTRA), snd = ASSETS.sfx; let done = 0; const total = list.length + snd.length + 1;
  const bump = () => { done++; const p = Math.round(done/total*100); $("ltxt").textContent = `載入中… ${p}%`; document.querySelector("#lbar i").style.width = p + "%"; };
  const jobs = [];
  for (const s of list) jobs.push(loadImg(s).then(bump));
  for (const n of snd) jobs.push(loadBuf(n).catch(e => console.warn("sfx fail", n, e)).then(bump));
  jobs.push((document.fonts ? document.fonts.load('34px ZH', '提爾納諾') : Promise.resolve()).catch(()=>{}).then(bump));
  // 證書抽屜的字型也先載好，不然第一次打開時字會是空的
  jobs.push((document.fonts ? document.fonts.load('26px UOQ', '回顧誓言檢視過往略過自動發簽名蓋章婚約條款') : Promise.resolve()).catch(()=>{}));
  await Promise.all(jobs);
  $("ltxt").textContent = "處理回憶畫面…";
  await Promise.all(list.filter(s => /^img\/bg\//.test(s)).map(bakeMem));
}
