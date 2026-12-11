// Lightweight, non-interactive-to-the-DOM particle network for the academic page.
// Canvas keeps all decorative effects out of the document's reading order.
const random=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const rgba=(color,alpha)=>`rgba(${color[0]},${color[1]},${color[2]},${clamp(alpha,0,1)})`;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const palettes={
  daily:{nodes:[[24,139,177],[45,117,179],[104,100,194]],grid:[49,130,158],edge:.32,dot:.70,halo:.065,pulse:.72},
  winter:{nodes:[[69,220,238],[103,160,255],[167,125,252]],grid:[97,171,211],edge:.42,dot:.92,halo:.105,pulse:1}
};

export function initCyberBackground({canvas,root,reducedMotion}){
  const ctx=canvas?.getContext('2d');
  if(!ctx)return {redraw:()=>{}};
  let width=0,height=0,particles=[],lastDraw=0,raf=0,start=performance.now(),pointer={x:0,y:0,active:false},mouse={x:0,y:0,active:0};
  function edgeVisibility(x,y){
    const contentWidth=Math.min(1240,Math.max(0,width-65));
    const half=width/2;
    const distance=Math.abs(x-half);
    const edgeBand=Math.max(85,(width-contentWidth)/2+85);
    const outside=smooth(contentWidth/2-edgeBand*.65,contentWidth/2+edgeBand*.55,distance);
    const corner=Math.pow(Math.max(0,Math.abs(x/width-.5)*2),2.65),vert=Math.pow(Math.abs(y/height-.5)*2,3);
    // Main reading area stays quiet; the network is deliberately brighter at its edges.
    return clamp(.145+.68*outside+.13*corner+.055*vert,.12,1);
  }
  function resize(){
    const oldWidth=width,oldHeight=height;
    width=Math.max(1,window.innerWidth);height=Math.max(1,window.innerHeight);
    const dpr=Math.min(window.devicePixelRatio||1,1.65);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    const count=Math.round(clamp(width*height/13500,45,186));
    const margin=Math.max(64,(width-Math.min(width-64,1240))/2);
    particles=Array.from({length:count},(_,i)=>{
      const k=i*19+37,side=i%2===0?0:1;
      // A mix of broad field points and edge-biased clusters, with no random redraw jitter.
      const edgeBiased=i%5<3;
      const band=Math.min(width*.32,Math.max(90,margin+95));
      const edgeX=side===0?random(k+1)*band:width-random(k+1)*band;
      const x=edgeBiased?edgeX:random(k+1)*width;
      const y=random(k+2)*height;
      return {x,y,tone:i%3,r:.72+random(k+3)*1.08,hub:random(k+4)>.92,phase:random(k+5)*Math.PI*2,drift:15+random(k+6)*27,speed:.15+random(k+7)*.31,tilt:random(k+8)*Math.PI*2,seed:k};
    });
    if(oldWidth===0||oldHeight===0){mouse.x=width*.5;mouse.y=height*.5;}
    draw(performance.now());
  }
  function glow(x,y,r,color,alpha){
    if(alpha<.004||r<1)return;
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,rgba(color,alpha));gradient.addColorStop(1,rgba(color,0));
    ctx.fillStyle=gradient;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function dot(x,y,r,color,alpha){ctx.fillStyle=rgba(color,alpha);ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
  function line(ax,ay,bx,by,color,alpha,weight=.6){if(alpha<.008)return;ctx.strokeStyle=rgba(color,alpha);ctx.lineWidth=weight;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();}
  function drawGrid(palette,dark){
    const spacing=width<600?53:62;
    for(let y=spacing*.5;y<height;y+=spacing)for(let x=spacing*.5;x<width;x+=spacing){
      const v=edgeVisibility(x,y);if(v<.27)continue;
      ctx.fillStyle=rgba(palette.grid,(dark?.14:.10)*v);ctx.fillRect(x-.5,y-.5,1,1);
      // Occasional right-angle marks add a restrained circuit-board texture.
      const n=Math.round(x/spacing)*193+Math.round(y/spacing)*71;
      if(v>.45&&random(n)>.91){
        line(x-5,y,x,y,palette.grid,(dark?.15:.12)*v,.65);
        line(x,y,x,y+5,palette.grid,(dark?.15:.12)*v,.65);
      }
    }
  }
  function positions(t){
    return particles.map(p=>{
      let x=p.x+Math.sin(t*p.speed+p.phase)*p.drift*Math.cos(p.tilt),y=p.y+Math.cos(t*p.speed*.82+p.phase)*p.drift*Math.sin(p.tilt);
      const dx=x-mouse.x,dy=y-mouse.y,d=Math.hypot(dx,dy);
      if(mouse.active>.01&&d<165&&d>1){const push=(1-d/165)**2*13*mouse.active;x+=dx/d*push;y+=dy/d*push;}
      return {...p,x,y,visibility:edgeVisibility(x,y),blink:.76+.24*Math.sin(t*.62+p.phase)};
    });
  }
  function draw(now){
    if(!width||!height)return;
    const dark=root.dataset.theme==='winter',palette=dark?palettes.winter:palettes.daily;
    const t=reducedMotion.matches?5:(now-start)/1000;
    const smoothFactor=reducedMotion.matches?0:.11;
    mouse.active+=(Number(pointer.active)-mouse.active)*smoothFactor;
    mouse.x+=(pointer.x-mouse.x)*smoothFactor;mouse.y+=(pointer.y-mouse.y)*smoothFactor;
    ctx.clearRect(0,0,width,height);
    const washRadius=Math.min(360,width*.31);
    glow(width*.08,height*.34,washRadius,palette.nodes[0],palette.halo);
    glow(width*.92,height*.72,washRadius,palette.nodes[2],palette.halo*.74);
    drawGrid(palette,dark);
    const pts=positions(t),radius=width<600?107:Math.min(165,Math.max(118,width*.083));
    const radius2=radius*radius,degree=new Uint8Array(pts.length);
    const candidates=[];
    // Pairwise distance work is bounded by the responsive particle cap.
    for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
      const a=pts[i],b=pts[j],dx=a.x-b.x,dy=a.y-b.y,d2=dx*dx+dy*dy;
      if(d2<radius2)candidates.push({i,j,d:Math.sqrt(d2)});
    }
    candidates.sort((a,b)=>a.d-b.d);
    for(const edge of candidates){
      const a=pts[edge.i],b=pts[edge.j];if(degree[edge.i]>=4||degree[edge.j]>=4)continue;
      degree[edge.i]++;degree[edge.j]++;
      const v=Math.min(a.visibility,b.visibility),near=1-edge.d/radius;
      const color=palette.nodes[(a.tone+b.tone)%palette.nodes.length];
      const alpha=palette.edge*v*(.15+.85*near);
      line(a.x,a.y,b.x,b.y,color,alpha,dark?.8:.7);
      // Small, traveling packets along a subset of links, instead of flashing the whole mesh.
      if((edge.i*13+edge.j*7)%8===0&&v>.20){
        const q=(t*(.20+random(edge.i+edge.j)*.13)+random(edge.i*17+edge.j))%1;
        const x=a.x+(b.x-a.x)*q,y=a.y+(b.y-a.y)*q;
        const tail=Math.max(0,q-.16),tailX=a.x+(b.x-a.x)*tail,tailY=a.y+(b.y-a.y)*tail;
        line(tailX,tailY,x,y,color,palette.pulse*v*(.23+.30*near),dark?1.2:1.0);
        if(dark)dot(x,y,4.4,color,palette.pulse*v*near*.15);
        dot(x,y,1.55,color,palette.pulse*v*(.36+.64*near));
      }
    }
    pts.forEach(p=>{
      const color=palette.nodes[p.tone],alpha=palette.dot*p.visibility*(.72+.28*p.blink);
      if(p.hub&&p.visibility>.32){
        const r=5.5+1.45*Math.sin(t*.55+p.phase);
                ctx.strokeStyle=rgba(color,alpha*.50);ctx.lineWidth=.73;ctx.beginPath();
        for(let k=0;k<6;k++){const angle=k*Math.PI/3+t*.065+p.phase;const hx=p.x+Math.cos(angle)*r,hy=p.y+Math.sin(angle)*r;if(k===0)ctx.moveTo(hx,hy);else ctx.lineTo(hx,hy);}ctx.closePath();ctx.stroke();
        if(dark)dot(p.x,p.y,5.6,color,alpha*.075);
        // Four short crosshair ticks mark a few network hubs.
        line(p.x-r-3,p.y,p.x-r-1,p.y,color,alpha*.54,.8);line(p.x+r+1,p.y,p.x+r+3,p.y,color,alpha*.54,.8);
        line(p.x,p.y-r-3,p.x,p.y-r-1,color,alpha*.54,.8);line(p.x,p.y+r+1,p.x,p.y+r+3,color,alpha*.54,.8);
      }else if(dark&&p.visibility>.4){dot(p.x,p.y,p.r+2.1,color,alpha*.075);}
      dot(p.x,p.y,p.r+(p.hub?.7:0),color,alpha);
    });
    if(mouse.active>.08&&!reducedMotion.matches){
      const mx=mouse.x,my=mouse.y,near=pts.map(p=>({p,d:Math.hypot(p.x-mx,p.y-my)})).filter(e=>e.d<125).sort((a,b)=>a.d-b.d).slice(0,4);
      const v=edgeVisibility(mx,my),alpha=mouse.active*v*(dark?.26:.18);
      for(const {p,d} of near)line(mx,my,p.x,p.y,palette.nodes[p.tone],alpha*(1-d/125),.8);
      if(near.length){ctx.strokeStyle=rgba(palette.nodes[0],alpha*.8);ctx.lineWidth=.75;ctx.beginPath();ctx.arc(mx,my,5,0,Math.PI*2);ctx.stroke();dot(mx,my,1.7,palette.nodes[0],alpha*1.5);}
    }
  }
  function tick(now){
    raf=0;
    if(!document.hidden&&now-lastDraw>=33){draw(now);lastDraw=now;}
    if(!reducedMotion.matches)raf=requestAnimationFrame(tick);
  }
  function startFrame(){if(!raf&&!reducedMotion.matches)raf=requestAnimationFrame(tick);}
  window.addEventListener('resize',resize,{passive:true});
  window.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;pointer.x=e.clientX;pointer.y=e.clientY;pointer.active=true;},{passive:true});
  window.addEventListener('pointerout',e=>{if(!e.relatedTarget)pointer.active=false;},{passive:true});
  window.addEventListener('blur',()=>{pointer.active=false;});
  reducedMotion.addEventListener('change',e=>{if(e.matches){if(raf)cancelAnimationFrame(raf);raf=0;mouse.active=0;draw(performance.now());}else startFrame();});
  resize();startFrame();
  return {redraw:()=>draw(performance.now())};
}
