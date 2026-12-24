"use strict";
// World geometry uses chart pixels. Only mutable discoveries go into the save.
const W=810,H=520, TAU=2*Math.PI;
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(p,items)=>items.reduce((a,b)=>!a||dist(p,a)>dist(p,b)?b:a,null);
function random(seed){
  let a=seed>>>0;
  return ()=>{a=(a+0x6d2b79f5)|0;let v=Math.imul(a^(a>>>15),a|1);
    v^=v+Math.imul(v^(v>>>7),v|61);return ((v^(v>>>14))>>>0)/4294967296};
}
function int(r,a,b){return a+Math.floor(r()*(b-a+1))}
function pick(r,items){return items[Math.floor(r()*items.length)]}
function noise(x,y,s){
  function value(i,j){
    let n=(Math.imul(i,37719317)^Math.imul(j,1013904223)^s)|0;
    n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/2147483648-1;
  }
  let u=Math.floor(x),v=Math.floor(y),a=x-u,b=y-v;
  a*=a*(3-2*a);b*=b*(3-2*b);
  return (value(u,v)*(1-a)+value(u+1,v)*a)*(1-b)+(value(u,v+1)*(1-a)+value(u+1,v+1)*a)*b;
}
function makeLand(i){
  const {rx,ry,seed}=i,r=random(seed),p=r()*TAU,q=r()*TAU,g=r()*TAU;
  const w=Math.ceil(rx*1.52+22),h=Math.ceil(ry*1.57+24),stride=2*w+1;
  const heights=new Int16Array(stride*(h*2+1));
  let bottom=0;
  for(let y=-h;y<=h;y++)for(let x=-w;x<=w;x++){
    let u=x/rx,v=y/ry,a=Math.atan2(v,u);
    let wave=.136*Math.sin(3*a+p)+.074*Math.cos(5*a+q)+.067*Math.cos(2*a+g)+.048*Math.sin(8*a+p);
    let d=(.95+wave*Math.min(1,Math.hypot(u,v)*1.5)-Math.hypot(u,v))*ry;
    let n=noise(x/18,y/14,seed)*5+noise(x/7,y/6,seed+3)*2.65+noise(x/2.5,y/2,seed)*1.1;
    let z=Math.round((d+n)*10);
    heights[(y+h)*stride+x+w]=z;
    if(z>=0&&y>bottom)bottom=y;
  }
  i.z=(x,y)=>{x=Math.round(x);y=Math.round(y);return Math.abs(x)>w||Math.abs(y)>h?-999:heights[(y+h)*stride+x+w]/10};
  i.w=w;i.h=h;i.bottom=bottom;
  i.edge=(a,level=0)=>{
    let x,y;
    for(let b=1.5;b>=0;b-=.01){
      x=Math.round(Math.cos(a)*rx*b);y=Math.round(Math.sin(a)*ry*b);
      if(i.z(x,y)>=level)return {x,y};
    }
    return {x:0,y:0};
  };
  i.dock=i.edge(Math.PI/2);
  i.palm=pick(r,[0,1,2]);
  return i;
}
function world(seed){
  const r=random(seed),list=[];
  const towns=['Port Sol','Tidehaven','Port Ruby','Bellwater','Windfall','San Oro','Fairwind','Brinebay','Port Luma','Westmere','Saltmarsh','Port Arlo','Caldera','Port Azure','Roseport','Highwater'];
  const names=['Emerald','Fern','Cinder','Palm','Coral','Driftwood','Jade','Skull','Turtle','Heron','Dagger','Sable','Pearl','Amber','Starfish','Mango','Saffron','Orchid','Moon','Otter','Parrot','Briar','Cutlass','Marble','Coconut','Reef','Hook','Whisper','Sparrow','Onyx'];
  function add(x,y,rx,ry,town){
    const id=list.length;
    const name=town?towns.splice(int(r,0,towns.length-1),1)[0]:names.splice(int(r,0,names.length-1),1)[0]+' '+pick(r,['Isle','Cay','Key','Atoll','Bay']);
    list.push(makeLand({x,y,rx,ry,town,name,id,seed:int(r,1,1e9)}));
  }
  const j=(v=9)=>int(r,-v,v);
  add(-154+j(),-65+j(),75+j(6),47+j(3),true);
  add(143+j(16),-79+j(),68+j(9),44+j(4),false);
  add(-109+j(18),90+j(7),53+j(8),34+j(4),false);
  add(191+j(13),81+j(),61+j(5),39+j(3),true);
  for(let tries=0;list.length<28&&tries<3000;tries++){
    let x=int(r,-698,698),y=int(r,-414,409),rx=int(r,43,82),ry=Math.floor(rx*int(r,55,77)/100);
    if(Math.abs(x)<265+rx&&Math.abs(y)<148+ry)continue;
    if(!list.some(i=>Math.hypot((x-i.x)/(i.rx+rx+82),(y-i.y)/(i.ry+ry+78))<1.12))
      add(x,y,rx,ry,list.length%3===1);
  }
  return list;
}
// Route on a coarse grid only if the direct crossing is obstructed.
// Diagonal moves use Euclidean cost. Visibility cleanup removes unnecessary turns.
function route(start,end,ok,bounds,step,clear,budget=Infinity){
  function visible(a,b){
    if(clear)return clear(a,b);
    let count=Math.ceil(dist(a,b)/(step*.4));
    for(let k=1;k<=count;k++)
      if(!ok(a.x+(b.x-a.x)*k/count,a.y+(b.y-a.y)*k/count))return false;
    return true;
  }
  // A moving opponent may also have a route. Store only its coordinates.
  if(visible(start,end))return [{x:end.x,y:end.y}];
  const cells=new Map(),heap=[];
  function add(n){
    let k=heap.length;
    while(k>0&&heap[(k-1)>>1].score>n.score){heap[k]=heap[(k-1)>>1];k=(k-1)>>1}
    heap[k]=n;
  }
  function pop(){
    let n=heap[0],last=heap.pop();
    if(heap.length){
      let k=0;
      while(k*2+1<heap.length){
        let j=k*2+1;
        if(j+1<heap.length&&heap[j+1].score<heap[j].score)j++;
        if(heap[j].score>=last.score)break;
        heap[k]=heap[j];k=j;
      }
      heap[k]=last;
    }return n;
  }
  add({x:start.x,y:start.y,g:0,score:0});
  let best=start;
  while(heap.length&&budget>0){
    budget--;
    let p=pop();
    if(dist(p,end)<dist(best,end))best=p;
    if(dist(p,end)<step*1.5&&visible(p,end)){best={x:end.x,y:end.y,prev:p};break}
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      if(!dx&&!dy)continue;
      let x=p.x+dx*step,y=p.y+dy*step,g=p.g+(dx&&dy?1.4142:1)*step;
      let key=Math.round(y)*5000+Math.round(x);
      if(Math.abs(x)>bounds.x||Math.abs(y)>bounds.y||cells.get(key)<=g||!ok(x,y))continue;
      if(clear ? !clear(p,{x,y}) : !ok((x+p.x)/2,(y+p.y)/2))continue;
      cells.set(key,g);add({x,y,g,score:g+dist({x,y},end)*1.05,prev:p});
    }
  }
  let path=[];
  while(best.prev){path.unshift({x:best.x,y:best.y});best=best.prev}
  let a=start;
  for(let k=0;k<path.length;k++){
    while(k+1<path.length&&visible(a,path[k+1]))path.splice(k,1);
    a=path[k];
  }
  return path;
}
function walk(p,speed){
  if(!p.route?.length)return false;
  const goal=p.route[0],d=dist(p,goal),f=d>0?Math.min(speed/d,1):1;
  p.x+=(goal.x-p.x)*f;p.y+=(goal.y-p.y)*f;
  if(f===1)p.route.shift();
  return true;
}
