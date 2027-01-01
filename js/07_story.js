"use strict";
/* ---------- 執行劇本 ---------- */
async function runFx(o){
  if (fast){   // 讀檔快轉：只把「最後的狀態」做出來，不播動畫
    if (o.name === "lin_memory_start"){ inMemory = true; await memSwap(true, 0); }
    else if (o.name === "lin_memory_end"){ inMemory = false; hideSprite("sp_l"); hideSprite("sp_x"); await memSwap(false, 0); if (o.bg) await setBg(o.bg, 0); }
    else if (o.name === "lin_morning") await setBg("black", 0);
    return;
  }
  if (o.name === "eyes_close") await eyesClose(1, 1);
  else if (o.name === "lin_door_slam") await doorSlam();
  else if (o.name === "lin_memory_start") await memStart();
  else if (o.name === "lin_memory_end") await memEnd(o.bg);
  else if (o.name === "lin_morning") await morning();
}
async function runOps(ops, g){
  for (const o of ops){
    if (g !== gen) return "CANCEL";
    switch (o.op){
      case "say": await say(o); break;
      case "face": setFace(o.expr); break;
      case "hide": hideSprite(o.tag); break;
      case "show": showSprite(o.img, o.tag); break;
      case "scene": showBox(false); await setBg(o.bg, fast ? 0 : o.dur); break;
      case "music": if (fast) musicWant = {play: o.name}; else playMusic(o.name, o.fadeout, o.fadein); break;
      case "stopmusic": if (fast) musicWant = {stop: true}; else stopMusic(o.fadeout); break;
      case "sfx": if (!fast) playSfx(o.ch, o.name); break;
      case "pause": showBox(false); if (!fast) await sleep(o.t * 1000); break;
      case "window_hide": showBox(false); break;
      case "fx": showBox(false); await runFx(o); break;
      case "menu": { const i = await menu(o); if (g !== gen) return "CANCEL"; const r = await runOps(o.choices[i].body, g); if (r) return r; break; }
      case "jump": return o.label;
      case "end": return "END";
    }
  }
  return null;
}
async function play(){
  const g = gen; let label = "scene_1";
  while (label && label !== "END"){ label = await runOps(STORY[label], g); if (label === "CANCEL") return; }
  if (g !== gen) return;
  fast = false; inGame = false; stopSkip(); document.body.classList.remove("game");
  showBox(false); setFace(null);
  const c = $("card"); c.style.display = "flex"; c.style.opacity = 0; $("cardTxt").textContent = "序章實驗版到此結束";
  await c.animate([{opacity:0},{opacity:1}], {duration: 1500, fill: "forwards"}).finished;
  $("again").style.display = "block";
}
function resetAll(keepMusic){
  if (!keepMusic) stopMusic(0); ["sound","audio","typing"].forEach(c => stopCh(c, 0)); clearLids();
  bgLayer.innerHTML = ""; spr.getAnimations().forEach(a => a.cancel()); spr.innerHTML = ""; musicBus.gain.cancelScheduledValues(0); musicBus.gain.value = 1; setFace(null); showBox(false); inMemory = false; world.style.filter = "none"; world.style.transition = ""; spr.style.filter = "none"; spr.style.transition = "";
  $("card").style.display = "none"; $("again").style.display = "none"; onTap = null; $("choices").style.display = "none"; $("choices").innerHTML = "";
}
/* 開始一局。rep = null 是新遊戲；rep = {step, choices} 是讀檔／返回：從頭快轉重播到那一步 */
async function beginGame(rep){
  gen++; resetAll(true); stopSkip(); musicWant = rep ? {stop: true} : null;
  stepNo = 0; hist = []; choiceLog = []; ci = 0; curStep = null; loadInstant = false;
  if (rep){ fast = true; replayTo = rep.step; replayList = rep.choices.slice(); } else fast = false;
  inGame = true; document.body.classList.add("game");
  ["gm", "menu", "warn"].forEach(i => $(i).style.display = "none"); $("mvid").pause();
  await setBg("black", 0);
  play();
}
function rollback(){   // 返回上一句（做法：重新快轉到上一步）
  if (!inGame || !curStep || curStep.id <= 1) return;
  beginGame({step: curStep.id - 1, choices: choiceLog.slice()});
}
/* ---------- 存檔 ---------- */
const slotKey = (p, i) => `tl_slot_${p}_${i}`;
const memSave = {};
function readSlot(p, i){ try { const v = localStorage.getItem(slotKey(p, i)); if (v) return JSON.parse(v); } catch(e){} return memSave[slotKey(p, i)] || null; }
function writeSlot(p, i, d){ memSave[slotKey(p, i)] = d; try { localStorage.setItem(slotKey(p, i), JSON.stringify(d)); } catch(e){ toast("這個環境無法永久儲存，關掉頁面存檔就會消失"); } }
/* 存檔縮圖：跟 Ren'Py 一樣，存檔時把當下畫面（背景、立繪、表情框、對話框）畫成一張小圖，存檔格就會顯示那張圖 */
async function captureShot(){
  try {
    const W = 576, H = 324, k = W / 1920, st = $("stage").getBoundingClientRect(), sc = 1920 / st.width;
    const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
    x.imageSmoothingQuality = "high"; x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
    const rc = el => { const r = el.getBoundingClientRect(); return [(r.left - st.left) * sc * k, (r.top - st.top) * sc * k, r.width * sc * k, r.height * sc * k]; };
    const vis = el => { const cs = getComputedStyle(el); return cs.display !== "none" && cs.visibility !== "hidden" && +cs.opacity > 0; };
    for (const b of bgLayer.children){
      if (!vis(b)) continue;
      const u = (getComputedStyle(b).backgroundImage.match(/url\("?([^")]+)"?\)/) || [])[1];
      x.globalAlpha = +getComputedStyle(b).opacity;
      if (u){ const im = await loadImg(u); if (im.naturalWidth){ const r = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * r, h = im.naturalHeight * r; x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); } }
      else { x.fillStyle = b.classList.contains("wip") ? "#cfcfcf" : (getComputedStyle(b).backgroundColor || "#000"); x.fillRect(0, 0, W, H); }
    }
    x.globalAlpha = 1;
    if (vis(spr)) for (const i of spr.children){ if (i.complete && i.naturalWidth) x.drawImage(i, ...rc(i)); }
    if (vis($("hud"))){ for (const i of $("hud").querySelectorAll("img")){ if (i.complete && i.naturalWidth && i.getAttribute("src")) x.drawImage(i, ...rc(i)); } }
    if (vis($("box"))){
      const tb = $("tb"); x.drawImage(tb, ...rc(tb));
      const nb = $("nb");
      if (vis(nb)){
        const nm = await loadImg("img/ui/namebox.png"), mid = await loadImg("img/ui/namebox_mid.png"), [a, b, w, h] = rc(nb), e = 80 * sc * k * (st.width / 1920 * 1920 / st.width);
        x.drawImage(mid, a + e - 1, b, w - 2 * e + 2, h); x.drawImage(nm, 0, 0, 80, 100, a, b, e, h); x.drawImage(nm, 256, 0, 80, 100, a + w - e, b, e, h);
        const wh = $("who"), cs = getComputedStyle(wh);
        x.fillStyle = cs.color; x.font = `${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(wh.textContent, a + w / 2, b + h / 2 + 3 * k);
      }
      const t = $("txt"), cs = getComputedStyle(t), [a, b, w] = rc(t), fs = parseFloat(cs.fontSize) * k, lh = fs * 1.5;
      x.fillStyle = cs.color; x.font = `${fs}px ${cs.fontFamily}`; x.textAlign = "left"; x.textBaseline = "top";
      let line = "", y = b;
      for (const ch of t.textContent){
        if (ch === "\n" || x.measureText(line + ch).width > w){ x.fillText(line, a, y); y += lh; line = ch === "\n" ? "" : ch; } else line += ch;
      }
      if (line) x.fillText(line, a, y);
    }
    return c.toDataURL("image/jpeg", .7);
  } catch(e){ console.warn("captureShot fail", e); return null; }
}
function snapshot(){ if (!inGame || !curStep) return null; return {step: curStep.id, choices: choiceLog.slice(), snip: curStep.type === "say" ? curStep.text : "（選擇畫面）", ts: Date.now()}; }
