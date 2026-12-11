import { featureFrame } from './feature-study.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const average=values=>values.reduce((sum,x)=>sum+x,0)/Math.max(1,values.length);
const rng=(seed,n)=>{const x=Math.sin(seed*.127+n*91.497)*43758.5453;return x-Math.floor(x);};
const make=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const blend=(a,b,t)=>a+(b-a)*t;
export const tokenName=index=>index===0?'CLS':`P${String(index).padStart(2,'0')}`;

// Reinterpret each path's own synthetic feature field as sixteen patch tokens.
// All weights below are illustrative Q/K calculations, not outputs of DRWKV,
// MGDFIS, CollabOD, or any trained Vision Transformer.
function patchTokens(cells) {
  const w=15,h=8;
  return make(16, i=>{
    const px=i%4,py=Math.floor(i/4);
    const x0=Math.floor(px*w/4),x1=Math.floor((px+1)*w/4);
    const y0=Math.floor(py*h/4),y1=Math.floor((py+1)*h/4);
    const splitX=Math.floor((x0+x1)/2),splitY=Math.floor((y0+y1)/2);
    const region=(xa,xb,ya,yb)=>{const values=[];for(let y=ya;y<yb;y++)for(let x=xa;x<xb;x++)values.push(cells[y*w+x]);return average(values);};
    const tiles=[region(x0,splitX,y0,splitY),region(splitX,x1,y0,splitY),region(x0,splitX,splitY,y1),region(splitX,x1,splitY,y1)];
    const mean=average(tiles),dx=average([tiles[1],tiles[3]])-average([tiles[0],tiles[2]]),dy=average(tiles.slice(2))-average(tiles.slice(0,2));
    const contrast=Math.max(...tiles)-Math.min(...tiles);
    const posX=(px-1.5)/1.5,posY=(py-1.5)/1.5;
    const embedding=[(mean-.38)*2.1,dx*2.4,dy*2.4,contrast*2.4-.35,posX*.8,posY*.8,Math.sin((px+1)*.79+(py+1)*.41),Math.cos((px+1)*.43-(py+1)*.79)];
    return {tiles,embedding,mean,contrast,posX,posY};
  });
}
const headGains=[ [1.7,1.15,1.15,.8,.55,.55,.8,.8], [.8,1.85,1.85,1.8,.5,.5,.7,.7], [1.05,.55,.55,.7,1.55,1.55,1.0,1.0], [1.25,.85,.85,1.25,.85,.85,1.25,1.25] ];
const pathGains=[ [1.5,1.2,1.2,1.25,.8,.8,1,1], [1,1,1,1,1.3,1.3,1.0,1.0], [.9,1.3,1.3,1.25,1.15,1.15,1,1], [1.2,.8,.8,1.25,.8,.8,1.35,1.35] ];
function project(token,head,path,seed,key=false) {
  return make(4,d=>token.embedding.reduce((sum,v,k)=>{
    const weight=rng(seed+path*193+head*311,31+k*53+d*109)*2-1;
    const delta=key?(rng(seed+path*71,821+head*101+k*19+d*57)*2-1)*.12:0;
    return sum+v*headGains[head][k]*pathGains[path][k]*(weight+delta);
  },0)/Math.sqrt(8));
}
function softmax(values){const max=Math.max(...values),exp=values.map(v=>Math.exp(v-max)),sum=exp.reduce((a,b)=>a+b,0);return exp.map(v=>v/sum);}
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
export function pathAttentionFrame(path,step,seed,query,head) {
  const feature=featureFrame(path,step,seed+path*193);
  const patches=patchTokens(feature.cells);
  const clsEmbedding=make(8,i=>average(patches.map(p=>p.embedding[i]))+(i>=4?.20:0));
  const tokens=[{embedding:clsEmbedding,tiles:make(4,i=>average(patches.map(p=>p.tiles[i]))),mean:average(patches.map(p=>p.mean)),contrast:average(patches.map(p=>p.contrast)),posX:0,posY:0},...patches];
  const queries=tokens.map(t=>project(t,head,path,seed));
  const keys=tokens.map(t=>project(t,head,path,seed,true));
  const matrix=queries.map((q,queryIndex)=>softmax(keys.map((key,i)=>{
    const token=tokens[i],queryToken=tokens[queryIndex];
    const content=dot(q,key)/Math.sqrt(4)*3.1;
    const bias=path===0?.58*token.mean+.45*token.contrast:path===1?-.14*Math.hypot(token.posX,token.posY):path===2?.24*token.contrast+.21*(1-Math.abs(queryToken.posX-token.posX)):.75*token.mean;
    const distance=Math.hypot(queryToken.posX-token.posX,queryToken.posY-token.posY);
    const headBias=head===0?-.45*distance+.42*token.mean:head===1?1.1*token.contrast-.30*distance:head===2?-.76*distance:.50*token.mean+.28*token.contrast;
    return content+bias+headBias+(i===0?.12:0);
  })));
  const attention=matrix[query],peak=attention.indexOf(Math.max(...attention));
  // The CLS output preview is an illustrative attention-weighted value summary.
  const cls=make(4,d=>clamp(blend(tokens[0].tiles[d],attention.reduce((sum,w,i)=>sum+w*tokens[i].tiles[d],0),.72),.03,1));
  return {tiles:patches.map(p=>p.tiles),attention,matrix,peak,cls,phase:feature.phase};
}
