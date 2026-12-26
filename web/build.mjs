import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const core = ['shared/src/evaluate', 'shared/src/session', 'shared/src/alerts'].map((f) =>
  stripTypeScriptTypes(readFileSync(`${f}.ts`, 'utf8'))
    .replace(/^import .*$/gm, '').replace(/^export /gm, '')).join('\n');
const css = `:root{--bg:#dff1fb;--glass:#ffffff55;--edge:#ffffffcc;--ink:#0b2942;color-scheme:light}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#06101c;--glass:#16304a55;--edge:#9fd4ff44;--ink:#e8f4ff;color-scheme:dark}}
:root[data-theme=dark]{--bg:#06101c;--glass:#16304a55;--edge:#9fd4ff44;--ink:#e8f4ff;color-scheme:dark}
body{margin:0;background:var(--bg);color:var(--ink);font:15px system-ui,sans-serif;transition:background .5s}
i.blob{position:fixed;z-index:-1;width:60vmax;height:60vmax;border-radius:45%;filter:blur(40px);opacity:.45;background:#18b6e8;top:-20vmax;left:-20vmax;animation:drift 16s ease-in-out infinite alternate}
i.blob+i.blob{background:#6c5ce7;top:auto;left:auto;bottom:-25vmax;right:-20vmax;animation-duration:21s}i.blob+i.blob+i.blob{background:#10d9a3;width:35vmax;height:35vmax;top:40%;left:50%}
@keyframes drift{to{transform:translate(18vw,14vh) rotate(200deg)}}
main{max-width:660px;margin:auto;padding:12px}header,nav,.rounds{display:flex;gap:8px;align-items:center;flex-wrap:wrap}header b{margin-inline-end:auto;font-size:22px}
section,.card,.glass{position:relative;overflow:hidden;background:linear-gradient(135deg,var(--edge),#fff0 40%),var(--glass);backdrop-filter:blur(16px) saturate(180%);-webkit-backdrop-filter:blur(16px) saturate(180%);border:1px solid var(--edge);box-shadow:inset 0 1px 1px var(--edge),inset 0 -8px 20px #7cc8ff22,0 12px 30px #0332;border-radius:26px;padding:14px;margin:12px 0}
.chromium .glass{backdrop-filter:url(#lg) blur(5px) saturate(180%)}
section::after,.card::after{content:"";position:absolute;top:-50%;left:-60%;width:35%;height:200%;background:linear-gradient(90deg,#fff0,#ffffff55,#fff0);transform:rotate(20deg);animation:sheen 7s infinite;pointer-events:none}
@keyframes sheen{0%,60%{left:-60%}100%{left:160%}}
.enter section,.enter .card{animation:rise .6s both}@keyframes rise{from{opacity:0;transform:translateY(24px) scale(.96)}}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.card{margin:0;border-width:2px}.card strong{display:block;font-size:32px;direction:ltr}
.ok{border-color:#19a974;color:inherit}.warn{border-color:#e8a317}.bad{border-color:#e5383b}.rounds span{border:2px solid #6aa8d877;border-radius:99px;padding:4px 10px}.rounds span.ok{border-color:#19a974}.rounds span.bad{border-color:#e5383b}
.alert{background:#b3161bee;color:#fff;border-radius:18px;padding:12px;margin:8px 0;animation:pulse 2s infinite}.alert.small{padding:6px 12px;font-size:13px;animation:none}@keyframes pulse{50%{box-shadow:0 0 22px #e5383b}}
label{display:block;margin:8px 0}input,select,button{font:inherit;padding:10px 14px;border-radius:14px;border:1px solid var(--edge);background:var(--glass);color:var(--ink)}select option{background:var(--bg)}
label input,label select{display:block;width:100%;box-sizing:border-box}label.row{display:flex;gap:8px}label.row input{width:auto}
button{cursor:pointer;margin:3px;box-shadow:inset 0 1px 2px var(--edge),0 4px 12px #0332;transition:.25s}button:hover{transform:translateY(-2px) scale(1.03)}button:active{transform:scale(.95)}nav button{flex:1}button.on,#ok,#start{background:linear-gradient(135deg,#1677c8,#12b5d6);color:#fff}
#stage{text-align:center;cursor:grab}.note{font-size:13px;opacity:.75}.err{color:#e5383b;font-weight:600}.scroll{overflow-x:auto}td{padding:4px 8px;white-space:nowrap}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
const shell = `<i class="blob"></i><i class="blob"></i><i class="blob"></i>
<svg width="0" height="0" style="position:absolute"><filter id="lg"><feTurbulence baseFrequency=".008" numOctaves="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="45" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
<main><section id="ble"><b>AquaSense Bluetooth</b> <span id="blestate">Disconnected</span><br><button id="bconnect">Connect</button><button id="bdis">Disconnect</button><button id="braw">Read sensor</button><p id="raw" class="note"></p></section>
<div id="top"></div>
<div id="stage" class="glass"></div>
<div id="app"></div></main>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>`;
mkdirSync('public', { recursive: true });
writeFileSync('public/index.html', `<!doctype html><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>AquaSense</title>
<meta name="description" content="Pool water quality tracker.">
<style>${css}</style>${shell}<script>if(window.chrome)document.documentElement.classList.add('chromium')
${core}\n${['pools', 'app', 'ble'].map((f) => readFileSync(`web/${f}.js`, 'utf8')).join('\n')}</script>`);

