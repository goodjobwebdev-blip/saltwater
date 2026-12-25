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
  if(p.kind==='chest'||p.kind==='shrine')ruins(c,x,y-1);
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
function drawRiver(c,i){
  const {point,row,limit,bridge,ford,vertical}=i.river,r=random(i.seed+971);
  for(let t=-limit;t<=limit;t++){
    const {lo,hi}=row(t);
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
function rainforest(i,e){
  const {w,h,seed,z,terrain}=i,cvs=paper(2*w+1,2*h+1),c=cvs.getContext('2d');
  c.translate(w,h);
  const r=random(seed+321);
  const leafColors=[
    ['#0c4e41','#126447','#1b8047','#399e44','#78bb47'],
    ['#0c5042','#136949','#278e4a','#52b144','#9ad844'],
    ['#104638','#166c45','#23834c','#439742','#86c63d'],
    ['#174e35','#237735','#509937','#79b832','#bae34f']
  ];
  const marginX=Math.ceil(i.rx*1.35)+26,marginY=Math.ceil(i.ry*1.5)+24;
  for(let y=-marginY;y<=marginY;y++)for(let x=-marginX;x<=marginX;x++){
    let d=z(x,y);
    if(d< -24)continue;
    let v=noise(x/14,y/11,seed+1),n=r(),k=terrain(x,y);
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
  for(let y=-marginY;y<marginY;y+=5)for(let x=-marginX;x<marginX;x+=5){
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
  if(i.river)drawRiver(c,i);
  if(i.gate)drawTownGate(c,i.gate.x,i.gate.y);
  i.shade=paper(cvs.width,cvs.height);
  const a=i.shade.getContext('2d');
  a.drawImage(cvs,0,0);a.globalCompositeOperation='source-in';
  box(a,'#082d35a3',0,0,cvs.width,cvs.height);
  // A translucent wash alone would show both crossings through the fog.
  if(i.river){
    a.globalCompositeOperation='source-over';
    for(let y=-marginY;y<=marginY;y++)for(let x=-marginX;x<=marginX;x++){
      const d=z(x,y);
      if(d>=0)box(a,d<5?'#58664b':noise(x/18,y/17,seed)>0?'#174b3b':'#123f39',x+w,y+h);
    }
    i.exploredPath=new Path2D();
  }
  a.globalCompositeOperation='destination-out';i.painted=0;i.paintedSites=new Set();
  i.brush=paper(161);const b=i.brush.getContext('2d');
  const g=b.createRadialGradient(80,80,40,80,80,80);
  g.addColorStop(0,'#000');g.addColorStop(.56,'#000a');g.addColorStop(1,'#0000');
  box(b,g,0,0,161,161);
  return cvs;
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
  i.img??=rainforest(i,e);
  i.paintedSites??=new Set();
  let newSite=false;
  for(const l of e.loot)if(l.seen&&!i.paintedSites.has(l)){
    landmark(i.img.getContext('2d'),l);i.paintedSites.add(l);newSite=true;
  }
  for(const o of i.obstacles)if(o.source.seen&&(newSite||!i.paintedSites.has(o))){
    drawStone(i.img.getContext('2d'),o);i.paintedSites.add(o);
  }
  const a=i.shade.getContext('2d');
  while(i.painted<e.explored.length){
    const [x,y]=e.explored[i.painted++].split(',').map(Number);
    a.drawImage(i.brush,i.w+x*10-80,i.h+y*10-80);
    if(i.river){
      i.exploredPath.moveTo(x*10+LANDMARK_SIGHT,y*10);
      i.exploredPath.arc(x*10,y*10,LANDMARK_SIGHT,0,TAU);
    }
  }
  stamp(i.img,i.x-i.w,i.y-i.h);
  stamp(i.shade,i.x-i.w,i.y-i.h);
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
function islandMap(canvas,large=false){
  const i=active,e=currentLand(),c=canvas.getContext('2d');
  const w=canvas.width,h=canvas.height,z=Math.min(w/(i.rx*2.7+12),h/(i.ry*2.8+12));
  const x=p=>w/2+p.x*z,y=p=>h/2+p.y*z;
  const dot=(p,color,size=5)=>{
    c.beginPath();c.arc(x(p),y(p),size*(large?1.8:1),0,TAU);c.fillStyle=color;c.fill();
    c.strokeStyle='#112834';c.lineWidth=large?3:2;c.stroke();
  };
  box(c,'#186584',0,0,w,h);
  if(i.img){
    c.drawImage(i.img,w/2-i.w*z,h/2-i.h*z,i.img.width*z,i.img.height*z);
    c.drawImage(i.shade,w/2-i.w*z,h/2-i.h*z,i.img.width*z,i.img.height*z);
  }
  const rescue=e.rescue;
  dot(S.start,'white',rescue?.prisoner?9:5);
  if(i.gate){
    const u=x(i.gate),v=y(i.gate),r=large?17:10;
    dot(i.gate,'#86f4ce',12);
    dot(i.gate,'#112834',10);
    c.drawImage(artIcons.anchor,u-r,v-r,r*2,r*2);
  }
  for(const p of e.loot)if(openSite(e,p)){
    if(rescue?.known&&p===e.loot[rescue.site])continue;
    dot(p,'#ffda56',large?10:6);
    if(large){c.font='22px Salt,monospace';c.textAlign='center';c.fillStyle='#242632';c.fillText(scenes[p.kind]?'?':'X',x(p),y(p)+8)}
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
  $('#chartInfo').innerHTML=gate+'<p class="em">'+mapLabel()+'</p><p class="small">? marks a choice. X marks a find. Walk into the shaded jungle to uncover more.</p>';
  chart.onclick=ev=>{
    const rect=chart.getBoundingClientRect();
    const p=project((ev.clientX-rect.x)*chart.width/rect.width,(ev.clientY-rect.y)*chart.height/rect.height);
    if(active.gate&&dist(p,active.gate)<=dist(project(0,0),project(20,0)))return action('road');
    if(active.z(p.x,p.y)<-3)return;
    const e=currentLand(),target=near(p,e.loot.filter(l=>openSite(e,l)));
    if(e.rescue?.prisoner&&dist(p,S.start)<14){closeModal();moveSelection(S.start);return}
    closeModal();order(target&&dist(target,p)<12?target:p);
  };
}
