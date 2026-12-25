"use strict";
// Shore positions use a finer scale than the chart. Interpolating the survey
// preserves the old bays, peninsulas and saved positions on the large map.
const LEGACY_SCALE=3, LANDMARK_SIGHT=63, COVER=12;
const CREW_SIGHT={open:63,jungle:42}, PATROL_SIGHT={open:41,jungle:20};
// The save schema (version 2) predates generator versions. A missing record
// means a fresh landing, but a missing *field* means the original shore.
function newShoreSpec(){return {generation:2,shoreScale:6}}
function shoreSpec(base){
  const e=S.land[base.id];
  return e?{generation:e.generation??1,shoreScale:e.shoreScale??LEGACY_SCALE}:newShoreSpec();
}
function shoreIsland(base){
  const {generation,shoreScale}=shoreSpec(base);
  const i={...base,generation,shoreScale,rx:base.rx*shoreScale,ry:base.ry*shoreScale,w:base.w*shoreScale,h:base.h*shoreScale,img:null};
  i.z=(x,y)=>{
    let a=x/shoreScale,b=y/shoreScale,u=Math.floor(a),v=Math.floor(b);
    a-=u;b-=v;
    return shoreScale*((1-b)*((1-a)*base.z(u,v)+a*base.z(u+1,v))+b*((1-a)*base.z(u,v+1)+a*base.z(u+1,v+1)));
  };
  i.edge=(a,d=0)=>{
    let p=base.edge(a,d/shoreScale);
    return {x:p.x*shoreScale,y:p.y*shoreScale};
  };
  return i;
}
const currentLand=()=>S.land[active.id];
const copyPos=p=>({x:p.x,y:p.y});
const lead=()=>S.party[selected[0]]||alive()[0]||S.party[0];
function bestBeach(i){
  const a=Math.atan2((S.ship.y-i.y)/i.ry,(S.ship.x-i.x)/i.rx);
  return landPoint(i,i.edge(a,12),13);
}
const GATE_CLEARANCE=36;
// The charted houses straddle the center, with the quay to the south.
// Measure inland along the opposite radius of this particular shore.
function inlandGate(i,sites){
  const north=i.edge(Math.atan2(-i.dock.y,-i.dock.x));
  const anchor=landPoint(i,{x:Math.round(north.x/4),y:Math.round(north.y/4)},24);
  // Older voyages may already have a site here. Leave it where it was.
  for(let r=0;r<i.rx;r+=8)for(let k=0;k<16;k++){
    const p={x:Math.round(anchor.x+r*Math.sin(k*TAU/16)),y:Math.round(anchor.y+r*Math.cos(k*TAU/16))};
    if(i.z(p.x,p.y)>=22&&sites.every(l=>dist(p,l)>=GATE_CLEARANCE)&&shoreClear(i,anchor,p))return p;
  }
  return anchor;
}
function pickClearing(i,r,taken,beach,minBeach=0){
  let best={x:0,y:0},score=-1;
  for(let k=0;k<110;k++){
    const p={x:int(r,-i.rx,i.rx),y:int(r,-i.ry,i.ry)};
    if(i.z(p.x,p.y)<15||dist(beach,p)<minBeach||i.gate&&dist(p,i.gate)<GATE_CLEARANCE)continue;
    const d=Math.min(dist(beach,p),...taken.map(l=>dist(p,l)));
    if(d>score){best=p;score=d}
    if(d>88&&k>14)break;
  }
  return best;
}
function makeBand(i,e,site,r,count,label,rotation){
  const group=e.bands.length,dir=Math.atan2(e.beach.y-site.y,e.beach.x-site.x);
  const type=pick(r,['Lookout','Cutthroat','Skirmisher']);
  e.bands.push({name:label,alert:false,home:copyPos(site),patrol:pick(r,[-1,1]),time:r()*6,won:false});
  for(let j=0;j<count;j++){
    const a=(rotation??dir)+j*TAU/count,d=j?13:7;
    const p=freeSpot(i,landPoint(i,{x:site.x+d*Math.cos(a),y:site.y+d*Math.sin(a)},5),e.foes,7);
    e.foes.push({...p,hp:j?2:4,max:j?2:4,gun:!j||j===3,role:j?(j===3?'Marksman':type):'Captain',cool:1+r(),route:[],group});
  }
  // Two sheltered positions on the approach to each stronghold.
  for(const a of [dir-.49,dir+.59]){
    const p=landPoint(i,{x:site.x+Math.cos(a)*39,y:site.y+Math.sin(a)*39},8);
    if((!i.river||i.river.dry(p,5))&&!e.cover.some(v=>dist(v,p)<22))e.cover.push(p);
  }
  return group;
}
function setupJungle(i,e,beach){
  const r=random(i.seed+804),old=!!e;
  if(!old)e={loot:[],foes:[],site:pick(r,['Reef raiders','Captain Flintwood','Bluewater smugglers','The Gull Company'])};
  e.beach=copyPos(beach);e.explored=[];e.cover=[];e.bands=[];e.version=2;
  const add=(p,kind)=>e.loot.push({...copyPos(p),kind,gold:int(r,24,64),good:int(r,0,3),done:false});
  if(!old){
    const relic=pickClearing(i,r,[],beach,i.rx*.78);
    add(relic,'chest');
    if(!i.town)makeBand(i,e,relic,r,int(r,3,5),e.site);
  }else if(e.foes.length){
    e.bands.push({name:e.site,home:copyPos(e.loot[0]),alert:e.alarmed,patrol:1,time:0,won:e.foes.every(f=>!f.hp)});
    e.foes.forEach(f=>f.group=0);
    const center=e.loot[0];
    e.cover.push(landPoint(i,{x:center.x+30,y:center.y+12},6),landPoint(i,{x:center.x-28,y:center.y-14},6));
  }
  const a=Math.atan2(-beach.y,-beach.x);
  let camp,best=-1;
  // On a small north beach the gate can fill the usual inland arc.
  // Try the rest of the beach before falling back to the best open spot.
  for(let k=0;k<32||!camp&&k<64;k++){
    const b=k<32?a+(r()-.5)*1.75:k*TAU/32,d=k<32?int(r,35,48):40;
    const p={x:Math.round(beach.x+Math.cos(b)*d),y:Math.round(beach.y+Math.sin(b)*d)};
    let score=Math.min(i.z(p.x,p.y)*2,...e.loot.map(l=>dist(p,l)));
    if(i.gate&&(dist(p,i.gate)<GATE_CLEARANCE||i.z(p.x,p.y)<6))continue;
    if(score>best){camp=p;best=score}
  }
  add(landPoint(i,camp||pickClearing(i,r,e.loot,beach),6),'camp');
  const first=e.loot.at(-1);
  first.story=pick(random(i.seed+987),['camp','guide','cartographer']);
  const choices=['shrine','wreck','healer','merchant','trap'];
  const draw=()=>choices.splice(int(r,0,choices.length-1),1)[0];
  const kinds=[draw(),i.town?draw():'outpost',pick(r,['spring','castaway','cargo'])];
  if(!old)kinds.push('cache',draw());
  if(!old&&!i.town&&i.rx/i.shoreScale>55)kinds.push('patrol');
  for(const kind of kinds){
    const p=pickClearing(i,r,e.loot,beach,kind==='patrol'?94:46);
    if(e.loot.some(l=>dist(p,l)<24)||dist(beach,p)<29)continue;
    add(p,kind);
    if(kind==='patrol')makeBand(i,e,p,r,3,pick(r,['Ridge patrol','Orchid scouts','Red pennants']));
    if(kind==='outpost'){
      const d=Math.atan2(beach.y-p.y,beach.x-p.x);
      e.cover.push(landPoint(i,{x:p.x+24*Math.cos(d),y:p.y+24*Math.sin(d)},8));
    }
  }
  return e;
}
// This one-byte-per-pixel map belongs only to the active shore, never the save.
const GROUND=0,JUNGLE=1,TRAIL=2,DEEP=3,BRIDGE=4,FORD=5;
const terrainPace={[GROUND]:1,[JUNGLE]:.7,[TRAIL]:1.25,[DEEP]:0,[BRIDGE]:1,[FORD]:.5};
function shorePace(unit){
  const kind=active.terrain(unit.x,unit.y);
  return kind===JUNGLE&&unit.skill==='pathfinder' ? .9 : terrainPace[kind];
}
function footpaths(i,e){
  const {w,h,seed}=i,stride=2*w+1,cells=new Uint8Array(stride*(2*h+1));
  const index=(x,y)=>(Math.round(y)+h)*stride+Math.round(x)+w;
  // Most of the padded grid is never visited. Compute unpainted vegetation
  // on first use, with the same integer samples for art, sight and movement.
  const unknown=255;
  cells.fill(unknown);
  function mark(x,y,r,kind){
    const center=index(x,y);
    for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){
      if(a*a+b*b>r*r)continue;
      const j=center+b*stride+a;
      if(cells[j]!==TRAIL)cells[j]=kind;
    }
  }
  if(i.river){
    const {point,row,limit}=i.river;
    for(let t=-limit;t<=limit;t++){
      const {lo,hi}=row(t);
      for(const u of [lo-6,hi+6]){
        const p=point(u,t);
        if(i.z(p.x,p.y)>14&&noise(t/21,u/25,seed)>-.3)mark(p.x,p.y,5,JUNGLE);
      }
    }
  }
  const sources=[e.beach],remaining=e.loot.slice();
  if(i.river)remaining.push(i.river.bridge);
  function paint(origin,target,{width=3,straight=false}={}){
    const routeTo=landRoute(origin,target);
    let p=origin;
    for(const q of routeTo){
      let len=Math.max(1,Math.ceil(dist(p,q)));
      for(let j=0;j<=len;j++){
        const f=j/len,bend=straight?0:Math.sin(f*Math.PI)*Math.sin(f*7+i.seed)*Math.min(7,len*.14);
        let x=p.x+(q.x-p.x)*f+(p.y-q.y)*bend/len,y=p.y+(q.y-p.y)*f+(q.x-p.x)*bend/len;
        if(!shoreWalkable(i,x,y,5)||i.river&&!i.river.dry({x,y},4)){x=p.x+(q.x-p.x)*f;y=p.y+(q.y-p.y)*f}
        mark(x,y,width+3,GROUND);mark(x,y,width,TRAIL);
      }
      p=q;
    }
  }
  function connect(target){
    sources.push(target);remaining.splice(remaining.indexOf(target),1);
  }
  if(e.trails){
    const {ridge,hollow,tower}=e.trails;
    paint(e.beach,e.loot[ridge[0]]);
    for(const trail of [ridge,hollow])for(const [j,k] of trail.entries()){
      if(j)paint(e.loot[trail[j-1]],e.loot[k]);
      if(!sources.includes(e.loot[k]))connect(e.loot[k]);
    }
    if(e.loot[tower].done)paint(e.loot[tower],e.loot[ridge[0]],{straight:true});
  }
  while(remaining.length){
    let target,origin,best=Infinity;
    for(const a of sources)for(const b of remaining)if(dist(a,b)<best){
      best=dist(a,b);origin=a;target=b;
    }
    paint(origin,target);connect(target);
  }
  for(const p of sources)mark(p.x,p.y,12,GROUND);
  // Join the existing trail network without rerouting it through town.
  if(i.gate){
    const inland=sources.filter(p=>p.y<i.gate.y-24);
    paint(i.gate,near(i.gate,inland.length?inland:sources),{width:6});
    mark(i.gate.x,i.gate.y,19,GROUND);
  }
  // Crossings take priority over trail paint. Keep the two banks legible.
  if(i.river){
    const {point,row,limit,tile,bridge}=i.river;
    for(let t=-limit;t<=limit;t++){
      const {lo,hi}=row(t);
      const deck=Math.abs(t-bridge.t)<=bridge.half;
      for(let u=deck?bridge.lo:lo;u<=(deck?bridge.hi:hi);u++){
        const {x,y}=point(u,t),kind=tile(x,y);
        if(kind&&i.z(x,y)>=0)cells[index(x,y)]=kind;
      }
    }
  }
  return (x,y)=>{
    x=Math.round(x);y=Math.round(y);
    const j=index(x,y);
    if(cells[j]===unknown)cells[j]=i.z(x,y)>13&&noise(x/32,y/31,seed+67)>-.22?JUNGLE:GROUND;
    return cells[j];
  };
}
function prepareShore(resume=false){
  const base=here(),i=shoreIsland(base);
  active=i;
  const e=S.land[i.id];
  function expand(p){
    p.x*=LEGACY_SCALE;p.y*=LEGACY_SCALE;
    for(const waypoint of p.route||[])expand(waypoint);
  }
  const generate=e?.version!==2;
  if(generate&&e){
    e.loot.forEach(expand);e.foes.forEach(expand);
    if(resume){S.party.forEach(expand);expand(S.start)}
  }
  if(i.town)i.gate=inlandGate(i,e?.loot||[]);
  if(generate)S.land[i.id]=setupJungle(i,e,resume?S.start:bestBeach(i));
  const shore=currentLand();
  shore.generation=i.generation;shore.shoreScale=i.shoreScale;
  prepareRiver(i,shore,!e);
  if(!e){
    setupRescue(i,shore);
    if(i.generation===2)planTrails(i,shore);
  }
  i.terrain=footpaths(i,currentLand());
  i.obstacles=shoreObstacles(i,currentLand());
  if(resume)for(const m of S.party)m.holdFire??=false;
  if(resume&&i.river){
    const units=[...S.party,...e.foes];
    if(e.rescue?.prisoner)units.push(e.rescue.prisoner);
    for(const unit of units){
      if(!validWaypoints(unit))unit.route=landRoute(unit,unit.route.at(-1));
    }
  }
}
function discoverShore(scouting=true){
  const e=currentLand(),pals=alive();
  // Exploration is stored as a sparse set of brush centers, not pixel data.
  for(const p of pals){
    const x=Math.round(p.x/10),y=Math.round(p.y/10);
    const key=x+','+y;
    if(!active.brushes)active.brushes=new Set(e.explored);
    if(!active.brushes.has(key)){
      active.brushes.add(key);e.explored.push(key);
    }
    for(const l of [...e.loot,...e.cover])if(!l.seen&&spotsSite(p,l)){
      l.seen=true;
      if(scouting)scoutDiscovery(p,l);
    }
  }
  discoverRescue(e,pals);
}
function spotsSite(m,l){return dist(m,l)<(m.role==='scout'?SCOUT_SIGHT.open:LANDMARK_SIGHT)}
// Only the target's footing matters. Explored ground never grants vision.
function concealed(unit){return active.terrain(unit.x,unit.y)===JUNGLE}
function detects(observer,target,sight){
  return observer.hp>0&&dist(observer,target)<=(concealed(target)?sight.jungle:sight.open);
}
function crewSees(p){return S.party.some(m=>detects(m,p,m.role==='scout'?SCOUT_SIGHT:CREW_SIGHT))}
function inSight(foe){return foe.hp>0&&crewSees(foe)}
function sheltered(m){return currentLand().cover.some(p=>dist(m,p)<=COVER)}
function holdPosition(){
  for(const j of selected){
    const m=S.party[j];cancelTreatment(m);m.route=[];m.holding=true;
    if(!m.holdFire||!m.prepared){m.target=null;m.prepared=false}
  }
  shoreTip=false;save();notify('Holding position',1.8);
}
function setHoldFire(hold){
  for(const j of selected)S.party[j].holdFire=hold;
  shoreTip=false;save();notify(hold?'Holding fire • Tap a foe to aim':'Open fire',1.8);
}
function alertBand(idx,focus,stop=true){
  const e=currentLand(),band=e.bands[idx];
  if(band.alert||band.won)return;
  band.alert=true;if(stop)paused=true;shoreTip=false;
  log('Encountered '+band.name+' on '+active.name+'.');
  if(focus){
    if(dist(lead(),focus)>CREW_SIGHT.open)selectUnit(S.party.indexOf(near(focus,alive())));
    resetCamera(false);
  }
  discoverShore();
  notify(band.name+' alerted!',4);
  save();
}
function spotsCrew(foe,pals){
  const spotted=pals.find(m=>m.hp>0&&detects(foe,m,PATROL_SIGHT));
  if(!spotted)return false;
  alertBand(foe.group,spotted);return true;
}
function patrols(e,pals,dt){
  for(const [idx,b] of e.bands.entries()){
    if(b.won||b.alert)continue;
    b.time+=dt*.38;
    let group=e.foes.filter(f=>f.hp>0&&f.group===idx);
    for(const [k,f] of group.entries()){
      if(k===1){
        const aim={x:b.home.x+Math.sin(b.time)*20,y:b.home.y+Math.cos(b.time)*b.patrol*15};
        if(shoreWalkable(active,aim.x,aim.y,3)){
          const step=dt*7*shorePace(f);
          if(shoreClear(active,f,aim)){
            const ratio=Math.min(1,step/Math.max(1,dist(aim,f)));
            f.x+=(aim.x-f.x)*ratio;f.y+=(aim.y-f.y)*ratio;f.route=[];
          }else if(active.river){
            if(!f.route.length)f.route=landRoute(f,aim);
            walkShore(f,step);
          }
        }
      }
      if(spotsCrew(f,pals))return true;
      // Older saves can have an attack queued before the band's first alert.
      if(pals.some(m=>!m.holdFire&&e.foes[m.target]===f)&&inSight(f)){alertBand(idx);return true}
    }
  }
  return false;
}
function victory(e,group){
  const b=e.bands[group];
  if(b.won||e.foes.some(f=>f.hp>0&&f.group===group))return;
  b.won=true;
  const bounty=group===e.rescue?.group?0:28+(b.bonus||0);S.gold+=bounty;S.wins++;
  const msg=b.name+' defeated!'+(bounty?' +'+bounty+' gold':'');
  log(active.name+' • '+msg);notify(msg);
}
// A cutlass does extra damage when another sailor has the far side covered.
function flanking(attacker,target){
  const u=attacker.x-target.x,v=attacker.y-target.y;
  return alive().some(ally=>{
    if(ally===attacker||ally.holdFire||ally.treatment)return false;
    const d=dist(ally,target);
    if(ally.gun?!inReach(ally,target):d>7)return false;
    return u*(ally.x-target.x)+v*(ally.y-target.y)<-.45*Math.hypot(u,v)*d;
  });
}
function battleInfo(){
  const e=currentLand(),visible=e.foes.filter(inSight);
  const count=visible.filter(f=>e.bands[f.group].alert).length;
  if(!visible.length)return '';
  const patrol=paused&&visible.length>count;
  const sight=patrol?'Patrol sight • <span class="em">Open '+PATROL_SIGHT.open+'</span> · <span class="good">Jungle '+PATROL_SIGHT.jungle+'</span>':
    '<span class="em">'+count+(count===1?' foe':' foes')+' in sight</span>';
  if(paused&&selected.length===1&&lead().gun){
    const m=lead(),n=visible.filter(f=>dist(m,f)<=GUN_RANGE).length;
    const state=m.cool?'Reloading '+(Math.ceil(m.cool*10)/10).toFixed(1)+'s':'Ready';
    return '<div class="legend">'+sight+' · '+state+' · '+n+' in range'+
      (n?' · <span class="good">Green clear</span> · <span class="em">Orange blocked</span>':'')+'</div>';
  }
  if(patrol)return '<div class="legend">'+sight+'</div>';
  return count?'<div class="legend">'+sight+' &nbsp; Shield circles block alternate shots. Flank for extra cutlass damage.</div>':'';
}
const scenes={
  grove:['Sacred grove','A bowl of rainwater rests beneath a flowering tree. A chart is folded inside a hollow in its roots.',
    ['Tend the wounded','Share the water and restore the whole crew.','heal'],
    ['Read the bark chart','Mark two unsearched sites instead.','scout']],
  guide:['A trail guide','A guide is heading back to the coast. She will trade her last hour of daylight for news of the sea lanes.',
    ['Ask about the ruins','Mark the main treasure on your island map.','map'],
    ['Ask about the trails','Mark two other unsearched sites instead.','scout']],
  cartographer:['The stranded chart maker','A chart maker has lost his boat. He offers a reward for passage back to your ship.',
    ['Take his survey','Mark the main treasure on your island map.','map'],
    ['Take his coin','Collect 32 gold and search on your own.','coins']],
  camp:['The abandoned camp','A map case hangs over a cold fire. A pistol is wedged under the strap. The leather is splitting and the case is sliding into a ravine. What do you grab?',
    ['Save the chart','Reveal the main treasure and its surroundings.','map'],
    ['Grab the pistol','Arm a sailor. A fully armed crew can sell it for 35 gold.','arm']],
  shrine:['The stone jaguar','A vine-covered jaguar has a pearl in one eye. A carved trail runs along its back.',
    ['Trace the carvings','Reveal two more sites on your island map.','scout'],
    ['Take the pearl','Gain 45 gold. A falling stone costs one health.','risk']],
  merchant:['The spice runner','A trader unrolls a cloth filled with spices. She needs a hand moving her crates.',
    ['Buy two spices','Pay 12 gold and use two spaces in the hold.','spice'],
    ['Carry her crates','Earn 17 gold and learn the location of a nearby site.','help']],
  healer:['Orchid grove','An island herbalist offers to brew a remedy if you leave the orchids in place.',
    ['Share the remedy','Heal everyone, including fallen sailors.','heal'],
    ['Pick the flowers','Collect 32 gold for the blooms.','coins']],
  wreck:['The wreck in the vines','An old hull lies above the high-water line. The first mate spots a purse on deck and a sealed locker below.',
    ['Take the purse','Keep 24 gold and leave the hull intact.','purse'],
    ['Pry the locker open','Find 60 gold. Splinters cost one health.','locker']],
  trap:['Tripwire','A thin line runs across the trail. Something glints under a pile of leaves.',
    ['Disarm the trap','Recover a pistol or sell a spare for 35 gold.','arm'],
    ['Follow the footprints','Find two unsearched sites and collect 20 gold.','tracks']],
  outpost:['A rival’s toll','A lookout lowers a red pennant. A rival crew offers to sell you directions to their hidden cache.',
    ['Buy safe passage','Pay 15 gold. The crew leaves and marks the main treasure.','peace'],
    ['Challenge the crew','Fight three rivals for their purse and a victory reward.','duel']]
};
function encounterHTML(){
  const l=currentLand().loot[S.event],scene=scenes[l.story||l.kind];
  const entries=scene.slice(2).map(([label,info,cmd])=>{
    const locked=cmd==='peace'&&S.gold<15||cmd==='spice'&&(S.gold<12||cargo()>capacity-2);
    return '<button class="decision" data-do="choose-'+cmd+'" '+(locked?'disabled':'')+'><strong>'+label+'</strong><small>'+info+'</small></button>';
  }).join('');
  const fork=l.kind==='camp'?forkText(currentLand()):'';
  return '<p>'+scene[1]+'</p>'+fork+'<div class="vertical">'+entries+button('close','Walk away')+'</div>';
}
function beginEncounter(e,l){
  if(l.kind==='camp')pointAhead(e,l);
  S.event=e.loot.indexOf(l);l.deferred=true;shoreTip=false;
  for(const m of alive())if(dist(m,l)<15){cancelTreatment(m);m.route=[];m.target=null;m.prepared=false}
  save();show('encounter');
}
function markSites(count,main=false){
  const e=currentLand();
  const candidates=e.loot.filter(l=>!l.done&&!l.seen&&(!l.marked||main&&l.kind==='chest'));
  if(!candidates.length){S.gold+=20;return 'All sites known. +20 gold.'}
  let names=[];
  for(let k=0;k<count&&candidates.length;k++){
    const secondary=candidates.filter(p=>p.kind!=='chest');
    const l=main?candidates[0]:near(lead(),secondary.length?secondary:candidates);
    candidates.splice(candidates.indexOf(l),1);
    l.seen=true;l.marked=true;
    e.explored.push(Math.round(l.x/10)+','+Math.round(l.y/10));
    names.push(l.kind==='chest'?'Treasure':'Site');
  }
  return (names.length===1?names[0]:'Two sites')+' marked on the map.';
}
function chooseEvent(cmd){
  const e=currentLand(),l=e.loot[S.event],scene=scenes[l?.story||l?.kind];
  if(modal!=='encounter'||l?.done||!scene?.slice(2).some(a=>a[2]===cmd))return;
  if(cmd==='peace'&&S.gold<15||cmd==='spice'&&(S.gold<12||cargo()>capacity-2))return;
  l.done=true;S.treasure++;exploreSite(l);let msg='',band;
  if(cmd==='arm'){
    const mate=S.party.find(m=>!m.gun);
    if(mate){mate.gun=true;msg=mate.name+' now carries a pistol.'}
    else{S.gold+=35;msg='Sold a spare pistol for 35 gold.'}
  }else if(cmd==='heal'){
    healCrew();msg='The whole crew recovered.';
  }else if(cmd==='map'||cmd==='peace'){
    if(cmd==='peace')S.gold-=15;
    msg=markSites(1,true);
  }else if(cmd==='spice'){
    S.gold-=12;S.cargo[2]+=2;msg='Loaded two crates of spices.';
  }else if(cmd==='duel'){
    band=makeBand(active,e,l,random(active.seed+431),3,'The red pennants');
    active.obstacles=shoreObstacles(active,e);
    const r=random(active.seed+562);
    let enemyCenter=landPoint(active,{x:l.x*.72,y:l.y*.72},9);
    const away=Math.atan2(l.y-lead().y,l.x-lead().x);
    for(let k=0;k<12;k++){
      const a=away+k*TAU/12,p={x:l.x+26*Math.cos(a),y:l.y+26*Math.sin(a)};
      if(shoreWalkable(active,p.x,p.y,9)&&alive().every(m=>dist(p,m)>15)){enemyCenter=p;break}
    }
    const placed=[];
    for(const f of e.foes.filter(f=>f.group===band)){
      const p=freeSpot(active,landPoint(active,{x:enemyCenter.x+int(r,-6,6),y:enemyCenter.y+int(r,-6,6)},5),placed,7);
      Object.assign(f,p);placed.push(f);
    }
    active.img=null;e.bands[band].bonus=35;msg='Challenged the red pennants.';
  }else{
    const gold={coins:32,purse:24,locker:60,risk:45,help:17,tracks:20,scout:0}[cmd];
    S.gold+=gold;msg=gold?'+'+gold+' gold. ':'';
    if(['help','tracks','scout'].includes(cmd))msg+=markSites(cmd==='help'?1:2);
    if(cmd==='risk'||cmd==='locker'){
      const m=near(l,alive());m.hp=Math.max(0,m.hp-1);msg+=m.name+' lost one health.';
      if(!m.hp)incapacitate(m);
    }
  }
  if(l.kind==='grove')pointAhead(e,l);
  log(scene[0]+' • '+msg);closeModal();notify(msg,4);
  if(cmd==='duel')alertBand(band);
  if(!alive().length)embark(true);
  save();
}
