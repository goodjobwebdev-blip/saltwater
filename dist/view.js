"use strict";
const ctx=ocean.getContext('2d',{alpha:false});
let width,height,dpr,cam={x:0,y:0},follow=true,scale=2,zoom=1,seaZoom=1;
let sea,shipArt,decor=[],hover=null,drag=null,tags=[],t=0,baseY,artIcons={},last=0;
function resetWorld(){
  sea=waterTile(S.seed);shipArt=boat();decor=[];
  const r=random(S.seed+97);
  let spots=[[-248,34],[43,132],[266,-20],[-13,-144]];
  for(let j=0;j<175;j++)spots.push([int(r,-W,W),int(r,-H,H)]);
  for(let [x,y] of spots){
    if(Math.hypot(x,y)<86||isles.some(i=>Math.hypot((x-i.x)/(i.rx+39),(y-i.y)/(i.ry+48))<1.17)||decor.some(d=>Math.hypot(x-d.x,y-d.y)<75))continue;
    const c=paper(58,58),a=c.getContext('2d');
    const small=decor.length===0||r()>.6;
    if(small){
      oval(a,'#0fa7bf',29,28,21,12);oval(a,'#39cec3',29,29,18,9);
      oval(a,'#adf5d6',29,29,14,7);oval(a,'#ffc460',29,29,12,6);
      oval(a,'#ffe997',28,28,11,5);oval(a,'#9cc042',28,27,7,3);palm(a,26,28,0);
      if(r()>.3)palm(a,33,30,3);
      rock(a,20,30,3,3);
    }else{
      oval(a,'#16b2bf',29,29,14,6);
      for(let j=0;j<3;j++){
        let cx=int(r,19,37),cy=int(r,26,34);
        oval(a,'#9ff3d8',cx,cy+1,6,3);rock(a,cx,cy,4,int(r,4,8));
      }
    }
    decor.push({x,y,c,small});
  }
}
function layoutTown() {
  town.map ??= townMap(town.plan, townOrder, {gate:'Jungle gate', quay:'Board ship'});
  const top = Math.max($('#hud').getBoundingClientRect().bottom, $('#resources').getBoundingClientRect().bottom);
  const bottom = innerHeight - $('#action').getBoundingClientRect().top;
  town.map.layout(top + 6, bottom + 6);
  town.map.drawCourse(town.captain, town.destination);
}

function resize(){
  width=window.innerWidth;height=window.innerHeight;dpr=Math.min(2,devicePixelRatio||1);
  ocean.width=Math.round(width*dpr);ocean.height=Math.round(height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=false;
  if(town?.map)layoutTown();
}
function resetCamera(resetZoom=true){
  follow=true;
  if(resetZoom){zoom=1;seaZoom=1;updateZoom()}
  if(!active)cam={x:S.ship.x,y:S.ship.y};else cam={x:active.x+lead().x,y:active.y+lead().y};
}
function zoomBy(f){
  if(active)zoom=clamp(zoom*f,.68,2.4);
  else seaZoom=clamp(seaZoom*f,.55,2.25);
  updateZoom();
}
function updateZoom(){
  let z=active?zoom:seaZoom;
  $('[data-do=in]').disabled=z>=(active?2.4:2.25);
  $('[data-do=out]').disabled=z<=(active?.68:.55);
}
function measure(){
  baseY=height*.5;
  if(active){
    baseY=height*.49+(width<790?12:0);
    scale=clamp(Math.min(width/217,height/145),3.35,6.6)*zoom;
    if(follow){
      const p=lead();
      const pushX=clamp(p.x/active.rx,-1,1)*Math.min(42,width/scale*.19);
      const pushY=clamp(p.y/active.ry,-1,1)*Math.min(25,height/scale*.14);
      cam.x=active.x+p.x-pushX;cam.y=active.y+p.y-pushY;
    }
  }else{
    scale=Math.max(1.16,Math.min(width/582,height/350))*seaZoom;
    if(width<760&&height>width)scale=clamp(width/418,.84,1.75)*seaZoom;
    if(follow){cam.x=S.ship.x;cam.y=S.ship.y}
  }
}
const X=x=>Math.round(width/2+(x-cam.x)*scale),Y=y=>Math.round(baseY+(y-cam.y)*scale);
const fromScreen=(x,y)=>({x:(x-width/2)/scale+cam.x,y:(y-baseY)/scale+cam.y});
function stamp(img,x,y,w=img.width,h=img.height){
  ctx.drawImage(img,X(x),Y(y),Math.max(1,X(x+w)-X(x)),Math.max(1,Y(y+h)-Y(y)));
}
function pix(color,x,y,w=1,h=1){box(ctx,color,X(x),Y(y),Math.max(1,X(x+w)-X(x)),Math.max(1,Y(y+h)-Y(y)))}
function textStyle(size){
  ctx.font=size+'px Salt,monospace';ctx.textBaseline='middle';ctx.textAlign='center';
}
function rounded(c,x,y,w,h,r,fill,border,thick=2){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  if(border){c.strokeStyle=border;c.lineWidth=thick;c.stroke()}
}
function backdrop(){
  let x0=cam.x-width/(2*scale),y0=cam.y-baseY/scale;
  for(let x=Math.floor(x0/320)*320;x<x0+width/scale;x+=320)
    for(let y=Math.floor(y0/300)*300;y<y0+height/scale;y+=300)stamp(sea,x,y);
  // Shallow schools of fish, ripples and sun glints.
  for(let x=Math.floor(x0/44)*44;x<x0+width/scale+44;x+=44){
    for(let y=Math.floor(y0/32)*32;y<y0+height/scale+32;y+=32){
      let r=random(971*x+y+29),u=x+r()*37,v=y+r()*30,f=Math.sin(t*1.6+r()*45);
      if(r()<.06){
        for(let l=0;l<3;l++){
          let a=u+r()*14+Math.sin(t*.3+u)*10,b=v+r()*8+Math.sin(t*2+u)*1.3;
          pix('#09638b99',a,b,4,2);pix('#09638b99',a+4,b-1,1,3);
        }
      }
      if(f>-.6){
        let size=Math.floor(f*2+4);
        pix('#65cee1aa',u,v,size);pix('#60caddaa',u+size,v-1,2);
        if(f>.1)pix('#58cbdeaa',u+size+2,v,size-1);
        if(f>.82)pix('#98e8ec',u+1,v,2);
      }
      if(f>.91){
        pix('#d5fff2',u-9,v+6,3);pix('#97eee7',u-8,v+5,1,3);
      }
    }
  }
  if(active)return;
  for(const d of decor)if(Math.abs(d.x-cam.x)<width/scale*.5+30&&Math.abs(d.y-cam.y)<height/scale*.6+30)stamp(d.c,d.x-29,d.y-29);
  ctx.lineWidth=2;ctx.strokeStyle='#a1e6e9a1';ctx.setLineDash([6,7]);
  ctx.strokeRect(X(-W),Y(-H),W*scale*2,H*scale*2);ctx.setLineDash([]);
}
function bird(x,y,f){
  const u=Math.floor((Math.sin(t*5+f)+1)*1.1);
  pix('#086d93aa',x-3,y+8,6);
  pix('#175071',x-1,y,3);pix('#e8fcfd',x-1,y-1,3);
  pix('#fff9dc',x+2,y-u,2);pix('#fff9dc',x-3,y-u,2);
}
function flock(){
  if(active)return;
  for(let j=0;j<4;j++){
    const xx=[-55,241,-275,77][j]+Math.sin(t*.15+j)*16,yy=[-81,12,-5,75][j]+Math.cos(t*.33+j)*4;
    for(let k=0;k<3;k++)bird(xx+k*9,yy+[2,-5,0][k],j+k);
  }
}
function seaTag(i){
  if(!S.seen.includes(i.id)&&dist(S.ship,i)>320)return;
  let found=S.seen.includes(i.id),name=found?i.name:'Unknown',delivery=S.job?.id===i.id;
  let size=clamp(Math.round(scale*8.6),14,20),img=artIcons[i.town?'anchor':'palm'];
  let x=X(i.x),y=Y(i.y+i.bottom+(i.town?19:12)),h=size+13;
  if(!found)img=null;
  textStyle(size);
  const w=Math.ceil(ctx.measureText(name).width)+(img?size+26:20);
  if(tags.some(k=>Math.abs(k.x-x)<(k.w+w)/2+4&&Math.abs(k.y-y)<h+4))return;
  if(Math.abs(x-X(S.ship.x))<w/2+22*scale&&Math.abs(y-Y(S.ship.y))<22*scale)y+=h+17*scale;
  if(x<1||x>width-1)return;
  x=clamp(x,w/2+5,width-w/2-5);
  let hot=hover===i;
  rounded(ctx,x-w/2,y-h/2+2,w,h,7,'#0a4766aa');
  rounded(ctx,x-w/2,y-h/2,w,h,6,hot?'#28516a':'#122d42f7',hot||delivery?'#ffd373':'#0d263b',2);
  if(img)ctx.drawImage(img,x-w/2+7,Math.round(y-size/2-1),size+2,size+2);
  ctx.fillStyle=delivery?'#ffd373':found?'#fff6db':'#c7e4ea';ctx.fillText(name,x+(img?size/2+4:0),y+1);
  tags.push({x,y,w,h,i});
}
function drawCourse(p,offset,color,end=true){
  if(!p.route?.length)return;
  // Do not trace a route through an undiscovered crossing.
  if(offset.exploredPath){
    ctx.save();
    const seen=new Path2D();
    seen.addPath(offset.exploredPath,new DOMMatrix([scale,0,0,scale,X(offset.x),Y(offset.y)]));
    ctx.clip(seen);
  }
  const points=[p,...p.route];
  ctx.beginPath();
  points.forEach((v,j)=>ctx[j?'lineTo':'moveTo'](X(v.x+offset.x),Y(v.y+offset.y)));
  ctx.strokeStyle=color;ctx.lineWidth=active?2:3;ctx.setLineDash([4,7]);ctx.lineDashOffset=-t*12;ctx.stroke();ctx.setLineDash([]);
  let to=points.at(-1);
  if(end){ctx.beginPath();ctx.arc(X(to.x+offset.x),Y(to.y+offset.y),active?5:12,0,TAU);ctx.stroke()}
  if(offset.exploredPath)ctx.restore();
}
function vessel(){
  const b=S.ship,x=X(b.x),y=Y(b.y+Math.round(Math.sin(t*2.5)*.8));
  let z=clamp(scale,1.1,3);
  drawCourse(b,{x:0,y:0},'#fff8d5');
  ctx.save();ctx.translate(x,y);ctx.scale(z*b.dir,z);
  for(let u=0;u<3;u++){
    oval(ctx,['#0757755a','#07466b99','#84eee0'][u],0,18,28-u*3,6-u);
  }
  let r=random(42);
  for(let j=0;j<42;j++){
    let pct=(r()+t*(b.route.length?.7:.24))%1;
    let a=-pct*(b.route.length?74:55)+24,k=(j%2?1:-1)*Math.floor(r()*4+pct*(b.route.length?8:4));
    box(ctx,j%3?'#d4fff0':'#64dbde',a,18+k,Math.floor(r()*5)+1);
  }
  ctx.drawImage(shipArt,-30,-30);
  ctx.translate(0,-39+Math.round(1.3*Math.sin(t*3)));
  poly(ctx,'#573923',[-6,0,6,0,0,7]);poly(ctx,'#ffb22f',[-5,0,5,0,0,6]);
  box(ctx,'#fff093',-5,0,11);box(ctx,'#ffdb54',-3,1,7);
  ctx.restore();
}
function circle(x,y,r,fill,stroke,w=2){
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
}
function shoreView(){
  const i=active,e=S.land[i.id],sx=p=>X(i.x+p.x),sy=p=>Y(i.y+p.y),r=clamp(scale*2.1,7,13);
  zones(i,e,sx,sy);
  if(i.gate){
    const x=sx(i.gate),y=sy(i.gate)-12*scale;
    textStyle(clamp(Math.floor(scale*4),12,20));
    ctx.strokeStyle='#492e29';ctx.lineWidth=4;ctx.strokeText(i.name,x,y,29*scale);
    ctx.fillStyle='#fff4bf';ctx.fillText(i.name,x,y,29*scale);
  }
  const rescue=e.rescue;
  if(rescue?.prisoner)circle(sx(S.start),sy(S.start),BEACH_RADIUS*scale,'#ffffff22','#fff',2);
  for(let l of e.loot)if(openSite(e,l)){
    if(rescue?.known&&l===e.loot[rescue.site])continue;
    let x=sx(l),y=sy(l);
    const pick=scenes[l.kind],size=Math.max(14,r*1.42);
    circle(x,y,size,pick?'#123444':'#332823',l.marked?'#fffbd9':'#ffdd75',l.marked?3:2);
    textStyle(Math.round(size*1.34));ctx.fillStyle='#ffda65';ctx.fillText(trailSymbol(e,l)||(pick?'?':'X'),x+1,y+1);
  }
  for(let j of selected){
    const m=S.party[j],target=e.foes[m.target];
    if(target&&!inSight(target))continue;
    if(m===lead()||selected.length<=2||m.target!==lead().target)drawCourse(m,i,'#fbffea');
    if(target)circle(sx(target),sy(target),r+5,null,'#ffec82',2);
  }
  for(let f of fx){
    if(!crewSees(f.foe))continue;
    if(f.flank){
      const x=X(i.x+f.tx),y=Y(i.y+f.ty)-30-(.55-f.life)*36;
      textStyle(17);ctx.fillStyle='#132436';ctx.fillText('Flank!',x+2,y+2);ctx.fillStyle='#ffdc76';ctx.fillText('Flank!',x,y);
      if(f.life<=.3)continue;
    }
    ctx.strokeStyle=f.bad?'#ff8b67':'#fffa8a';ctx.lineWidth=f.gun?3:5;
    ctx.beginPath();ctx.moveTo(sx(f),sy(f));ctx.lineTo(X(i.x+f.tx),Y(i.y+f.ty));ctx.stroke();
    circle(X(i.x+f.tx),Y(i.y+f.ty),Math.min(.27,f.life)*33,'#fff9d6');
    if(f.blocked)shieldAt(ctx,X(i.x+f.tx),Y(i.y+f.ty)-20,16);
  }
  const pistols=[];
  function dot(m,j,bad,captive=false){
    if(bad&&!inSight(m))return;
    const x=sx(m),y=sy(m),color=captive?PRISONER_COLOR:bad?'#ff584b':j?'#53d4ff':'#ffce42';
    if(!m.hp){
      circle(x,y,r,'#26384c','#b5c3cb',2);
      line(ctx,'#ffbca8',x-3,y-3,x+3,y+3,2);
      line(ctx,'#ffbca8',x-3,y+3,x+3,y-3,2);
      return;
    }
    circle(x,y+3,r+1,'#0c251880');
    if(!bad&&selected.includes(j))circle(x,y,r+3.5,null,'#fffbe0',2.5);
    circle(x,y,r,color,'#14283c',2.3);circle(x-r*.28,y-r*.28,r*.24,'#ffffffaa');
    if(m.gun){
      box(ctx,'#132439',x+2,y-2,Math.round(r),4);
      pistols.push({x:x+r+2,y:y-2,m,bad});
    }
    if(m.role==='scout')poly(ctx,'#112337',[x,y-6,x+5,y,x,y+6,x-5,y]);
    if(m.role==='medic'){
      box(ctx,'#112337',x-5,y-2,10,4);box(ctx,'#112337',x-2,y-5,4,10);
    }
    if(m.hp<m.max||bad||captive){
      box(ctx,'#1a2636',x-r-1,y-r-10,Math.round(r*2+2),5);
      box(ctx,bad?'#ff7562':'#a8ee84',x-r,y-r-9,Math.ceil(r*2*m.hp/m.max),3);
    }
    if(!bad&&sheltered(m))shieldAt(ctx,x+r,y+r,7);
    if(!bad&&concealed(m))leafAt(x-r-3,y+r+3);
    if(bad&&m.max===4){textStyle(14);ctx.fillStyle='#fff9bf';ctx.fillText('!',x,y-r-18)}
  }
  e.foes.forEach((m,j)=>dot(m,j,true));
  for(let j=S.party.length-1;j>=0;j--)dot(S.party[j],j,false);
  if(rescue?.prisoner)dot(rescue.prisoner,-1,false,true);
  if(rescue?.known&&rescue.state==='held'){
    const post=e.loot[rescue.site];
    circle(sx(post),sy(post),r+4,'#14283c','#fff',2);
    circle(sx(post),sy(post),r,PRISONER_COLOR);
  }
  // Keep the reload ring legible even beside a melee fighter.
  for(const {x,y,m,bad} of pistols){
    circle(x,y,6.5,'#132439');
    if(!m.cool)circle(x,y,4,'#8effc0');
    else{
      circle(x,y,4,null,'#725742',2.5);
      ctx.beginPath();ctx.arc(x,y,4,-TAU/4,TAU*(gunProgress(m,bad)-.25));
      ctx.strokeStyle='#ffcd62';ctx.lineWidth=2.5;ctx.stroke();
    }
  }
  for(const m of S.party)if(m.treatment&&!m.route.length){
    const p=S.party[m.treatment.patient],x=sx(p),y=sy(p),radius=r+6;
    circle(x,y,radius,null,'#112337',6);
    ctx.beginPath();ctx.arc(x,y,radius,-TAU/4,TAU*(m.treatment.elapsed/treatmentSeconds(m)-.25));
    ctx.strokeStyle='#8effc0';ctx.lineWidth=4;ctx.stroke();
  }
  islandMap($('#localMap'));
  const tally=mapLabel();if($('#tally').textContent!==tally)$('#tally').textContent=tally;

}
function seaIslandArt(i){
  // The ship may already have seen this sprite before the first landing.
  const saved=S.land[i.id]?.river;
  const attempt=saved&&riverDiscovery(i)==='confirmed'?saved:null;
  if(!i.img||i.imgRiver!==attempt){
    i.img=islandArt(i,attempt);
    i.imgRiver=attempt;
  }
  return i.img;
}
function draw(){
  measure();backdrop();tags.length=0;
  if(active){drawForest();shoreView();return}
  let visible=[];
  for(const i of isles){
    if(Math.abs(i.x-cam.x)>width/(2*scale)+i.w||Math.abs(i.y-cam.y)>height/(2*scale)+i.h+32)continue;
    visible.push(i);
    stamp(seaIslandArt(i),i.x-i.w,i.y-i.h);
  }
  flock();
  visible.forEach(seaTag);vessel();
}
function riverMark(c,x,y,state){
  const confirmed=state==='confirmed';
  c.save();
  c.lineCap='round';
  c.beginPath();
  for(const v of confirmed?[y-5,y+5]:[y]){
    c.moveTo(x-12,v);
    c.bezierCurveTo(x-4,v-10,x+4,v+10,x+12,v);
  }
  c.strokeStyle='#122d42';c.lineWidth=9;c.stroke();
  c.strokeStyle=confirmed?'#4ae4ff':'#8cb9d1';c.lineWidth=5;c.stroke();
  c.restore();
}
function drawChart(){
  const chart=$('#chart'),c=chart.getContext('2d'),x=p=>(p.x+W)/2,y=p=>(p.y+H)/2;
  box(c,'#146c8b',0,0,W,H);
  for(let u=0;u<W;u+=52)box(c,'#237d94',u,0,1,H);
  for(let v=0;v<H;v+=52)box(c,'#237d94',0,v,W,1);
  for(const i of isles){
    const known=S.seen.includes(i.id),job=S.job?.id===i.id;
    c.beginPath();
    for(let a=0;a<=TAU;a+=.16){const q=i.edge(a);c.lineTo(x(i)+q.x/2,y(i)+q.y/2)}
    c.closePath();c.fillStyle=known?'#72ae56':'#25586a';c.fill();
    c.strokeStyle=known?'#ffe090':'#6aa8aa';c.lineWidth=3;c.stroke();
    if(known&&i.town)c.drawImage(artIcons.anchor,x(i)-12,y(i)-12,24,24);
    const river=riverDiscovery(i);
    if(river)riverMark(c,x(i),y(i),river);
    if(!known){c.textAlign='center';c.font='23px Salt,monospace';c.fillStyle='#b9e2dd';c.fillText('?',x(i),y(i)+7)}
    if(selectedPort===i.id||job){
      c.strokeStyle=job?'#ffcf53':'#fff';c.lineWidth=4;c.beginPath();c.arc(x(i),y(i),i.rx*.52+5,0,TAU);c.stroke();
    }
  }
  c.beginPath();c.arc(x(S.ship),y(S.ship),9,0,TAU);c.fillStyle='#fff';c.fill();c.strokeStyle='#ef5646';c.lineWidth=5;c.stroke();
  const i=isles[selectedPort];
  let info='<p class="small">The white dot marks your ship. '+S.seen.length+' of '+isles.length+' islands charted.<br>One blue wave means a possible river. Two waves confirm it.</p>';
  if(i){
    const river=riverDiscovery(i);
    let status=S.visited.includes(i.id)?'Visited':S.job?.id===i.id?'Delivery destination':'Unvisited';
    if(river==='possible')status+=' • Possible river. Go ashore to find out.';
    if(river==='confirmed')status+=' • Confirmed river. Look for its mouths along the coast.';
    info=row(S.seen.includes(i.id)?i.name:'Uncharted coast',status,active||town?'Board ship first':button('plot','Set course','gold'));
  }
  markup($('#chartInfo'),info);
  chart.onclick=e=>{
    const rect=chart.getBoundingClientRect();
    let p={x:(e.clientX-rect.x)/rect.width*W*2-W,y:(e.clientY-rect.y)/rect.height*H*2-H};
    selectedPort=near(p,isles).id;drawChart();
  };
}
function sandbarHit(x,y){
  let p=fromScreen(x,y);
  return decor.find(d=>d.small&&Math.hypot((p.x-d.x)/19,(p.y-d.y+3)/15)<1);
}
function islandHit(x,y){
  let tag=tags.find(v=>Math.abs(x-v.x)<v.w/2+3&&Math.abs(y-v.y)<v.h/2+3);
  if(tag)return tag.i;
  let p=fromScreen(x,y);
  return isles.find(i=>i.z(p.x-i.x,p.y-i.y)>-9||i.town&&Math.abs(p.x-i.x)<7&&Math.abs(p.y-i.y-i.dock.y)<17);
}
ocean.addEventListener('pointerdown',e=>{
  if(drag||e.button!==0)return;
  ocean.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y,id:e.pointerId};
});
ocean.addEventListener('pointermove',e=>{
  if(drag&&drag.id===e.pointerId){
    let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>6||drag.moved){
      follow=false;drag.moved=true;
      cam.x=clamp(drag.cx-dx/scale,active?active.x-active.rx*1.22:-W,active?active.x+active.rx*1.22:W);
      cam.y=clamp(drag.cy-dy/scale,active?active.y-active.ry*1.22:-H,active?active.y+active.ry*1.22:H);
      ocean.style.cursor='grabbing';
    }
  }else{
    hover=active?null:islandHit(e.clientX,e.clientY);
    ocean.style.cursor=hover||(!active&&sandbarHit(e.clientX,e.clientY))?'pointer':'crosshair';
  }
});
ocean.addEventListener('pointercancel',()=>drag=null);
ocean.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const d=drag;drag=null;ocean.style.cursor='crosshair';
  if(d.moved||modal)return;
  let p=fromScreen(e.clientX,e.clientY);
  if(active)order({x:p.x-active.x,y:p.y-active.y},e.shiftKey);
  else{
    const i=islandHit(e.clientX,e.clientY);
    if(i&&i===here()){i.town?action('port'):land();return}
    const shoal=!i&&sandbarHit(e.clientX,e.clientY);
    if(shoal)scout(shoal);else sail(p,i);
  }
});
ocean.addEventListener('wheel',e=>{e.preventDefault();zoomBy(e.deltaY<0?1.12:1/1.12)},{passive:false});
function frame(ts){
  const elapsed=last?(ts-last)/1000:0;last=ts;
  if(!modal&&!paused&&!document.hidden){
    if(town)townTick(elapsed);
    else{
      const dt=Math.min(.045,elapsed);
      t+=dt;
      if(active)shoreTick(dt);else sailTick(dt);
    }
  }
  if(notice&&ts>until){notice='';updateHUD()}
  if(!town)draw();
  requestAnimationFrame(frame);
}
restore();resetWorld();resetCamera();
$('#portrait').append(portrait());$('#compass').append(compass());
for(const g of ['map','log','anchor','palm'])artIcons[g]=icon(g);
$('[data-do=chart]').append(artIcons.map);$('[data-do=log]').append(artIcons.log);
resize();window.addEventListener('resize',resize);updateHUD();save();
document.fonts?.ready.then(()=>{if(town)layoutTown()});
setInterval(()=>{if(!modal&&!paused&&(active||town?.destination||S.ship.route.length))save()},2000);
requestAnimationFrame(frame);
