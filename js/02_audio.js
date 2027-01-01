"use strict";
/* ---------- 聲音 ---------- */
const AC = new (window.AudioContext || window.webkitAudioContext)();
const master = AC.createGain(), musicBus = AC.createGain(), sfxBus = AC.createGain();
const musicPref = AC.createGain(), sfxPref = AC.createGain(); musicBus.connect(musicPref); musicPref.connect(master); sfxBus.connect(sfxPref); sfxPref.connect(master); master.connect(AC.destination);
const P = {cps: 20, afm: 15, master: 1, music: 1, sound: 1, skipUnread: false, skipAfter: false, trans: true}; try { Object.assign(P, JSON.parse(localStorage.getItem("tl_prefs") || "{}")); } catch(e){}
musicPref.gain.value = P.music; sfxPref.gain.value = P.sound;
try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch(e){}   // iPad/iPhone：讓聲音不被靜音鍵擋住
const buffers = {};
function decode(ab){ return new Promise((res, rej) => AC.decodeAudioData(ab, res, rej)); }
async function loadBuf(n){ const r = await fetch(`audio/${n}.mp3`); buffers[n] = await decode(await r.arrayBuffer()); }
function ramp(param, to, dur){ const t = AC.currentTime; param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); if (dur > 0) param.linearRampToValueAtTime(to, t + dur); else param.setValueAtTime(to, t); }
const chans = {sound: null, audio: null, typing: null};
function playSfx(ch, name, opt = {}){
  if (fast) return;
  const b = buffers[name]; if (!b) return;
  stopCh(ch, 0);
  const src = AC.createBufferSource(); src.buffer = b; src.loop = !!opt.loop;
  const g = AC.createGain(); src.connect(g); g.connect(sfxBus);
  if (opt.fadein) { g.gain.setValueAtTime(0, AC.currentTime); g.gain.linearRampToValueAtTime(1, AC.currentTime + opt.fadein); }
  src.start(); chans[ch] = {src, g}; src.onended = () => { if (chans[ch] && chans[ch].src === src) chans[ch] = null; };
}
function stopCh(ch, fade){
  const c = chans[ch]; if (!c) return; chans[ch] = null;
  if (fade > 0){ ramp(c.g.gain, 0, fade); setTimeout(() => { try{c.src.stop()}catch(e){} }, fade*1000 + 30); }
  else { try{c.src.stop()}catch(e){} }
}
const musicEls = [];
for (let i = 0; i < 2; i++){
  const e = new Audio(); e.preload = "auto"; e.loop = true; e.setAttribute("playsinline", "");
  const src = AC.createMediaElementSource(e), g = AC.createGain(); src.connect(g); g.connect(musicBus);
  musicEls.push({e, g, busy: false});
}
let curMusic = null, musicToken = 0, musicIdx = 0;
/* 回顧／讀檔時不要把音樂關掉重來：快轉途中只記下「最後應該播哪一首」，快轉結束再決定——
   如果正在播的就是那一首，就讓它繼續播，不會斷掉 */
let musicWant = null;
function settleMusic(){
  const w = musicWant; musicWant = null; if (!w) return;
  if (w.stop){ stopMusic(0); return; }
  if (curMusic && !curMusic.e.paused && curMusic.e.src.split("/").pop() === w.play + ".mp3") return;
  playMusic(w.play, 0, 0);
}
const MUSIC_LEVEL = {ambience_wind: 0.3, bgm_midvinter: 0.5};   // 風聲比一般 BGM 小聲 70%
async function playMusic(name, fo, fi){
  const lv = MUSIC_LEVEL[name] ?? 1;
  if (fast){ fo = 0; fi = 0; }
  const my = ++musicToken;
  const old = curMusic; curMusic = null;
  if (old){ ramp(old.g.gain, 0, fo); const o = old; setTimeout(() => { if (o !== curMusic) try{o.e.pause()}catch(e){} }, fo*1000 + 40); if (fo > 0) await sleep(fo*1000); }
  if (my !== musicToken) return;
  musicIdx ^= 1; let m = musicEls[musicIdx]; if (m === old) m = musicEls[musicIdx ^ 1];
  m.e.src = `audio/${name}.mp3`; m.e.currentTime = 0;
  m.g.gain.cancelScheduledValues(0); m.g.gain.setValueAtTime(fi > 0 ? 0 : lv, AC.currentTime);
  m.lv = lv; curMusic = m;   // 先記下來，之後連續換歌的人才找得到它、能把它關掉
  try { await m.e.play(); } catch(e){ console.warn("music play blocked", e); }
  if (my === musicToken && fi > 0) ramp(m.g.gain, lv, fi);
}
const fadingMusic = new Set();   // 正在淡出的音樂；後面緊接一個「stop music」（不淡出）時要立刻切掉，跟 Ren'Py 一樣
function stopMusic(fo){
  musicToken++;
  if (fo <= 0){ fadingMusic.forEach(m => { try{m.e.pause()}catch(e){} }); fadingMusic.clear(); }
  const old = curMusic; curMusic = null; if (!old) return;
  if (fo > 0){ fadingMusic.add(old); ramp(old.g.gain, 0, fo); setTimeout(() => { fadingMusic.delete(old); if (old !== curMusic) try{old.e.pause()}catch(e){} }, fo*1000 + 40); }
  else { try{old.e.pause()}catch(e){} }
}
let muted = false;
/* 總音量＋全部靜音：設定畫面的「總音量」拉桿、「全部靜音」和右上角的「聲音」按鈕都走這裡 */
function applyMaster(){ master.gain.value = muted ? 0 : P.master; $("bMute").textContent = muted ? "聲音：關" : "聲音：開"; }
function setMuted(v){ muted = v; applyMaster(); }
$("bMute").onclick = e => { e.stopPropagation(); setMuted(!muted); };
applyMaster();
