"use strict";
// Build the understory and winding trails once per landing. Keep the chart light.
function footpaths(i,e){
  const stride=2*i.w+1, trail=new Uint8Array(stride*(i.h*2+1));
  function mark(x,y,r,ink){
    for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){
      if(a*a+b*b>r*r)continue;
      let j=(Math.round(y)+i.h+b)*stride+Math.round(x)+i.w+a;
      trail[j]=Math.max(trail[j],ink);
    }
  }
  const sources=[e.beach],remaining=e.loot.slice();
  while(remaining.length){
    let target,origin,best=Infinity;
    for(const a of sources)for(const b of remaining)if(dist(a,b)<best){
      best=dist(a,b);origin=a;target=b;
    }
    const routeTo=landRoute(origin,target);
    let p=origin;
    for(const q of routeTo){
      let len=Math.max(1,Math.ceil(dist(p,q)));
      for(let j=0;j<=len;j++){
        const f=j/len,bend=Math.sin(f*Math.PI)*Math.sin(f*7+i.seed)*Math.min(7,len*.14);
        let x=p.x+(q.x-p.x)*f+(p.y-q.y)*bend/len,y=p.y+(q.y-p.y)*f+(q.x-p.x)*bend/len;
        if(i.z(x,y)<5){x=p.x+(q.x-p.x)*f;y=p.y+(q.y-p.y)*f}
        mark(x,y,7,1);mark(x,y,3,2);mark(x,y,2,3);
      }
      p=q;
    }
    sources.push(target);remaining.splice(remaining.indexOf(target),1);
  }
  for(const p of [...sources,...e.cover])mark(p.x,p.y,16,1);
  return (x,y)=>trail[(Math.round(y)+i.h)*stride+Math.round(x)+i.w];
}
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
function rainforest(i,e){
  const {w,h,seed,z}=i,cvs=paper(2*w+1,2*h+1),c=cvs.getContext('2d');
  c.translate(w,h);
  const trail=footpaths(i,e),r=random(seed+321);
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
    let v=noise(x/14,y/11,seed+1),n=r(),k=trail(x,y);
    const a=d+v*1.8;
    let col=a<-21?null:a<-16?'#149dbdaa':a<-12?'#17b5c8':a<-9?'#1cc7c8':a<-6?'#39d8c6':a<-3?'#7de4ce':
      d<.65?'#e7fff0':d<2?'#e6aa50':a<7?'#ffeb9c':a<10?'#f6cd71':a<12?'#b8c845':
      k===3?'#dca95e':k===2?'#b09f45':k===1?(v>.05?'#9ec545':'#80b33a'):
      a<16?'#83be42':v>.35?'#77b540':v>0?'#64a937':v>-.35?'#509b3a':'#398b41';
    if(!col)continue;
    if(n<.09){
      if(a>13)col=k>=2?(n<.04?'#eeb766':'#b5913f'):(n<.04?'#93cf42':'#5f9a35');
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
    const k=trail(u,v),n=noise(u/32,v/31,seed+67);
    if(d<-3&&r()<.032){
      place(v,()=>{oval(c,'#c9efcb',u,v+1,5,2);rock(c,u,v-1,int(r,2,4),int(r,2,5))});
      continue;
    }
    if(d<4||k>1)continue;
    if(k===1||d<10){
      if(r()<.1&&d>8)box(c,'#bed552',u,v,2,1);
      continue;
    }
    if(d>15&&r()<.71+n*.28&&!trail(u,v-5)){
      const radius=int(r,4,8);
      place(v,()=>bush(c,u,v,radius,r,leafColors[n<-.14?0:n<.23?1:2]));
      if(r()<.17&&d>20&&v>0)place(v+2,()=>bush(c,u+3,v,4,r,leafColors[3]));
    }
    if(r()<(d<18?.16:.09)&&!trail(u,v-10)){
      place(v+3,()=>palm(c,u,v,int(r,0,3)));
    }else if(r()<.032)place(v,()=>rock(c,u,v,5,int(r,4,8)));
    if(d>14&&r()<.085)place(v+4,()=>{
      const f=pick(r,['#ff7352','#ffe668','#f399cb','#f3f6b6']);
      for(let q=0;q<4;q++){
        let a=u+int(r,-3,3),b=v+int(r,-3,3);
        box(c,'#0e633f',a,b+1,2,2);box(c,f,a,b,2,1);box(c,'#f9d24d',a,b-1);
      }
    });
  }

  for(const p of e.cover)place(p.y+6,()=>{
    const x=Math.round(p.x),y=Math.round(p.y)-5;
    rock(c,x-5,y,6,7);rock(c,x+2,y,5,4);rock(c,x+6,y+1,4,5);
    bush(c,x-7,y+1,4,r,leafColors[2]);
  });
  objects.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
  i.shade=paper(cvs.width,cvs.height);
  const a=i.shade.getContext('2d');
  a.drawImage(cvs,0,0);a.globalCompositeOperation='source-in';
  box(a,'#082d35a3',0,0,cvs.width,cvs.height);
  a.globalCompositeOperation='destination-out';i.painted=0;i.paintedSites=new Set();
  i.brush=paper(161);const b=i.brush.getContext('2d');
  const g=b.createRadialGradient(80,80,40,80,80,80);
  g.addColorStop(0,'#000');g.addColorStop(.56,'#000a');g.addColorStop(1,'#0000');
  box(b,g,0,0,161,161);
  return cvs;
}
function drawForest(){
  const i=active,e=currentLand();
  i.img??=rainforest(i,e);
  i.paintedSites??=new Set();
  for(const l of e.loot)if(l.seen&&!i.paintedSites.has(l)){
    landmark(i.img.getContext('2d'),l);i.paintedSites.add(l);
  }
  const a=i.shade.getContext('2d');
  while(i.painted<e.explored.length){
    const [x,y]=e.explored[i.painted++].split(',').map(Number);
    a.drawImage(i.brush,i.w+x*10-80,i.h+y*10-80);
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
function zones(i,e,sx,sy){
  for(const p of e.cover)if(p.seen){
    circle(sx(p),sy(p),COVER*scale,'#38d9b636','#a5efce',2);
    shieldAt(ctx,sx(p),sy(p)-COVER*scale,clamp(2*scale,8,14));
  }
  if(!paused)return;
  ctx.setLineDash([6,5]);
  for(let f of e.foes)if(f.hp&&inSight(f)){
    const range=f.gun?GUN_RANGE:6;
    circle(sx(f),sy(f),range*scale,'#ff443013','#ff907bcc',1.8);
  }
  for(const j of selected){
    const m=S.party[j];
    if(m.gun||selected.length===1)circle(sx(m),sy(m),scale*(m.gun?GUN_RANGE:6),'#3dddee0f','#c3fffad9',2);
  }
  ctx.setLineDash([]);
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
  dot(S.start,'white',5);
  for(const p of e.loot)if(!p.done&&p.seen){
    dot(p,'#ffda56',large?10:6);
    if(large){c.font='22px Salt,monospace';c.textAlign='center';c.fillStyle='#242632';c.fillText(scenes[p.kind]?'?':'X',x(p),y(p)+8)}
  }
  if(large)for(const p of e.cover)if(p.seen)shieldAt(c,x(p),y(p),12);
  for(const p of e.foes)if(p.hp&&inSight(p))dot(p,'#ff5b50',4);
  for(const j of [...S.party.keys()].reverse())if(S.party[j].hp>0)dot(S.party[j],j?'#77efff':'#ffb938',j?4:6);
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
  $('#chartInfo').innerHTML='<p class="em">'+mapLabel()+'</p><p class="small">? marks a choice. X marks a find. Walk into the shaded jungle to uncover more.</p>';
  chart.onclick=ev=>{
    const rect=chart.getBoundingClientRect();
    const p=project((ev.clientX-rect.x)*chart.width/rect.width,(ev.clientY-rect.y)*chart.height/rect.height);
    if(active.z(p.x,p.y)<-3)return;
    const target=near(p,currentLand().loot.filter(l=>l.seen&&!l.done));
    closeModal();order(target&&dist(target,p)<12?target:p);
  };
}
