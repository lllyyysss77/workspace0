// gen-pm-accept.mjs — ± v2 像素级视觉验收页生成器（2026-12-02）
// 用真实 renderBoardSegmentHtml 输出新 DOM 标记（不手抄，杜绝失真）；
// 旧 DOM 标记按 superFilter 旧版字面量复现坏象作对照组；
// 画布 C/D 复刻 row-player pmOp 新旧两版公式（旧=栈心居基线，新=基线锚定）。
// 运行：bun scripts/gen-pm-accept.mjs（项目根目录）
// 产物：public/pm-v2-accept.html（验收完删除，本文件留档）
import { writeFileSync } from 'node:fs'
import { renderBoardSegmentHtml } from '../src/utils/superFilter.js'

const realCtx = renderBoardSegmentHtml('X±5=3')   // X<pm>5=3
const realOnlyPM = renderBoardSegmentHtml('±')     // <pm>
const OLD_PM = '<span style="display:inline-block;position:relative;vertical-align:baseline;width:0.45em;height:1em;margin:0 1px"><span style="position:absolute;left:50%;transform:translateX(-50%);top:-0.48em;line-height:1">+</span><span style="position:absolute;left:50%;transform:translateX(-50%);top:0.06em;line-height:1">_</span></span>'
const oldCtx = 'X' + OLD_PM + '5=3'

const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/fonts/board-local.css">
<style>
 body{background:#fff;font-family:sans-serif;margin:16px}
 .lbl{font:12px sans-serif;color:#c00;margin:10px 0 2px}
 .row{font:40px "LikeJianJianTi";white-space:nowrap;margin:0 0 6px;line-height:2.6;color:#111}
 .iso{position:relative;height:110px;width:260px;margin:0 0 14px}
 .iso .pm{font:40px "LikeJianJianTi";white-space:nowrap;color:#111;position:absolute;left:20px;top:20px}
 .baseline{position:absolute;left:0;width:250px;border-top:1px solid #f0f}
 canvas{display:block;margin:0 0 6px}
 pre#out{font:11px monospace;background:#f6f6f6;padding:8px;white-space:pre-wrap}
</style></head><body>
<h3 style="font:14px sans-serif">± v2 墨芯解算 · 像素级验收（栗壳坚坚 40px · 品红线=行基线）</h3>

<div class="lbl">A. 旧 DOM（坏象复现：+ 墨芯悬基线上方 0.82~1.23em，两字形间隙 0.75em）</div>
<div class="row" id="rowA">${oldCtx}</div>

<div class="lbl">B. 新 DOM（真实 renderBoardSegmentHtml 输出：+ 基线锚定 + _ 墨芯间隙 0.06em）</div>
<div class="row" id="rowB">${realCtx}</div>

<div class="lbl">A2. 旧 DOM 孤立 ±（PIL 数值带）</div>
<div class="iso" id="isoA"><span class="pm" id="pmA">${OLD_PM}</span><div class="baseline" id="baseA"></div></div>

<div class="lbl">B2. 新 DOM 孤立 ±（PIL 数值带）</div>
<div class="iso" id="isoB"><span class="pm" id="pmB">${realOnlyPM}</span><div class="baseline" id="baseB"></div></div>

<div class="lbl">C. 旧画布公式（row-player 旧版：栈心居基线，整体压低 ~0.26em）</div>
<canvas id="cvC" width="360" height="100"></canvas>

<div class="lbl">D. 新画布公式（v2 基线锚定，与 DOM v2 几何一致）</div>
<canvas id="cvD" width="360" height="100"></canvas>

<pre id="out">measuring…</pre>
<script>
function baselineOf(el){
  const p=document.createElement('span');
  p.style.cssText='display:inline-block;width:0;height:0';
  el.appendChild(p);
  const y=p.getBoundingClientRect().bottom;
  p.remove();
  return y;
}
function drawRow(cv,mode){
  const ctx=cv.getContext('2d');
  const size=40,y=70;
  ctx.font=size+'px "LikeJianJianTi"';
  ctx.strokeStyle='#f0f';ctx.beginPath();ctx.moveTo(0,y+.5);ctx.lineTo(cv.width,y+.5);ctx.stroke();
  ctx.fillStyle='#111';
  let x=36;
  ctx.fillText('X',x,y); x+=ctx.measureText('X').width+8;
  const mP=ctx.measureText('+'),mB=ctx.measureText('_');
  const pw=Math.max(mP.width,mB.width,size*0.45);
  const plusC=(mP.actualBoundingBoxRight-mP.actualBoundingBoxLeft)/2;
  const barC=(mB.actualBoundingBoxRight-mB.actualBoundingBoxLeft)/2;
  const plusAs=mP.actualBoundingBoxAscent,plusDe=mP.actualBoundingBoxDescent;
  const barAs=mB.actualBoundingBoxAscent,barDe=mB.actualBoundingBoxDescent;
  const gap=Math.max(1,size*0.06);
  let plusY;
  if(mode==='old'){const stackH=plusAs+plusDe+gap+barAs+barDe;plusY=y-stackH/2+plusAs;}
  else{plusY=y;}
  const barY=plusY+plusDe+gap+barAs;
  ctx.fillText('+',x+pw/2-plusC,plusY);
  ctx.fillText('_',x+pw/2-barC,barY);
  x+=pw+8;
  ctx.fillText('5=3',x,y);
}
function measureRow(rowEl){
  const b=baselineOf(rowEl);
  const inner=rowEl.querySelectorAll('span[style*="translateX"]');
  const FS=40, bOff=0.8*FS; // line-height:1 行盒内字形基线偏移（栗坚 fAs/fDe=0.9/0.3）
  const ctx=document.createElement('canvas').getContext('2d');
  ctx.font=FS+'px "LikeJianJianTi"';
  const iP=ctx.measureText('+'),iB=ctx.measureText('_');
  const res={baseline:+b.toFixed(1)};
  if(inner.length>=2){
    const rP=inner[0].getBoundingClientRect(),rB=inner[1].getBoundingClientRect();
    const pBase=rP.top+bOff, bBase=rB.top+bOff;
    res.plus_ink=[+(pBase-iP.actualBoundingBoxAscent).toFixed(1),+(pBase+iP.actualBoundingBoxDescent).toFixed(1)];
    res.bar_ink=[+(bBase-iB.actualBoundingBoxAscent).toFixed(1),+(bBase+iB.actualBoundingBoxDescent).toFixed(1)];
    res.gap=+(res.bar_ink[0]-res.plus_ink[1]).toFixed(1);
    res.rel_baseline=[+(res.plus_ink[0]-b).toFixed(1),+(res.bar_ink[1]-b).toFixed(1)];
  }
  return res;
}
(async()=>{
  await document.fonts.load('40px "LikeJianJianTi"');
  await document.fonts.ready;
  const isoA=document.getElementById('isoA'),isoB=document.getElementById('isoB');
  const bA=baselineOf(isoA.querySelector('.pm')),bB=baselineOf(isoB.querySelector('.pm'));
  const posA=isoA.getBoundingClientRect(),posB=isoB.getBoundingClientRect();
  document.getElementById('baseA').style.top=(bA-posA.top)+'px';
  document.getElementById('baseB').style.top=(bB-posB.top)+'px';
  drawRow(document.getElementById('cvC'),'old');
  drawRow(document.getElementById('cvD'),'new');
  const out={
    rowA_old:measureRow(document.getElementById('rowA')),
    rowB_new:measureRow(document.getElementById('rowB')),
    isoA_rect:[posA.top,posA.bottom],isoB_rect:[posB.top,posB.bottom],
    isoA_baseline:+bA.toFixed(1),isoB_baseline:+bB.toFixed(1)
  };
  document.getElementById('out').textContent=JSON.stringify(out,null,1);
  window.__pmAccept=out;
  document.title='PM-ACCEPT-READY';
})()
</script></body></html>`

writeFileSync('public/pm-v2-accept.html', html)
console.log('[gen] public/pm-v2-accept.html 写入完成')
console.log('[gen] 真实新 DOM 输出（X±5=3）:', realCtx.slice(0, 160) + '...')
