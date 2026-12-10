"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { ELOQUIA_VAR_B64, FREESANS_400_B64, FREESANS_700_B64 } from "@/lib/loginFonts";

const FALCON_VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260813_052122_e77a27e6-17f1-4794-889b-3ceaa0e9e8cb.mp4";

// 1x1 dark neutral WebP poster so first paint has zero white/empty flash before video buffers
const FALCON_POSTER_WEBP =
  "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=";

function sanitizeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

const LOGIN_CSS = `
@font-face {
  font-family: 'FreeSans';
  src: url('data:font/woff2;base64,${FREESANS_400_B64}') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: block;
}
@font-face {
  font-family: 'FreeSans';
  src: url('data:font/woff2;base64,${FREESANS_700_B64}') format('woff2');
  font-weight: 700;
  font-style: normal;
  font-display: block;
}
@font-face {
  font-family: 'Eloquia';
  src: url('data:font/woff2;base64,${ELOQUIA_VAR_B64}') format('woff2-variations');
  font-weight: 200 800;
  font-style: normal;
  font-display: block;
}

:root {
  --W:1464; --H:949; --photoW:836; --paneW:628; --cardW:613; --cardH:922;
  --badge-fs:13.60px; --badge-fw:400; --badge-ls:-0.163px; --badge-gap:10px; --badge-dy:0px; --badge-ws:0px;
  --badge-left:34px; --badge-top:684px;
  --hl-lh:1; --hl-wght:578;
  --hl1-fs:69.14px; --hl1-ls:-1.936px; --hl1-ws:0px; --hl1-left:33.00px; --hl1-top:750.02px;
  --hl2-fs:68.95px; --hl2-ls:-1.931px; --hl2-left:32.00px; --hl2-top:831.01px;
  --h1-top:65.00px; --h1-fs:42.55px; --h1-ls:-2.553px; --h1-ws:1.300px; --h1-wght:584;
  --sub-top:120.00px; --sub-fs:20.41px; --sub-ls:-0.245px; --sub-ws:-2.000px; --sub-fw:400; --sub-fwb:700;
  --fieldpad:19px;
  --eph-fs:15.68px; --eph-ls:-0.188px; --eph-left:17.0px; --eph-fw:400; --eph-ws:0px;
  --pph-fs:17.29px; --pph-ls:-0.698px; --pph-left:18px; --pph-fw:400;
  --login-fs:16.38px; --login-fw:400; --login-ls:0.200px; --login-gap:10px; --login-dy:0.00px; --login-padl:-12.00px;
  --arrow-w:13.2px;
  --div-top:477px; --or-fs:11.5px; --or-fw:700; --or-ls:0.8px; --or-dy:2.00px; --or-dx:0.00px;
  --or-line-l:205px; --or-line-r:204px;
  --g-gap:17px; --g-icon:18.5px;
  --gt-fs:18.10px; --gt-fw:400; --gt-ls:-0.217px; --gt-ws:-1.000px; --gt-dy:1.00px;
  --bt-top:611.00px; --bt-fs:16.37px; --bt-fw:400; --bt-ls:-0.196px; --bt-ws:-2.060px; --bt-fwb:700; --bt-uo:3px;
  --card-shadow:1px 10px 14px rgba(10,14,20,0.14), 0 1px 3px rgba(10,14,20,0.05);
  --cs:1;

  --ink:#000;          --h1-color:#2c3343;   --sub-grey:#797979;
  --badge-bg:#2f2a27;  --ph:#606060;         --or:#5a5a5b;
  --gtext:#232424;     --bottom:#0a0a0a;
  --btn1:#283139;      --btn2:#293340;
  --inputFill:#fafafa; --inputBorder:#acacae; --pwFill:#f9f9f9;
  --gBorder:#c8c8ca;   --divider:#b1b1b2;     --page:#fefefe;
}

.signal-login-root, .signal-login-root * { box-sizing: border-box; }
.signal-login-root {
  position: fixed;
  inset: 0;
  background: var(--page);
  color: var(--ink);
  font-family: 'FreeSans',-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;
  -webkit-font-smoothing: antialiased;
  text-rendering: geometricPrecision;
  overflow: hidden;
}

.stage { position: fixed; inset: 0; overflow: hidden; }
.photo { position: absolute; left: 0; top: 0; height: 100%; width: 57.1038%; overflow: hidden; }
.photo-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 100% 50%;
  display: block;
  transform: translateZ(0);
  will-change: transform;
  -webkit-user-drag: none;
}
.photo-img--wide { display: none; }
.scrim {
  display: none;
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(180deg, rgba(7,10,13,.02) 18%, rgba(7,10,13,.12) 48%, rgba(7,10,13,.78) 100%);
}
.hero {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 836px;
  height: 949px;
  transform-origin: left bottom;
  pointer-events: none;
}
.hero > * { pointer-events: auto; }

.badge {
  position: absolute;
  left: var(--badge-left);
  top: var(--badge-top);
  height: 37px;
  padding: 0 16px 0 19px;
  border-radius: 999px;
  background: var(--badge-bg);
  backdrop-filter: blur(7px) saturate(120%);
  -webkit-backdrop-filter: blur(7px) saturate(120%);
  box-shadow: 0 1px 2px rgba(0,0,0,.18), 0 6px 18px rgba(0,0,0,.14);
  display: inline-flex;
  align-items: center;
  gap: var(--badge-gap);
  color: #fff;
  font-size: var(--badge-fs);
  font-weight: var(--badge-fw);
  letter-spacing: var(--badge-ls);
  word-spacing: var(--badge-ws);
  white-space: nowrap;
}
.badge svg { width: 17px; height: 16.27px; position: relative; top: -1px; flex: 0 0 auto; }
.badge span { position: relative; top: var(--badge-dy); }

.hl {
  position: absolute;
  font-family: 'Eloquia', sans-serif;
  font-variation-settings: 'wght' var(--hl-wght);
  line-height: var(--hl-lh);
  color: var(--ink);
  white-space: nowrap;
}
#hl1 { left: var(--hl1-left); top: var(--hl1-top); font-size: var(--hl1-fs); letter-spacing: var(--hl1-ls); word-spacing: var(--hl1-ws); }
#hl2 { left: var(--hl2-left); top: var(--hl2-top); font-size: var(--hl2-fs); letter-spacing: var(--hl2-ls); }

.pane { position: absolute; left: 57.1038%; right: 0; top: 0; bottom: 0; }
.card {
  position: absolute;
  left: 1px;
  top: 14px;
  width: 613px;
  height: 922px;
  border-radius: 26px;
  overflow: hidden;
  background: rgba(254,254,254,.92);
  backdrop-filter: blur(16px) saturate(140%);
  -webkit-backdrop-filter: blur(16px) saturate(140%);
  border: 1px solid rgba(0,0,0,.036);
  box-shadow: var(--card-shadow);
  transform: translateZ(0);
}
.card-in { position: relative; width: 613px; height: 922px; transform-origin: left top; }
.col { position: absolute; left: 62px; width: 488px; }
.center { text-align: center; }

#h1 {
  top: var(--h1-top);
  margin: 0;
  font-family: 'Eloquia', sans-serif;
  font-variation-settings: 'wght' var(--h1-wght);
  font-size: var(--h1-fs);
  letter-spacing: var(--h1-ls);
  word-spacing: var(--h1-ws);
  line-height: 1.08;
  color: var(--h1-color);
  font-weight: 500;
}
#sub {
  top: var(--sub-top);
  margin: 0;
  font-size: var(--sub-fs);
  letter-spacing: var(--sub-ls);
  word-spacing: var(--sub-ws);
  font-weight: var(--sub-fw);
  color: var(--sub-grey);
  line-height: 1.3;
}
#sub b { color: #202020; font-weight: var(--sub-fwb); }

.field {
  position: absolute;
  left: 62px;
  width: 489px;
  display: flex;
  align-items: center;
  border-radius: 12px;
}
#email { top: 203px; height: 61px; background: var(--inputFill); border: 1.5px solid var(--inputBorder); }
#pw { top: 273.5px; height: 59px; background: var(--pwFill); border: 0; }
.field input {
  width: 100%;
  height: 100%;
  border: 0;
  outline: 0;
  background: transparent;
  padding: 0 var(--fieldpad);
  font-family: inherit;
  color: #161616;
}
#email input { padding-left: var(--eph-left); font-size: var(--eph-fs); letter-spacing: var(--eph-ls); word-spacing: var(--eph-ws); font-weight: var(--eph-fw); }
#pw input { padding-left: var(--pph-left); font-size: var(--pph-fs); letter-spacing: var(--pph-ls); font-weight: var(--pph-fw); }
#email input::placeholder { color: var(--ph); opacity: 1; }
#pw input::placeholder { color: var(--ph); opacity: 1; }

#loginBtn {
  position: absolute;
  left: 62px;
  top: 366px;
  width: 489px;
  height: 65.5px;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  background: linear-gradient(180deg, var(--btn1) 0%, var(--btn2) 100%);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--login-gap);
  padding: 0 4px 0 var(--login-padl);
  font-family: inherit;
  font-size: var(--login-fs);
  font-weight: var(--login-fw);
  letter-spacing: var(--login-ls);
  box-shadow: 0 8px 20px rgba(18,26,34,.16), 0 2px 5px rgba(18,26,34,.10);
  transition: transform .18s cubic-bezier(.2,.7,.3,1), box-shadow .18s ease, filter .18s ease;
}
#loginBtn:hover { filter: brightness(1.12); }
#loginBtn:active { transform: translateY(1px); }
#loginBtn:disabled { opacity: 0.72; cursor: wait; }
#loginBtn span { position: relative; top: var(--login-dy); }
#loginBtn svg { width: var(--arrow-w); height: var(--arrow-w); flex: 0 0 auto; }

.divider {
  position: absolute;
  left: 63px;
  top: var(--div-top);
  width: 487px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.divider i { display: block; height: 1.5px; background: var(--divider); }
.divider i:first-child { flex: 0 0 var(--or-line-l); }
.divider i:last-child { flex: 0 0 var(--or-line-r); }
.divider b {
  flex: 1 1 auto;
  text-align: center;
  font-size: var(--or-fs);
  font-weight: var(--or-fw);
  letter-spacing: var(--or-ls);
  color: var(--or);
  line-height: 1;
  position: relative;
  top: var(--or-dy);
  left: var(--or-dx);
}

#gBtn {
  position: absolute;
  left: 62px;
  top: 535px;
  width: 489px;
  height: 59.5px;
  border: 1.5px solid var(--gBorder);
  border-radius: 999px;
  background: rgba(255,255,255,.92);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--g-gap);
  font-family: inherit;
  color: var(--gtext);
  box-shadow: 0 1px 2px rgba(0,0,0,.03);
  transition: background .18s ease, box-shadow .18s ease, transform .18s cubic-bezier(.2,.7,.3,1);
}
#gBtn:hover { background: #fff; box-shadow: 0 3px 10px rgba(0,0,0,.07); }
#gBtn:active { transform: translateY(1px); }
#gBtn:disabled { opacity: 0.72; cursor: wait; }
#gBtn svg { width: var(--g-icon); height: var(--g-icon); flex: 0 0 auto; }
#gBtn span {
  font-size: var(--gt-fs);
  font-weight: var(--gt-fw);
  letter-spacing: var(--gt-ls);
  word-spacing: var(--gt-ws);
  position: relative;
  top: var(--gt-dy);
}

#bottom {
  position: absolute;
  left: 62px;
  width: 489px;
  top: var(--bt-top);
  margin: 0;
  text-align: center;
  font-size: var(--bt-fs);
  font-weight: var(--bt-fw);
  letter-spacing: var(--bt-ls);
  word-spacing: var(--bt-ws);
  color: var(--bottom);
}
#bottom button.link-btn {
  border: 0;
  background: transparent;
  padding: 0;
  cursor: pointer;
  font-family: inherit;
  font-size: inherit;
  color: #000;
  font-weight: var(--bt-fwb);
  text-decoration: underline;
  text-underline-offset: var(--bt-uo);
  text-decoration-thickness: 2px;
  letter-spacing: var(--bt-ls);
}

.auth-feedback {
  position: absolute;
  left: 62px;
  right: 62px;
  top: 660px;
  padding: 10px 14px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.4;
  text-align: center;
}
.auth-feedback--error {
  background: rgba(220, 38, 38, 0.08);
  border: 1px solid rgba(220, 38, 38, 0.25);
  color: #991b1b;
}
.auth-feedback--info {
  background: rgba(16, 185, 129, 0.08);
  border: 1px solid rgba(16, 185, 129, 0.28);
  color: #065f46;
}

.signal-login-root :focus-visible { outline: 2px solid #2b6cb0; outline-offset: 2px; }

/* Mode B: tabport (>=700px, portrait) */
body.tabport .photo {
  left: 0;
  top: 0;
  width: 100%;
  height: var(--band-h, 42.5vh);
}
body.tabport .photo-img--tall { display: none; }
body.tabport .photo-img--wide { display: block; object-position: 50% 50%; }
body.tabport .hero {
  position: static;
  width: 100%;
  height: 100%;
  transform: none;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: flex-start;
  padding: 0 var(--tp-hero-side, 5.25vw) var(--tp-hero-bot, 28px);
  gap: var(--tp-hero-gap, 0px);
}
body.tabport .badge {
  position: static;
  transform: scale(var(--badge-k, 1));
  transform-origin: left bottom;
}
body.tabport .hl-wrap { width: var(--hl-measure, auto); }
body.tabport .hl {
  position: static;
  display: inline;
  white-space: normal;
  font-size: var(--tp-hero-fs, 48px);
  line-height: var(--tp-hero-lh, 1.1246);
  letter-spacing: calc(var(--hl1-ls) / var(--hl1-fs) * var(--tp-hero-fs, 48px));
}
body.tabport .pane {
  left: 0;
  right: 0;
  top: var(--band-h, 42.5vh);
  bottom: 0;
}
body.tabport .card {
  border-radius: 26px;
}
body.tabport .card-in {
  position: absolute;
  inset: 0;
  width: auto;
  height: auto;
  transform: none;
}
body.tabport .col,
body.tabport .field,
body.tabport #loginBtn,
body.tabport .divider,
body.tabport #gBtn,
body.tabport #bottom {
  left: var(--tp-pad, 10.76%);
  right: var(--tp-pad, 10.76%);
  width: auto;
}
body.tabport #h1 {
  top: var(--tp-h1-top);
  font-size: var(--tp-h1-fs);
  letter-spacing: calc(var(--h1-ls) / var(--h1-fs) * var(--tp-h1-fs));
}
body.tabport #sub {
  top: var(--tp-sub-top);
  font-size: var(--tp-sub-fs);
  letter-spacing: calc(var(--sub-ls) / var(--sub-fs) * var(--tp-sub-fs));
}
body.tabport #email {
  top: var(--tp-em-top);
  height: var(--tp-em-h);
  border-radius: var(--tp-em-r);
}
body.tabport #email input {
  padding-left: var(--tp-eph-pad);
  font-size: var(--tp-eph-fs);
}
body.tabport #pw {
  top: var(--tp-pw-top);
  height: var(--tp-pw-h);
  border-radius: var(--tp-em-r);
}
body.tabport #pw input {
  padding-left: var(--tp-eph-pad);
  font-size: var(--tp-eph-fs);
}
body.tabport #loginBtn {
  top: var(--tp-btn-top);
  height: var(--tp-btn-h);
  font-size: var(--tp-btn-fs);
  gap: var(--tp-btn-gap);
  padding-left: 0;
}
body.tabport #loginBtn svg { width: var(--tp-arrow); height: var(--tp-arrow); }
body.tabport .divider { top: var(--tp-div-top); }
body.tabport .divider i { height: var(--tp-div-h); flex: 1 1 auto !important; }
body.tabport .divider b {
  flex: 0 0 auto;
  padding: 0 var(--tp-or-pad);
  font-size: var(--tp-or-fs);
  top: 0;
  left: 0;
}
body.tabport #gBtn {
  top: var(--tp-g-top);
  height: var(--tp-g-h);
  gap: var(--tp-g-gap);
}
body.tabport #gBtn svg { width: var(--tp-g-icon); height: var(--tp-g-icon); }
body.tabport #gBtn span { font-size: var(--tp-gt-fs); top: 0; }
body.tabport #bottom {
  top: var(--tp-bt-top);
  font-size: var(--tp-bt-fs);
}
body.tabport .auth-feedback {
  left: var(--tp-pad, 10.76%);
  right: var(--tp-pad, 10.76%);
  top: calc(var(--tp-bt-top) + 34px);
}

/* Mode C: phone (<700px) */
body.stacked .signal-login-root {
  position: relative;
  height: auto;
  min-height: 100%;
  overflow-y: auto;
  background: #fff;
}
body.stacked .stage {
  position: relative;
  inset: auto;
  display: flex;
  flex-direction: column;
  min-height: 100svh;
}
body.stacked .photo {
  position: relative;
  left: auto;
  top: auto;
  width: 100%;
  height: var(--mobile-hero-h, clamp(244px, 34svh, 304px));
  flex: 0 0 auto;
}
body.stacked .photo-img--tall { display: none; }
body.stacked .photo-img--wide {
  display: block;
  object-position: 64% 48%;
  transform: scale(1.015);
}
body.stacked .scrim { display: block; }
body.stacked .hero {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: auto;
  transform: none;
  padding: 0 22px 42px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
}
body.stacked .badge {
  position: static;
  height: 31px;
  padding: 0 12px;
  background: rgba(24,27,30,.82);
  box-shadow: 0 4px 16px rgba(0,0,0,.18);
  font-size: 11px;
}
body.stacked .hl-wrap { display: flex; flex-direction: column; gap: 2px; }
body.stacked .hl {
  position: static;
  color: #fff;
  font-size: clamp(30px, 8.8vw, 38px);
  letter-spacing: -.035em;
  line-height: .96;
  text-shadow: 0 2px 18px rgba(0,0,0,.32);
}
body.stacked .pane {
  position: relative;
  left: auto;
  right: auto;
  top: auto;
  bottom: auto;
  flex: 1 0 auto;
}
body.stacked .card {
  position: relative;
  left: auto;
  top: auto;
  width: 100%;
  height: auto;
  margin: -28px 0 0;
  border-radius: 28px 28px 0 0;
  background: #fff;
  border: 0;
  box-shadow: 0 -10px 28px rgba(20,28,36,.10);
  min-height: calc(100svh - var(--mobile-hero-h, clamp(244px, 34svh, 304px)) + 28px);
}
body.stacked .card-in {
  position: static;
  width: 100%;
  height: auto;
  max-width: 500px;
  margin: 0 auto;
  padding: 36px clamp(24px, 7vw, 38px) max(30px, env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  justify-content: center;
  transform: none;
}
body.stacked .col,
body.stacked .field,
body.stacked #loginBtn,
body.stacked .divider,
body.stacked #gBtn,
body.stacked #bottom,
body.stacked .auth-feedback {
  position: static;
  width: 100%;
  left: auto;
  top: auto;
}
body.stacked #h1 { font-size: clamp(31px, 8.8vw, 38px); margin-bottom: 8px; }
body.stacked #sub { font-size: 15px; margin-bottom: 24px; }
body.stacked #email { height: 56px; margin-bottom: 12px; }
body.stacked #pw { height: 56px; margin-bottom: 22px; }
body.stacked .field input { font-size: 16px !important; }
body.stacked #loginBtn { height: 58px; margin-bottom: 20px; padding-left: 0; }
body.stacked .divider { margin-bottom: 20px; }
body.stacked .divider i { flex: 1 1 auto; }
body.stacked .divider b { flex: 0 0 auto; padding: 0 14px; top: 0; }
body.stacked #gBtn { height: 56px; margin-bottom: 22px; }
body.stacked #bottom { font-size: 14px; margin-bottom: 10px; }
body.stacked .auth-feedback { margin-top: 8px; }

@media (max-width: 370px) {
  body.stacked .photo { height: 232px; }
  body.stacked .hl { font-size: 30px; }
  body.stacked .card-in { padding: 30px 20px max(24px, env(safe-area-inset-bottom)); }
}
@media (max-height: 520px) and (orientation: landscape) {
  body.stacked .photo { height: 208px; }
  body.stacked .card-in { justify-content: flex-start; }
}

/* Pre-paint entrance guard */
html.entry-pending .card,
html.entry-pending .badge,
html.entry-pending #hl1,
html.entry-pending #hl2,
html.entry-pending #h1,
html.entry-pending #sub,
html.entry-pending #email,
html.entry-pending #pw,
html.entry-pending #loginBtn,
html.entry-pending .divider,
html.entry-pending #gBtn,
html.entry-pending #bottom {
  opacity: 0;
  will-change: transform, opacity, clip-path;
}
html.entry-pending .card { transform: translateY(12px) scale(.988); }
html.entry-pending .badge { transform: translateY(8px); }
html.entry-pending #hl1, html.entry-pending #hl2 { transform: translateY(16px); clip-path: inset(100% 0 0 0); }
html.entry-pending #h1, html.entry-pending #sub { transform: translateY(10px); }
html.entry-pending #email,
html.entry-pending #pw,
html.entry-pending #loginBtn,
html.entry-pending .divider,
html.entry-pending #gBtn,
html.entry-pending #bottom { transform: translateY(8px); }

@media (max-width: 699px) {
  html.entry-pending .card { transform: translateY(14px); }
  html.entry-pending #hl1, html.entry-pending #hl2 { transform: translateY(12px); }
}
@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; animation: none !important; }
  html.entry-pending .card,
  html.entry-pending .badge,
  html.entry-pending #hl1,
  html.entry-pending #hl2,
  html.entry-pending #h1,
  html.entry-pending #sub,
  html.entry-pending #email,
  html.entry-pending #pw,
  html.entry-pending #loginBtn,
  html.entry-pending .divider,
  html.entry-pending #gBtn,
  html.entry-pending #bottom {
    opacity: 1 !important;
    transform: none !important;
    clip-path: none !important;
    will-change: auto !important;
  }
}
`;

function SignalLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = useMemo(() => sanitizeNext(searchParams.get("next")), [searchParams]);

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const rawError = searchParams.get("error") || "";
  const [errorMsg, setErrorMsg] = useState(
    rawError === "suspended"
      ? "Your account has been suspended by an administrator. Access has been revoked."
      : rawError
  );
  const [infoMsg, setInfoMsg] = useState(searchParams.get("message") || "");

  const photoRef = useRef<HTMLElement>(null);
  const paneRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const cardInRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const entrancePlayedRef = useRef(false);

  // Pre-paint guard + WAAPI entrance timeline (runs exactly once)
  useEffect(() => {
    const docEl = document.documentElement;
    if (!entrancePlayedRef.current) {
      docEl.classList.add("entry-pending");
    }
    const fallbackTimer = window.setTimeout(() => {
      docEl.classList.remove("entry-pending");
    }, 3500);

    const releaseEntrance = () => {
      window.clearTimeout(fallbackTimer);
      docEl.classList.remove("entry-pending");
    };

    if (entrancePlayedRef.current) {
      releaseEntrance();
      return;
    }
    entrancePlayedRef.current = true;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof Element === "undefined" || !Element.prototype.animate) {
      releaseEntrance();
      return;
    }

    let cancelled = false;
    const animations: Animation[] = [];

    const runTimeline = () => {
      if (cancelled) return;
      const ease = "cubic-bezier(.16,1,.3,1)";
      const softEase = "cubic-bezier(.22,1,.36,1)";
      const compact = window.matchMedia("(max-width:699px)").matches;
      const hlY = compact ? "12px" : "16px";

      const steps: Array<{
        sel: string;
        delay: number;
        duration: number;
        easing: string;
        from: Keyframe;
        to: Keyframe;
      }> = [
        {
          sel: ".card",
          delay: 0,
          duration: 320,
          easing: ease,
          from: {
            opacity: 0,
            transform: compact ? "translateY(14px)" : "translateY(12px) scale(.988)",
          },
          to: { opacity: 1, transform: "none" },
        },
        {
          sel: ".badge",
          delay: 40,
          duration: 240,
          easing: softEase,
          from: { opacity: 0, transform: "translateY(8px)" },
          to: { opacity: 1, transform: "none" },
        },
        {
          sel: "#hl1",
          delay: 80,
          duration: 300,
          easing: ease,
          from: {
            opacity: 0,
            transform: `translateY(${hlY})`,
            clipPath: "inset(100% 0 0 0)",
          },
          to: { opacity: 1, transform: "none", clipPath: "inset(0 0 0 0)" },
        },
        {
          sel: "#hl2",
          delay: 120,
          duration: 300,
          easing: ease,
          from: {
            opacity: 0,
            transform: `translateY(${hlY})`,
            clipPath: "inset(100% 0 0 0)",
          },
          to: { opacity: 1, transform: "none", clipPath: "inset(0 0 0 0)" },
        },
        {
          sel: "#h1",
          delay: 150,
          duration: 260,
          easing: ease,
          from: { opacity: 0, transform: "translateY(10px)" },
          to: { opacity: 1, transform: "none" },
        },
        {
          sel: "#sub",
          delay: 180,
          duration: 240,
          easing: ease,
          from: { opacity: 0, transform: "translateY(10px)" },
          to: { opacity: 1, transform: "none" },
        },
        {
          sel: "#email",
          delay: 210,
          duration: 220,
          easing: softEase,
          from: { opacity: 0, transform: "translateY(8px)" },
          to: { opacity: 1, transform: "none" },
        },
        {
          sel: "#pw",
          delay: 230,
          duration: 220,
          easing: softEase,
          from: { opacity: 0, transform: "translateY(8px)" },
          to: { opacity: 1, transform: "none" },
        },
        {
          sel: "#loginBtn",
          delay: 260,
          duration: 220,
          easing: ease,
          from: { opacity: 0, transform: "translateY(8px)" },
          to: { opacity: 1, transform: "none" },
        },
        {
          sel: ".divider",
          delay: 290,
          duration: 180,
          easing: softEase,
          from: { opacity: 0, transform: "translateY(6px)" },
          to: { opacity: 1, transform: "none" },
        },
        {
          sel: "#gBtn",
          delay: 310,
          duration: 200,
          easing: ease,
          from: { opacity: 0, transform: "translateY(8px)" },
          to: { opacity: 1, transform: "none" },
        },
        {
          sel: "#bottom",
          delay: 330,
          duration: 180,
          easing: softEase,
          from: { opacity: 0, transform: "translateY(6px)" },
          to: { opacity: 1, transform: "none" },
        },
      ];

      for (const s of steps) {
        const el = document.querySelector(s.sel);
        if (!el) continue;
        const anim = el.animate([s.from, s.to], {
          delay: s.delay,
          duration: s.duration,
          easing: s.easing,
          fill: "both",
        });
        animations.push(anim);
      }

      docEl.classList.remove("entry-pending");

      Promise.allSettled(animations.map((a) => a.finished)).then(() => {
        if (cancelled) return;
        for (const a of animations) {
          try {
            a.cancel();
          } catch {
            // ignore
          }
        }
        animations.length = 0;
        releaseEntrance();
      });
    };

    const fontsReady =
      typeof document !== "undefined" && document.fonts?.ready
        ? document.fonts.ready
        : Promise.resolve();

    Promise.race([fontsReady, new Promise((r) => setTimeout(r, 650))]).then(() => {
      if (cancelled) return;
      requestAnimationFrame(() => {
        if (cancelled) return;
        requestAnimationFrame(runTimeline);
      });
    });

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      docEl.classList.remove("entry-pending");
    };
  }, []);

  // Responsive 3-mode engine (land / tabport / phone)
  useEffect(() => {
    const REF_W = 1464,
      REF_H = 949,
      PANE_W = 628,
      CARD_W = 613;
    const CONTENT_H = 697;
    const IMG_W = 1177,
      IMG_H = 1336,
      IMG_REF_SCALE = 836 / 1177;
    const PANE_RATIO = PANE_W / REF_W;
    const HERO_W = 681;
    const REF_CARD_ASPECT = 692 / 855;
    const RAMP_HI = 1280,
      RAMP_LO = 1000,
      PHOTO_MIN = 0.42;
    const RAMP_LO2 = 820,
      PHOTO_MIN2 = 0.36;

    const TP: Record<string, number> = {
      pad: 0.1076,
      h1Top: 0.08656,
      h1Fs: 0.06839,
      subTop: 0.17368,
      subFs: 0.0309,
      emTop: 0.25435,
      emH: 0.10257,
      emR: 0.0202,
      ephFs: 0.02702,
      ephPad: 0.0332,
      pwTop: 0.36851,
      pwH: 0.10839,
      btnTop: 0.50435,
      btnH: 0.10981,
      btnFs: 0.0275,
      arrow: 0.026,
      btnGap: 0.02,
      divTop: 0.68222,
      orFs: 0.02245,
      orPad: 0.051,
      divH: 0.0026,
      gTop: 0.76445,
      gH: 0.09966,
      gIcon: 0.032,
      gtFs: 0.03205,
      gGap: 0.026,
      btTop: 0.89668,
      btFs: 0.02876,
      heroFs: 0.1058,
      badgeH: 0.0742,
      heroLh: 1.1246,
      heroBot: 0.06493,
      heroGap: -0.30423,
      heroSide: 0.0525,
    };

    const mqLandscape = window.matchMedia("(min-width:700px) and (min-aspect-ratio:51/50)");
    const mqPortrait = window.matchMedia("(min-width:700px) and (max-aspect-ratio:51/50)");

    const photo = photoRef.current;
    const pane = paneRef.current;
    const card = cardRef.current;
    const cardIn = cardInRef.current;
    const hero = heroRef.current;
    if (!photo || !pane || !card || !cardIn || !hero) return;

    let currentMode = "";

    const clearInline = () => {
      photo.style.cssText = "";
      pane.style.cssText = "";
      card.style.cssText = "";
      cardIn.style.cssText = "";
      hero.style.cssText = "";
    };

    const setMode = (next: string) => {
      if (currentMode !== next) {
        clearInline();
        currentMode = next;
      }
      document.body.classList.toggle("tabport", next === "tabport");
      document.body.classList.toggle("stacked", next === "phone");
    };

    const photoRatio = (vw: number) => {
      const base = 1 - PANE_RATIO;
      if (vw >= RAMP_HI) return base;
      if (vw >= RAMP_LO) {
        const t = (RAMP_HI - vw) / (RAMP_HI - RAMP_LO);
        return base + (PHOTO_MIN - base) * t;
      }
      if (vw >= RAMP_LO2) {
        const t = (RAMP_LO - vw) / (RAMP_LO - RAMP_LO2);
        return PHOTO_MIN + (PHOTO_MIN2 - PHOTO_MIN) * t;
      }
      return PHOTO_MIN2;
    };

    const placeCard = (paneW: number, vh: number) => {
      const cs = Math.min(paneW / PANE_W, vh / CONTENT_H);
      const gapL = 1 * cs,
        mT = 14 * cs,
        mB = 13 * cs,
        mR = 14 * cs;
      const cw = Math.max(CARD_W * cs, paneW - gapL - mR);
      const ch = vh - mT - mB;
      card.style.left = `${gapL}px`;
      card.style.top = `${mT}px`;
      card.style.width = `${cw}px`;
      card.style.height = `${ch}px`;
      card.style.borderRadius = `${26 * cs}px`;
      card.style.borderWidth = `${Math.max(1, cs)}px`;
      cardIn.style.transform = `translate(${(cw - CARD_W * cs) / 2}px,0) scale(${cs})`;
    };

    const seatHero = (photoW: number, vh: number) => {
      const imgScale = Math.max(photoW / IMG_W, vh / IMG_H);
      const s = Math.min(imgScale / IMG_REF_SCALE, (photoW * 0.92) / HERO_W);
      hero.style.transform = `scale(${s})`;
      hero.style.transformOrigin = "left bottom";
      hero.style.bottom = "0";
    };

    const headlineMeasure = () => {
      const hl1 = document.getElementById("hl1");
      if (!hl1) return 600;
      const cs = getComputedStyle(hl1);
      const probe = document.createElement("span");
      probe.style.position = "fixed";
      probe.style.visibility = "hidden";
      probe.style.whiteSpace = "nowrap";
      probe.style.fontFamily = cs.fontFamily;
      probe.style.fontSize = cs.fontSize;
      probe.style.fontWeight = cs.fontWeight;
      probe.style.letterSpacing = cs.letterSpacing;
      probe.style.wordSpacing = cs.wordSpacing;
      probe.style.fontVariationSettings = cs.fontVariationSettings;
      probe.textContent = "Find Signal to Action Instantly";
      document.body.appendChild(probe);
      const w = probe.getBoundingClientRect().width;
      probe.remove();
      return w;
    };

    const toKebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

    const layout = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const rootStyle = document.documentElement.style;

      if (mqLandscape.matches) {
        setMode("land");
        const pr = photoRatio(vw);
        const photoW = Math.round(vw * pr);
        const paneW = vw - photoW;
        photo.style.width = `${photoW}px`;
        pane.style.left = `${photoW}px`;
        placeCard(paneW, vh);
        seatHero(photoW, vh);
      } else if (mqPortrait.matches) {
        setMode("tabport");
        const band = Math.round(vh * 0.425);
        const side = Math.round(vw * TP.heroSide);
        const foot = Math.round(vh * 0.0297);
        rootStyle.setProperty("--band-h", `${band}px`);
        rootStyle.setProperty("--tp-hero-side", `${side}px`);
        rootStyle.setProperty("--badge-k", String((band * TP.badgeH) / 37));
        rootStyle.setProperty("--tp-hero-fs", `${band * TP.heroFs}px`);
        rootStyle.setProperty("--tp-hero-lh", String(TP.heroLh));
        rootStyle.setProperty("--tp-hero-bot", `${band * TP.heroBot}px`);
        rootStyle.setProperty("--tp-hero-gap", `${band * TP.heroGap}px`);

        const cw = Math.max(300, vw - side * 2);
        const ch = Math.max(380, vh - band - foot);
        card.style.left = `${side}px`;
        card.style.top = "0px";
        card.style.width = `${cw}px`;
        card.style.height = `${ch}px`;
        cardIn.style.transform = "none";

        const S = Math.min(ch, cw * REF_CARD_ASPECT);
        const hKeys = new Set(["pad", "orPad"]);
        const vKeys = new Set(["h1Top", "subTop", "emTop", "pwTop", "btnTop", "divTop", "gTop", "btTop", "emH", "pwH", "btnH", "gH", "divH"]);
        for (const [k, ratio] of Object.entries(TP)) {
          if (k.startsWith("hero") || k === "badgeH") continue;
          const val = hKeys.has(k) ? cw * ratio : vKeys.has(k) ? ch * ratio : S * ratio;
          rootStyle.setProperty(`--tp-${toKebab(k)}`, `${val}px`);
        }

        const measured = headlineMeasure();
        rootStyle.setProperty("--hl-measure", `${Math.round(measured * 0.61)}px`);
      } else {
        setMode("phone");
      }
      void REF_W;
      void REF_H;
    };

    layout();
    window.addEventListener("resize", layout, { passive: true });
    window.addEventListener("orientationchange", layout);
    mqLandscape.addEventListener?.("change", layout);
    mqPortrait.addEventListener?.("change", layout);
    document.fonts?.ready?.then(layout);

    return () => {
      window.removeEventListener("resize", layout);
      window.removeEventListener("orientationchange", layout);
      mqLandscape.removeEventListener?.("change", layout);
      mqPortrait.removeEventListener?.("change", layout);
      document.body.classList.remove("tabport", "stacked");
    };
  }, []);

  async function handleGoogleLogin() {
    setErrorMsg("");
    setInfoMsg("");
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { access_type: "offline", prompt: "select_account" },
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setGoogleLoading(false);
      }
    } catch {
      setErrorMsg("Unable to initiate Google Sign-In. Please try again.");
      setGoogleLoading(false);
    }
  }

  async function handlePrimaryAuth() {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMsg("Enter both email address and password.");
      return;
    }
    setErrorMsg("");
    setInfoMsg("");
    setLoading(true);
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.session) {
          router.push(nextPath);
          router.refresh();
          return;
        }
        setInfoMsg("Account created. Confirm the verification link sent to your email.");
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch {
      setErrorMsg("Network error connecting to authentication service.");
    } finally {
      setLoading(false);
    }
  }

  function onInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      handlePrimaryAuth();
    }
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: LOGIN_CSS }} />
      <div className="signal-login-root">
        <div className="stage">
          <section ref={photoRef} className="photo">
            <video
              className="photo-img photo-img--tall"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              poster={FALCON_POSTER_WEBP}
            >
              <source src={FALCON_VIDEO_URL} type="video/mp4" />
            </video>
            <video
              className="photo-img photo-img--wide"
              aria-hidden="true"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              poster={FALCON_POSTER_WEBP}
            >
              <source src={FALCON_VIDEO_URL} type="video/mp4" />
            </video>
            <div className="scrim" />
            <div ref={heroRef} className="hero" id="hero">
              <div className="badge">
                <svg viewBox="0 0 582 557" aria-hidden="true">
                  <path
                    fill="#fff"
                    fillRule="evenodd"
                    d="M449.0 0.0 435.0 0.0 415.0 10.0 200.0 249.0 187.0 276.0 189.0 299.0 212.0 326.0 232.0 332.0 289.0 334.0 289.0 516.0 301.0 543.0 324.0 556.0 346.0 556.0 374.0 536.0 573.0 311.0 582.0 288.0 579.0 264.0 559.0 240.0 539.0 233.0 478.0 230.0 478.0 32.0 470.0 13.0ZM442.0 38.0 446.0 250.0 466.0 267.0 540.0 270.0 547.0 285.0 341.0 520.0 332.0 522.0 324.0 514.0 321.0 314.0 307.0 300.0 295.0 297.0 233.0 297.0 224.0 291.0 221.0 282.0ZM1.0 67.0 4.0 81.0 17.0 90.0 216.0 90.0 223.0 87.0 232.0 74.0 228.0 57.0 215.0 49.0 18.0 49.0 5.0 57.0ZM0.0 285.0 4.0 300.0 17.0 308.0 105.0 308.0 118.0 299.0 121.0 291.0 119.0 278.0 111.0 270.0 103.0 267.0 17.0 267.0 4.0 275.0ZM1.0 495.0 4.0 511.0 10.0 517.0 23.0 520.0 179.0 520.0 191.0 516.0 200.0 500.0 196.0 488.0 182.0 479.0 18.0 479.0 9.0 483.0Z"
                  />
                </svg>
                <span id="badgeTxt">Built for fast-moving teams</span>
              </div>
              <div className="hl-wrap">
                <span className="hl" id="hl1">
                  Find Signal to Action{" "}
                </span>
                <span className="hl" id="hl2">
                  Instantly
                </span>
              </div>
            </div>
          </section>

          <section ref={paneRef} className="pane">
            <div ref={cardRef} className="card" id="card">
              <div ref={cardInRef} className="card-in" id="cardIn">
                <h1 className="col center" id="h1">
                  {mode === "signin" ? "Welcome Back!" : "Start Free"}
                </h1>
                <p className="col center" id="sub">
                  <b>{mode === "signin" ? "Log in" : "Sign up"}</b> to continue monitoring your signals.
                </p>

                <div className="field" id="email">
                  <input
                    type="email"
                    autoComplete="email"
                    aria-label="Email address"
                    placeholder="Eg. johndoe@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={onInputKeyDown}
                  />
                </div>

                <div className="field" id="pw">
                  <input
                    type="password"
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    aria-label="Password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={onInputKeyDown}
                  />
                </div>

                <button
                  type="button"
                  id="loginBtn"
                  onClick={handlePrimaryAuth}
                  disabled={loading}
                >
                  <span>
                    {loading
                      ? mode === "signin"
                        ? "Logging in..."
                        : "Creating account..."
                      : mode === "signin"
                      ? "Login"
                      : "Create Account"}
                  </span>
                  <svg viewBox="0 0 22 22" fill="none" aria-hidden="true">
                    <path
                      d="M3 11h15.4M11 3.3l7.7 7.7-7.7 7.7"
                      stroke="#fff"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                <div className="divider">
                  <i />
                  <b>OR</b>
                  <i />
                </div>

                <button
                  type="button"
                  id="gBtn"
                  onClick={handleGoogleLogin}
                  disabled={googleLoading}
                >
                  <svg viewBox="0 0 48 48" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>{googleLoading ? "Connecting Google..." : "Sign in with Google"}</span>
                </button>

                <p id="bottom">
                  {mode === "signin" ? "Don\u2019t have an account? " : "Already have an account? "}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => {
                      setMode((m) => (m === "signin" ? "signup" : "signin"));
                      setErrorMsg("");
                      setInfoMsg("");
                    }}
                  >
                    {mode === "signin" ? "Start Free" : "Log in"}
                  </button>
                </p>

                {errorMsg && (
                  <div className="auth-feedback auth-feedback--error" role="alert">
                    {errorMsg}
                  </div>
                )}
                {!errorMsg && infoMsg && (
                  <div className="auth-feedback auth-feedback--info">{infoMsg}</div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "#fefefe" }} />}>
      <SignalLoginContent />
    </Suspense>
  );
}
