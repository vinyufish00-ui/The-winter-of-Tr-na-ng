"use strict";
/* ---------- 選單與流程（版型照 Ren'Py 的 screens.rpy） ---------- */
function unlockAudio(){
  if (unlockAudio.p) return unlockAudio.p;   // 只做一次，之後再呼叫不會打斷正在播的音樂
  AC.resume();
  try { if (!unlockAudio.sil){   // 一段無聲音檔：讓 iPad / iPhone 把網頁當成「播放媒體」，聲音才不會被靜音鍵擋住
    const n = 8000, b = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    s(0, "RIFF"); b.setUint32(4, 36 + n * 2, true); s(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, 8000, true); b.setUint32(28, 16000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, "data"); b.setUint32(40, n * 2, true);
    const a = new Audio(URL.createObjectURL(new Blob([b], {type: "audio/wav"}))); a.loop = true; a.setAttribute("playsinline", ""); unlockAudio.sil = a; }
    unlockAudio.sil.play().catch(() => {}); } catch(e){}
  unlockAudio.p = Promise.all(musicEls.map(m => { m.e.muted = true; m.e.src = "audio/page_flip.mp3"; const p = m.e.play(); return p ? p.then(() => { m.e.pause(); m.e.muted = false; }).catch(() => { m.e.muted = false; }) : Promise.resolve(); }));
  return unlockAudio.p;
}
/* 主選單音樂（Ren'Py: config.main_menu_music = bgm_midvinter，淡入 0.5 秒）。
   瀏覽器規定「玩家點過畫面」才能出聲：能自動播就直接播，不行的話，玩家第一次點畫面（點哪裡都可以）就開始。 */
let menuMusicBusy = false;
function menuMusic(){
  if (inGame || AC.state !== "running" || menuMusicBusy) return;
  if (curMusic && !curMusic.e.paused) return;   // 已經在播了就不要再開一份（之前音樂重疊就是這裡）
  menuMusicBusy = true; curMusic = null;
  playMusic("bgm_midvinter", 0, .5).finally(() => { menuMusicBusy = false; });
}
addEventListener("pointerdown", () => { unlockAudio().then(() => { if (!inGame) menuMusic(); }); }, true);
function toMenu(){ menuMusic(); $("warn").style.display = "none"; $("gm").style.display = "none"; $("menu").style.display = "block"; const v = $("mvid"); v.play().catch(()=>{}); }
function startGame(){ unlockAudio(); $("gm").style.display = "none"; $("menu").style.display = "none"; $("mvid").pause(); $("warn").style.display = "block"; }
$("goBtn").onclick = startGame;

let gmPage = "pref", slotPage = 1, confirmMain = false;
function savePrefs(){ try { localStorage.setItem("tl_prefs", JSON.stringify(P)); } catch(e){} }
function toast(t){ const e = $("toast"); if (e.parentNode !== $("stage")) $("stage").appendChild(e); e.textContent = t; e.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.opacity = 0, 2200); }
function el(h){ const t = document.createElement("div"); t.innerHTML = h; return t.firstElementChild; }
function slider(key, max){
  const d = document.createElement("div"); d.className = "sl"; const th = document.createElement("i"); d.appendChild(th);
  const set = v => { v = Math.max(0, Math.min(1, v)); th.style.left = (v * 510) + "px"; return v; };
  set(P[key] / max);
  const mv = e => { const r = d.getBoundingClientRect(); const v = set((e.clientX - r.left - 7.5 * r.width / 525) / (r.width * 510 / 525)); P[key] = v * max; if (key === "music") musicPref.gain.value = P.music; if (key === "sound") sfxPref.gain.value = P.sound; if (key === "master") applyMaster(); };
  d.onpointerdown = e => { d.setPointerCapture(e.pointerId); mv(e); d.onpointermove = mv; };
  d.onpointerup = d.onpointercancel = () => { d.onpointermove = null; savePrefs(); if (key === "sound") playSfx("sound", "page_flip"); };
  return d;
}
function navItems(){ return inGame ? [["history","歷史"],["save","儲存"],["load","載入"],["pref","設定"],["about","關於"],["main","主選單"]] : [["start","開始"],["load","載入"],["pref","設定"],["about","關於"]]; }
const TITLES = {history: "歷史", save: "儲存", load: "載入", pref: "設定", about: "關於"};
function fmtTime(t){ const d = new Date(t), p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; }
function renderGm(){
  const c = $("gmC"); c.innerHTML = ""; $("gmT").textContent = TITLES[gmPage];
  $("gm").classList.toggle("ingame", inGame);
  const nav = $("gmNav"); nav.innerHTML = "";
  navItems().forEach(([k, t]) => {
    const b = el(`<div class="tb">${t}</div>`); if (k === gmPage) b.classList.add("sel");
    if (k === "main" && confirmMain) b.textContent = "再按一次確認";
    b.onclick = () => {
      if (k === "start") startGame();
      else if (k === "main"){ if (!confirmMain){ confirmMain = true; renderGm(); setTimeout(() => { confirmMain = false; if (gmOpen()) renderGm(); }, 2500); } else { confirmMain = false; toMainMenu(); } }
      else { gmPage = k; renderGm(); }
    };
    nav.appendChild(b);
  });
  if (gmPage === "pref"){
    const row = el('<div class="row"></div>');
    const a = el('<div class="col"><div class="lab">顯示</div></div>'); const fs = () => !!document.fullscreenElement;
    const o1 = el('<div class="opt">視窗</div>'), o2 = el('<div class="opt">全螢幕</div>'); (fs() ? o2 : o1).classList.add("on");
    o1.onclick = () => { if (fs()) document.exitFullscreen().catch(()=>{}); o1.classList.add("on"); o2.classList.remove("on"); };
    o2.onclick = () => { const r = document.documentElement.requestFullscreen; if (r) r.call(document.documentElement).catch(()=>{}); o2.classList.add("on"); o1.classList.remove("on"); };
    a.append(o1, o2); row.appendChild(a);
    const b = el('<div class="col"><div class="lab">略過</div></div>');
    [["未讀文字", "skipUnread"], ["選擇後", "skipAfter"], ["過渡", "trans"]].forEach(([t, k]) => { const o = el(`<div class="opt ck">${t}</div>`); o.classList.toggle("on", !!P[k]); o.onclick = () => { P[k] = !P[k]; o.classList.toggle("on", P[k]); savePrefs(); }; b.appendChild(o); });
    row.appendChild(b); c.appendChild(row);
    const sr = el('<div class="row" style="margin-top:60px"></div>');
    const l = el('<div style="width:600px"></div>'), r = el('<div></div>');
    l.append(el('<div class="lab">文字顯示速度</div>'), slider("cps", 200), el('<div class="lab">自動前進時間</div>'), slider("afm", 30));
    const mu = el(`<div class="opt ck" style="margin-top:28px">全部靜音</div>`); mu.classList.toggle("on", muted); mu.onclick = () => { setMuted(!muted); mu.classList.toggle("on", muted); };
    r.append(el('<div class="lab">總音量</div>'), slider("master", 1), el('<div class="lab">音樂音量</div>'), slider("music", 1), el('<div class="lab">音效音量</div>'), slider("sound", 1), mu);
    sr.append(l, r); c.appendChild(sr);
  } else if (gmPage === "save" || gmPage === "load"){
    c.appendChild(el(`<div class="pg">頁面 ${slotPage}</div>`));
    const g = el('<div class="slots"></div>');
    for (let i = 1; i <= 6; i++){
      const d = readSlot(slotPage, i);
      const s = el(`<div class="slot"><div class="shot"></div><div class="tm"></div></div>`);
      const sh = s.querySelector(".shot"); if (d && d.shot) sh.style.cssText = `background:url(${d.shot}) center/cover`; else sh.textContent = d ? d.snip.slice(0, 42) : ""; s.querySelector(".tm").textContent = d ? fmtTime(d.ts) : "空槽";
      s.onclick = async () => {
        if (gmPage === "save"){ const sn = snapshot(); if (!sn) return; sn.shot = await captureShot(); writeSlot(slotPage, i, sn); renderGm(); toast("已儲存"); }
        else if (d){ closeGmKeep(); beginGame({step: d.step, choices: d.choices}); }
      };
      g.appendChild(s);
    }
    c.appendChild(g);
    const pgs = el('<div class="pgs"></div>');
    const mk = (t, f) => { const b = el(`<div class="tb">${t}</div>`); b.onclick = f; if (String(slotPage) === t) b.classList.add("sel"); pgs.appendChild(b); };
    mk("<", () => { slotPage = slotPage > 1 ? slotPage - 1 : 9; renderGm(); });
    for (let i = 1; i <= 9; i++) mk(String(i), () => { slotPage = i; renderGm(); });
    mk(">", () => { slotPage = slotPage < 9 ? slotPage + 1 : 1; renderGm(); });
    c.appendChild(pgs);
  } else if (gmPage === "history"){
    const box = el('<div class="hist"></div>');
    if (!hist.length) box.appendChild(el('<div class="lab" style="margin-left:255px">對話歷史記錄為空。</div>'));
    hist.slice(-250).forEach(h => { const r = el('<div class="hrow"><div class="hn"></div><div class="ht"></div></div>'); r.children[0].textContent = h.who; r.children[0].style.color = h.color; r.children[1].textContent = h.text; box.appendChild(r); });
    c.appendChild(box); setTimeout(() => { box.scrollTop = box.scrollHeight; }, 0);
  } else {
    const ab = el(`<div class="about"><div class="lab" style="margin-top:0">The Fourth Day of Tr na ng</div><p>版本 1.0</p><p><b>音樂 Music</b></p><p>&quot;Snowy Village&quot; by Louswan, CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/) https://opengameart.org/content/snowy-village</p><p>&quot;Midvinter&quot; by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au</p><p>&quot;Snowfall&quot; by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au</p><p>&quot;The Long Dark&quot; by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au</p><p>&quot;And Then We Rest&quot; by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au</p><p>&quot;Through the Snow&quot; by Cleyton Kauffman, CC0 (https://opengameart.org/content/snow-theme)</p><p>&quot;Wonderful&quot; by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au</p><p>&quot;Ice Cream&quot; by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au</p><p><b>音效 Sound</b></p><p>&quot;Pencil, Writing, Close, A.wav&quot; by InspectorJ (www.jshaw.co.uk) of Freesound.org, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). 本遊戲使用的版本已經過剪接、濾波與音量調整。</p><p>離開遊戲畫面的老收音機效果（沙沙聲、爆音、低語與滑音）為本遊戲製作者自行合成的原創音效。</p><p>上述音樂在該畫面中使用了經過單聲道化、濾波、失真、音高飄移並混入上述雜訊的「收音機版」改編，原作者與授權不變。</p><p>&quot;Page Turning Sfx&quot; by Nicole Marie T, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) https://opengameart.org/content/page-turning-sfx-sound-effect</p><p>&quot;Creaky door open&quot;、&quot;Little birds singing in the trees&quot;、&quot;Desert ambience&quot;、&quot;Distant thunder explosion&quot;、&quot;Slamming a door&quot;、&quot;Footsteps on the snow&quot;、&quot;Footsteps on mattress loop&quot;、&quot;Footsteps through the wastelands&quot;、&quot;Footsteps in the forest ground&quot; 來自 Mixkit (https://mixkit.co)，依 Mixkit Sound Effects Free License 使用 (https://mixkit.co/license/#sfxFree)。本遊戲使用的版本已經過剪接、濾波、音高與音量調整。</p><p>&quot;footsteps - wood &amp; stairs 01&quot; by Anthousai of Freesound.org (https://freesound.org/s/398782), CC0。本遊戲使用的版本已經過剪接、加速與音量調整。</p></div>`);
    c.appendChild(ab);
  }
}
function openGm(p){ gmPage = p; confirmMain = false; if (!inGame) $("mvid").pause(); if (skipping) stopSkip(); $("gm").style.display = "block"; renderGm(); }
function closeGmKeep(){ $("gm").style.display = "none"; }
function closeGm(){ $("gm").style.display = "none"; if (!inGame) $("mvid").play().catch(()=>{}); }
function toMainMenu(){ gen++; inGame = false; stopSkip(); document.body.classList.remove("game"); resetAll(); toMenu(); }
$("ldBtn").onclick = () => openGm("load"); $("prBtn").onclick = () => openGm("pref");
$("gmRet").onclick = closeGm;
$("qtBtn").onclick = () => showQuitConfirm();   // 主選單按「離開遊戲」：跟關閉分頁一樣，先跳「確定要離開遊戲嗎？」
$("wBack").onclick = toMenu;
$("wOk").onclick = () => beginGame(null);
$("again").onclick = () => { inGame = false; document.body.classList.remove("game"); resetAll(); toMenu(); };

/* ---------- 結婚證書抽屜（Ren'Py 的 certificate_drawer） ---------- */
(function(){
  const d = $("drawer"), dv = $("dv");
  dv.style.left = "112px"; dv.style.top = "454px";   // xalign .55 / yalign .85
  const open = v => d.classList.toggle("open", v);
  d.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") open(true); });
  d.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") open(false); });
  d.addEventListener("pointerdown", e => { e.stopPropagation(); if (e.pointerType !== "mouse") open(true); });
  document.addEventListener("pointerdown", e => { if (!d.contains(e.target)) open(false); }, true);
  dv.querySelector('[data-a="skip"]').oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); open(false); startSkip(true); };
  dv.querySelectorAll("span").forEach(b => b.onclick = e => {
    e.stopPropagation(); const a = b.dataset.a; open(false);
    if (a === "roll") rollback();
    else if (a === "hist") openGm("history");
    else if (a === "skip"){ if (skipping) stopSkip(); else startSkip(); }
    else if (a === "auto") toggleAuto();
    else if (a === "save") openGm("save");
    else if (a === "pref") openGm("pref");
  });
})();

/* 瀏覽器不讓網頁「還沒被點過」就出聲，所以音樂還沒開始時，主選單下方提示玩家點一下 */
setInterval(() => {
  const playing = curMusic && !curMusic.e.paused && AC.state === "running";
  $("mhint").style.opacity = ($("menu").style.display === "block" && !gmOpen() && !playing) ? .9 : 0;
}, 400);
