"use strict";
const GUN_RANGE=34,CREW_RELOAD=1.55,ENEMY_RELOAD=2.45,REPATH_DELAY=.48;
const reloadTime=(m,bad)=>bad?ENEMY_RELOAD:m.skill==='marksman'?1.25:CREW_RELOAD;
const gunProgress=(m,bad)=>clamp(1-m.cool/reloadTime(m,bad),0,1);

function onStone(p,o,pad=0){
  return p.x>=o.x-pad&&p.x<=o.x+o.w+pad&&p.y>=o.y-pad&&p.y<=o.y+o.h+pad;
}
// Only fixed landmarks and band homes determine the layout. Moving a patrol,
// searching a site or changing the crew must never move a wall on reload.
function shoreObstacles(i,e){
  const stones=[];
  function place(source,kind,w,h,offset){
    const x=Math.round(source.x)-w/2,y=Math.round(source.y)-offset;
    const o={x,y,w,h,kind,source};
    // Reserve room for the landing, interactions and the 13-unit spawn
    // ring, including outpost challengers who may arrive on a later visit.
    if(onStone(e.beach,o,18)||e.loot.some(l=>onStone(l,o,l.kind==='outpost'?16:7))
      ||e.bands.some(b=>onStone(b.home,o,16))
      ||stones.some(s=>x<s.x+s.w+2&&x+w>s.x-2&&y<s.y+s.h+2&&y+h>s.y-2))return;
    if(i.river&&[i.river.bridge,i.river.ford].some(c=>onStone(c.near,o,6)||onStone(c.far,o,6)))return;
    for(let v=y-1;v<=y+h+1;v++)for(let u=x-1;u<=x+w+1;u++){
      if(i.z(u,v)<1||i.river?.tile(u,v))return;
    }
    stones.push(o);
  }
  for(const l of e.loot)if(l.kind==='chest'||l.kind==='shrine')place(l,'wall',18,5,22);
  for(const p of e.cover)place(p,'rock',18,8,10);
  return stones;
}

// Clip the segment's parameter interval against both slabs of each rectangle.
// A tangent counts. On top of low stone either endpoint is exposed, so the
// same stone can never shield a unit while letting it shoot out.
function shotBlocker(a,b,stones=active.obstacles){
  const dx=b.x-a.x,dy=b.y-a.y;
  let hit=null,first=Infinity;
  for(const o of stones){
    if(onStone(a,o)||onStone(b,o))continue;
    let enter=0,exit=1;
    if(dx){
      const left=(o.x-a.x)/dx,right=(o.x+o.w-a.x)/dx;
      enter=Math.max(enter,Math.min(left,right));exit=Math.min(exit,Math.max(left,right));
    }else if(a.x<o.x||a.x>o.x+o.w)continue;
    if(dy){
      const top=(o.y-a.y)/dy,bottom=(o.y+o.h-a.y)/dy;
      enter=Math.max(enter,Math.min(top,bottom));exit=Math.min(exit,Math.max(top,bottom));
    }else if(a.y<o.y||a.y>o.y+o.h)continue;
    if(enter<=exit+1e-10&&enter<first){first=enter;hit=o}
  }
  return hit&&{stone:hit,x:a.x+dx*first,y:a.y+dy*first};
}
function weaponReaches(m,target){
  return dist(m,target)<=(m.gun?GUN_RANGE:6)&&(!m.gun||!shotBlocker(m,target));
}
function inReach(m,target){return m.hp>0&&target.hp>0&&weaponReaches(m,target)}
function autoTarget(m,targets){
  const living=targets.filter(v=>v.hp>0);
  const exposed=m.gun&&near(m,living.filter(v=>inReach(m,v)));
  return exposed||near(m,living);
}

// After firing at a pistol, duck behind real stone for part of one reload.
// One successful retreat per landing. Failed searches wait for another shot.
function seekCover(m,threat){
  if(m.coverTime!=null||!active.obstacles.length)return;
  for(let d=4;d<=12;d+=4)for(let k=0;k<16;k++){
    const a=k*TAU/16,p={x:m.x+d*Math.cos(a),y:m.y+d*Math.sin(a)};
    if(active.obstacles.some(o=>onStone(p,o,1))||!shotBlocker(threat,p))continue;
    if(!shoreClear(active,m,p))continue;
    m.route=[p];m.coverTime=ENEMY_RELOAD-.25;
    return;
  }
}

// Search short straight walks, nearest first. Never run the island route
// solver inside this loop or choose the top of a rock as a firing position.
function firingStep(m,target){
  for(let d=4;d<=28;d+=4)for(let k=0;k<16;k++){
    const a=k*TAU/16,p={x:m.x+d*Math.cos(a),y:m.y+d*Math.sin(a)};
    if(dist(p,target)>GUN_RANGE||active.obstacles.some(o=>onStone(p,o,1)))continue;
    if(!shotBlocker(p,target)&&shoreClear(active,m,p))return [p];
  }
  return [];
}
function pursue(m,target,ordered=false){
  if(inReach(m,target)){m.route=[];m.pathAge=REPATH_DELAY;return}
  // Keep the current approach between checks. A failed search also waits
  // before retrying. An explicit order always gets an immediate attempt.
  if(!ordered&&m.pathAge<REPATH_DELAY&&(m.gun||m.route.length))return;
  m.pathAge=0;
  const end=m.route.at(-1),remaining=end?dist(end,target):Infinity;
  if(m.gun&&dist(m,target)<=GUN_RANGE){
    if(!ordered&&remaining>3&&remaining<=GUN_RANGE&&!shotBlocker(end,target))return;
    m.route=firingStep(m,target);
  }else if(ordered||remaining>3)m.route=landRoute(m,target);
}
