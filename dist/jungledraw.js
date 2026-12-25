"use strict";
function drawTent(c,x,y,v){
  oval(c,'#485c33',x,y,13,3);
  poly(c,'#422f29',[x-12,y+1,x-5,y-13,x+5,y-13,x+12,y+1]);
  poly(c,v?'#c06d42':'#cfa564',[x-10,y,x-5,y-12,x+4,y-12,x+10,y]);
  poly(c,'#ffde91',[x-10,y,x-5,y-12,x+1,y]);
  poly(c,'#513c2e',[x-8,y,x-5,y-8,x-2,y]);
  line(c,'#674127',x-11,y+1,x+12,y+1);
  box(c,'#84552c',x+9,y-18,1,16);box(c,v?'#f25939':'#fcdd82',x+10,y-18,6,4);
  for(let j=-1;j<2;j++)box(c,'#714729',x+10+j*3,y+4,3,2);
  poly(c,'#f77c32',[x+8,y+5,x+10,y-1,x+13,y+5]);box(c,'#ffe072',x+10,y+3,2,2);
}
function landmark(c,p){
  const x=Math.round(p.x),y=Math.round(p.y);
  if(p.kind==='tower'){
    oval(c,'#435f38',x,y,15,5);
    box(c,'#3b3940',x-11,y-26,22,27);
    for(let j=0;j<5;j++)for(let k=0;k<3;k++){
      const u=x-10+k*7,v=y-5-j*5;
      box(c,k===2?'#876044':'#b99060',u,v,6,4);box(c,'#e6c982',u,v,6);
    }
    for(const a of [-12,-3,6])box(c,'#e4be84',x+a,y-30,6,6);
    box(c,'#453a36',x-3,y-17,6,11);
    line(c,'#554030',x+6,y-30,x+6,y-42,2);
    poly(c,'#f57f42',[x+8,y-42,x+20,y-39,x+8,y-35]);
    rock(c,x-10,y-2,5,7);
  }else if(p.kind==='marker'){
    oval(c,'#617c39',x,y,11,3);
    rock(c,x,y-2,8,7);rock(c,x-1,y-9,6,6);rock(c,x,y-15,4,4);
    box(c,'#ffe175',x-3,y-13,5,2);
  }else if(p.kind==='firepit'){
    oval(c,'#745432',x,y,14,6);oval(c,'#3b3737',x,y,9,4);
    for(const d of [-1,1]){
      line(c,'#b67e4a',x-6*d,y-3,x+6*d,y+3,2);
      rock(c,x+10*d,y-2,4,3);
    }
    line(c,'#724730',x-11,y-4,x-9,y-20,2);
    poly(c,'#dd9f5a',[x-9,y-19,x+9,y-7,x+2,y-5,x-8,y-8]);
  }else if(p.kind==='grove'){
    oval(c,'#34724b',x,y,18,8);oval(c,'#6de5cc',x,y,12,5);
    for(const d of [-1,1]){
      palm(c,x+12*d,y-6,2);
      for(let j=0;j<4;j++)box(c,'#ffb0ca',x+d*(5+3*j),y+3-j*j,3,2);
    }
  }else if(p.kind==='supplies'){
    box(c,'#674533',x-9,y-12,18,13);box(c,'#eab16d',x-8,y-11,16,10);
    box(c,'#fff6ca',x-1,y-10,3,8);box(c,'#fff6ca',x-4,y-8,9,3);
  }else if(p.kind==='chest'||p.kind==='shrine')ruins(c,x,y-1);
  else if(['camp','outpost','merchant','patrol'].includes(p.kind))drawTent(c,x,y-2,p.kind==='outpost'||p.kind==='patrol');
  else if(['spring','healer'].includes(p.kind)){
    oval(c,'#479245',x,y-3,16,10);oval(c,'#b4e56a',x,y-4,14,9);
    oval(c,'#4fcfc0',x,y-4,13,8);oval(c,'#178b96',x,y-5,10,6);
    rock(c,x-4,y-9,6,7);rock(c,x+3,y-9,5,4);
    box(c,'#82e8d2',x-2,y-13,4,8);box(c,'#f5fff0',x-3,y-6,7,2);
    box(c,'#b1f8d2',x+5,y-3,4);box(c,'#b1f8d2',x-8,y-5,4);
  }else if(p.kind==='wreck'){
    poly(c,'#5e3625',[x-15,y-11,x-2,y-7,x+12,y-10,x+6,y-2,x-9,y-2]);
    for(let j=0;j<3;j++)line(c,'#bd7640',x-10-j,y-4-2*j,x+6+j,y-4-j,1);
    line(c,'#522d26',x-2,y-6,x+6,y-23,2);
    poly(c,'#f2dfb6',[x+5,y-20,x-8,y-21,x-5,y-17,x,y-17]);
  }else{
    for(let j=0;j<2;j++){
      const a=x-9+j*10,b=y-j*3;
      box(c,'#593528',a,b-8,10,9);box(c,'#c2803e',a+1,b-7,8,7);
      line(c,'#f6c766',a+1,b-7,a+8,b-1);line(c,'#f6c766',a+1,b-1,a+8,b-7);
    }
  }
}
// Paint into the cached shore image shared by the main view and both maps.
// Draw water last so a palm crown cannot hide the edge of a crossing.
function drawRiver(c,i,bounds){
  const {point,row,limit,bridge,ford,vertical}=i.river,r=random(i.seed+971);
  const {left,top,right,bottom}=bounds;
  const from=Math.max(-limit,vertical?top:left),to=Math.min(limit,vertical?bottom:right);
  for(let t=from;t<=to;t++){
    const {lo,hi}=row(t),r=random(i.seed+971+t);
    if(hi+4<(vertical?left:top)||lo-4>(vertical?right:bottom))continue;
    for(let u=lo-2;u<=hi+2;u++){
      const {x,y}=point(u,t),d=i.z(x,y),k=i.terrain(x,y);
      if(d<0||k===BRIDGE)continue;
      const edge=Math.min(u-lo,hi-u),n=r();
      if(edge<0){
        if(k!==TRAIL&&d>2)box(c,edge===-1?'#795033':n<.3?'#dca95e':'#f6d47c',x,y);
      }else if(k===FORD){
        box(c,edge<2?'#b4e6b5':n<.12?'#aaf4d3':'#63d7cb',x,y);
      }else{
        const col=edge===0?'#99f3dc':edge===1?'#33c7cb':edge<4?'#159fcb':'#137bb7';
        box(c,n<.035?'#67ddeb':col,x,y);
        if(n>.965&&edge>2)box(c,'#81eaf3',x-2,y,3);
      }
    }
  }
  for(let t=ford.t-7;t<=ford.t+7;t+=6){
    const {lo,hi}=row(t);
    for(let u=lo+3;u<=hi-2;u+=6){
      const {x,y}=point(u,t+int(r,-1,1));
      box(c,'#edfff1',x-3,y+1,7);box(c,'#2ea4ad',x-2,y,5,2);
      box(c,'#81765c',x-1,y-1,3,2);box(c,'#ffe7a9',x-1,y-1,2);
    }
  }
  const {lo,hi,t,half}=bridge;
  c.save();
  if(!vertical)c.transform(0,1,1,0,0,0);
  box(c,'#442e29',lo,t-half,hi-lo+1,2*half+1);
  for(let x=lo+1;x<hi;x+=4){
    const w=Math.min(3,hi-x);
    box(c,pick(r,['#c37741','#d38745','#b46a38']),x,t-half+1,w,2*half-1);
    box(c,'#ffcb78',x,t-half+1,1,2*half-1);
    for(const dy of [-3,3])box(c,'#6d4030',x+1,t+dy);
  }
  for(const y of [t-half,t+half]){
    box(c,'#613426',lo,y-1,hi-lo+1,2);
    box(c,'#eda554',lo,y-1,hi-lo+1);
    for(const x of [lo,Math.round((hi+lo)/2),hi]){
      box(c,'#402923',x-1,y-2,3,4);box(c,'#995030',x,y-1,2,2);
      box(c,'#ffcc7b',x-1,y-2,3);
    }
  }
  c.restore();
}
function forestPatch(i,c,bounds){
  const {seed,z,terrain}=i,{left,top,right,bottom}=bounds;
  c.save();c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
  c.clearRect(left,top,right-left,bottom-top);
  const scatter=random(seed+left*7919+top*65537);
  const leafColors=[
    ['#0c4e41','#126447','#1b8047','#399e44','#78bb47'],
    ['#0c5042','#136949','#278e4a','#52b144','#9ad844'],
    ['#104638','#166c45','#23834c','#439742','#86c63d'],
    ['#174e35','#237735','#509937','#79b832','#bae34f']
  ];
  for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
    let d=z(x,y);
    if(d< -24)continue;
    let v=noise(x/14,y/11,seed+1),n=scatter(),k=terrain(x,y);
    const a=d+v*1.8;
    let col=a<-21?null:a<-16?'#149dbdaa':a<-12?'#17b5c8':a<-9?'#1cc7c8':a<-6?'#39d8c6':a<-3?'#7de4ce':
      d<.65?'#e7fff0':d<2?'#e6aa50':a<7?'#ffeb9c':a<10?'#f6cd71':
      k===JUNGLE?(v>0?'#237746':'#196440'):a<12?'#b8c845':v>.05?'#9ec545':'#80b33a';
    if(!col)continue;
    if(k===TRAIL&&d>=.4){
      const edge=terrain(x-1,y)!==TRAIL||terrain(x+1,y)!==TRAIL||terrain(x,y-1)!==TRAIL||terrain(x,y+1)!==TRAIL;
      col=n<.04?'#f6c578':n<.09?'#b88746':edge?'#bd904c':'#dca95e';
    }else if(n<.09){
      if(k===JUNGLE)col=n<.04?'#459743':'#10583f';
      else if(a>13)col=n<.04?'#93cf42':'#5f9a35';
      else if(a>2)col='#deb354';
      else if(a< -3&&n<.025)col='#a0eddb';
    }
    box(c,col,x,y);
  }
  let objects=[];
  const place=(y,draw)=>objects.push({y,draw});
  // Pad across tile edges for overhanging crowns. Seed each plant by
  // position so the order of exploration never changes a seam.
  for(let y=top-20;y<bottom+20;y+=5)for(let x=left-20;x<right+20;x+=5){
    const r=random(seed+321+x*7919+y*65537);
    const u=x+int(r,0,4),v=y+int(r,0,4),d=z(u,v);
    if(d< -10)continue;
    const k=terrain(u,v);
    if(d<-3&&r()<.032){
      place(v,()=>{oval(c,'#c9efcb',u,v+1,5,2);rock(c,u,v-1,int(r,2,4),int(r,2,5))});
      continue;
    }
    if(d<4||k===TRAIL||k>=DEEP)continue;
    if(k===GROUND){
      if(r()<.24&&d>10)box(c,'#bed552',u,v,2,1);
      continue;
    }
    // Keep broad canopies inside the thicket so trail bends stay visible.
    const n=noise(u/32,v/31,seed+67);
    if(terrain(u,v-4)===JUNGLE&&r()<.8+n*.2){
      const interior=terrain(u-3,v)===JUNGLE&&terrain(u+3,v)===JUNGLE&&terrain(u,v+3)===JUNGLE;
      const radius=interior?int(r,4,6):3;
      place(v,()=>bush(c,u,v,radius,r,leafColors[n<-.14?0:n<.23?1:2]));
      if(interior&&r()<.17&&d>20&&v>0)place(v+2,()=>bush(c,u+3,v,4,r,leafColors[3]));
    }
    if(r()<.1&&terrain(u-6,v-12)===JUNGLE&&terrain(u+6,v-12)===JUNGLE){
      place(v+3,()=>palm(c,u,v,int(r,0,3)));
    }else if(r()<.032&&terrain(u,v-6)===JUNGLE)place(v,()=>rock(c,u,v,5,int(r,4,8)));
    if(d>14&&r()<.085)place(v+4,()=>{
      const f=pick(r,['#ff7352','#ffe668','#f399cb','#f3f6b6']);
      for(let q=0;q<4;q++){
        let a=u+int(r,-3,3),b=v+int(r,-3,3);
        box(c,'#0e633f',a,b+1,2,2);box(c,f,a,b,2,1);box(c,'#f9d24d',a,b-1);
      }
    });
  }

  objects.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
  if(i.river)drawRiver(c,i,bounds);
  if(i.gate)drawTownGate(c,i.gate.x,i.gate.y);
  c.restore();
}
const FOREST_TILE=80,FOG_SCALE=4;
function rainforest(i){
  const {w,h,seed,z}=i,cvs=paper(2*w+1,2*h+1);
  const c=cvs.getContext('2d');
  i.tiles=new Set();i.pending=[];i.queued=0;
  // Hide channels and unfinished tiles behind a coarse, opaque survey.
  i.shade=paper(Math.ceil(cvs.width/FOG_SCALE),Math.ceil(cvs.height/FOG_SCALE));
  const a=i.shade.getContext('2d');
  // One upload instead of tens of thousands of canvas fill calls.
  const fog=a.createImageData(i.shade.width,i.shade.height);
  let pixel=0;
  for(let y=-h;y<=h;y+=FOG_SCALE)for(let x=-w;x<=w;x+=FOG_SCALE,pixel+=4){
    const d=z(x,y);
    if(d< -24)continue;
    const color=d< -10?0x10536a:d<0?0x266060:d<5?0x58664b:noise(x/18,y/17,seed)>0?0x174b3b:0x123f39;
    fog.data[pixel]=color>>16;
    fog.data[pixel+1]=(color>>8)&255;
    fog.data[pixel+2]=color&255;
    fog.data[pixel+3]=255;
  }
  a.putImageData(fog,0,0);
  // Keep the coast visible where an old exploration brush has been
  // restored before its detailed tile is ready.
  c.drawImage(i.shade,0,0,i.shade.width*FOG_SCALE,i.shade.height*FOG_SCALE);
  c.translate(w,h);
  if(i.river)i.exploredPath=new Path2D();
  a.globalCompositeOperation='destination-out';i.painted=0;i.paintedSites=new Set();
  i.brush=paper(161);const b=i.brush.getContext('2d');
  const g=b.createRadialGradient(80,80,40,80,80,80);
  g.addColorStop(0,'#000');g.addColorStop(.56,'#000a');g.addColorStop(1,'#0000');
  box(b,g,0,0,161,161);
  return cvs;
}
function revealForest(i,e){
  const size=FOREST_TILE;
  while(i.queued<e.explored.length){
    const [x,y]=e.explored[i.queued++].split(',').map(n=>Number(n)*10);
    for(let top=Math.floor((y-80)/size)*size;top<=y+80;top+=size){
      for(let left=Math.floor((x-80)/size)*size;left<=x+80;left+=size){
        const key=left+','+top;
        if(i.tiles.has(key))continue;
        i.tiles.add(key);i.pending.push({left,top,right:left+size,bottom:top+size});
      }
    }
  }
  if(!i.pending.length)return;
  if(!i.painted){
    const focus=lead();
    const distance=p=>Math.hypot(p.left+size/2-focus.x,p.top+size/2-focus.y);
    i.pending.sort((a,b)=>distance(b)-distance(a));
  }
  // Spread rebuilding a long voyage's explored area across frames.
  const c=i.img.getContext('2d'),until=performance.now()+8;
  do{forestPatch(i,c,i.pending.pop())}while(i.pending.length&&performance.now()<until);
  i.paintedSites.clear();i.insetDirty=true;
}
// Dark-edged masonry and outcrops occupy exactly their cached footprints.
// Stamp them last so foliage and the steps of a ruin cannot hide an edge.
function drawStone(c,o){
  const wall=[
    'kkkkkkkkkkkkkkkkkk',
    'khhhhkkhhhhkhhhhhk',
    'kaaaaskaaaaksaaask',
    'ksskaaaaaksaaakssk',
    'kkkkkkkkkkkkkkkkkk'
  ],rock=[
    'kkkkkkkkkkkkkkkkkk',
    'kkbhhhkkmmkkkbbmkk',
    'kbhbbmmkbbmkkbbmpk',
    'kbbbmmpkbbmmkbmppk',
    'kmbmmpkmmmpkkmppsk',
    'kmmpkkpmmpkbbmpssk',
    'kpppskkppkmmppsskk',
    'kkkkkkkkkkkkkkkkkk'
  ];
  sprite(c,o.kind==='rock'?rock:wall,o.x,o.y,{
    k:'#263040',s:'#60493a',a:'#c18c54',h:'#ffe6a1',b:'#d1bea1',m:'#948a82',p:'#575668'
  });
}
function drawForest(){
  const i=active,e=currentLand();
  i.img??=rainforest(i);
  revealForest(i,e);
  let newSite=false;
  for(const l of e.loot)if(l.seen&&!i.paintedSites.has(l)){
    landmark(i.img.getContext('2d'),l);i.paintedSites.add(l);newSite=true;
  }
  for(const o of i.obstacles)if(o.source.seen&&(newSite||!i.paintedSites.has(o))){
    drawStone(i.img.getContext('2d'),o);i.paintedSites.add(o);
  }
  if(newSite||i.painted<e.explored.length||i.pending.length)i.insetDirty=true;
  const a=i.shade.getContext('2d');
  while(i.painted<e.explored.length){
    const [x,y]=e.explored[i.painted++].split(',').map(Number);
    a.drawImage(i.brush,(i.w+x*10-80)/FOG_SCALE,(i.h+y*10-80)/FOG_SCALE,161/FOG_SCALE,161/FOG_SCALE);
    if(i.river){
      i.exploredPath.moveTo(x*10+LANDMARK_SIGHT,y*10);
      i.exploredPath.arc(x*10,y*10,LANDMARK_SIGHT,0,TAU);
    }
  }
  // Crop before scaling. At tactical zoom the entire shore can be many
  // thousands of screen pixels wide. Use one rectangle for both layers.
  const x=i.x-i.w,y=i.y-i.h;
  const left=Math.max(0,Math.floor(cam.x-width/(2*scale)-x));
  const top=Math.max(0,Math.floor(cam.y-baseY/scale-y));
  const w=Math.min(i.img.width-left,Math.ceil(width/scale)+2);
  const h=Math.min(i.img.height-top,Math.ceil(height/scale)+2);
  if(w<=0||h<=0)return;
  const u=X(x+left),v=Y(y+top),dw=X(x+left+w)-u,dh=Y(y+top+h)-v;
  ctx.drawImage(i.img,left,top,w,h,u,v,dw,dh);
  ctx.drawImage(i.shade,left/FOG_SCALE,top/FOG_SCALE,w/FOG_SCALE,h/FOG_SCALE,u,v,dw,dh);
}
function shieldAt(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r/8,r/8);
  poly(c,'#102f39',[-8,-7,0,-10,8,-7,7,4,0,10,-7,4]);
  poly(c,'#bcf4e3',[-6,-6,0,-8,6,-6,5,3,0,8,-5,3]);
  poly(c,'#218c82',[-4,-4,0,-6,4,-4,3,2,0,5,-3,2]);
  box(c,'#75d9bc',-3,-4,3,6);c.restore();
}
function leafAt(x,y){
  box(ctx,'#102f39',x-6,y-3,13,9);
  box(ctx,'#102f39',x-3,y-6,10,10);
  box(ctx,'#102f39',x-8,y+3,5,5);
  box(ctx,'#76da72',x-4,y-1,7,5);
  box(ctx,'#76da72',x-1,y-4,6,6);
  box(ctx,'#daff9a',x-1,y-4,6,2);
  for(let k=0;k<5;k++)box(ctx,'#235b36',x-6+k*2,y+4-k*2,2,2);
}
// Only outline the outside of overlapping patrol ranges.
function detectionEdge(patrol,sx,sy,radius,color){
  const r=radius*scale;
  ctx.save();
  for(const f of patrol){
    ctx.beginPath();ctx.rect(0,0,width,height);
    ctx.moveTo(sx(f)+r-2,sy(f));ctx.arc(sx(f),sy(f),r-2,0,TAU);
    ctx.clip('evenodd');
  }
  ctx.lineCap='round';ctx.setLineDash([.1,8]);ctx.lineDashOffset=0;
  for(const f of patrol){
    circle(sx(f),sy(f),r,null,'#102f39cc',5);
    circle(sx(f),sy(f),r,null,color,3);
  }
  ctx.restore();
}
function firingLines(m,visible,focus,sx,sy){
  const nearby=visible.filter(f=>dist(m,f)<=GUN_RANGE);
  nearby.sort((a,b)=>(b===focus)-(a===focus)||dist(m,a)-dist(m,b));
  ctx.save();
  ctx.lineCap='round';
  for(const f of nearby.slice(0,3).reverse()){
    const hit=shotBlocker(m,f);
    if(hit&&!hit.stone.source.seen)continue;
    ctx.setLineDash(hit?[7,6]:[]);
    ctx.beginPath();ctx.moveTo(sx(m),sy(m));ctx.lineTo(sx(f),sy(f));
    ctx.strokeStyle='#122939db';ctx.lineWidth=5;ctx.stroke();
    ctx.strokeStyle=hit?'#ff8b47':'#79ffad';ctx.lineWidth=2.5;ctx.stroke();
    if(hit){
      const x=sx(hit),y=sy(hit);
      ctx.setLineDash([]);
      circle(x,y,7,'#40252a','#ff944e',1.5);
      ctx.beginPath();
      ctx.moveTo(x-3,y-3);ctx.lineTo(x+3,y+3);
      ctx.moveTo(x+3,y-3);ctx.lineTo(x-3,y+3);
      ctx.strokeStyle='#ffdcac';ctx.lineWidth=2;ctx.stroke();
    }
  }
  ctx.restore();
}
function tacticalLines(e,sx,sy){
  const visible=e.foes.filter(inSight),patrol=visible.filter(f=>!e.bands[f.group].alert);
  if(patrol.length){
    detectionEdge(patrol,sx,sy,PATROL_SIGHT.open,'#ffda73');
    detectionEdge(patrol,sx,sy,PATROL_SIGHT.jungle,'#90e7c2');
  }
  ctx.setLineDash([6,5]);
  for(const f of visible){
    const range=f.gun?GUN_RANGE:6;
    circle(sx(f),sy(f),range*scale,'#ff443013','#ff907bcc',1.8);
  }
  for(const j of selected){
    const m=S.party[j];
    if(m.gun||selected.length===1)circle(sx(m),sy(m),scale*(m.gun?GUN_RANGE:6),'#3dddee0f','#c3fffad9',2);
  }
  ctx.setLineDash([]);
  for(const j of selected){
    const m=S.party[j],focus=e.foes[m.target];
    if(!m.gun)continue;
    if(selected.length===1)firingLines(m,visible,focus,sx,sy);
    else if(visible.includes(focus))firingLines(m,[focus],focus,sx,sy);
  }
}
function zones(i,e,sx,sy){
  for(const p of e.cover)if(p.seen){
    circle(sx(p),sy(p),COVER*scale,'#38d9b636','#a5efce',2);
    shieldAt(ctx,sx(p)-COVER*scale,sy(p),clamp(2*scale,8,14));
  }
  if(paused)tacticalLines(e,sx,sy);
  const r=clamp(scale*2.1,7,13);
  for(const m of S.party)if(m.hp&&m.holdFire){
    const x=sx(m)-r-7,y=sy(m)-r;
    box(ctx,'#112337',x-7,y-7,14,14);
    box(ctx,'#ffda73',x-4,y-4,3,8);box(ctx,'#ffda73',x+1,y-4,3,8);
  }
}
function trailSymbol(e,p){
  if(!e.trails)return '';
  if(p.kind==='tower')return 'T';
  if(p.kind==='grove')return '?';
  if(p.kind==='supplies')return '+';
  if(p.kind==='marker'||p.kind==='firepit')return e.trails.ridge.includes(e.loot.indexOf(p))?'R':'H';
  return '';
}
// Trail clues point to a destination on the map without granting vision or
// painting the surrounding jungle before the crew actually arrives.
function mappedSite(e,l){return openSite(e,l)||l.marked&&!l.seen&&!l.done}
function islandMap(canvas,large=false){
  const i=active,e=currentLand(),c=canvas.getContext('2d');
  const w=canvas.width,h=canvas.height,z=Math.min(w/(i.rx*2.7+12),h/(i.ry*2.8+12));
  const x=p=>w/2+p.x*z,y=p=>h/2+p.y*z;
  const dot=(p,color,size=5)=>{
    c.beginPath();c.arc(x(p),y(p),size*(large?1.8:1),0,TAU);c.fillStyle=color;c.fill();
    c.strokeStyle='#112834';c.lineWidth=large?3:2;c.stroke();
  };
  // The inset updates every frame, but only its dots normally move.
  // Downsample the large buffers once per change to terrain or exploration.
  if(!large)i.inset??=paper(w,h);
  if(large||i.insetDirty){
    const map=large?c:i.inset.getContext('2d');
    box(map,'#186584',0,0,w,h);
    if(i.img){
      map.drawImage(i.img,w/2-i.w*z,h/2-i.h*z,i.img.width*z,i.img.height*z);
      map.drawImage(i.shade,w/2-i.w*z,h/2-i.h*z,i.shade.width*FOG_SCALE*z,i.shade.height*FOG_SCALE*z);
    }
    if(!large)i.insetDirty=false;
  }
  if(!large)c.drawImage(i.inset,0,0);
  const rescue=e.rescue;
  dot(S.start,'white',rescue?.prisoner?9:5);
  if(i.gate){
    const u=x(i.gate),v=y(i.gate),r=large?17:10;
    dot(i.gate,'#86f4ce',12);
    dot(i.gate,'#112834',10);
    c.drawImage(artIcons.anchor,u-r,v-r,r*2,r*2);
  }
  for(const p of e.loot)if(mappedSite(e,p)){
    if(rescue?.known&&p===e.loot[rescue.site])continue;
    const symbol=trailSymbol(e,p);
    dot(p,symbol?'#92edc3':'#ffda56',large?10:6);
    if(large){c.font='22px Salt,monospace';c.textAlign='center';c.fillStyle='#242632';c.fillText(symbol||(scenes[p.kind]?'?':'X'),x(p),y(p)+8)}
  }
  if(large)for(const p of e.cover)if(p.seen)shieldAt(c,x(p),y(p),12);
  for(const p of e.foes)if(inSight(p))dot(p,'#ff5b50',4);
  for(const j of [...S.party.keys()].reverse())if(S.party[j].hp>0)dot(S.party[j],j?'#77efff':'#ffb938',j?4:6);
  if(rescue?.known&&rescue.state==='held')dot(e.loot[rescue.site],PRISONER_COLOR,7);
  if(rescue?.prisoner)dot(rescue.prisoner,PRISONER_COLOR,5);
  if(!large){
    c.strokeStyle='#fff7d4be';c.lineWidth=2;
    c.strokeRect(w/2+(cam.x-i.x-width/2/scale)*z,h/2+(cam.y-i.y-baseY/scale)*z,width*z/scale,height*z/scale);
  }
  return (u,v)=>({x:(u-w/2)/z,y:(v-h/2)/z});
}
function mapLabel(){
  const e=currentLand();return e.loot.filter(l=>l.done).length+' / '+e.loot.length+' finds';
}
function drawLocalChart(){
  const chart=$('#chart'),project=islandMap(chart,true);
  const gate=active.gate?row(active.name+' gate','Send selected sailors to the anchor.',button('road','To gate','gold')):'';
  const e=currentLand(),trails=e.trails;
  const key=trails?'<p class="small good">R · Ridge &nbsp; H · Hollow &nbsp; T · Watchtower &nbsp; +&nbsp;·&nbsp;Supplies</p>':'';
  const shortcut=trails&&e.loot[trails.tower].done?button('camp','Back to camp','gold'):'';
  $('#chartInfo').innerHTML=gate+'<p class="em">'+mapLabel()+'</p>'+shortcut+key+
    '<p class="small">? marks a choice. X marks a find. Walk into the shaded jungle to uncover more.</p>';
  chart.onclick=ev=>{
    const rect=chart.getBoundingClientRect();
    const sx=chart.width/chart.clientWidth,sy=chart.height/chart.clientHeight;
    const p=project((ev.clientX-rect.x-chart.clientLeft)*sx,(ev.clientY-rect.y-chart.clientTop)*sy);
    const target=near(p,e.loot.filter(l=>mappedSite(e,l)));
    // Keep chart markers tappable even when the island shrinks to phone width.
    const radius=Math.max(12,Math.abs(project(12*sx,0).x-project(0,0).x));
    if(e.rescue?.prisoner&&dist(p,S.start)<radius){closeModal();moveSelection(S.start);return}
    if(active.gate&&dist(p,active.gate)<=Math.max(radius,dist(project(0,0),project(20,0)))
      &&(!target||dist(p,active.gate)<dist(p,target)))return action('road');
    if(target&&dist(target,p)<radius){closeModal();order(target);return}
    if(active.z(p.x,p.y)<-3)return;
    closeModal();order(p);
  };
}
