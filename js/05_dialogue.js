"use strict";
/* ---------- 對話框 ---------- */
let faceExpr = null, inMemory = false;
const WHO = {x: ["蕭予峋", "#0099ff"], l: ["林紹偉", "#554135"]};
function setFace(expr){
  faceExpr = expr; const h = $("hud");
  if (!expr){ h.style.display = "none"; return; }
  const f = $("hudFace"); f.src = `img/face/${expr}.webp`;
  f.style.top = ((260 - 212.5)/2 + ((expr.includes("_nohat") || expr.startsWith("X_Face")) ? -5 : 0)) + "px";
  h.style.display = "block";
}
function showBox(v){ $("box").style.display = v ? "block" : "none"; }

/* 遊戲進行中的狀態 */
let inGame = false;          // 目前是不是在玩遊戲（不是主選單）
let stepNo = 0;              // 目前是第幾個「互動」（一句對話或一個選項算一個）
let curStep = null;          // 目前畫面上的互動
let hist = [];               // 對話歷史
let choiceLog = [];          // 玩家做過的選擇（存檔、返回都靠它重播）
let replayTo = 0, replayList = [], ci = 0, loadInstant = false;
let onTap = null, holdSkip = false;

/* 已讀紀錄（略過「未讀文字」開關要用） */
let readSet = new Set(); try { readSet = new Set(JSON.parse(localStorage.getItem("tl_read") || "[]")); } catch(e){}
const hashText = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
let readTimer = 0;
function saveRead(){ clearTimeout(readTimer); readTimer = setTimeout(() => { try { localStorage.setItem("tl_read", JSON.stringify([...readSet])); } catch(e){} }, 800); }

const gmOpen = () => $("gm").style.display === "block" || $("qc").style.display === "flex";
$("stage").addEventListener("pointerdown", e => { if (AC.state !== "running") AC.resume(); if (gmOpen()) return; if (onTap) onTap(); });
addEventListener("keydown", e => {
  if (e.key === "Escape"){ e.preventDefault(); if (qcOpen()) closeQuitConfirm(); else if (gmOpen()) closeGm(); else if (inGame) openGm("save"); return; }
  if (gmOpen()) return;
  if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight"){ e.preventDefault(); if (onTap) onTap(); }
  else if (e.key === "Control" && inGame && !skipping){ holdSkip = true; startSkip(); }
});
const dropHold = () => { if (holdSkip){ holdSkip = false; stopSkip(); } };
addEventListener("blur", dropHold); document.addEventListener("visibilitychange", dropHold);
addEventListener("keyup", e => { if (e.key === "Control" && holdSkip){ holdSkip = false; stopSkip(); } });
addEventListener("contextmenu", e => { if (qcOpen()){ e.preventDefault(); closeQuitConfirm(); } else if (inGame){ e.preventDefault(); if (gmOpen()) closeGm(); else openGm("save"); } });

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
function syncQuick(){ $("qSkip").classList.toggle("on", skipping); $("qAuto").classList.toggle("on", autoMode); }
let skipForce = false, skipBlocked = false;
function startSkip(force){ skipForce = force === true || skipBlocked; skipBlocked = false; skipping = true; syncQuick(); if (onTap) onTap(true); }
function stopSkip(){ skipping = false; holdSkip = false; skipForce = false; syncQuick(); }

/* 等玩家點一下 / 略過 / 自動前進 */
let autoKick = null;
function toggleAuto(){ autoMode = !autoMode; syncQuick(); if (autoMode && autoKick) autoKick(); }   // 現在這句正在等的話，按下「自動」就馬上開始倒數
function waitAdvance(text, wasRead, g){
  return new Promise(res => {
    let tm = 0;
    const fin = () => { clearTimeout(tm); onTap = null; autoKick = null; res(); };
    onTap = fromSkip => { if (skipping && fromSkip !== true) stopSkip(); fin(); };
    const later = d => { tm = setTimeout(() => { if (g !== gen) return; if (gmOpen()){ later(500); return; } fin(); }, d); };
    if (skipping){ if (wasRead || P.skipUnread || skipForce) later(40); else { stopSkip(); skipBlocked = true; toast("這段還沒讀過，所以不會略過。再按一次「略過」可以強制略過"); } }
    const arm = () => { if (autoMode && !skipping && P.afm > 0 && !tm) later(Math.max(1000, P.afm * 1000 * text.length / 250)); };
    autoKick = arm; arm();
  });
}

async function say(o){
  const id = ++stepNo, g = gen;
  const w = o.who ? WHO[o.who] : null;
  hist.push({who: w ? w[0] : "", color: w ? w[1] : "#404040", text: o.text});
  if (fast){ if (id < replayTo) return; fast = false; loadInstant = true; settleMusic(); }
  curStep = {type: "say", id, text: o.text};
  showBox(true);
  const nb = $("nb");
  if (w){ nb.style.display = "block"; $("who").textContent = w[0]; $("who").style.color = w[1]; } else nb.style.display = "none";
  $("tap").style.opacity = 0;
  const h = hashText(o.text), wasRead = readSet.has(h);
  const instant = loadInstant; loadInstant = false;
  const txt = $("txt"), text = o.text, wrap = s => inMemory ? `<i>${esc(s)}</i>` : esc(s);
  let shown = 0, finished = false; const CPS = P.cps, t0 = performance.now();
  const quick = instant || CPS <= 0 || (skipping && (wasRead || P.skipUnread || skipForce));
  if (!quick) playSfx("typing", "writing", {loop: true});
  await new Promise(res => {
    const done = () => { if (finished) return; finished = true; txt.innerHTML = wrap(text); stopCh("typing", .08); res(); };
    if (quick){ done(); return; }
    onTap = () => { onTap = null; done(); };
    (function tick(){
      if (finished || g !== gen) return;
      const n = Math.min(text.length, Math.floor((performance.now() - t0) / 1000 * CPS) + 1);
      if (n !== shown){ shown = n; txt.innerHTML = wrap(text.slice(0, n)) + `<span style="visibility:hidden">${wrap(text.slice(n))}</span>`; }
      if (shown >= text.length){ done(); return; }
      requestAnimationFrame(tick);
    })();
  });
  if (g !== gen) return;
  if (!wasRead){ readSet.add(h); saveRead(); }
  $("tap").style.opacity = 1;
  await waitAdvance(text, wasRead, g);
  $("tap").style.opacity = 0;
}

function menu(o){
  const id = ++stepNo, g = gen;
  if (fast){
    if (id < replayTo){ const i = replayList[ci++] || 0; choiceLog.push(i); return Promise.resolve(i); }
    fast = false; loadInstant = false; settleMusic();
  }
  curStep = {type: "menu", id};
  const wasSkip = skipping; if (skipping) stopSkip();
  return new Promise(res => {
    const c = $("choices"); c.innerHTML = ""; c.style.display = "flex";
    o.choices.forEach((ch, idx) => {
      const b = document.createElement("button"); b.className = "choice"; b.innerHTML = `<span>${esc(ch.text)}</span>`;
      b.addEventListener("pointerdown", e => e.stopPropagation());
      b.onclick = () => { if (g !== gen) return; c.style.display = "none"; c.innerHTML = ""; choiceLog.push(idx); if (wasSkip && P.skipAfter) startSkip(); res(idx); };
      c.appendChild(b);
    });
  });
}

/* 右下角的快捷列（觸控裝置才會出現，跟 Ren'Py 一樣） */
["qRoll", "qSkip", "qAuto", "qMenu"].forEach(id => $(id).addEventListener("pointerdown", e => e.stopPropagation()));
$("qRoll").onclick = () => rollback();
$("qSkip").onclick = () => { if (skipping) stopSkip(); else startSkip(); };
$("qAuto").onclick = toggleAuto;
$("qMenu").onclick = () => openGm("save");
