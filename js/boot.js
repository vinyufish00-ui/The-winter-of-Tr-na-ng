"use strict";
/* ---------- 開機（一定要放在最後一個） ---------- */
(async function boot(){
  await preload();
  try { await Promise.race([AC.resume(), sleep(300)]); } catch(e){}   // 沒有玩家點擊時 resume() 會一直等下去，所以最多只等 0.3 秒
  if (AC.state === "running") await unlockAudio();   // 瀏覽器允許自動播放的話，主選單音樂直接開始
  const l = $("loading"); toMenu();
  await l.animate([{opacity:1},{opacity:0}], {duration: 500, fill: "forwards"}).finished; l.remove();
})();
