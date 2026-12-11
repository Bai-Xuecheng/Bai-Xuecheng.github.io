import { tracks, TOTAL_STEPS, STEPS_PER_PHASE } from '../data/home.js';
import { phaseForStep } from './feature-study.js';
import { pathAttentionFrame, tokenName } from './path-attention.js';
import { createTextStream, updateTextStream } from './text-stream.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const LAST=TOTAL_STEPS-1;
const rates=[480,520,460,550];
export function initPathStudio({root,reducedMotion}) {
  const $=sel=>document.querySelector(sel),$$=sel=>Array.from(document.querySelectorAll(sel));
  const cards=$$('[data-track]'),selectors=$$('[data-select]'),atlasCards=$$('[data-atlas]'),heads=$$('[data-head]'),diag=$$('[data-diagnostic]');
  const pathRows=cards.map((card,index)=>{
    const atlas=atlasCards[index];
    return {card,index,atlas,description:card.querySelector('.track-description'),stage:card.querySelector('[data-stage]'),step:card.querySelector('[data-step-label]'),pips:[...card.querySelectorAll('.stage-pips i')],tokens:[...card.querySelectorAll('.path-patch')],cls:card.querySelector('.path-cls'),queryText:card.querySelector('[data-token-readout]'),headText:card.querySelector('[data-feature-head]'),atlasRows:[...atlas.querySelectorAll('[data-atlas-query]')],matrixCells:[...atlas.querySelectorAll('[data-atlas-cell]')],atlasHead:atlas.querySelector('[data-atlas-head]'),signalQuery:atlas.querySelector('[data-signal-query]'),signalKey:atlas.querySelector('[data-signal-key]'),clsMeter:atlas.querySelector('[data-atlas-cls]'),clsValue:atlas.querySelector('[data-atlas-cls-value]'),frameKey:'',matrixKey:'',frame:null,peakCell:null};
  });
  const flowGrid=$('.paths-vit-grid'),flowSvg=$('.studio-flow'),flowGroups=$$('[data-route]'),trackGrid=$('.track-grid');
  const playLabel=$('#play-label'), playIcon=$('#play-icon'), inspection=$('#inspection-label'), status=$('#studio-status');
  const states=tracks.map(()=>({step:0,query:null,head:null,next:0}));
  let seed=17,selected=0,running=!reducedMotion.matches,timer=null,flowFrame=0;
  const lang=()=>root.lang==='zh'?'zh':'en',tr=(en,zh)=>lang()==='zh'?zh:en;
  const formatStep=step=>`${String(step+1).padStart(2,'0')} / ${TOTAL_STEPS}`;
  const atEnd=()=>states.every(s=>s.step===LAST);
  const queryFor=i=>states[i].query??(states[i].step>=28?0:1+(states[i].step*3+i*4)%16);
  const headFor=i=>states[i].head??Math.floor(states[i].step/4+i)%4;
  // Keep the data-flow cues inside their own research path. The atlas is an
  // independent plate rather than a shared converging model diagram.
  function geometry(){
    flowFrame=0;
    const bounds=flowGrid.getBoundingClientRect();if(!bounds.width||!bounds.height)return;
    flowSvg.setAttribute('viewBox',`0 0 ${bounds.width} ${bounds.height}`);
    const compact=matchMedia('(max-width:560px)').matches;
    flowGroups.forEach((group,i)=>{
      const current=pathRows[i].stream?.current;
      const query=cards[i].querySelector(`[data-path-token="${queryFor(i)}"]`);
      const textRoute=group.querySelector('.text-token-link');
      if(current&&query&&!compact){
        const fromText=current.getBoundingClientRect(),toToken=query.getBoundingClientRect();
        const sx=fromText.left+fromText.width/2-bounds.left,sy=fromText.bottom-bounds.top+1;
        const tx=toToken.left+toToken.width/2-bounds.left,ty=toToken.top-bounds.top-1;
        const dy=Math.max(6,ty-sy);
        textRoute.setAttribute('d',ty>sy?`M ${sx} ${sy} C ${sx} ${sy+dy*.47}, ${tx} ${ty-dy*.47}, ${tx} ${ty}`:'');
      }else textRoute.setAttribute('d','');
      const stageRect=pathRows[i].stage.getBoundingClientRect(),port=cards[i].querySelector('.feature-port').getBoundingClientRect();
      const sx=stageRect.right-bounds.left+4,sy=stageRect.top+stageRect.height/2-bounds.top,tx=port.left+port.width/2-bounds.left,ty=port.top+port.height/2-bounds.top;
      const gap=tx-sx;
      const route=gap>3&&!compact?`M ${sx} ${sy} C ${sx+gap*.52} ${sy}, ${tx-gap*.52} ${ty}, ${tx} ${ty}`:'';
      group.querySelector('.feature-link').setAttribute('d',route);group.querySelector('.feature-pulse').setAttribute('d',route);
    });
  }
  function scheduleFlow(){if(!flowFrame)flowFrame=requestAnimationFrame(geometry);}
  if('ResizeObserver' in window){const observer=new ResizeObserver(scheduleFlow);[flowGrid,trackGrid,...atlasCards].forEach(el=>observer.observe(el));}
  window.addEventListener('resize',scheduleFlow,{passive:true});document.fonts?.ready.then(scheduleFlow);
  function renderDescription(row,step){
    const language=lang();
    if(!row.stream||row.stream.lang!==language){
      const track=tracks[row.index],text=language==='zh'?track.copyZh:track.copy;
      row.stream=createTextStream(row.description,text,language,TOTAL_STEPS);
    }
    // Readers who prefer reduced motion can always see the full description.
    updateTextStream(row.stream,reducedMotion.matches?LAST:step,seed+row.index*313);
  }
  function frameFor(i){
    const row=pathRows[i],state=states[i],query=queryFor(i),head=headFor(i);
    const key=`${seed}:${state.step}:${query}:${head}`;
    if(row.frameKey!==key){row.frameKey=key;row.frame=pathAttentionFrame(i,state.step,seed,query,head);}
    return row.frame;
  }
  function render(){
    pathRows.forEach(row=>{
      const i=row.index,state=states[i],track=tracks[i],phase=phaseForStep(state.step),query=queryFor(i),head=headFor(i),frame=frameFor(i);
      row.card.classList.toggle('selected',selected===i);
      row.step.textContent=formatStep(state.step);
      row.stage.textContent=(lang()==='zh'?track.stageZh:track.stage)[phase];renderDescription(row,state.step);
      row.pips.forEach((pip,j)=>{const progress=clamp((state.step+1-j*STEPS_PER_PHASE)/STEPS_PER_PHASE,0,1);pip.classList.toggle('current',progress>0);pip.style.setProperty('--progress',`${progress*100}%`);});
      const max=Math.max(...frame.attention);
      row.tokens.forEach((button,j)=>{
        const token=j+1,weight=frame.attention[token];
        button.setAttribute('aria-pressed',String(token===query));
        button.classList.toggle('peak-key',token===frame.peak);
        button.style.setProperty('--attn',String(weight/max));
        button.title=`${tokenName(token)} · ${tr('Attention','注意力')} ${(weight*100).toFixed(1)}%`;
        button.querySelectorAll('i').forEach((cell,d)=>cell.style.setProperty('--v',(.10+.9*Math.sqrt(frame.tiles[j][d])).toFixed(3)));
      });
      row.cls.setAttribute('aria-pressed',String(query===0));row.cls.classList.toggle('peak-key',frame.peak===0);row.cls.title=`CLS · ${tr('Attention','注意力')} ${(frame.attention[0]*100).toFixed(1)}%`;
      row.cls.querySelectorAll('i').forEach((bar,d)=>bar.style.setProperty('--h',`${Math.max(8,frame.cls[d]*100)}%`));
      row.queryText.textContent=`Q: ${tokenName(query)}`;
      row.headText.textContent=`H${head+1} · Q/K`;
      row.atlas.classList.toggle('selected',selected===i);
      row.atlasHead.textContent=`H${head+1}`;
      const matrixKey=`${seed}:${state.step}:${head}`;
      if(row.matrixKey!==matrixKey){
        row.matrixKey=matrixKey;
        const weights=frame.matrix.flat(),matrixMax=Math.max(...weights);
        row.matrixCells.forEach((cell,j)=>{
          const amount=.035+.965*Math.pow(weights[j]/matrixMax,.72);
          cell.style.setProperty('--heat',`${Math.round(amount*1000)/10}%`);
          cell.dataset.weight=weights[j].toFixed(7);
          cell.title=`${tokenName(Math.floor(j/17))} → ${tokenName(j%17)} · ${(weights[j]*100).toFixed(1)}%`;
        });
      }
      row.atlasRows.forEach((button,j)=>{
        const active=j===query;button.setAttribute('aria-pressed',String(active));button.tabIndex=active?0:-1;
        button.setAttribute('aria-label',`${tr('Path','路径')} ${track.id} · ${tr('query','查询')} ${tokenName(j)}`);
      });
      const peakCell=row.matrixCells[query*17+frame.peak];
      if(row.peakCell!==peakCell){row.peakCell?.classList.remove('atlas-peak');row.peakCell=peakCell;peakCell.classList.add('atlas-peak');}
      row.signalQuery.textContent=`Q: ${tokenName(query)}`;
      row.signalKey.textContent=`${tokenName(frame.peak)} · ${(frame.attention[frame.peak]*100).toFixed(1)}%`;
      row.clsMeter.style.setProperty('--cls-width',`${frame.attention[0]*100}%`);
      row.clsValue.textContent=`${(frame.attention[0]*100).toFixed(1)}%`;
      diag[i].textContent=`${state.step+1}/${TOTAL_STEPS}`;
    });
    selectors.forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.select)===selected)));
    flowGroups.forEach((group,i)=>group.classList.toggle('selected',i===selected));
    flowGrid.classList.toggle('is-running',running);
    heads.forEach((head,index)=>head.setAttribute('aria-pressed',String(headFor(selected)===index)));
    for(const control of [$('.path-attention-control'),$('.atlas-legend')]){tracks.forEach(track=>control.classList.remove(track.color));control.classList.add(tracks[selected].color);}
    inspection.textContent=`${tr('Path','路径')} ${tracks[selected].id} · ${formatStep(states[selected].step)}`;
    status.setAttribute('aria-live',running?'off':'polite');status.textContent=`${tr('Step','步骤')} ${formatStep(states[selected].step)}`;
    playLabel.textContent=running?tr('Pause','暂停'):atEnd()?tr('Replay','重播'):tr('Resume','继续');playIcon.textContent=running?'Ⅱ':atEnd()?'↺':'▷';
    $('[data-step="-1"]').disabled=states[selected].step===0;$('[data-step="1"]').disabled=states[selected].step===LAST;
    scheduleFlow();
  }
  function stop(){running=false;if(timer!==null)clearInterval(timer);timer=null;}
  function reset(){states.forEach(s=>{s.step=0;s.query=null;s.head=null;});}
  function start(){
    if(atEnd())reset();running=true;clearInterval(timer);
    const now=performance.now();states.forEach((s,i)=>s.next=now+rates[i]);
    timer=setInterval(()=>{
      const now=performance.now();if(document.hidden){states.forEach((s,i)=>s.next=now+rates[i]);return;}
      let changed=false;states.forEach((s,i)=>{if(s.step<LAST&&now>=s.next){s.step++;s.next=now+rates[i];changed=true;}});
      if(atEnd())stop();if(changed||!running)render();
    },70);render();
  }
  $('#play-demo').addEventListener('click',()=>{if(running){stop();render();}else start();});
  $('#resample-demo').addEventListener('click',()=>{stop();seed=Math.floor(Math.random()*100000);reset();if(reducedMotion.matches)render();else start();});
  selectors.forEach(el=>el.addEventListener('click',()=>{selected=Number(el.dataset.select);render();}));
  pathRows.forEach(row=>{[...row.tokens,row.cls].forEach(button=>button.addEventListener('click',()=>{stop();selected=row.index;states[selected].query=Number(button.dataset.pathToken);render();}));});
  pathRows.forEach(row=>row.atlasRows.forEach(button=>{
    const selectQuery=j=>{stop();selected=row.index;states[selected].query=j;render();};
    button.addEventListener('click',()=>selectQuery(Number(button.dataset.atlasQuery)));
    button.addEventListener('keydown',event=>{
      if(event.key!=='ArrowUp'&&event.key!=='ArrowDown')return;
      event.preventDefault();const next=clamp(Number(button.dataset.atlasQuery)+(event.key==='ArrowDown'?1:-1),0,16);selectQuery(next);row.atlasRows[next].focus();
    });
  }));
  heads.forEach(button=>button.addEventListener('click',()=>{stop();states[selected].head=Number(button.dataset.head);render();}));
  $$('[data-step]').forEach(button=>button.addEventListener('click',()=>{stop();states[selected].step=clamp(states[selected].step+Number(button.dataset.step),0,LAST);render();}));
  reducedMotion.addEventListener('change',e=>{if(e.matches){stop();render();}});
  if(running)start();else render();
  return {render};
}
