// A fixed-length visual text stream. Each path keeps its confirmed text;
// no LLM calls or external tokenization service are needed.
const EN_GLYPHS='abcdefghijklmnopqrstuvwxyz';
const ZH_GLYPHS='形光影线空纹未迹象序像域层点界流场维';
const DIGITS='0123456789';
const meaningful=text=>/[\p{L}\p{N}]/u.test(text);
const choose=(pool,seed)=>{
  const x=Math.sin(seed*91.731+17.139)*43758.5453;
  return pool[Math.floor((x-Math.floor(x))*pool.length)];
};
function wordsFor(text,lang){
  if(lang==='zh'&&typeof Intl.Segmenter==='function')return [...new Intl.Segmenter('zh',{granularity:'word'}).segment(text)].map(item=>item.segment);
  return text.match(lang==='zh'?/\s+|[A-Za-z0-9]+|[^\s]/gu:/\s+|\S+/gu)||[];
}

// Preserve word boundaries while allowing long words to be split into smaller
// reveal units. More than one piece may be assigned to a step, but all steps
// reveal at least one character and reconstruction is exact.
export function makeStreamPlan(text,lang,totalSteps){
  const units=wordsFor(text,lang).map(word=>/^\s+$/u.test(word)?{space:word}:{parts:[word]});
  const pieceCount=()=>units.reduce((sum,unit)=>sum+(unit.parts?.length||0),0);
  while(pieceCount()<totalSteps){
    let best=null;
    for(const unit of units){if(!unit.parts)continue;for(let i=0;i<unit.parts.length;i++){
      const length=Array.from(unit.parts[i]).length;
      if(length>1&&(!best||length>best.length))best={unit,i,length};
    }}
    if(!best)break;
    const chars=Array.from(best.unit.parts[best.i]);const split=Math.ceil(chars.length/2);
    best.unit.parts.splice(best.i,1,chars.slice(0,split).join(''),chars.slice(split).join(''));
  }
  const count=pieceCount();let ordinal=0;
  return units.map(unit=>unit.space!==undefined?unit:{parts:unit.parts.map(text=>{
    const order=ordinal++;const step=count>=totalSteps?Math.floor(order*totalSteps/count):Math.floor(order*(totalSteps-1)/Math.max(1,count-1));
    return {text,step,order};
  })});
}

export function ghostFor(text,lang,seed){
  return Array.from(text).map((char,i)=>{
    const key=seed+i*997;
    if(/\p{Script=Han}/u.test(char))return choose(ZH_GLYPHS,key);
    if(/[a-z]/.test(char))return choose(EN_GLYPHS,key);
    if(/[A-Z]/.test(char))return choose(EN_GLYPHS,key).toUpperCase();
    if(/[0-9]/.test(char))return choose(DIGITS,key);
    return char;
  }).join('');
}

export function createTextStream(container,text,lang,totalSteps){
  const accessible=document.createElement('span');accessible.className='stream-accessible';accessible.textContent=text;
  const visual=document.createElement('span');visual.className=`stream-visual stream-${lang}`;visual.setAttribute('aria-hidden','true');
  const pieces=[];
  for(const unit of makeStreamPlan(text,lang,totalSteps)){
    if(unit.space!==undefined){visual.append(document.createTextNode(unit.space));continue;}
    const word=document.createElement('span');word.className='stream-word';
    for(const part of unit.parts){
      const piece=document.createElement('span');piece.className='stream-piece stream-future';
      const real=document.createElement('span');real.className='stream-real';real.textContent=part.text;
      const ghost=document.createElement('span');ghost.className='stream-ghost';ghost.textContent=ghostFor(part.text,lang,part.order+11);
      piece.append(real,ghost);word.append(piece);pieces.push({...part,piece,ghost});
    }
    visual.append(word);
  }
  container.replaceChildren(accessible,visual);
  return {container,visual,pieces,lang,totalSteps,key:'',current:null};
}

export function updateTextStream(stream,step,seed){
  const key=`${step}:${seed}`;if(stream.key===key)return stream.current;
  stream.key=key;stream.current=null;
  stream.visual.classList.toggle('stream-open',step<stream.totalSteps-1);
  const current=stream.pieces.filter(part=>part.step===step);
  const active=current.filter(part=>meaningful(part.text)).at(-1)||stream.pieces.filter(part=>part.step<=step&&meaningful(part.text)).at(-1)||current.at(-1);
  for(const part of stream.pieces){
    const written=part.step<=step,isCurrent=part===active;
    part.piece.classList.toggle('stream-future',!written);
    part.piece.classList.toggle('stream-written',written);
    part.piece.classList.toggle('stream-current',isCurrent);
    if(!written)part.ghost.textContent=ghostFor(part.text,stream.lang,seed*19+step*137+part.order*503);
    if(isCurrent)stream.current=part.piece;
  }
  return stream.current;
}
