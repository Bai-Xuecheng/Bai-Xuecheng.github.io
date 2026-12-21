import { PATCH_SIDE, PATCH_COUNT, TOKEN_COUNT, HEAD_COUNT, TOTAL_STEPS, STEPS_PER_PHASE, phases, tokenName } from '../data/vit.js';
import { createVitStudy, vitFrame, phaseForStep, defaultQuery, defaultHead, defaultLayer } from './vit-study.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function initVitStudio({root,reducedMotion}) {
  const $=selector=>document.querySelector(selector);
  const $$=selector=>Array.from(document.querySelectorAll(selector));
  const lang=()=>root.lang==='zh'?'zh':'en';
  const tr=(en,zh)=>lang()==='zh'?zh:en;
  const allPatches=$$('[data-patch]'), allTokens=$$('[data-token]'), allHeads=$$('[data-head]'), allLayers=$$('[data-layer]');
  const phaseButtons=$$('[data-phase]'), matrixCells=$$('[data-matrix-index]'), outputBars=$$('#vit-output-vector i');
  const projectBars=$$('[data-dim]'), swatches=$$('[data-pixel]'), modules=$$('[data-module]');
  const tokenBars=allTokens.map(button=>Array.from(button.querySelectorAll('i')));
  const inputCanvas=$('#vit-image'), previewCanvas=$('#vit-patch-preview');
  const inputCtx=inputCanvas.getContext('2d'), previewCtx=previewCanvas.getContext('2d');
  const flow=$('#vit-flow'), wires=$('#vit-wires'), wireGroups=$$('[data-wire]');
  let step=0, running=!reducedMotion.matches, timer=null, seed=31, study=createVitStudy(seed);
  let manualQuery=null, manualHead=null, manualLayer=null, lastQuery=-1, raf=0;
  const phaseLabel=$('#vit-phase-label'), stepLabel=$('#vit-step-label'), brief=$('#vit-brief');
  const playLabel=$('#play-label'), playIcon=$('#play-icon');
  const selectedQuery=()=>manualQuery??defaultQuery(step);
  const selectedHead=()=>manualHead??defaultHead(step);
  const selectedLayer=()=>manualLayer??defaultLayer(step);
  function paintImage() {
    if(inputCtx) {const image=inputCtx.createImageData(study.image.size,study.image.size);image.data.set(study.image.pixels);inputCtx.putImageData(image,0,0);}
    lastQuery=-1;
  }
  function paintPreview(query) {
    if(lastQuery===query) return;
    lastQuery=query;
    const patchSize=study.image.patchSize;
    if(previewCtx){previewCtx.clearRect(0,0,32,32);if(query===0)previewCtx.drawImage(inputCanvas,0,0,study.image.size,study.image.size,0,0,32,32);else {const i=query-1;previewCtx.drawImage(inputCanvas,(i%PATCH_SIDE)*patchSize,Math.floor(i/PATCH_SIDE)*patchSize,patchSize,patchSize,0,0,32,32);}}
    const samples=query===0?study.image.patches.map(p=>p.color):study.image.patches[query-1].samples;
    swatches.forEach((el,j)=>el.style.backgroundColor=`rgb(${samples[j%samples.length].join(',')})`);
    $('#vit-patch-name').textContent=tokenName(query);
  }
  function wireLayout() {
    raf=0;
    const box=flow.getBoundingClientRect();
    if(!box.width||!box.height)return;
    wires.setAttribute('viewBox',`0 0 ${box.width} ${box.height}`);
    wireGroups.forEach((group,i)=>{
      const from=$(`[data-link-out="${i}"]`).getBoundingClientRect(),to=$(`[data-link-in="${i}"]`).getBoundingClientRect();
      const sx=from.right-box.left+2,sy=from.top+from.height/2-box.top,tx=to.left-box.left-2,ty=to.top+to.height/2-box.top;
      const gap=tx-sx;
      const visible=gap>0&&Math.abs(ty-sy)<box.height*.75;
      group.style.display=visible?'':'none';
      const mid=sx+gap*.5;
      const route=`M ${sx} ${sy} C ${mid} ${sy}, ${mid} ${ty}, ${tx} ${ty}`;
      group.querySelectorAll('path').forEach(p=>p.setAttribute('d',route));
      const dot=group.querySelector('circle');dot.setAttribute('cx',tx);dot.setAttribute('cy',ty);
    });
  }
  function scheduleWires(){if(!raf)raf=requestAnimationFrame(wireLayout);}
  if('ResizeObserver' in window){const observer=new ResizeObserver(scheduleWires);observer.observe(flow);$$('[data-link-in],[data-link-out]').forEach(el=>observer.observe(el));}
  window.addEventListener('resize',scheduleWires,{passive:true});
  document.fonts?.ready.then(scheduleWires);

  function setValue(el,value,prop='--v'){el.style.setProperty(prop,`${Math.round(value*1000)/10}%`);}
  function render() {
    const phase=phaseForStep(step),query=selectedQuery(),head=selectedHead(),layer=selectedLayer();
    const frame=vitFrame(study,step,head,layer);
    const info=phases[phase];
    const within=step%STEPS_PER_PHASE;
    const weights=frame.attention[query],maxWeight=Math.max(...weights);
    const showAttention=phase>=4||manualQuery!==null||manualHead!==null;
    const allValues=frame.displayed.flat();const maxHeat=Math.max(...allValues);
    flow.dataset.phase=String(phase);flow.classList.toggle('is-running',running);
    $('#vit-flow').setAttribute('data-head-index',String(head));
    phaseLabel.textContent=lang()==='zh'?info.zh:info.en;
    stepLabel.textContent=`${String(step+1).padStart(2,'0')} / ${TOTAL_STEPS}`;
    brief.setAttribute('aria-live',running?'off':'polite');
    brief.textContent=lang()==='zh'?info.detailZh:info.detail;
    playLabel.textContent=running?tr('Pause','暂停'):step===TOTAL_STEPS-1?tr('Replay','重播'):tr('Resume','继续');
    playIcon.textContent=running?'Ⅱ':step===TOTAL_STEPS-1?'↺':'▷';
    $('[data-vit-step="-1"]').disabled=step===0;
    $('[data-vit-step="1"]').disabled=step===TOTAL_STEPS-1;
    allPatches.forEach((button,i)=>{
      const token=i+1;
      button.setAttribute('aria-pressed',String(query===token));
      button.setAttribute('aria-label',`${tr('Patch','图像块')} ${tokenName(token)}`);
      const intensity=showAttention?Math.pow(weights[token]/maxWeight,.85):0;
      button.style.setProperty('--patch-heat',String((intensity*.48).toFixed(3)));
      button.classList.toggle('seen',phase>0||token<=step*4+4);
      button.title=`${tokenName(token)} · ${tr('attention','注意力')} ${(weights[token]*100).toFixed(1)}%`;
    });
    allTokens.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===query));
      button.setAttribute('aria-label',`${tr('Token','标记')} ${tokenName(i)}`);
      button.classList.toggle('token-ready',phase>=2||(i!==0&&i<=Math.min(PATCH_COUNT,(step+1)*2)));
      if(i>0)button.style.setProperty('--token-ink',`rgb(${study.image.patches[i-1].color.join(',')})`);
      tokenBars[i].forEach((bar,d)=>setValue(bar,frame.tokens[i][d]));
    });
    projectBars.forEach((bar,i)=>setValue(bar,frame.tokens[query][i]));
    paintPreview(query);
    $('#vit-patch-caption').textContent=query===0?tr('Global query','全局查询'):tr('Selected patch','当前图像块');
    $('#vit-patch-action').textContent=query===0?tr('Readout','读取'):tr('Flatten','展平');
    $('#vit-query-name').textContent=tokenName(query);
    const strongest=weights.map((w,i)=>({w,i})).filter(e=>e.i!==query).sort((a,b)=>b.w-a.w).slice(0,3);
    $('#vit-query-top').textContent=strongest.map(e=>tokenName(e.i)).join(' · ');
    allHeads.forEach((button,i)=>{button.setAttribute('aria-pressed',String(head===i));button.setAttribute('aria-label',`${tr('Attention head','注意力头')} ${i+1}`);});
    allLayers.forEach((button,i)=>{button.setAttribute('aria-pressed',String(layer===i));button.classList.toggle('layer-done',phase===7||(phase===6&&i<layer));button.setAttribute('aria-label',`${tr('Encoder layer','编码器层')} ${i+1}`);});
    matrixCells.forEach((cell,index)=>{
      const row=Math.floor(index/TOKEN_COUNT),col=index%TOKEN_COUNT;
      const amount=Math.pow(allValues[index]/maxHeat,.9)*(.22+.78*(showAttention?1:frame.visibility));
      setValue(cell,amount,'--heat');cell.classList.toggle('is-query',row===query);cell.classList.toggle('is-self',row===query&&col===query);
    });
    outputBars.forEach((bar,i)=>setValue(bar,frame.output[i]));
    $('#vit-output-vector').classList.toggle('output-ready',phase===7);
    const ops=phase===3?(within<2?['norm1']:['qkv']):phase===4?['attention']:phase===5?[['add1'],['norm2'],['mlp'],['add2']][within]:phase===6?['norm1','qkv','attention','add1','norm2','mlp','add2']:[];
    $$('[data-op]').forEach(el=>el.classList.toggle('op-active',ops.includes(el.dataset.op)));
    modules.forEach((module,i)=>module.classList.toggle('module-active',i===(phase===0?0:phase<3?1:phase<7?2:3)));
    wireGroups.forEach((g,i)=>g.classList.toggle('wire-active',i===(phase<3?0:phase===3?1:2)));
    phaseButtons.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===phase));
      const progress=clamp((step+1-i*STEPS_PER_PHASE)/STEPS_PER_PHASE,0,1);
      setValue(button.querySelector('.vit-phase-progress i'),progress,'--phase-progress');
    });
    scheduleWires();
  }
  function stop(){running=false;if(timer!==null)clearInterval(timer);timer=null;}
  function resetSelection(){manualQuery=manualHead=manualLayer=null;}
  function start(){if(step===TOTAL_STEPS-1){step=0;resetSelection();}running=true;clearInterval(timer);timer=setInterval(()=>{if(document.hidden)return;step=Math.min(TOTAL_STEPS-1,step+1);if(step===TOTAL_STEPS-1)stop();render();},480);render();}
  function inspectQuery(i){stop();manualQuery=i;if(step<4*STEPS_PER_PHASE)step=4*STEPS_PER_PHASE;render();}
  allPatches.forEach(button=>button.addEventListener('click',()=>inspectQuery(Number(button.dataset.patch))));
  allTokens.forEach(button=>button.addEventListener('click',()=>inspectQuery(Number(button.dataset.token))));
  allHeads.forEach(button=>button.addEventListener('click',()=>{stop();manualHead=Number(button.dataset.head);if(step<4*STEPS_PER_PHASE)step=4*STEPS_PER_PHASE;render();}));
  allLayers.forEach(button=>button.addEventListener('click',()=>{stop();manualLayer=Number(button.dataset.layer);step=6*STEPS_PER_PHASE+manualLayer;render();}));
  phaseButtons.forEach(button=>button.addEventListener('click',()=>{stop();resetSelection();step=Number(button.dataset.phase)*STEPS_PER_PHASE;render();}));
  $$('[data-vit-step]').forEach(button=>button.addEventListener('click',()=>{stop();step=clamp(step+Number(button.dataset.vitStep),0,TOTAL_STEPS-1);render();}));
  $('#play-demo').addEventListener('click',()=>{if(running){stop();render();}else start();});
  $('#resample-demo').addEventListener('click',()=>{stop();seed=Math.floor(Math.random()*100000);study=createVitStudy(seed);step=0;resetSelection();paintImage();if(reducedMotion.matches)render();else start();});
  reducedMotion.addEventListener('change',e=>{if(e.matches){stop();render();}});
  paintImage();if(running)start();else render();
  return {render};
}


