"use strict";
const $=s=>document.querySelector(s), ocean=$('#ocean');
const storageKey='saltwind-v1',goods=['Timber','Coffee','Spices','Pearls'],bases=[8,13,22,32],capacity=24;
let S,isles,active=null,town=null,selected=[],paused=false,modal='',tab='Market',lastFocus,saveOK=true;
let notice='',until=0,travelTip=true,shoreTip=true,fx=[],portMsg='',selectedPort=null;
let lastBattleInfo='',lastObjective='',grouping=false;
const labels=['Sol','Kit','Bo','Nell','Pip','Mar','Juno','Rey','Finn','Lux','Uma','Tess','Ada'];
const hired=(j,gun=false,role=j?'sailor':'captain')=>({name:labels[j],role,gun,xp:0,skill:null,hp:j?3:5,max:j?3:5});
const cargo=()=>S.cargo.reduce((a,b)=>a+b,0);
const here=()=>isles[S.moor];
const alive=()=>S.party.filter(p=>p.hp>0);
function start(seed){
  S={seed,ship:{x:0,y:0,route:[],dir:1},day:1,clock:0,gold:120,party:[hired(0,true),hired(1),hired(2,true),hired(3),hired(4)],cargo:[0,0,0,0],
    moor:null,goal:null,shoal:null,scouted:[],seen:[0,1,2,3],visited:[],legacyCoasts:[],land:{},job:null,log:[],chores:{},treasure:0,wins:0,ashore:false};
  isles=world(seed);active=null;town=null;paused=false;selected=[];fx=[];travelTip=true;shoreTip=true;notice='';
  log('Set sail on the Saltwind with 120 gold and four sailors.');
}
function restore(){
  try{
    let raw=localStorage.getItem(storageKey);
    if(raw){S=JSON.parse(raw);isles=world(S.seed);travelTip=!S.visited.length;
      S.party.forEach((m,j)=>{
        m.role??=j?'sailor':'captain';
        m.xp??=0;m.skill??=null;
        if(S.ashore&&!m.hp)clearOrders(m);
      });
      // A pre-river voyage may have anchored without going ashore.
      S.legacyCoasts??=S.visited.filter(id=>!S.land[id]);
      town=null;active=null;
      if(S.town&&!S.ashore&&here()?.town){
        if(S.town.expedition&&S.land[S.moor])prepareShore();
        prepareTown(S.town);
      }
      else delete S.town;
      if(S.ashore){prepareShore(true);selectAll();paused=true;discoverShore(false)}
      return;
    }
  }catch(e){saveOK=false}
  start(int(Math.random,100000,999999));
}
function save(){
  if(town){
    S.town=copyPos(town.captain);
    if(town.shore)S.town.expedition=true;
  }
  try{localStorage.setItem(storageKey,JSON.stringify(S));saveOK=true}catch(e){saveOK=false}
}
function log(s){S.log.unshift({day:S.day,s});S.log.length=Math.min(50,S.log.length)}
function notify(s,t=3){notice=s;until=performance.now()+t*1000;updateHUD()}
function discover(i){
  if(!S.seen.includes(i.id)){
    S.seen.push(i.id);log('Charted '+i.name+'.');
    notify((i.town?'Port sighted! ':'Land ahead! ')+i.name);
  }
}
function arrive(i){
  S.moor=i.id;S.goal=null;
  if(!S.visited.includes(i.id)){S.visited.push(i.id);log('Reached '+i.name+'.')}
  discover(i);save();updateHUD();
}
function seaFree(x,y){
  return !isles.some(i=>Math.abs(x-i.x)<i.w&&Math.abs(y-i.y)<i.h&&i.z(x-i.x,y-i.y)>-7);
}
function landing(i){
  let a=Math.atan2((S.ship.y-i.y)/i.ry,(S.ship.x-i.x)/i.rx);
  const pts=[];
  for(let j=0;j<48;j++){
    const angle=a+j*TAU/48;
    let e=i.edge(angle,-11);
    let p={x:i.x+e.x+Math.round(Math.cos(angle)*15),y:i.y+e.y+Math.round(Math.sin(angle)*13)};
    if(seaFree(p.x,p.y))pts.push(p);
  }
  return near(S.ship,pts)||{x:i.x,y:i.y+i.bottom+24};
}
function scout(d){
  const a=Math.atan2(S.ship.y-d.y,S.ship.x-d.x);
  const p={x:d.x+Math.round(Math.cos(a)*31),y:d.y+Math.round(Math.sin(a)*26)};
  if(!seaFree(p.x,p.y))return sail({x:d.x,y:d.y});
  sail(p);S.shoal={x:d.x,y:d.y};save();
}
function beachcomb(){
  const {x,y}=S.shoal,id=x+','+y;
  S.shoal=null;
  if(S.scouted.includes(id))return notify('Already searched this sandbar.');
  if(dist(S.ship,{x,y})>42)return;
  S.scouted.push(id);
  const r=random(S.seed+51*x+y);
  let msg;
  if(r()<.34&&cargo()<capacity){
    const j=int(r,0,3);S.cargo[j]++;
    msg='Drift crate! +1 '+goods[j].toLowerCase();
  }else if(r()<.42){
    const gold=int(r,5,21);S.gold+=gold;msg='Coins in the sand! +'+gold+' gold';
  }else{
    const unknown=isles.filter(i=>!S.seen.includes(i.id));
    if(unknown.length){
      const i=pick(r,unknown);discover(i);msg='Found a chart to '+i.name+'!';
    }else msg='Only shells on this sandbar.';
  }
  log(msg);notify(msg,3.8);
}
function sail(p,i){
  if(active||town)return;
  resetCamera(false);travelTip=false;S.moor=null;S.goal=null;S.shoal=null;
  if(i){p=landing(i);S.goal=i.id}
  p={x:clamp(p.x,-W,W),y:clamp(p.y,-H,H)};
  S.ship.route=route(S.ship,p,seaFree,{x:W,y:H},6);
  if(!S.ship.route.length){S.goal=null;notify('No clear passage. Choose another spot.')}
  save();updateHUD();
}
function sailTick(dt){
  const b=S.ship;
  if(!b.route.length)return;
  if(Math.abs(b.route[0].x-b.x)>.15)b.dir=Math.sign(b.route[0].x-b.x);
  const step=dt*66;
  walk(b,step);S.clock+=step;
  while(S.clock>=320){S.day++;S.clock-=320;updateHUD()}
  for(const i of isles)if(dist(b,i)<i.rx+104&&!S.seen.includes(i.id))discover(i);
  if(!b.route.length){
    if(S.shoal){beachcomb();save();updateHUD();return}
    const i=S.goal===null?near(b,isles):isles[S.goal];
    if(i&&(i.z(b.x-i.x,b.y-i.y)> -35||S.goal!==null&&dist(b,i)<i.rx*1.6+45))arrive(i);
    else {S.goal=null;save();updateHUD()}
  }
}
// Town prices follow local supply and demand, with a small daily fluctuation.
function price(i,j){
  let slot=(j+isles.filter(k=>k.town&&k.id<i.id).length)%4;
  let m=[.58,1.44,.94,1.15][slot],r=random(i.seed+j*55+S.day*971);
  let buy=Math.round(bases[j]*(m+r()*.12-.06));
  return {buy,sell:Math.floor(buy*.86),kind:slot===0?'Local specialty':slot===1?'High demand':''};
}
function offer(i){
  let n=random(i.seed+S.day*505),ports=isles.filter(j=>j.town&&j!==i);
  let port=pick(n,ports);
  return {id:port.id,name:pick(n,['sealed letters','a survey map','a medicine bag','a silver compass']),reward:20+Math.ceil(dist(i,port)/16)};
}
function trade(action,j){
  const i=here(),p=price(i,j),o=offer(i);
  let result='';
  switch(action){
    case 'buy':
      if(S.gold<p.buy||cargo()>=capacity)return;
      S.gold-=p.buy;S.cargo[j]++;result='Bought '+goods[j].toLowerCase()+' for '+p.buy+' gold.';break;
    case 'sell':
      if(!S.cargo[j])return;
      S.gold+=p.sell;S.cargo[j]--;result='Sold '+goods[j].toLowerCase()+' for '+p.sell+' gold.';break;
    case 'work':
      if(S.chores[i.id]===S.day)return;
      S.gold+=14;S.day++;S.chores[i.id]=S.day;result='Earned 14 gold for a day on the docks.';break;
    case 'accept':
      if(S.job)return;
      S.job=o;discover(isles[o.id]);result='Delivery accepted. '+isles[o.id].name+' is marked on the chart.';break;
    case 'complete':
      if(!S.job||S.job.id!==i.id)return;
      S.gold+=S.job.reward;result='Delivered '+S.job.name+' for '+S.job.reward+' gold.';S.job=null;break;
    case 'hire':
      result=recruit(j);if(!result)return;
      break;
    case 'equip':
      if(S.gold<40||S.party[j].gun)return;
      S.gold-=40;S.party[j].gun=true;result=S.party[j].name+' now carries a pistol.';break;
    case 'rest':
      if(!S.party.some(needsRest))return;
      S.gold-=Math.min(10,S.gold);S.day++;healCrew(true);result='Everyone is healthy after a night in port.';break;
    default:return;
  }
  if(!['buy','sell'].includes(action))log(result);
  save();portMsg=result;show('port');updateHUD();
}
function shoreWalkable(i,x,y,level=.4){
  return i.z(x,y)>=level&&i.river?.tile(x,y)!==DEEP;
}
// Check the entire sweep, including smoothing, steering and separation steps.
function shoreClear(i,a,b,closed,level=.4){
  if(i.river&&!i.river.clear(a,b,closed))return false;
  const n=Math.max(1,Math.ceil(dist(a,b)/.8));
  for(let k=1;k<=n;k++){
    if(i.z(a.x+(b.x-a.x)*k/n,a.y+(b.y-a.y)*k/n)<level)return false;
  }
  return true;
}
function landPoint(i,p,level=2){
  if(shoreWalkable(i,p.x,p.y,level))return p;
  for(let r=1;r<i.w*2;r+=1){
    for(let k=0;k<12;k++){
      let a=k*TAU/12,x=p.x+Math.sin(a)*r,y=p.y+Math.cos(a)*r;
      if(shoreWalkable(i,x,y,level))return {x,y};
    }
  }
  return i.river?copyPos(currentLand().beach):{x:0,y:0};
}
function freeSpot(i,point,others,gap){
  if(!shoreWalkable(i,point.x,point.y,1.2))point=landPoint(i,point);
  const valid=p=>shoreWalkable(i,p.x,p.y,1.2)&&others.every(o=>dist(o,p)>=gap)
    &&!i.obstacles?.some(o=>onStone(p,o,3))
    &&(!i.river||shoreClear(i,point,p));
  if(valid(point))return point;
  for(let radius=1;radius<35;radius+=1){
    for(let a=0;a<TAU;a+=TAU/24){
      const p={x:point.x+Math.cos(a)*radius,y:point.y+Math.sin(a)*radius};
      if(valid(p))return p;
    }
  }
  return point;
}
function land(){
  if(!here()||town||active)return;
  startExpedition();
  deployParty(S.start);
  notify(active.name+' • Follow the trails',2.6);
}
function startExpedition(){
  prepareShore();
  travelTip=false;
  const i=active,e=currentLand();
  let start=copyPos(e.beach);
  const unsafe=()=>i.obstacles.some(o=>onStone(start,o,3))||e.foes.some(u=>u.hp&&dist(u,start)<PATROL_SIGHT.open+10)
    ||(i.gate&&!landRoute(start,i.gate).length)
    ||(i.river&&(!i.river.dry(start,12)||!landRoute(start,e.beach).length));
  for(let k=0;k<32&&unsafe();k++)start=landPoint(i,i.edge(k*TAU/32,13),13);
  for(const band of e.bands)if(!band.won)band.alert=false;
  for(const f of e.foes){f.route=[];f.pathAge=REPATH_DELAY;delete f.coverTime}
  S.start=start;
  S.party.forEach((p,j)=>Object.assign(p,{cool:.1+j*.1,shield:false,holdFire:false}));
}
function deployParty(origin){
  S.ashore=true;shoreTip=true;paused=false;
  S.party.forEach((p,j)=>{
    const f=freeSpot(active,formation(origin,j,S.party.length),S.party.slice(0,j),5.6);
    clearOrders(p);
    Object.assign(p,f);
    // A tavern hire can join an expedition already in progress.
    p.cool??=0;p.shield??=false;p.holdFire??=false;
  });
  // Reveal the beach or gate without awarding scouting XP on arrival.
  selectAll();discoverShore(false);resetCamera();save();updateHUD();
}
function embark(lost=false){
  if(!active)return;
  S.party.forEach(cancelTreatment);
  finishRescue(currentLand(),lost?'defeated':'abandoned');
  if(lost){
    let fee=Math.floor(S.gold*.1);S.gold-=fee;S.party[0].hp=3;
    let text='Rescued at sea. Lost '+fee+' gold.';log(text);notify(text);
  }
  S.ashore=false;active=null;selected=[];paused=false;fx=[];S.day++;
  resetCamera();save();updateHUD();
}
function formation(p,k,count){
  if(count===1||k===0)return landPoint(active,{x:p.x,y:p.y});
  const a=(k-1)*TAU/(count-1),r=count>6?10:7.5;
  if(active.river){
    const center=landPoint(active,copyPos(p));
    // Keep the formation on the selected bank, or inside a narrow crossing.
    for(let d=r;d>=4;d-=1){
      const q={x:center.x+Math.cos(a)*d,y:center.y+Math.sin(a)*d};
      if(shoreWalkable(active,q.x,q.y,2)&&shoreClear(active,center,q))return q;
    }
    return center;
  }
  return landPoint(active,{x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});
}
function selectAll(){grouping=false;selected=S.party.map((m,j)=>j).filter(j=>S.party[j].hp>0)}
function selectUnit(j,multi=false){
  if(!S.party[j]?.hp)return;
  if(!multi)selected=[j];
  else if(selected.includes(j)){if(selected.length>1)selected=selected.filter(n=>n!==j)}
  else selected.push(j);
  updateHUD();
}
function landRoute(unit,p,closed,level=.4){
  const i=active,ok=(x,y)=>shoreWalkable(i,x,y,level);
  if(!shoreWalkable(i,unit.x,unit.y)||!ok(p.x,p.y))return [];
  const clear=i.generation===2||i.river||level>.4?(a,b)=>shoreClear(i,a,b,closed,level):null;
  if(i.river&&(!shoreClear(i,unit,unit,closed)||!clear(p,p)))return [];
  if(i.generation===2&&i.river){
    if(clear(unit,p))return [copyPos(p)];
    // Try the nearer crossing's bank approaches before expanding the grid
    // along the entire channel. Fall through for coves and winding banks.
    const {bridge,ford,side}=i.river;
    if(side(unit)!==side(p)){
      const cost=c=>dist(unit,c)+dist(c,p);
      const c=closed===BRIDGE?ford:closed===FORD||cost(bridge)<=cost(ford)?bridge:ford;
      const [a,b]=side(unit)===side(c.near)?[c.near,c.far]:[c.far,c.near];
      if(clear(unit,a)&&clear(a,b)&&clear(b,p))return [copyPos(a),copyPos(b),copyPos(p)];
    }
  }
  // route() can stop at its closest cell. Never issue that partial order.
  // Use broad cells in the interior, refining only for narrow approaches.
  // Limit work on disconnected bits of coast. Keep the old grid and tie
  // breaks for trails reconstructed from pre-expansion saves.
  const modern=i.generation===2;
  for(const step of modern?[12,6,3,1]:i.river?[4,2,1]:[2,1]){
    const path=route(unit,p,ok,{x:i.w,y:i.h},step,clear,modern?4000:Infinity);
    if(path.length&&dist(path.at(-1),p)===0)return path;
  }
  return [];
}
function validWaypoints(unit){
  let a=unit;
  for(const b of unit.route){
    if(!shoreClear(active,a,b))return false;
    a=b;
  }
  return true;
}
function walkShore(unit,step){
  if(!unit.route.length)return;
  // A pursuit or a restored order may point at a stale waypoint.
  if(active.river&&!shoreClear(active,unit,unit.route[0])){
    unit.route=landRoute(unit,unit.route.at(-1));
  }
  walk(unit,step);
}
function openSite(e,l){
  return l.seen&&!l.done&&!(e.rescue?.state==='escort'&&l===e.loot[e.rescue.site]);
}
function order(p,multi=false){
  const e=currentLand(),mate=near(p,alive()),foe=near(p,e.foes.filter(inSight)),chest=near(p,e.loot.filter(l=>openSite(e,l)));
  if(selectedMedic()){
    const patient=near(p,S.party.filter(m=>!m.hp));
    if(patient&&dist(patient,p)<4&&(!mate||dist(patient,p)<dist(mate,p))&&(!foe||dist(patient,p)<dist(foe,p))){
      return orderTreatment(S.party.indexOf(patient));
    }
  }
  if(chest&&dist(p,chest)<5&&chest.deferred&&alive().some(m=>dist(m,chest)<9)){
    beginEncounter(e,chest);return;
  }
  if(mate&&dist(mate,p)<4&&(!foe||dist(mate,p)<=dist(foe,p))){
    selectUnit(S.party.indexOf(mate),multi||grouping);return;
  }
  const attack=foe&&dist(foe,p)<6&&(!chest||dist(foe,p)<dist(chest,p));
  if(attack)p=foe;
  else if(chest&&dist(chest,p)<8){p=chest;chest.deferred=false}
  else if(active.gate&&Math.abs(p.x-active.gate.x)<=17&&p.y>=active.gate.y-16&&p.y<=active.gate.y+5)p=active.gate;
  else if(active.z(p.x,p.y)<-4){notify('Choose a spot on the island.');return}
  else if(active.river?.tile(p.x,p.y)===DEEP){notify('Deep water • Find a bridge or ford.',1.8);return}
  moveSelection(p,attack?foe:null);
}
// A direct order to the landing must work even when someone is already there.
function moveSelection(p,foe=null){
  const e=currentLand(),attack=!!foe;
  shoreTip=false;
  let engage=false;
  selected.forEach((id,j)=>{
    let m=S.party[id];if(m.hp<=0)return;
    if(attack&&m.holdFire){
      cancelTreatment(m);
      // Replace a pursuit, but keep a manual move or Hold in force.
      if(m.target!=null&&!m.prepared)m.route=[];
      m.target=e.foes.indexOf(foe);m.prepared=true;return;
    }
    if(attack&&m.gun){
      cancelTreatment(m);
      m.target=e.foes.indexOf(foe);m.holding=false;m.prepared=false;engage=true;
      pursue(m,foe,true);return;
    }
    let path=landRoute(m,attack?foe:formation(p,j,selected.length));
    if(!path.length&&!attack&&j)path=landRoute(m,landPoint(active,copyPos(p)));
    if(!path.length){notify('No clear path there.',1.8);return}
    cancelTreatment(m);
    if(attack||!m.holdFire||!m.prepared){
      m.target=attack?e.foes.indexOf(foe):null;m.prepared=false;
    }
    if(attack)engage=true;
    m.route=path;m.pathAge=0;m.holding=false;
  });
  if(engage)alertBand(foe.group);
  resetCamera(false);save();updateHUD();
}
function findLoot(l){
  if(l.done)return;
  l.done=true;S.treasure++;exploreSite(l);
  let msg;
  if(trailNames[l.kind]&&l.kind!=='chest'){
    msg=trailFind(currentLand(),l);
  }else if(l.kind==='spring'){
    healCrew();msg='Fresh spring! All crew healed.';
  }else if(l.kind==='castaway'&&S.party.length<BERTHS){
    let m=hired(S.party.length);S.party.push({...m,x:l.x,y:l.y,cool:0,route:[],target:null,holdFire:false});msg=m.name+' joined your crew!';
  }else if(l.kind==='cargo'&&cargo()<capacity){
    let count=Math.min(capacity-cargo(),3);S.cargo[l.good]+=count;msg='Recovered '+count+' '+goods[l.good].toLowerCase()+'.';
  }else{
    let gold=l.kind==='chest'?l.gold+25:l.gold;
    S.gold+=gold;msg=(l.kind==='chest'?'Treasure! ':'Found a purse! ')+'+'+gold+' gold';
  }
  log(active.name+' • '+msg);notify(msg);save();
}
function shoreObjective(e){
  return active.gate?gateHUD():rescueHUD(e);
}
function shoreTick(dt){
  if(paused)return;
  const e=S.land[active.id],foes=e.foes.filter(f=>f.hp>0),pals=alive();
  fx=fx.filter(f=>(f.life-=dt)>0);
  if(!pals.length){embark(true);return}
  // Commit a deliberate volley together, before patrols move. A second
  // encounter pause here would consume the first tick after resuming.
  for(const m of pals)if(m.prepared&&!m.holdFire){
    const f=e.foes[m.target];
    if(!f||!inSight(f)){m.target=null;m.prepared=false;continue}
    if(!e.bands[f.group].alert)alertBand(f.group,null,false);
    // Keep an explicit route ahead of pursuit until the sailor arrives.
    if(!m.route.length)m.prepared=false;
  }
  const prisoner=e.rescue?.prisoner,targets=prisoner?[...pals,prisoner]:pals;
  if(patrols(e,targets,dt))return;
  const hostile=foes.filter(f=>e.bands[f.group].alert),visible=hostile.filter(inSight);
  function act(m,targets,bad){
    if(m.hp<=0)return;
    m.cool=Math.max(0,m.cool-dt);m.pathAge=(m.pathAge??REPATH_DELAY)+dt;
    let focus=bad?null:e.foes[m.target];
    if(focus&&focus.hp<=0){
      if(!m.prepared)m.route=[];
      m.target=null;m.prepared=false;focus=null;
    }
    if(m.treatment){
      if(besidePatient(m,S.party[m.treatment.patient]))m.route=[];
      else walkShore(m,dt*19*shorePace(m));
      return;
    }
    if(!bad&&m.holdFire){
      walkShore(m,dt*19*shorePace(m));
      return;
    }
    // Keep the last known route, but don't track a hidden opponent.
    if(focus&&!visible.includes(focus))focus=null;
    let target=focus||autoTarget(m,targets);
    if(bad&&m.coverTime>0)m.coverTime=Math.max(0,m.coverTime-dt);
    else if(target&&(bad||focus&&!m.holding&&!m.prepared))pursue(m,target);
    // Movement orders take precedence. Check the actual firing position
    // after walking, including a step around the edge of a rock.
    if(m.route.length&&(!bad||target)){
      walkShore(m,dt*(bad?8:19)*shorePace(m));
      if(!focus)target=autoTarget(m,targets);
    }
    if(!m.cool&&target&&inReach(m,target)&&(bad||inSight(target))){
      m.cool=m.gun?reloadTime(m,bad):(bad?1.8:1.03);
      const covered=bad&&m.gun&&sheltered(target);
      const blocked=covered&&!target.shield;
      if(covered)target.shield=!target.shield;
      const flank=!bad&&!m.gun&&flanking(m,target);
      if(!blocked)target.hp=Math.max(0,target.hp-(flank?2:1));
      fx.push({x:m.x,y:m.y,tx:target.x,ty:target.y,foe:bad?m:target,gun:m.gun,life:flank?.55:.27,bad,blocked,flank});
      if(bad&&m.gun&&target.hp&&target.gun)seekCover(m,target);
      if(!bad){
        combatHit(m,target);
        if(!target.hp)victory(e,target.group);
      }
      if(!target.hp&&bad&&target!==prisoner){
        incapacitate(target);
        notify(target.name+' is down. '+(S.party.some(canTreat)?'Select a medic, then tap the fallen sailor.':'Rest at a port to recover.'));
      }
      updateHUD();
    }
  }
  for(const m of pals)act(m,visible,false);
  if(prisoner)followGuide(e.rescue,dt);
  for(const m of hostile)act(m,targets,true);
  for(const m of pals)if(m.treatment)updateTreatment(m,hostile,dt);
  // Keep stationary fighters individually selectable even in a melee.
  const fighters=[...pals,...foes];
  for(let j=1;j<fighters.length;j++)for(let k=0;k<j;k++){
    const a=fighters[j],b=fighters[k],d=dist(a,b);
    if(d>=4.75||!a.hp||!b.hp)continue;
    const dx=d?(a.x-b.x)/d:1,dy=d?(a.y-b.y)/d:0;
    const push=Math.min((4.8-d)*.5,dt*12);
    for(const unit of [a,b]){
      const f=unit===a?push:-push;
      const x=unit.x+dx*f,y=unit.y+dy*f;
      if(!unit.holding&&!unit.treatment&&!unit.route.length&&shoreWalkable(active,x,y,1)&&shoreClear(active,unit,{x,y})){
        unit.x=x;unit.y=y;
      }
    }
  }
  if(!alive().length){embark(true);return}
  checkExtraction(e);
  // A step out of a thicket can expose a sailor before the next patrol move.
  for(const f of foes)if(!e.bands[f.group].alert&&spotsCrew(f,targets))return;
  // Save explored ground at the same positions a reload will restore.
  discoverShore();
  if(paused)return;
  if(battleInfo()!==lastBattleInfo||shoreObjective(e)!==lastObjective)updateHUD();
  for(const l of e.loot){
    if(l.done)continue;
    if(e.rescue&&l===e.loot[e.rescue.site]){
      releasePrisoner(e);
      if(paused)return;
      continue;
    }
    const distance=dist(near(l,alive()),l);
    if(l.deferred&&distance>12)l.deferred=false;
    if(distance>6||l.deferred)continue;
    if(scenes[l.kind]){
      if(hostile.some(inSight))continue;
      beginEncounter(e,l);return;
    }
    if(l.kind==='chest'&&e.bands[0]&&!e.bands[0].won)continue;
    if(l.kind==='patrol'&&e.bands.some(b=>!b.won&&dist(l,b.home)<1))continue;
    findLoot(l);
  }
  if(!alive().length)embark(true);
}
const ico=name=>'<i data-icon="'+name+'"></i>';
function icons(root){root.querySelectorAll('[data-icon]').forEach(n=>n.replaceWith(icon(n.dataset.icon)))}
function markup(node,html){
  if(node._html===html)return;
  node._html=html;node.innerHTML=html;icons(node);
}
const button=(a,title,style='soft',disabled=false,label='')=>'<button class="'+style+'" data-do="'+a+'" '+(disabled?'disabled ':'')+(label?'aria-label="'+label+'" title="'+label+'"':'')+'>'+title+'</button>';
const row=(text,sub,buttons='',img='')=>'<div class="row">'+(img?ico(img):'')+'<div class="item"><strong>'+text+'</strong>'+(sub?'<small>'+sub+'</small>':'')+'</div>'+buttons+'</div>';
function updateHUD(){
  document.body.classList.toggle('ashore',!!active);
  document.body.classList.toggle('in-town',!!town);
  const title=S.party[0],ready=S.party.filter(promotionReady);
  const promotion=ready.length?'Promote '+(ready.length===1?ready[0].name:ready.length):'';
  markup($('#health'),Array.from({length:title.max},(_,i)=>ico(i<title.hp?'heart':'empty')).join(''));
  $('#captain').title='Captain '+title.name+' • '+title.hp+'/'+title.max+' health';
  markup($('#resources'),button('log',ico('coin')+S.gold,'coins',false,S.gold+' gold')+
    button('crew',ico('people')+alive().length+'/'+S.party.length+(promotion?'<span class="promote">'+promotion+'</span>':''),
      '',false,alive().length+' healthy out of '+S.party.length+' crew'+(promotion?' • '+promotion:''))+
    button('cargo',ico('crate')+cargo()+'/'+capacity,'',false,cargo()+' of '+capacity+' cargo spaces used')+
    button('log',ico('sun')+'Day '+S.day,'',false,'Voyage day '+S.day));
  markup($('#pause'),ico(paused?'play':'pause'));$('#pause').ariaLabel=paused?'Resume':'Pause';$('#pause').title=paused?'Resume (Space)':'Pause (Space)';
  markup($('#notices'),(paused?button('pause',active?'Paused • Give orders or resume':'Paused • Resume','paused'):'')+(notice?'<div>'+notice+'</div>':''));
  let hint='',controls='';
  $('[data-do=chart]').title=active?'Island map (M)':'Sea chart (M)';
  $('[data-do=chart]').ariaLabel=active?'Island map':'Sea chart';
  if(town){
    hint=townBar();
  }else if(active){
    const medic=selectedMedic();
    const members=S.party.map((m,j)=>{
      const patient=!m.hp&&medic&&!S.party.some(u=>u.treatment?.patient===j);
      return button((patient?'treat-':'select-')+j,
        '<span><i style="--c:'+(j?'#53d4ff':'#ffce42')+'"></i>'+ico(m.gun?'gun':'sword')+'</span>'+roleBadge(m.role)+
        '<div class="hp"><b style="width:'+100*m.hp/m.max+'%"></b></div>',
        'unit'+(selected.includes(j)?' selected':'')+(m.holdFire?' silent':'')+(patient?' patient':'')+(m.treatment?' treating':''),!m.hp&&!patient,
        (patient?'Treat ':'')+(j?'':'Captain ')+m.name+specialty(m)+' • '+m.hp+' HP • '+(m.gun?'Pistol':'Cutlass')+
        (m.holdFire?' • Holding fire':'')+(m.treatment?' • Treating '+S.party[m.treatment.patient].name:''));
    }).join('');
    const held=selected.filter(j=>S.party[j].holdFire).length;
    lastBattleInfo=battleInfo();
    lastObjective=shoreObjective(currentLand());
    const care=treatmentHUD(medic);
    controls=lastObjective+care+(lastBattleInfo||(shoreTip&&!care&&!lastObjective?'<div class="legend">Speed • Tan trails 125% · Open 100% · Dark jungle 70%</div>':''))+
      '<div class="bar plank"><div class="squad">'+button('all','All',selected.length===alive().length?'gold':'soft',false,'Select all crew')+
      button('group','+',grouping?'gold':'soft',false,grouping?'Finish group selection':'Add or remove sailors')+members+'</div>'+
      '<div class="commands">'+button('hold','Hold','soft',false,'Hold position (H)')+
      button('holdfire','Hold Fire','soft',held===selected.length,'Hold Fire (F)')+
      button('openfire','Open Fire',held?'gold':'soft',!held,held===selected.length?'Open Fire (F)':'Open Fire')+
      button('embark','Board ship','soft')+'</div></div>';
  }else if(here()){
    let i=here();
    hint='<div class="bar plank'+(i.town?' moored':'')+'"><div class="loc">'+ico(i.town?'anchor':'palm')+i.name+'</div>'+
      (i.town?button('port',S.job?.id===i.id?'Deliver parcel':'Visit port','gold')+button('town','Enter town'):'')+
      button('land','Go ashore',i.town?'soft':'gold')+'</div>';
  }else if(travelTip){
    hint='<div class="hint">'+ico('cursor')+'Click to sail <span class="dot">•</span> Drag to explore</div>';
  }else if(S.ship.route.length){
    let label=S.shoal?'Sandbar':S.goal==null?'Under sail':(S.seen.includes(S.goal)?isles[S.goal].name:'Unknown coast');
    hint='<div class="bar plank"><div class="loc">'+label+'</div>'+button('stop','Stop')+'</div>';
  }
  markup($('#action'),hint);markup($('#orders'),controls);
  if(town&&!town.map)layoutTown();
}
function jobHTML(i){
  if(!S.job&&!i)return '<p class="small">Visit a port to take a delivery job.</p>';
  const job=S.job||offer(i),dest=isles[job.id],done=job.id===i?.id;
  return row('Deliver '+job.name,'To '+dest.name+' for '+job.reward+' gold',S.job?done?button('complete','Deliver','gold'):button('chart','Show chart'):button('accept','Accept','gold'),'map');
}
function portHTML(i){
  const summary='<div class="summary">'+ico('coin')+'<span>'+S.gold+' gold</span>'+ico('crate')+'<span>'+cargo()+'/'+capacity+'</span>'+ico('sun')+'Day '+S.day+'</div>';
  let content='';
  if(tab==='Market'){
    content='<p class="small">Prices are per unit. Sell local goods at a port with high demand.</p>';
    goods.forEach((g,j)=>{
      const p=price(i,j);
      content+=row(g+' <span class="em">× '+S.cargo[j]+'</span>',p.kind,button('buy-'+j,'Buy '+p.buy,'gold',S.gold<p.buy||cargo()>=capacity,'Buy '+g+' for '+p.buy)+button('sell-'+j,'Sell '+p.sell,'soft',!S.cargo[j],'Sell '+g+' for '+p.sell));
    });
    if(cargo()===capacity)content+='<small>Hold full. Sell some cargo to make room.</small>';
  }
  if(tab==='Jobs'){
    content='<h2>'+(S.job?'Current job':'Courier needed')+'</h2>'+jobHTML(i)+'<h2>Dock work</h2>'+
      row(['Unload a spice ship','Mend fishing nets','Repair a pier','Stack timber'][i.id%4],S.chores[i.id]===S.day?'Come back tomorrow.':'One day of work earns 14 gold.',button('work','Work','gold',S.chores[i.id]===S.day));
  }
  if(tab==='Crew'){
    content=row('Rest at the inn','Restore health and dressings in one day.',button('rest','Rest '+Math.min(10,S.gold),'gold',!S.party.some(needsRest)))+
      recruitmentHTML()+'<h2>Your crew</h2>'+crewHTML(true);
  }
  if(tab==='Equipment')content=crewHTML(true);
  const tabs=town?townServices[town.door].tabs:['Market','Jobs','Crew'];
  const nav=tabs.length>1?'<div class="tabs">'+tabs.map(t=>button('tab-'+t,t,'tab'+(tab===t?' selected':''))).join('')+'</div>':'';
  return summary+nav+content+'<div id="outcome" role="status">'+portMsg+'</div>';
}
function crewHTML(port=false){
  return S.party.map((m,j)=>row(roleBadge(m.role)+(j?'':'Captain ')+m.name+specialty(m),
    m.hp+'/'+m.max+' health • '+(m.gun?'Pistol':'Cutlass')+'<br>'+experienceHTML(m),
    port&&!m.gun?button('equip-'+j,'Pistol 40','soft',S.gold<40):'',m.gun?'gun':'sword')+
    promotionHTML(m,j)).join('');
}
function journal(){
  return '<div class="summary">'+ico('coin')+'<span>'+S.gold+' gold</span>'+ico('anchor')+S.visited.length+'/'+isles.length+' visited</div>'+
    '<div class="line">'+button('guide','How to play')+button('new','New voyage')+'</div>'+
    '<h2>Delivery</h2>'+jobHTML()+'<h2>Voyage record</h2><p class="small">World '+S.seed+' • '+S.treasure+' finds • '+S.wins+' victories</p>'+
    S.log.slice(0,12).map(l=>'<div class="row"><small>Day '+l.day+'</small><div class="item">'+l.s+'</div></div>').join('');
}
function guide(){
  return '<h2>At sea</h2><p>Click water to sail or an island to drop anchor. Click a tiny palm sandbar to search for flotsam. Drag to look around. The compass centers your ship. Use the chart to plot longer routes.</p>'+
    '<h2>Build your fortune</h2><p>Anchor symbols mark ports. Buy local specialties and sell them where demand is high. Jobs pay for deliveries and dock work. A day passes after a long crossing, shore visit or night at the inn.</p>'+
    '<h2>In town</h2><p>Enter town from a moored ship. Tap a road to walk or a roof to visit. Pause to change orders or use Hold to stop. Choose Jungle gate to leave town or Board ship to return to the quay. A jungle expedition costs one day when you board. Rest and dock work each cost a day.</p>'+
    '<p>On the island map, use To gate to send your selection along the route to town. Bring the captain to the gate and use Regroup to call the other sailors. Enter when everyone standing is nearby and combat is over.</p>'+
    '<h2>On foot</h2><p>Gold is your captain, blue is your crew and red marks enemies. Select a dot or crew button, then click a destination or enemy. Pick All to regroup. Follow tan trails to ? encounters and X finds. Tap each bend to stay on the trail or cut across the dark jungle. Trails boost walking speed by 25% and dense jungle slows it by 30% for both sides. The island map shows explored ground. Click it to send your selection ahead. You can return to your ship from anywhere.</p>'+
    '<h2>Specialists</h2><p>Visit port and open Crew. A scout (diamond) spots foes and sites sooner, even in jungle. Weapon range stays the same.</p>'+
    '<p>Select one medic (cross), then tap a fallen sailor or their crew button. The medic walks over and needs '+TREAT_SECONDS+' seconds to restore 1 HP, or 2 seconds with Field surgeon. Moving, attacking, Hold or an alerted foe in striking range interrupts care. Rest at an inn to refill each medic’s single dressing.</p>'+
    '<h2>Veterans</h2><p>Search sites, help defeat enemies or guide a prisoner to safety to earn XP. Scouts earn XP for distant discoveries and medics for completed treatments. At '+PROMOTION_XP+' XP, open Crew to choose one permanent skill.</p>'+
    '<h2>River crossings</h2><p>Deep water blocks movement. Tap the wooden bridge for normal speed or look for pale water and stones. A ford slows both sides to half speed. Both crossings leave you exposed. Scout for guards from the leaves, then tap the far bank beyond your chosen crossing.</p>'+
    '<h2>Rescue at the outpost</h2><p>Reach the pink prisoner unseen, pay nearby guards or defeat them. The prisoner follows the sailor who frees them. Protect them on the way back to the white landing. To beach sends your selection there. Bring the prisoner and a living sailor back for '+RESCUE_REWARD+' gold. Boarding early ends the escort.</p>'+
    '<h2>Scouting</h2><p>Send one sailor ahead and use Hold to watch. The crew shares sightings. A leaf marks a sailor in dense jungle. Pause to see how far guards can spot you. Gold dots mark their reach on open ground and trails. Inside the green dotted line they can spot you even in jungle. Your crew waits until spotted or ordered to attack.</p>'+
    '<h2>Clear shots</h2><p>Pause and select one sailor with a pistol. White dashes show your 34-unit reach and red dashes show enemy range. Up to three enemies in range get firing lines. Green means clear. An orange cross marks the first rock or ruin wall blocking fire in both directions.</p>'+
    '<p>Walk around the stone to shoot. Climb on top and you are exposed. Rivers, plants and small stones let shots through. A shield circle stops every other incoming pistol shot that gets past the rock.</p>'+
    '<p>Tap a visible enemy to pursue and look for a clear angle. Hold stops movement. A gold ring fills as a pistol reloads, then turns into a mint dot. Your crew needs 1.55 seconds, or 1.25 with Marksman. An enemy may duck behind stone during a 2.45-second reload.</p>'+
    '<h2>Ambushes</h2><p>Pause and select a sailor. Tap + to add or remove others, then + again to finish. Hold Fire marks them with two bars. They can move and reload but won’t shoot or swing a cutlass. Tap a visible foe to aim quietly. Guards can still spot you and pause the game.</p>'+
    '<p>Select your shooters and choose Open Fire. Resume for a volley at visible targets. Hold keeps them in place. Sailors without a target defend against alerted foes.</p>'+
    '<p>Attack with a cutlass while another sailor covers the far side to deal double damage. A pistol needs a clear line to help. Wounded sailors recover at an inn. Losing the whole party costs 10% of your gold.</p>'+
    '<h2>Controls</h2><p>Space pauses time so you can issue orders ashore. Use 1–8 to select a sailor, Shift to group them, A for all, H to hold position, F to toggle fire orders, M for the chart, L for the log and Esc to close.</p><div class="line">'+button('close','Back to voyage','gold')+'</div>';
}
function closeModal(){
  $('#backdrop').hidden=true;modal='';if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});else ocean.focus({preventScroll:true});updateHUD();
}
function show(mode){
  const old=modal,box=$('#panel'),previous=box.scrollTop;
  if(!old)lastFocus=document.activeElement;
  modal=mode;let title='',html='',img='log';
  if(mode==='port'){
    if(!here()?.town||active){closeModal();return}
    title=town?town.door:here().name;
    img=town?townSymbols[title]:'anchor';
    const info=town&&townServices[title].info;
    html=info?'<p>'+info+'</p>':portHTML(here());
  }
  if(mode==='crew'){
    title='Your crew';img='people';html='<p class="small">Earn '+PROMOTION_XP+' XP on expeditions to choose a permanent skill. Visit a port to heal, recruit or buy pistols.</p>'+crewHTML();
  }
  if(mode==='cargo'){
    title='Cargo hold';img='crate';html='<p>'+cargo()+' of '+capacity+' spaces used.</p>'+goods.map((g,j)=>row(g,'',S.cargo[j]+' units')).join('')+
      '<p class="small">Buy and sell goods at a port with an anchor marker.</p>';
  }
  if(mode==='log'){title="Captain's log";html=journal()}
  if(mode==='guide'){title='How to play';img='map';html=guide()}
  if(mode==='gate'){
    title='Jungle gate';img='palm';
    html='<p>Follow the road into the jungle with your crew. Return through this gate or board from shore. Boarding ends the expedition and costs one day.</p>'+
      '<div class="line">'+button('close','Stay in town')+button('leave','Leave town','gold')+'</div>';
  }
  if(mode==='abandon'){
    title='Leave the prisoner?';img='anchor';
    html='<p>Boarding now ends the rescue for good. You’ll receive no reward.</p><div class="vertical">'+
      button('close','Continue escort','gold')+button('abandon','Leave the prisoner and board')+'</div>';
  }
  if(mode==='encounter'){
    const event=currentLand().loot[S.event];title=scenes[event.story||event.kind][0];img='palm';html=encounterHTML();
  }
  if(mode==='chart'&&active){
    title=active.name;img='map';
    html='<small>Tap land to send the selected sailors there. Gold marks a discovery, white marks your landing and shields mark cover.</small><canvas id="chart" width="810" height="520" aria-label="Island chart"></canvas><div id="chartInfo"></div>';
  }else if(mode==='chart'){
    title='Sea chart';img='map';selectedPort=S.job?.id??null;
    html='<small>'+(town?'Board your ship to set a course.':'Choose a coast to plot a route.')+' Gold anchors mark ports. Uncharted islands are marked with a question mark.</small><canvas id="chart" width="810" height="520" aria-label="World chart"></canvas><div id="chartInfo"></div>';
  }
  if(mode==='menu'){
    title='Voyage paused';img='pause';
    html='<p class="small">World '+S.seed+' • '+(saveOK?'Saved in this browser':'Browser storage unavailable')+'</p>'+
      '<div class="vertical">'+button('close','Resume','gold')+button('guide','How to play')+button('log',"Captain's log")+button('new','New voyage')+'</div>';
  }
  if(mode==='new'){
    title='New voyage';img='map';
    html='<p>Starting again replaces your current voyage. Enter a world number to replay a map or leave it blank for a new archipelago.</p><label for="seed">World number</label><input id="seed" inputmode="numeric" maxlength="9" placeholder="Random" autocomplete="off"><small>Current world • '+S.seed+'</small><div class="line">'+button('log','Cancel')+button('restart','Set sail','gold')+'</div>';
  }
  box.className=mode==='chart'?'wide':'';
  box.innerHTML='<header>'+ico(img)+'<h1 id="modal-title">'+title+'</h1>'+button('close','x','close',false,'Close')+'</header>'+html;
  icons(box);$('#backdrop').hidden=false;
  box.scrollTop=old===mode?previous:0;
  if(mode==='chart'){if(active)drawLocalChart();else drawChart()}
  if(old!==mode)box.querySelector('.close').focus({preventScroll:true});
  if(mode==='crew'&&!old&&box.scrollHeight>box.clientHeight){
    box.querySelector('.promotion')?.scrollIntoView({block:'nearest'});
  }
}
function pause(){
  if(modal){closeModal();return}
  if(!active&&!town){save();show('menu');return}
  paused=!paused;save();updateHUD();
}
function action(cmd,shift){
  const [a,k,skill]=cmd.split('-'),j=Number(k);
  if(['guide','log','cargo','crew','chart','new'].includes(a)){show(a);return}
  switch(a){
    case 'close':closeModal();break;
    case 'pause':pause();break;
    case 'in':zoomBy(1.22);break;
    case 'out':zoomBy(1/1.22);break;
    case 'home':resetCamera();break;
    case 'stop':S.ship.route=[];S.goal=null;S.shoal=null;save();updateHUD();break;
    case 'town':enterTown();break;
    case 'leave':leaveTown();break;
    case 'gate':enterFromJungle();break;
    case 'regroup':regroupAtGate();break;
    case 'road':if(modal==='chart'&&active?.gate){closeModal();moveSelection(active.gate)}break;
    case 'land':land();break;
    case 'embark':if(active&&currentLand().rescue?.prisoner)show('abandon');else embark();break;
    case 'abandon':if(modal==='abandon'){closeModal();embark()}break;
    case 'ransom':payRansom();break;
    case 'beach':moveSelection(S.start);break;
    case 'camp':{
      const e=currentLand();
      if(modal==='chart'&&e.trails&&e.loot[e.trails.tower].done){
        closeModal();moveSelection(e.loot[e.trails.ridge[0]]);
      }
      break;
    }
    case 'all':selectAll();resetCamera(false);updateHUD();break;
    case 'group':grouping=!grouping;notify(grouping?'Tap sailors to add or remove • + to finish':'Group selected',2);break;
    case 'select':selectUnit(j,shift||grouping);resetCamera(false);break;
    case 'treat':orderTreatment(j);break;
    case 'promote':if(modal==='crew'||modal==='port')promote(j,skill);break;
    case 'hold':if(town)townOrder(null);else holdPosition();break;
    case 'holdfire':setHoldFire(true);break;
    case 'openfire':setHoldFire(false);break;
    case 'choose':chooseEvent(k);break;
    case 'plot':closeModal();sail(null,isles[selectedPort]);break;
    case 'port':if(town)return;tab=S.job?.id===S.moor?'Jobs':'Market';portMsg='';show('port');break;
    case 'tab':tab=k;portMsg='';show('port');$('#panel').scrollTop=0;break;
    case 'restart':{
      const s=$('#seed').value.trim();
      if(s&&!/^[0-9]{1,9}$/.test(s)){$('#seed').setCustomValidity('Use up to nine digits.');$('#seed').reportValidity();break}
      start(s?Number(s):int(Math.random,100000,999999));resetWorld();resetCamera();closeModal();save();break;
    }
    default:if(modal==='port')trade(a,a==='hire'?k:j);
  }
}
document.addEventListener('click',e=>{
  let b=e.target.closest('button');
  if(b?.dataset.do&&!b.disabled)action(b.dataset.do,e.shiftKey);
  else if(e.target===$('#backdrop'))closeModal();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){modal?closeModal():pause();return}
  if(e.target.matches('input'))return;
  if(e.key==='Tab'&&modal){
    const nodes=[...$('#panel').querySelectorAll('button:enabled,input')];
    if(e.shiftKey&&e.target===nodes[0]){e.preventDefault();nodes.at(-1).focus()}
    else if(!e.shiftKey&&e.target===nodes.at(-1)){e.preventDefault();nodes[0].focus()}
    return;
  }
  if(e.code==='Space'&&!e.repeat&&(!modal||modal==='menu')){e.preventDefault();pause();return}
  if(modal||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key.toLowerCase();
  if(k==='l')show('log');
  if(k==='m')show('chart');
  if(town){if(k==='h')townOrder(null);return}
  if(k==='+'||k==='=')zoomBy(1.22);
  if(k==='-')zoomBy(1/1.22);
  if(active){
    if(k==='a'){selectAll();resetCamera(false);updateHUD()}
    const digit=e.code?.match(/^Digit([1-8])$/)?.[1]||k;
    if(/^[1-8]$/.test(digit)){selectUnit(Number(digit)-1,e.shiftKey||grouping);resetCamera(false)}
    if(k==='h')holdPosition();
    if(k==='f'&&!e.repeat)setHoldFire(selected.some(j=>!S.party[j].holdFire));
  }
});
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){save();if((active||town)&&!paused){paused=true;updateHUD()}}
});
