"use strict";
const $ = id => document.getElementById(id);
let fast = false, skipping = false, autoMode = false, gen = 0;   // fast=讀檔快轉, skipping=略過模式, gen=第幾局（換局時舊的會自動作廢）
const sleep = ms => new Promise(r => setTimeout(r, fast ? 0 : skipping ? ms / 8 : ms));
const EASE = "cubic-bezier(.37,0,.63,1)";
/* ---------- 縮放舞台 ---------- */
function fit(){ const vv = window.visualViewport, w = Math.min(innerWidth, document.documentElement.clientWidth || innerWidth, vv ? vv.width * vv.scale : 1e9) || innerWidth, h = Math.min(innerHeight, vv ? vv.height * vv.scale : 1e9) || innerHeight; const s = Math.max(.05, Math.min(w/1920, h/1080)); $("stage").style.transform = `translate(-50%,-50%) scale(${s})`; }
addEventListener("resize", fit); addEventListener("orientationchange", () => setTimeout(fit, 200)); fit(); setTimeout(fit, 300); setTimeout(fit, 1200); if (window.visualViewport) visualViewport.addEventListener("resize", fit);
