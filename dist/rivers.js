"use strict";
// Only the successful attempt number is saved. The seed, beach and original
// site positions are immutable, unlike patrol positions or discovered cover.
const RIVER={chance:.46,minX:55,minY:30,attempts:96,guardChance:.65,
  halfBridge:6,halfFord:10,spacing:98,bank:8,watch:26,
  minBeach:85,detour:24,siteBuffer:16,beachBuffer:28,patrolBuffer:32};
// Compare chart radii on both maps. Tactical buffers stay in walking units.
function riverEligible(i){
  const scale=i.shoreScale??1;
  return !i.town&&i.rx/scale>=RIVER.minX&&i.ry/scale>=RIVER.minY;
}
function riverRoll(i){
  return random(i.seed+1002)()<RIVER.chance;
}
// The chart uses sea radii. A modern anchorage alone leaves the first
// landing undecided, but a saved shore (even an old one) is definitive.
function riverDiscovery(i){
  if(!S.seen.includes(i.id)||S.legacyCoasts.includes(i.id)||!riverEligible(i))return null;
  const e=S.land[i.id];
  if(e)return Number.isInteger(e.river)&&e.river>0&&e.river<=RIVER.attempts?'confirmed':null;
  return riverRoll(i)?'possible':null;
}
// Both maps use the same channel. Keep the RNG at the same point for
// crossing selection, which only happens on shore.
function riverChannel(i,attempt){
  // Use one coordinate along the stream (v), another across it (u).
  // The channel extends beyond both coasts, so neither mouth is walkable.
  const r=random(i.seed+attempt*7919),vertical=r()<.65;
  const u=p=>vertical?p.x:p.y,v=p=>vertical?p.y:p.x;
  const point=(u,v)=>vertical?{x:u,y:v}:{x:v,y:u};
  const radius=vertical?i.ry:i.rx,limit=vertical?i.h:i.w;
  const offset=(r()-.5)*.8*(vertical?i.rx:i.ry),tilt=(r()-.5)*.56;
  const phase=r()*TAU,bend=int(r,11,23),period=int(r,28,52),width=int(r,6,9);
  const rows=[];
  for(let t=-limit;t<=limit;t++){
    const mid=Math.round(offset+tilt*t+bend*Math.sin(t/period+phase)+noise(t/31,0,i.seed)*7);
    const half=width+Math.round(2*noise(t/46,1,i.seed));
    rows.push({lo:mid-half,hi:mid+half});
  }
  const row=t=>rows[t+limit];
  return {r,vertical,u,v,point,radius,limit,row};
}
function riverCourse(i,e,attempt){
  const {r,vertical,u,v,point,radius,limit,row}=riverChannel(i,attempt);
  function dry(p,pad){
    for(let t=Math.round(v(p))-pad;t<=Math.round(v(p))+pad;t++){
      const bed=row(t);
      if(bed&&u(p)+pad>=bed.lo&&u(p)-pad<=bed.hi)return false;
    }
    return true;
  }
  if(!dry(e.beach,RIVER.beachBuffer)||e.loot.some(l=>!dry(l,RIVER.siteBuffer)))return null;
  const side=p=>u(p)<row(Math.round(v(p))).lo?-1:1;
  const home=side(e.beach),opposite=e.loot.filter(l=>side(l)!==home);
  const goal=opposite.find(l=>l.kind==='chest'||l.kind==='cache')||opposite[0];
  if(!goal||side(e.loot.find(l=>l.kind==='camp'))!==home)return null;

  // Keep the entire deck and both approaches inland. Span any bend under
  // the planks with one straight deck, including a short lip on each bank.
  function crossing(t,half,kind){
    let lo=Infinity,hi=-Infinity;
    for(let j=t-half;j<=t+half;j++){
      lo=Math.min(lo,row(j).lo-2);hi=Math.max(hi,row(j).hi+2);
    }
    const p=point(Math.round((lo+hi)/2),t);
    if(hi-lo>33||i.z(p.x,p.y)<27)return null;
    const ends=[point(lo-RIVER.bank,t),point(hi+RIVER.bank,t)];
    if(ends.some(q=>i.z(q.x,q.y)<12))return null;
    if(home>0)ends.reverse();
    return {...p,t,half,kind,lo,hi,near:ends[0],far:ends[1]};
  }
  const bridges=[],fords=[];
  for(let t=Math.round(-radius*.8);t<=radius*.8;t+=7){
    const bridge=crossing(t,RIVER.halfBridge,BRIDGE),ford=crossing(t,RIVER.halfFord,FORD);
    if(bridge&&dist(e.beach,bridge)>RIVER.minBeach)bridges.push(bridge);
    if(ford)fords.push(ford);
  }
  const length=p=>dist(e.beach,p)+dist(p,goal);
  bridges.sort((a,b)=>length(a)-length(b));
  const bridge=bridges[0];
  if(!bridge)return null;
  const options=fords.filter(p=>Math.abs(p.t-bridge.t)>=RIVER.spacing&&length(p)>length(bridge)+RIVER.detour);
  if(!options.length)return null;
  const ford=pick(r,options);
  const watch=point(u(bridge)-home*RIVER.watch,bridge.t);
  function tile(x,y){
    const a=Math.round(vertical?x:y),t=Math.round(vertical?y:x),bed=row(t);
    if(!bed)return;
    if(Math.abs(t-bridge.t)<=bridge.half&&a>=bridge.lo&&a<=bridge.hi)return BRIDGE;
    if(a>=bed.lo&&a<=bed.hi)return Math.abs(t-ford.t)<=ford.half?FORD:DEEP;
  }
  // Sweep every pixel row touched by the segment. Testing the whole interval
  // in each row also catches a diagonal grazing just one corner of deep water.
  function clear(a,b,closed){
    const start=v(a),end=v(b),x=u(a),dx=u(b)-x,dy=end-start;
    const low=Math.round(Math.min(start,end)),high=Math.round(Math.max(start,end));
    for(let t=low;t<=high;t++){
      if(closed!==BRIDGE&&Math.abs(t-bridge.t)<=bridge.half)continue;
      if(closed!==FORD&&Math.abs(t-ford.t)<=ford.half)continue;
      const bed=row(t);
      if(!bed)continue;
      const left=dy?x+dx*clamp((t-.5-start)/dy,0,1):x;
      const right=dy?x+dx*clamp((t+.5-start)/dy,0,1):x+dx;
      if(Math.max(left,right)>=bed.lo-.5&&Math.min(left,right)<=bed.hi+.5)return false;
    }
    return true;
  }
  return {vertical,point,row,limit,bridge,ford,watch,goal,tile,clear,dry,side};
}
function validRiver(i,e){
  const river=i.river;
  if(e.foes.some(f=>!river.dry(f,4))||e.cover.some(p=>!river.dry(p,6)))return false;
  const connected=(a,b,closed)=>landRoute(a,b,closed).length&&landRoute(b,a,closed).length;
  // Close the other crossing and check a complete trip to the far bank.
  // This rules out a ford or bridge that leads only to an isolated spit.
  for(const c of [river.bridge,river.ford]){
    if(river.tile(c.x,c.y)!==c.kind||!shoreClear(i,c.near,c.far)||!connected(e.beach,c))return false;
    if(!connected(e.beach,river.goal,c.kind===BRIDGE?FORD:BRIDGE))return false;
  }
  return [...e.loot,...e.cover,...e.foes].every(p=>connected(e.beach,p));
}
function bridgeWatch(i,e){
  const {watch,ford}=i.river,r=random(i.seed+1093);
  if(r()>=RIVER.guardChance||i.z(watch.x,watch.y)<18||dist(watch,e.beach)<RIVER.minBeach
    ||e.bands.some(b=>dist(b.home,watch)<65))return;
  // Even an exposed group must be able to walk to and through the ford
  // outside every position of the bridge patrol (20 units from home).
  let a=e.beach;
  for(const b of [...landRoute(a,ford),ford.far]){
    const n=Math.ceil(dist(a,b));
    for(let k=0;k<=n;k++){
      const f=k/Math.max(1,n);
      if(dist(watch,{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f})<PATROL_SIGHT.open+RIVER.patrolBuffer)return;
    }
    a=b;
  }
  makeBand(i,e,watch,r,3,'Bridge watch');
}
function prepareRiver(i,e,fresh){
  if(e.river){i.river=riverCourse(i,e,e.river);return}
  if(!fresh||S.legacyCoasts.includes(i.id)||!riverEligible(i)||!riverRoll(i))return;
  // A larger interior fits many more candidate channels. Give a new coast
  // six chances, keeping a failed survey dry and the full legacy replay range.
  const attempts=i.generation===2?6:RIVER.attempts;
  for(let attempt=1;attempt<=attempts;attempt++){
    i.river=riverCourse(i,e,attempt);
    if(i.river&&validRiver(i,e)){
      e.river=attempt;bridgeWatch(i,e);return;
    }
  }
  i.river=null;
}
