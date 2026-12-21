import { PATCH_SIDE, PATCH_COUNT, TOKEN_COUNT, EMBED_DIM, HEAD_COUNT, LAYER_COUNT, STEPS_PER_PHASE, TOTAL_STEPS } from '../data/vit.js';

const SIZE = 128;
const PATCH_SIZE = SIZE / PATCH_SIDE;
const HEAD_DIM = EMBED_DIM / HEAD_COUNT;
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
const mix = (a,b,t) => a+(b-a)*t;
const random = (seed,i) => { const n=Math.sin(seed*.127+i*91.497)*43758.5453; return n-Math.floor(n); };
const sequence = (n,fn) => Array.from({length:n},(_,i)=>fn(i));
const rgb = (a,b,t) => a.map((x,i)=>mix(x,b[i],clamp(t,0,1)));

// Generate an original, non-photographic landscape. The same pixels are used
// to derive the toy patch embeddings shown in the walkthrough.
function landscapePixel(x,y,seed) {
  const t=seed%13*.075;
  const sunX=.20+random(seed,1)*.56, sunY=.22+random(seed,2)*.07;
  let color=rgb([120,177,195],[237,218,171],y*.91);
  const sun=Math.hypot(x-sunX,y-sunY);
  if(sun<.118) color=rgb(color,[251,226,151],clamp((.12-sun)*100,0,1));
  else if(sun<.17) color=rgb(color,[252,223,162],(.17-sun)*3);
  const back=.47+.065*Math.sin(x*12+t)+.052*Math.cos(x*21+.8+t);
  const mid=.64+.11*Math.sin(x*7+1.2+t)+.045*Math.sin(x*17+2+t);
  const front=.82+.075*Math.sin(x*8+3.2+t)+.022*Math.cos(x*26+t);
  if(y>back) color=rgb([103,151,163],[151,179,170],y);
  if(y>mid) color=rgb([52,103,121],[109,147,135],(y-mid)*1.5);
  if(y>front) color=rgb([33,78,92],[67,102,105],x*.75);
  const strip=.865+.028*Math.sin(x*11+1.7+t);
  if(y>strip && y<strip+.014) color=rgb(color,[143,171,153],.46);
  const grain=(random(seed,Math.round(x*SIZE)+Math.round(y*SIZE)*SIZE+900)-.5)*6;
  return color.map(v=>clamp(Math.round(v+grain),0,255));
}

function generateImage(seed) {
  const pixels=new Uint8ClampedArray(SIZE*SIZE*4);
  for(let y=0;y<SIZE;y++) for(let x=0;x<SIZE;x++) {
    const color=landscapePixel(x/(SIZE-1),y/(SIZE-1),seed);
    const at=(y*SIZE+x)*4; pixels[at]=color[0];pixels[at+1]=color[1];pixels[at+2]=color[2];pixels[at+3]=255;
  }
  const patches=sequence(PATCH_COUNT,i=> {
    const px=i%PATCH_SIDE,py=Math.floor(i/PATCH_SIDE), samples=[],sum=[0,0,0],flattened=new Float32Array(PATCH_SIZE*PATCH_SIZE*3);
    for(let y=0;y<PATCH_SIZE;y++) for(let x=0;x<PATCH_SIZE;x++) {
      const at=((py*PATCH_SIZE+y)*SIZE+px*PATCH_SIZE+x)*4;
      for(let j=0;j<3;j++){sum[j]+=pixels[at+j]/255;flattened[(y*PATCH_SIZE+x)*3+j]=pixels[at+j]/127.5-1;}
      if(x%8===3 && y%8===3) samples.push([...pixels.slice(at,at+3)]);
    }
    const n=PATCH_SIZE*PATCH_SIZE, color=sum.map(v=>v/n);
    return {color:color.map(x=>Math.round(x*255)),samples,flattened};
  });
  return {pixels,patches,size:SIZE,patchSize:PATCH_SIZE};
}

function layerNorm(v) {
  const mean=v.reduce((a,b)=>a+b,0)/v.length;
  const scale=Math.sqrt(v.reduce((a,b)=>a+(b-mean)**2,0)/v.length+1e-5);
  return v.map(x=>(x-mean)/scale);
}
function projection(v, dim, seed, tag) {
  return sequence(dim,j=>v.reduce((sum,x,i)=>sum+x*(random(seed,tag+i*31+j*79)*2-1),0)/Math.sqrt(v.length));
}
const position = (token,d) => d%2===0?Math.sin(token/(2**Math.floor(d/2))*.84):Math.cos(token/(2**Math.floor(d/2))*.84);
function softmax(scores) {
  const max=Math.max(...scores), exps=scores.map(x=>Math.exp(x-max)),sum=exps.reduce((a,b)=>a+b,0);
  return exps.map(x=>x/sum);
}
const dot = (a,b) => a.reduce((sum,x,i)=>sum+x*b[i],0);

// Toy attention with deterministic, untrained projections and normalized rows.
// Four compact layers demonstrate the data flow, not a real ViT checkpoint.
function encoderLayer(tokens, seed, layer) {
  const normalized=tokens.map(layerNorm);
  const heads=sequence(HEAD_COUNT,h=>{
    const tag=1000+layer*1307+h*377;
    const q=normalized.map(v=>projection(v,HEAD_DIM,seed,tag));
    const k=normalized.map(v=>projection(v,HEAD_DIM,seed,tag+133).map((x,i)=>x*.35+projection(v,HEAD_DIM,seed,tag)[i]*.65));
    const v=normalized.map(v=>projection(v,HEAD_DIM,seed,tag+399));
    const weights=q.map(query=>softmax(k.map(key=>dot(query,key)/Math.sqrt(HEAD_DIM)*2.25)));
    const values=weights.map(row=>sequence(HEAD_DIM,d=>row.reduce((sum,w,j)=>sum+w*v[j][d],0)));
    return {weights,values};
  });
  const out=tokens.map((token,i)=> {
    const combined=heads.flatMap(head=>head.values[i]);
    const attn=projection(combined,EMBED_DIM,seed,3901+layer*211);
    const residual=token.map((value,d)=>value+attn[d]*.46);
    const hidden=projection(layerNorm(residual),EMBED_DIM*2,seed,7201+layer*461).map(x=>x/(1+Math.exp(-1.702*x)));
    const ff=projection(hidden,EMBED_DIM,seed,9623+layer*211);
    return residual.map((x,d)=>x+ff[d]*.39);
  });
  return {input:tokens,heads,out};
}

export function createVitStudy(seed) {
  const image=generateImage(seed);
  const flattenedDim=PATCH_SIZE*PATCH_SIZE*3;
  const kernel=sequence(EMBED_DIM,d=>Float32Array.from({length:flattenedDim},(_,p)=>(random(seed,81+p*31+d*79)*2-1)/Math.sqrt(flattenedDim)));
  const projected=[sequence(EMBED_DIM,i=>(random(seed,330+i)-.5)*.24),...image.patches.map(p=>kernel.map(weights=>p.flattened.reduce((sum,value,i)=>sum+value*weights[i],0)))];
  const embedding=projected.map((token,i)=>token.map((x,d)=>x+.29*position(i,d)));
  let tokens=embedding;
  const layers=sequence(LAYER_COUNT,layer=>{const result=encoderLayer(tokens,seed,layer);tokens=result.out;return result;});
  return {seed,image,projected,embedding,layers,final:tokens[0]};
}

export const phaseForStep = step => Math.min(7,Math.max(0,Math.floor(step/STEPS_PER_PHASE)));
export const defaultLayer = step => phaseForStep(step)<6?0:phaseForStep(step)===6?step%STEPS_PER_PHASE:LAYER_COUNT-1;
export const defaultHead = step => phaseForStep(step)===4?step%HEAD_COUNT:0;
export const defaultQuery = step => phaseForStep(step)===7?0:(step*3)%PATCH_COUNT+1;
export const displayVector = v => v.map(x=>clamp(.5+.47*Math.tanh(x),.035,.965));

export function vitFrame(study,step,head,layer) {
  step=clamp(step,0,TOTAL_STEPS-1);
  const phase=phaseForStep(step), within=(step%STEPS_PER_PHASE+1)/STEPS_PER_PHASE;
  const block=study.layers[layer];
  let tokens;
  if(phase===0) tokens=study.projected.map(row=>row.map(x=>x*(.08+.25*within)));
  else if(phase===1) tokens=study.projected.map(row=>row.map(x=>x*(.35+.65*within)));
  else if(phase===2) tokens=study.projected.map((row,i)=>row.map((x,d)=>mix(x,study.embedding[i][d],within)));
  else if(phase===3) tokens=block.input.map(row=>row.map((x,d)=>mix(x,layerNorm(row)[d],within*.22)));
  else if(phase===4 || phase===5) tokens=block.input.map((row,i)=>row.map((x,d)=>mix(x,block.out[i][d],(phase===4?.08:.46)+within*.46)));
  else tokens=block.input.map((row,i)=>row.map((x,d)=>mix(x,block.out[i][d],phase===6?within:1)));
  const visibility=clamp((step-10)/9,0,1);
  const attention=block.heads[head].weights;
  const displayed=attention.map(row=>row.map(weight=>mix(1/TOKEN_COUNT,weight,.24+.76*visibility)));
  const output=displayVector(study.final).map(x=>mix(.08,x,clamp((step-23)/8,.05,1)));
  return {phase,tokens:tokens.map(displayVector),attention,displayed,output,visibility};
}

