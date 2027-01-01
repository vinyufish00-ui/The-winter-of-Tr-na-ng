"use strict";
/* ---------- 離開遊戲確認（Ren'Py screen confirm + lin_confirm_tick + 收音機 BGM） ----------
   按視窗右上角 X（網頁＝關閉分頁）時彈出；停在這個畫面越久，文字和音樂越詭異。
   數值跟 screens.rpy 裡的 define 一樣：
   lin_creep_delay 10 秒開始冒小字、lin_creep_interval 0.25 秒冒一個、LIN_RED_AT 200、LIN_FINAL_COUNT 249、LIN_CREEP_MAX 250、
   LIN_RADIO_DELAY 10 秒開始換成收音機版 BGM、LIN_BGM_DUCK 0.35（找不到收音機版時只壓低音量） */
const QC_W = 750, QC_H = 375, CREEP_DELAY = 10, CREEP_INT = .25, RED_AT = 200, FINAL_COUNT = RED_AT + 49, CREEP_MAX = 250,
      RADIO_DELAY = 10, RADIO_RAMP = FINAL_COUNT * CREEP_INT, BGM_DUCK = .35, CREEP_SIZE = 26;
const CREEP_TEXTS = ["不要離開", "別走", "再待一下", "別離開我", "留下來", "不准走", "不准走", "不要丟下我", "不准走", "留下來"];
const RADIO_HAVE = new Set(["snowy_village", "and_then_we_rest", "the_long_dark", "midvinter"]);   // 有做收音機版的曲子
const qcOpen = () => $("qc").style.display === "flex";
let quitBypass = false;
const QC = {t: 0, creep: [], timer: 0, late: false, good: null};
const radio = {ok: false, tried: false, els: []};

function radioStart(){
  radio.tried = true; radio.ok = false; radio.els = [];
  if (!curMusic) return;
  const nm = curMusic.e.src.split("/").pop().replace(".mp3", ""); if (!nm.startsWith("bgm_")) return;
  const base = nm.slice(4); if (!RADIO_HAVE.has(base)) return;
  const pos = curMusic.e.currentTime || 0;
  [1, 2].forEach(k => {
    const e = new Audio(`audio/radio${k}_${base}.mp3`); e.loop = true; e.preload = "auto"; e.setAttribute("playsinline", "");
    const g = AC.createGain(); g.gain.value = 0; AC.createMediaElementSource(e).connect(g); g.connect(musicBus);
    const sync = () => { try { if (curMusic) e.currentTime = curMusic.e.currentTime; } catch(x){} };   // 對齊原曲目前播到的位置
    e.addEventListener("loadedmetadata", sync, {once: true}); e.addEventListener("canplay", sync, {once: true});
    e.play().catch(() => {}); radio.els.push({e, g});
  });
  radio.ok = true;
}
function radioUpdate(d){
  const f = Math.min(1, d / RADIO_RAMP); if (!curMusic) return;
  if (!radio.tried) radioStart();
  if (radio.ok){
    let w0, w1, w2;
    if (f < .5){ const u = f * 2; w0 = 1 - u; w1 = u; w2 = 0; } else { const u = f * 2 - 1; w0 = 0; w1 = 1 - u; w2 = u; }
    ramp(curMusic.g.gain, w0 * (curMusic.lv ?? 1), .5); ramp(radio.els[0].g.gain, w1, .5); ramp(radio.els[1].g.gain, w2, .5);
  } else ramp(curMusic.g.gain, (1 - BGM_DUCK * f) * (curMusic.lv ?? 1), .5);   // 備案：沒有收音機版，只把音樂壓低
}
function radioStop(){
  radio.els.forEach(({e, g}) => { ramp(g.gain, 0, .6); setTimeout(() => { try { e.pause(); e.removeAttribute("src"); e.load(); } catch(x){} }, 700); });
  if (curMusic) ramp(curMusic.g.gain, curMusic.lv ?? 1, .6);
  radio.els = []; radio.ok = false; radio.tried = false;
}

function qcBtn(label, cls, fn){ const b = document.createElement("div"); b.className = "qb " + (cls || ""); b.textContent = label; b.onclick = e => { e.stopPropagation(); fn(); }; return b; }
function qcRenderNormal(){
  QC.late = false; $("qt").textContent = "確定要離開遊戲嗎？";
  const bx = $("qbtns"); bx.className = ""; bx.innerHTML = ""; bx.append(qcBtn("是", "", doQuit), qcBtn("否", "", closeQuitConfirm));
}
function qcEnterLate(){
  QC.late = true; $("qt").textContent = "請不要離開我";
  const bx = $("qbtns"); bx.className = "late"; bx.innerHTML = "";
  const good = qcBtn("好", "good", closeQuitConfirm), no = qcBtn("不要", "", doQuit);   // 好＝留下來；不要＝仍然離開
  const x0g = QC_W * .5 - 150, x1g = QC_W * .5, x0n = QC_W * .5 + 150, x1n = QC_W - 105, dur = RADIO_RAMP;
  good.style.left = x0g + "px"; no.style.left = x0n + "px"; bx.append(good, no); QC.good = good;
  void bx.offsetWidth;   // 先讓瀏覽器畫出起點，移動才會有動畫
  [[good, x1g], [no, x1n]].forEach(([el, x]) => { el.style.transition = `left ${dur}s linear`; el.style.left = x + "px"; });
}
function qcStyleGood(){
  const kk = Math.min(1, QC.creep.length / FINAL_COUNT), g = QC.good; if (!g) return;
  g.style.fontSize = Math.round(36 + 8 * kk) + "px";
  g.style.color = `rgb(${Math.round(100 - 65 * kk)},${Math.round(100 - 60 * kk)},${Math.round(100 - 50 * kk)})`;
  g.style.textShadow = kk > .3 ? "0 0 3px #dcecff,0 0 3px #dcecff,0 0 6px #dcecff,0 0 8px #dcecff" : "none";   // 對應 Ren'Py 的 4px 淡藍外圈＋柔光
}
function qcCreepOne(){
  const n = QC.creep.length, t = n < CREEP_TEXTS.length ? CREEP_TEXTS[n] : CREEP_TEXTS[Math.floor(Math.random() * CREEP_TEXTS.length)];
  const w = t.length * CREEP_SIZE, ux = (.5 + .7548776662 * n) % 1, uy = (.5 + .5698402910 * n) % 1;
  const x = Math.floor(16 + ux * Math.max(1, QC_W - 32 - w)), y = Math.floor(14 + uy * Math.max(1, QC_H - 28 - CREEP_SIZE * 1.3));
  let k = Math.min(1, n / RED_AT); k = k * k * (3 - 2 * k);
  const c = `rgb(${Math.floor(180 + (120 - 180) * k)},${Math.floor(185 + (14 - 185) * k)},${Math.floor(194 + (22 - 194) * k)})`, a = .55 + .4 * k;
  const el = document.createElement("i"); el.textContent = t; el.style.cssText = `left:${x}px;top:${y}px;color:${c}`;
  $("qcreep").appendChild(el); el.animate([{opacity: 0}, {opacity: a}], {duration: 1800, easing: "linear", fill: "forwards"});
  QC.creep.push(t);
}
function qcTick(){
  QC.t += .25; const d = QC.t - CREEP_DELAY;
  if (QC.t - RADIO_DELAY >= 0) radioUpdate(QC.t - RADIO_DELAY);
  if (d < 0) return;
  if (!QC.late) qcEnterLate();
  if (QC.creep.length < CREEP_MAX) qcCreepOne();
  qcStyleGood();
}
function showQuitConfirm(){
  if (qcOpen()) return;   // 已經開著就不重來（計時、小字都照舊）
  stopSkip(); QC.t = 0; QC.creep = []; QC.good = null; $("qcreep").innerHTML = "";
  qcRenderNormal(); $("qc").style.display = "flex";
  clearInterval(QC.timer); QC.timer = setInterval(qcTick, 250);
}
function closeQuitConfirm(){
  if (!qcOpen()) return;
  clearInterval(QC.timer); $("qc").style.display = "none"; radioStop();
}
/* 真的離開：網頁版沒辦法關掉自己，所以停掉一切、變成黑畫面，點一下回主選單 */
function doQuit(){
  quitBypass = true; closeQuitConfirm();
  gen++; inGame = false; stopSkip(); document.body.classList.remove("game"); resetAll(); $("gm").style.display = "none";
  $("menu").style.display = "none"; $("mvid").pause(); stopMusic(0);
  const c = $("card"); c.style.display = "flex"; c.style.opacity = 1; $("cardTxt").textContent = ""; $("again").style.display = "none";
  try { window.close(); } catch(e){}
  setTimeout(() => { c.onpointerdown = () => { c.onpointerdown = null; c.style.display = "none"; quitBypass = false; toMenu(); }; }, 300);
}
/* 按視窗右上角 X（＝關閉分頁）：同 Ren'Py 的 config.quit_action。瀏覽器自己的「要離開嗎」對話框文字不能改，
   所以同時把遊戲裡的確認畫面也叫出來；選「留在頁面」就看得到它。 */
addEventListener("beforeunload", e => {
  if (quitBypass) return;
  if (!(inGame || $("menu").style.display === "block")) return;   // 還在載入時不攔
  showQuitConfirm(); e.preventDefault(); e.returnValue = "";
});
