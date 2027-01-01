"use strict";
/* ---------- 特效 ---------- */
let lidsOn = false;
function clearLids(){ lidsOn = false; $("lids").getAnimations().forEach(a => a.cancel()); [$("lidTop"), $("lidBot")].forEach(l => { l.getAnimations().forEach(a => a.cancel()); l.style.opacity = 0; }); }
function lidAnim(el, anchor, segs, startY){
  const H = 1089, f = y => `translateY(${y*1080 - anchor*H}px)`;
  let total = segs.reduce((a, s) => a + s[0], 0), t = 0;
  const kf = [{transform: f(startY), offset: 0, easing: segs[0][2]}];
  segs.forEach((s, i) => { t += s[0]; kf.push({transform: f(s[1]), offset: Math.min(1, t/total), easing: (segs[i+1] ? segs[i+1][2] : "linear")}); });
  el.style.opacity = 1;
  return el.animate(kf, {duration: total*1000, fill: "forwards"});
}
async function eyesClose(speed = 1, n = 1){
  await Promise.all([$("lidTop"), $("lidBot")].map(l => l.decode ? l.decode().catch(() => {}) : 0));
  lidsOn = true; $("lids").style.opacity = 1;
  const sp = 1/speed, L = "linear";
  const top = [[1.4*sp, .49, EASE], [.5*sp, .37, EASE]], bot = [[1.4*sp, .51, EASE], [.5*sp, .63, EASE]];
  for (let i = 0; i < n; i++){ top.push([.12*sp, .75, L], [.2*sp, .44, EASE]); bot.push([.12*sp, .25, L], [.2*sp, .56, EASE]); }
  top.push([.4*sp, .34, EASE], [1.5*sp, .75, EASE]); bot.push([.4*sp, .66, EASE], [1.5*sp, .25, EASE]);
  lidAnim($("lidTop"), .7436, top, 0); lidAnim($("lidBot"), .2564, bot, 1);
  await sleep((1.4 + .5 + .32*n + .4 + 1.5) * sp * 1000);
}
function shake(p){
  const k = [[0,0,0],[.035,-p,p*.55],[.08,p*.8,-p*.45],[.13,-p*.55,p*.3],[.19,p*.35,-p*.18],[.27,-p*.15,p*.08],[.37,0,0]];
  world.animate(k.map(([t, x, y]) => ({offset: t/.37, transform: `translate(${x}px,${y}px)`, easing: EASE})), {duration: 370});
}
async function doorSlam(){
  playSfx("audio", "door_slam"); await sleep(1050);
  ramp(musicBus.gain, .25, .04); shake(26); await sleep(400); await sleep(500);
  ramp(musicBus.gain, 1, 1.2);
}
async function memStart(){ inMemory = true; world.style.transition = "filter .5s linear"; world.style.filter = "saturate(.3) brightness(.9) blur(3px)"; await sleep(500); }
async function memEnd(bg){
  inMemory = false; hideSprite("sp_l"); hideSprite("sp_x");
  world.style.filter = "none"; await sleep(500); world.style.transition = "";
  if (bg) await setBg(bg, 1.0);
}
async function morning(){
  await setBg("black", 1.6);
  playSfx("audio", "morning_birds", {fadein: 2.0});
  await sleep(3000); await sleep(3000);
}
