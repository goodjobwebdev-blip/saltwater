// Run from the repository root with Node. The logic tests use a minimal HUD stub.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const storage = { getItem: () => null, setItem() {} };
const controls = new Map();
function querySelector(key) {
  if (!controls.has(key)) controls.set(key, {
    classList: { toggle() {} }, focus() {}, querySelector, querySelectorAll: () => []
  });
  return controls.get(key);
}
const documentStub = {body: querySelector('body'), querySelector, addEventListener(type,fn) { this[type]=fn }};
const game = ['world','game','jungle','trails','rivers','combat','specialists','veterans','rescue','jungledraw','town','townmap','townvisit'].map(name=>fs.readFileSync('dist/'+name+'.js','utf8')).join('\n');
const suite = `
function resetCamera() {}
function layoutTown() { town.map={drawCourse(){}} }
const scale=4,width=800,height=600,ctx={
  save(){},restore(){},translate(){},scale(){},clip(){},setLineDash(){},
  beginPath(){},moveTo(){},lineTo(){},rect(){},arc(){},stroke(){}
};
function poly() {}
function box() {}
function circle() {}
` + tests.toString() + '\ntests();';
new Function("document", "window", "localStorage", "assert", game + '\n' + suite)(
  documentStub, {addEventListener() {}}, storage, assert
);

function tests() {
  let islands=0,worldCount=0,sailFailure=0,lootFailure=0,shipOverlap=0,colonies=0,noLanding=0;
  let rocks=0,walls=0,rescues=0,tolls=0;
  let eligible=0,rivers=0,guarded=0,fallbacks=0,geographyFailures=0;
  // Independently sample the actual smoothed waypoints, including the last
  // segment, so an incomplete route or a corner cut can't pass as arrival.
  function trace(a,b,path=landRoute(a,b)){
    assert(path.length&&dist(path.at(-1),b)===0,'partial route');
    const crossed=new Set();
    for(const end of path){
      const n=Math.max(1,Math.ceil(dist(a,end)*5));
      for(let j=0;j<=n;j++){
        const x=a.x+(end.x-a.x)*j/n,y=a.y+(end.y-a.y)*j/n;
        assert(active.z(x,y)>=0,'off shore');
        const kind=active.terrain(x,y);
        assert.notEqual(kind,DEEP,'cut across deep water');
        if(kind===FORD||kind===BRIDGE)crossed.add(kind);
      }
      a=end;
    }
    return [...crossed];
  }
  function survey(e,spawn){
    const r=active.river;
    if(e.rescue){
      rescues++;
      const {site,group}=e.rescue;
      assert(!active.town&&e.loot[site].kind==='outpost');
      const guards=e.foes.filter(f=>f.group===group);
      assert.equal(guards.length,3);
      for(const f of [guards[0],guards[2]])assert(dist(f,e.loot[site])>PATROL_SIGHT.open);
    }else if(e.loot.some(l=>l.kind==='outpost'))tolls++;
    if(riverEligible(active)){
      eligible++;
      if(!r&&random(active.seed+1002)()<RIVER.chance)fallbacks++;
    }else assert(!r);
    // Validate the full stone footprints as well as both routes to each site.
    for(const o of active.obstacles){
      assert(!onStone(spawn,o,3)&&!onStone(e.beach,o,3));
      for(const p of [...S.party,...e.foes,...e.loot])assert(!onStone(p,o,2),'spawn or objective on stone');
      for(let y=o.y;y<=o.y+o.h;y++)for(let x=o.x;x<=o.x+o.w;x++){
        assert(shoreWalkable(active,x,y)&&active.terrain(x,y)<DEEP,'stone on water or crossing');
      }
      if(o.kind==='wall')walls++;else rocks++;
    }
    const sites=[...e.loot,...e.cover];
    assert.equal(!!active.gate,active.town);
    if(active.gate){
      assert.equal(active.terrain(active.gate.x,active.gate.y),TRAIL);
      sites.push(active.gate);
    }
    if(r){
      rivers++;
      assert(Number.isInteger(e.river));
      assert(r.bridge&&r.ford&&dist(r.bridge,r.ford)>=RIVER.spacing);
      assert(r.dry(e.beach,28)&&e.loot.every(l=>r.dry(l,16)));
      for(const [crossing,kind,closed] of [[r.bridge,BRIDGE,FORD],[r.ford,FORD,BRIDGE]]){
        assert.equal(active.terrain(crossing.x,crossing.y),kind);
        assert(!concealed(crossing));
        assert.deepEqual(trace(crossing.near,crossing.far),[kind]);
        assert.deepEqual(trace(crossing.far,crossing.near),[kind]);
        for(const [a,b] of [[spawn,r.goal],[r.goal,spawn]]){
          assert.deepEqual(trace(a,b,landRoute(a,b,closed)),[kind]);
        }
        sites.push(crossing);
      }
      const watch=e.bands.findIndex(b=>b.name==='Bridge watch');
      if(watch>=0){
        guarded++;
        assert(e.foes.filter(f=>f.group===watch).every(f=>dist(f,r.ford)>PATROL_SIGHT.open));
        assert.deepEqual(trace(spawn,r.ford),[FORD]);
      }
      for(const p of [...S.party,...e.foes]){
        assert(shoreWalkable(active,p.x,p.y));
        assert(!S.party.includes(p)||e.foes.every(f=>!detects(f,p,PATROL_SIGHT)));
      }
    }
    for(const site of sites){
      trace(spawn,site);
      trace(site,spawn);
    }
  }
  function runSea(i){
    sail(null,i);
    for(let k=0;k<2000&&S.ship.route.length;k++)sailTick(1/30);
    if(S.moor!==i.id){sailFailure++;console.log('Route failed',S.seed,i.id,dist(i,S.ship),i.z(S.ship.x-i.x,S.ship.y-i.y));return false}
    assert(!S.ship.route.length);
    assert(seaFree(S.ship.x,S.ship.y));
    return true;
  }
  function walkTo(place){
    townOrder(place);
    for(let k=0;k<300&&town?.destination;k++)townTick(1/30);
    assert(!town?.destination,'unfinished walk');
  }
  function tour(i){
    const before=JSON.stringify(S);
    action('town');
    if(!i.town){assert(!town);return}
    assert.equal(town.plan.seed,i.seed);
    assert.deepEqual(S.town,town.plan.quay);
    for(const {door,label} of town.plan.buildings){
      walkTo({point:door,label});
      assert.equal(modal,'port');
      assert.equal(town.door,label);
      assert.deepEqual(S.town,door);
      closeModal();
      assert.deepEqual(copyPos(town.captain),door);
    }
    walkTo({point:town.plan.quay,exit:'quay'});
    assert(!town);
    assert.equal(JSON.stringify(S),before,'walking changed the voyage');
  }
  start(374994);const geo=isles.map(i=>[i.x,i.y,i.name,i.bottom]);start(374994);assert.deepEqual(geo,isles.map(i=>[i.x,i.y,i.name,i.bottom]));
  runSea(isles[0]);action('port');trade('buy',0);assert.equal(cargo(),1);trade('work');assert.equal(S.day,2);trade('accept');assert(S.job);let expected=S.gold+S.job.reward;
  let end=isles[S.job.id];closeModal();runSea(end);action('port');trade('complete');assert.equal(S.gold,expected);trade('sell',0);assert.equal(cargo(),0);
  trade('hire');assert.equal(S.party.length,6);trade('equip',5);assert(S.party[5].gun);closeModal();
  assert(runSea(isles[1]));land();pause();assert(paused);selectUnit(0);assert.deepEqual(selected,[0]);
  let chapter=S.land[1];order(chapter.loot[0]);assert(S.party[0].route.length);assert(!S.party[2].route.length);pause();assert(!paused);
  selectAll();
  const camp=chapter.loot.find(l=>l.kind==='camp');
  assert(camp.seen&&!chapter.loot[0].seen);
  order(camp);
  for(let f=0;f<250&&!modal&&!paused;f++)shoreTick(1/30);
  assert.equal(modal,'encounter');
  chooseEvent('map');assert(chapter.loot[0].seen);assert(!modal);
  order(chapter.loot[0]);
  for(let f=0;f<1600&&active&&!chapter.loot[0].done;f++){
    if(modal){closeModal();order(chapter.loot[0])}
    if(paused){assert(chapter.bands.some(b=>b.alert));pause()}
    const foe=near(lead(),chapter.foes.filter(m=>m.hp>0&&chapter.bands[m.group].alert&&inSight(m)));
    if(foe&&f%12===0)order(foe);
    if(!foe&&!lead().route.length)order(chapter.loot[0]);
    shoreTick(1/30);
  }
  console.log('Skirmish & loot',S.wins,S.treasure,'crew',alive().length,'sailors');
  assert(S.wins&&chapter.loot[0].done);embark();
  for(let seed=1;seed<=12;seed++){
    start(seed*2395);
    worldCount++;
    const all=isles.slice();
    assert(new Set(all.map(i=>i.name)).size===isles.length);
    for(let i of all){
      islands++;if(i.town)colonies++;
      if(!runSea(i))continue;
      tour(i);
      land();const e=S.land[i.id],spawn=S.start;
      try{survey(e,spawn)}catch(error){
        geographyFailures++;console.error('Geography',S.seed,i.name,error.message);
      }
      assert(active.rx===6*i.rx&&active.ry===6*i.ry);
      assert.equal(e.shoreScale,6);assert.equal(e.generation,2);
      assert(e.trails&&e.trails.hollow.length>=3&&e.trails.ridge.length>=3);
      assert.equal(e.loot[e.trails.tower].kind,'tower');
      assert(!e.loot.some(l=>l.kind==='patrol')||!i.town&&i.rx>55);
      assert.equal(riverEligible(i),!i.town&&i.rx>=55&&i.ry>=30);
      if(e.foes.some(u=>dist(u,spawn)<41))noLanding++;
      assert(e.loot.some(l=>l.kind==='camp'&&l.seen));
      assert(e.loot.length>=5);
      assert.equal(active.terrain(e.beach.x,e.beach.y),TRAIL);
      for(let k=0;k<S.party.length;k++){
        if(S.party.some((m,j)=>j<k&&dist(m,S.party[k])<3))shipOverlap++;
      }
      for(let l of e.loot){
        assert.equal(active.terrain(l.x,l.y),TRAIL);
        let r=landRoute(spawn,l);
        if(!r.length||dist(r.at(-1),l)>3){console.log('unreachable',S.seed,i.id,l.kind);lootFailure++}
      }
      embark();
    }
  }
  console.log({worldCount,islands,colonies,sailFailure,lootFailure,shipOverlap,noLanding});
  console.log({eligible,rivers,guarded,fallbacks,geographyFailures});
  console.log({rescues,tolls});assert(rescues&&tolls);
  console.log({rocks,walls});assert(rocks>0&&walls>0);
  assert.equal(geographyFailures,0);
  assert(guarded>0&&guarded<rivers&&rivers>=eligible*.3&&rivers<=eligible*.5);
  let written="";
  localStorage.getItem=()=>written;
  localStorage.setItem=(key,val)=>written=val;
  function roundTrip(){
    save();
    assert(saveOK);
    assert(written===JSON.stringify(S));const snapshot=written;
    S={};isles=[];active=null;paused=false;
    restore();assert(snapshot===JSON.stringify(S));assert.strictEqual(paused,S.ashore);
  }
  // An old moored save, a wounded crew and a paid rest at the tavern.
  start(941768);assert(runSea(isles[0]));
  S.party[1].hp=0;
  roundTrip();
  assert(!town);
  enterTown();
  const inn=town.plan.buildings.find(b=>b.label==='Tavern');
  walkTo({point:inn.door,label:inn.label});
  action('rest');
  assert.equal(S.party[1].hp,S.party[1].max);
  assert.equal(S.day,2);assert.equal(S.gold,110);
  closeModal();roundTrip();
  assert(!town.destination&&!town.door);
  assert.deepEqual(S.town,inn.door);
  assert.equal(S.day,2);assert.equal(S.gold,110);
  console.log('Verified town visits, boarding, paid rest and idle reloads.');

  function testTownGates(){
    // Independent first landings. Never reuse the previous beach or terrain.
    start(941768);
    for(const port of isles.filter(i=>i.town)){
      let gate;
      for(let k=0;k<4;k++){
        const a=k*TAU/4;
        S.moor=port.id;
        S.ship.x=port.x+2*port.rx*Math.cos(a);
        S.ship.y=port.y+2*port.ry*Math.sin(a);
        delete S.land[port.id];
        land();
        assert.equal(currentLand().shoreScale,6);
        assert(currentLand().loot.every(site=>dist(active.gate,site)>=GATE_CLEARANCE));
        gate??=active.gate;
        assert.deepEqual(active.gate,gate,port.name+' gate moved with landing');
        assert.deepEqual(inlandGate(active,currentLand().loot),gate,port.name+' gate moved on reload');
        trace(S.start,gate);trace(gate,S.start);
        assert.equal(active.terrain(gate.x,gate.y),TRAIL);
        embark();
      }
    }
    console.log('Verified gate and return routes from four beaches at every port in 941768.');

    // A voyage from before the gate may have a discovery at its anchor.
    // The entrance must yield to the saved site, even when it is cleared.
    land();
    const oldSite=currentLand().loot[0];
    Object.assign(oldSite,active.gate,{seen:true,done:true});
    const legacySites=JSON.stringify(currentLand().loot);
    roundTrip();
    assert(dist(active.gate,oldSite)>=GATE_CLEARANCE);
    assert.equal(JSON.stringify(currentLand().loot),legacySites);
    trace(S.start,active.gate);
    const alternate=active.gate;
    roundTrip();
    assert.deepEqual(active.gate,alternate);
    embark();

    function leaveByGate(){
      walkTo({point:town.plan.gate,exit:'gate'});
      assert.equal(modal,'gate');
      action('leave');action('leave');
      assert(active&&!town&&S.ashore);
      assert(alive().every(m=>dist(m,active.gate)<15&&shoreWalkable(active,m.x,m.y)));
    }
    start(941768);assert(runSea(isles[0]));
    enterTown();
    const plan=town.plan;
    leaveByGate();
    const shore=active,e=currentLand(),beach=copyPos(S.start),day=S.day;
    assert.notDeepEqual(beach,active.gate);
    selectUnit(2);
    Object.assign(S.party[0],beach);
    action('gate');assert(!town);
    Object.assign(S.party[0],active.gate);
    S.party[1].hp=0;Object.assign(S.party[1],beach);
    S.party[2].hp=2;Object.assign(S.party[2],beach);
    action('gate');assert(!town);
    assert(shoreObjective(e).includes('Waiting for Bo'));
    action('regroup');
    assert(S.party[2].route.length&&!S.party[1].route.length);
    Object.assign(S.party[2],active.gate);
    // Town islands currently have no guards. Simulate an alerted band out
    // of sight, then a completed encounter with an old target queued.
    e.bands.push({alert:true,won:false,home:beach});
    e.foes.push({...beach,hp:1,group:0,route:[]});
    paused=true;
    action('gate');assert(!town&&active===shore);
    assert(shoreObjective(e).includes('combat'));
    e.bands[0].won=true;e.foes[0].hp=0;
    Object.assign(S.party[0],{target:0,prepared:true,holdFire:true,cool:.9});
    e.loot[0].done=true;e.loot[0].seen=true;
    S.job=offer(here());S.cargo[1]=2;
    const job=S.job,progress=JSON.stringify(e);
    action('gate');action('gate');
    assert.deepEqual(town.plan,plan);
    assert.deepEqual(copyPos(town.captain),plan.gate);
    assert(!active&&!S.ashore&&S.party.every(m=>!m.route.length&&m.target==null&&!m.prepared));
    leaveByGate();
    assert.equal(active,shore);assert.equal(currentLand(),e);
    assert(S.party[0].holdFire&&S.party[0].cool===.9);
    assert.equal(JSON.stringify(e),progress);
    action('gate');
    const tavern=town.plan.buildings.find(b=>b.label==='Tavern');
    walkTo({point:tavern.door,label:tavern.label});
    action('hire-medic');closeModal();roundTrip();updateHUD();
    leaveByGate();
    assert.equal(S.party[1].hp,0);assert.equal(S.party[2].hp,2);
    assert.equal(S.party[5].role,'medic');assert(S.party[5].dressing);
    assert.deepEqual(S.start,beach);assert.equal(S.day,day);
    assert.deepEqual(S.job,job);assert.equal(S.cargo[1],2);assert.equal(S.gold,60);
    assert.deepEqual(currentLand().foes,e.foes);assert.deepEqual(currentLand().loot,e.loot);
    roundTrip();action('gate');
    walkTo({point:tavern.door,label:tavern.label});
    action('rest');action('rest');closeModal();roundTrip();updateHUD();
    assert.equal(S.gold,50);assert.equal(S.day,day+1);
    walkTo({point:town.plan.quay,exit:'quay'});
    action('embark');roundTrip();
    assert(!town&&!active&&S.day===day+2&&S.gold===50);
    console.log('Verified combat lock, regrouping, injuries, hires, saved progress, rest and one shore day.');

    // A site just inside a scout's extended sight is revealed on deployment.
    // Keep the scout's XP and skill unchanged across the gate and reloads.
    start(941768);assert(runSea(isles[0]));enterTown();leaveByGate();
    Object.assign(S.party[1],{role:'scout',xp:PROMOTION_XP,skill:'pathfinder'});
    const scout=S.party[1],site={x:scout.x+LANDMARK_SIGHT+5,y:scout.y,kind:'cache'};
    assert(spotsSite(scout,site)&&!spotsSite(S.party[0],site));
    currentLand().loot.push(site);
    action('gate');roundTrip();updateHUD();leaveByGate();
    assert(currentLand().loot.at(-1).seen);
    roundTrip();
    assert.equal(S.party[1].skill,'pathfinder');
    assert.equal(S.party[1].xp,PROMOTION_XP);
  }
  testTownGates();

  // The coordinate-specific tactical drills below are also regression
  // fixtures for the old generator, down to individual pixels of cover.
  const currentSpec=newShoreSpec;
  const legacySpec=()=>({generation:1,shoreScale:3});
  // A pre-I01 expedition can be saved inside town with a parked shore.
  // Restoring it should keep the old gate, beach, discoveries and crew XP.
  {
    newShoreSpec=legacySpec;
    start(941768);assert(runSea(isles[0]));enterTown();
    walkTo({point:town.plan.gate,exit:'gate'});action('leave');
    newShoreSpec=currentSpec;
    const old=currentLand(),gate=copyPos(active.gate);
    Object.assign(S.party[2],{xp:3,skill:'marksman'});
    action('gate');assert(town?.shore);
    delete old.generation;delete old.shoreScale;
    save();const snapshot=structuredClone(S);
    restore();assert(town?.shore&&town.shore.shoreScale===3);
    assert.deepEqual(town.shore.gate,gate);
    Object.assign(snapshot.land[S.moor],{generation:1,shoreScale:3});
    assert.deepEqual(S,snapshot);
    roundTrip();updateHUD();
    walkTo({point:town.plan.gate,exit:'gate'});action('leave');
    assert.deepEqual(active.gate,gate);
    assert.equal(S.party[2].skill,'marksman');
    assert.equal(S.party[2].xp,3);
    embark();
  }
  newShoreSpec=legacySpec;
  function restoreUnversioned(){
    const snapshot=structuredClone(S);
    delete currentLand().generation;delete currentLand().shoreScale;
    save();restore();
    assert(paused&&active.shoreScale===3);
    assert.deepEqual(S,snapshot);
  }
  start(374994);
  const briar=isles[1];
  assert.equal(briar.name,'Briar Cay');assert(runSea(briar));land();
  const briarLanding=JSON.stringify(S);
  const layout=()=>active.obstacles.map(({kind,x,y,w,h})=>[kind,x,y,w,h]);
  const briarStones=layout();
  const terrain=active.terrain,sites=currentLand().loot.map(copyPos);
  function checkTerrain(){
    assert.deepEqual(layout(),briarStones);
    assert.notEqual(active.terrain,terrain);
    assert.deepEqual(currentLand().loot.map(copyPos),sites);
    for(let y=-active.h;y<=active.h;y++)for(let x=-active.w;x<=active.w;x++){
      assert.equal(active.terrain(x,y),terrain(x,y));
    }
  }
  pause();selectUnit(1);order(currentLand().loot.find(l=>l.kind==='camp'));
  assert(S.party[1].route.length&&!S.party[0].route.length);
  roundTrip();checkTerrain();
  assert(written.length<10000&&!written.includes('"terrain"'));
  assert(S.party[1].route.length&&paused);
  pause();selectAll();order(currentLand().loot.find(l=>l.kind==='camp'));
  for(let n=0;n<200&&!modal;n++)shoreTick(1/30);
  assert.equal(modal,'encounter');chooseEvent('map');
  const explored=currentLand().explored.slice();
  embark();assert(runSea(isles[0]));land();embark();assert(runSea(isles[1]));land();
  checkTerrain();
  assert.deepEqual(currentLand().explored,explored);
  assert(currentLand().loot[0].seen&&currentLand().loot.find(l=>l.kind==='camp').done);

  // Parallel ten-unit stretches just east of the landing on Briar Cay.
  const lanes=[{x:-166,y:79},{x:-166,y:72},{x:-166,y:94}];
  const paces=[1.25,1,.7],shore=currentLand();
  function timeCrossing(units,base){
    const ticks=[0,0,0];
    for(let n=1;n<=60&&ticks.includes(0);n++){
      shoreTick(1/30);
      units.forEach((unit,j)=>{
        if(!ticks[j]&&dist(unit,lanes[j])>=10)ticks[j]=n;
      });
    }
    assert.deepEqual(ticks,paces.map(rate=>Math.ceil(10*30/(base*rate))));
  }
  S.party=S.party.slice(0,3);
  S.party.forEach((m,j)=>Object.assign(m,lanes[j],{gun:false,route:[],target:null}));
  lanes.forEach(({x,y},j)=>{
    for(let dx=0;dx<=10;dx++)assert.equal(active.terrain(x+dx,y),[TRAIL,GROUND,JUNGLE][j]);
    selectUnit(j);order({x:x+14,y});
    assert.deepEqual(S.party[j].route,[{x:x+14,y}]);
  });
  timeCrossing(S.party,19);
  S.party.forEach((m,j)=>Object.assign(m,{x:lanes[j].x+24,route:[]}));
  const guard=shore.foes.find(f=>!f.gun);
  shore.bands=[{alert:true}];
  shore.foes=lanes.map(p=>({...guard,...p,group:0,route:[]}));
  timeCrossing(shore.foes,8);
  // The unalerted patrol uses a separate steering step.
  lanes.forEach((p,j)=>{
    const walker={...guard,...p,group:0};
    const patrol={bands:[{home:p,time:0,patrol:-1}],foes:[{...walker},walker]};
    patrols(patrol,[{x:0,y:0,hp:1}],1/30);
    assert(Math.abs(dist(walker,p)-7*paces[j]/30)<1e-8);
  });
  console.log('Verified Briar Cay terrain, restore, revisit, crew, pursuit and patrol speeds.');

  // Replay the same fresh landing for each approach. Only Bo leaves the beach.
  function scoutAt(x,y){
    S=JSON.parse(briarLanding);prepareShore(true);paused=false;fx=[];
    const land=currentLand(),scout=S.party[2];
    Object.assign(scout,{x,y,cool:0});selectUnit(2);
    assert(land.bands.every(b=>!b.alert));
    assert(alive().every(m=>m===scout||land.foes.every(f=>dist(m,f)>63)));
    return land;
  }
  for(const [y,kind,alert] of [[42,JUNGLE,false],[39,GROUND,true],[36,TRAIL,true]]){
    const land=scoutAt(3,y),captain=land.foes[0];
    assert.equal(active.terrain(3,y),kind);
    assert.equal(Math.round(dist(lead(),captain)),34);
    assert(inSight(captain));
    shoreTick(1/30);
    assert.equal(land.bands[0].alert,alert);assert.equal(paused,alert);
    assert(!land.bands[1].alert);
  }
  // Measure from both sides of each limit with the target on fixed terrain.
  for(const [y,crewRange,patrolRange] of [[42,42,20],[39,63,41],[36,63,41]]){
    const land=scoutAt(3,y),guard=land.foes[0],scout=lead();
    Object.assign(guard,{x:3+patrolRange,y});
    assert(detects(guard,scout,PATROL_SIGHT));
    guard.x+=.1;assert(!detects(guard,scout,PATROL_SIGHT));
    Object.assign(guard,{x:3,y});scout.x=3+crewRange;
    assert(inSight(guard));scout.x+=.1;assert(!inSight(guard));
  }
  {
    const land=scoutAt(3,42);
    order({x:3,y:36});
    for(let n=0;n<20&&concealed(lead())&&!paused;n++)shoreTick(1/30);
    assert(!concealed(lead())&&paused&&land.bands[0].alert);
  }
  {
    const land=scoutAt(9,46),guard=land.foes[0],scout=lead(),mate=S.party[3];
    land.foes=[guard];
    Object.assign(mate,{x:3,y:39});
    assert(dist(scout,guard)<dist(mate,guard)&&concealed(scout)&&!concealed(mate));
    mate.hp=0;shoreTick(1/30);assert(!paused);
    mate.hp=mate.max;shoreTick(1/30);assert(paused&&land.bands[0].alert);
    pause();shoreTick(1/30);assert(!paused);
  }
  {
    const land=scoutAt(20,46);
    assert(concealed(lead())&&dist(lead(),land.foes[0])<20);
    land.foes[0].hp=0;shoreTick(1/30);assert(!paused&&!inSight(land.foes[0]));
    land.foes[0].hp=4;shoreTick(1/30);assert(paused);
  }
  {
    const land=scoutAt(3,42),scout=lead(),hidden=land.foes[3];
    selectUnit(0);assert(inSight(land.foes[0])); // The unselected scout shares vision.
    assert(concealed(hidden)&&dist(scout,hidden)<63&&!inSight(hidden));
    order(hidden);assert.equal(lead().target,null);assert(!paused);holdPosition();
    const cover=copyPos(hidden);land.cover.push(cover);
    discoverShore();assert(cover.seen);
    const explored=land.explored.slice();
    scout.hp=0;assert(!inSight(land.foes[0]));
    scout.hp=scout.max;selectUnit(2);order({x:-40,y:46});
    for(let n=0;n<150&&scout.route.length&&!paused;n++)shoreTick(1/30);
    assert(!paused&&!scout.route.length&&!land.foes.some(inSight));
    assert(cover.seen&&explored.every(key=>land.explored.includes(key)));
  }
  {
    const land=scoutAt(3,42);
    order({x:9,y:46});
    for(let n=0;n<30&&!paused;n++)shoreTick(1/30);
    holdPosition();shoreTick(1/30);
    assert(concealed(lead())&&lead().gun&&dist(lead(),land.foes[0])<GUN_RANGE);
    assert(!paused&&!fx.length&&land.foes.every(f=>f.hp===f.max));
    roundTrip();assert(!currentLand().bands[0].alert);
    pause();selectUnit(2);
    const captain=currentLand().foes[0],before=S.log.length;
    order(captain);
    assert(paused&&currentLand().bands[0].alert);assert.equal(lead().target,0);
    assert.match(battleInfo(),/4 foes in sight/);
    roundTrip();assert(currentLand().bands[0].alert&&!currentLand().bands[1].alert);
    pause();selectUnit(2);order(currentLand().foes[0]);shoreTick(1/30);
    assert(!paused);assert.equal(S.log.length,before+1);
    assert.equal(currentLand().foes[0].hp,captain.hp-1);
    Object.assign(lead(),S.start);shoreTick(1/30);
    assert.equal(battleInfo(),'');assert(!$('#orders').innerHTML.includes('foes in sight'));
    const second=currentLand().foes.find(f=>f.group===1&&f.role!=='Captain');
    Object.assign(lead(),copyPos(second));shoreTick(1/30);
    assert(paused&&currentLand().bands[1].alert);assert.equal(S.log.length,before+2);
    pause();shoreTick(1/30);assert(!paused);
  }
  console.log('Verified Briar Cay scouting, concealment, shared sight, withdrawal, alerts and reloads.');
  // Geometry is independent of canvas pixels or a movement sampling interval.
  {
    const o={x:1,y:1,w:2,h:2};
    for(const [a,b,blocked] of [
      [[0,0],[4,4],true],[[0,2],[2,0],true],[[0,1.999],[2,0],false],
      [[0,1],[4,1],true],[[1,0],[1,4],true],[[.999,0],[.999,4],false],
      [[0,2],[.999,2],false],[[0,0],[0,0],false],[[2,2],[5,2],false]
    ]){
      const p={x:a[0],y:a[1]},q={x:b[0],y:b[1]};
      assert.equal(!!shotBlocker(p,q,[o]),blocked);
      assert.equal(!!shotBlocker(q,p,[o]),blocked);
    }
    const thin={x:.151,y:0,w:.001,h:1},p={x:0,y:0},q={x:4,y:4};
    assert.equal(shotBlocker(p,q,[o,thin]).stone,thin);
    assert.equal(shotBlocker(q,p,[o,thin]).stone,o);
  }
  const behind={x:14,y:74},across={x:14,y:44};
  function duel(a=behind,b=across){
    const e=scoutAt(a.x,a.y),enemy=e.foes[0];
    e.foes=[enemy];e.bands[0].alert=true;
    Object.assign(enemy,b,{cool:0});
    S.party=[lead()];selectAll();discoverShore();
    return enemy;
  }
  for(const [p,q,kind] of [[behind,across,'rock'],[{x:44,y:33},{x:44,y:5},'wall']]){
    const f=duel(p,q),m=lead(),hit=shotBlocker(m,f);
    assert.equal(hit.stone.kind,kind);
    assert.equal(shotBlocker(f,m).stone,hit.stone);
    assert(inSight(f)&&dist(m,f)<GUN_RANGE);
    assert(shoreClear(active,m,f)); // low stone is walkable
    holdPosition();shoreTick(1/30);
    assert.deepEqual(copyPos(m),p);
    assert.deepEqual([m.hp,f.hp,m.cool,f.cool,m.shield,fx.length],[3,4,0,0,false,0]);
    assert(f.route.length&&validWaypoints(f));
    for(let n=0;n<150&&!f.cool;n++)shoreTick(1/30);
    assert(f.cool>0&&inReach(f,m));assert.deepEqual(copyPos(m),p);
  }
  {
    const f=duel(),m=lead();
    assert(sheltered(m));shoreTick(1/30);assert(!m.shield&&!fx.length);
    Object.assign(f,{x:40,y:74});shoreTick(1/30);
    assert(m.shield&&fx.at(-1).blocked&&m.hp===3&&f.cool===2.45);
    f.cool=0;shoreTick(1/30);
    assert(!m.shield&&!fx.at(-1).blocked&&m.hp===2);
  }
  {
    // Both sides prefer a slightly farther exposed target to a blocked one.
    const f=duel(),m=lead();
    const enemy={...f,x:46,y:m.y,cool:10},mate={...m,x:46,y:f.y,cool:10};
    currentLand().foes.push(enemy);S.party.push(mate);
    shoreTick(1/30);
    assert.deepEqual([m.hp,f.hp,mate.hp,enemy.hp],[3,4,2,3]);
    const cutlass={...across,y:39,hp:3,gun:false};
    S.party=[m,cutlass];
    assert(!flanking(cutlass,f));
    Object.assign(m,{x:37,y:65});assert(flanking(cutlass,f));
  }
  {
    // At the start of the tick Bo can shoot past the eastern corner.
    // The pistol becomes ready just as he walks behind it.
    const f=duel({x:21.8,y:64},{x:37.15,y:40.42}),m=lead();
    m.cool=.02;assert(inReach(m,f));
    order({x:12,y:64});shoreTick(1/30);
    assert(shotBlocker(m,f)&&!m.cool&&f.hp===4&&!fx.length);
    assert.deepEqual(m.route.at(-1),{x:12,y:64});
  }
  {
    const f=duel(),m=lead();
    order(f);assert.equal(m.target,0);
    const step=m.route.at(-1);
    assert(step&&validWaypoints(m)&&dist(step,m)<=28&&!shotBlocker(step,f));
    // Keep the target stationary to isolate the ordered shooter's route.
    f.gun=false;f.cool=10;
    for(let n=0;n<100&&!m.cool;n++){
      Object.assign(f,across);shoreTick(1/30);
      if(m.route.length)assert.equal(m.route.at(-1),step);
    }
    assert.equal(f.hp,3);assert(m.cool>0&&dist(m,behind)>4);
  }
  {
    const f=duel(),m=lead();
    order(f);holdPosition();assert(!m.route.length&&m.target===null);
    const mate={...m,x:m.x+4,holding:false};
    S.party.push(mate);shoreTick(1/30);assert.deepEqual(copyPos(m),behind);
    const dest={x:-10,y:74};order(dest);
    for(let n=0;n<10;n++)shoreTick(1/30);
    assert.deepEqual(m.route.at(-1),dest);assert(m.x<behind.x);
  }
  {
    const f=duel(),m=lead(),z=active.z;
    active.z=(x,y)=>Math.abs(x-14)<2&&(y>65||y<50)?z(x,y):-1;
    order(f);assert(!m.route.length);
    shoreTick(1/30);assert.deepEqual(copyPos(m),behind);
    order({x:14,y:81});assert(m.target===null&&m.route.length);
    active.z=z;
    Object.assign(m,{x:14,y:58});assert(active.obstacles.some(o=>onStone(m,o)));
    assert(inReach(m,f)&&inReach(f,m)); // no one-way cover on the crest
  }
  {
    const e=scoutAt(17,66),scout=lead(),captain=e.foes[0];
    holdPosition();shoreTick(1/30);
    assert(concealed(scout)&&inSight(captain)&&shotBlocker(scout,captain));
    assert(!paused&&!e.bands[0].alert&&!fx.length);
    order(captain);assert(paused&&e.bands[0].alert&&scout.route.length);
    holdPosition();pause();shoreTick(1/30);
    assert.deepEqual(copyPos(scout),{x:17,y:66});
    assert(!fx.some(effect=>effect.foe===captain));
  }
  console.log('Verified stone intersections, alternate targets, shields, flanks, scouting, Hold and firing angles.');

  // Two concealed pistol users, with the original patrol and its moving lookout.
  function ambush(){
    const e=scoutAt(24,66),sol=S.party[0],bo=lead(),captain=e.foes[0];
    Object.assign(sol,{x:9,y:46,cool:0});discoverShore();
    assert([sol,bo].every(m=>concealed(m)&&inReach(m,captain)));
    assert(inSight(captain)&&captain.hp===4);
    return {e,sol,bo,captain};
  }
  const fireKey=(repeat=false)=>document.keydown({key:'f',repeat,target:{matches:()=>false}});
  {
    const {e,sol,bo,captain}=ambush(),before=S.log.length;
    pause();fireKey();fireKey(true);
    assert(bo.holdFire&&!sol.holdFire);
    action('group');action('select-0');action('group');
    assert.deepEqual(selected,[2,0]);
    assert.match($('#orders').innerHTML,/Bo .*Holding fire/);
    assert.doesNotMatch($('#orders').innerHTML,/data-do="(openfire|holdfire)" disabled/);
    fireKey();assert(sol.holdFire&&bo.holdFire&&!S.party[1].holdFire);
    order(captain);
    assert([sol,bo].every(m=>m.target===0&&!m.route.length));
    assert(!e.bands[0].alert&&S.log.length===before);
    const frozen=JSON.stringify(S);
    shoreTick(3);assert.equal(JSON.stringify(S),frozen);
    pause();
    for(let n=0;n<40;n++)shoreTick(1/30);
    assert(!paused&&!e.bands[0].alert&&!fx.length&&captain.hp===4);
    assert.deepEqual([copyPos(sol),copyPos(bo)],[{x:9,y:46},{x:24,y:66}]);
    roundTrip();assert(S.party[0].holdFire&&S.party[2].holdFire&&!S.party[1].holdFire);
    selectUnit(0);selectUnit(2,true);
    const land=currentLand(),target=land.foes[0],lines=[];
    ctx.lineTo=(x,y)=>lines.push({x,y});
    zones(active,land,p=>p.x,p=>p.y);
    assert.deepEqual(lines,[copyPos(target),copyPos(target)]);
    action('openfire');shoreTick(1);
    assert(paused&&!land.bands[0].alert&&target.hp===4&&!fx.length);
    restoreUnversioned();pause();shoreTick(1/30);
    const hit=currentLand().foes[0];
    assert.equal(hit.hp,2);assert.equal(fx.length,2);
    assert(fx.every(effect=>effect.foe===hit&&!effect.bad&&effect.gun));
    assert.equal(S.party[0].cool,CREW_RELOAD);assert.equal(S.party[2].cool,CREW_RELOAD);
    assert(!paused&&currentLand().bands[0].alert&&S.log.length===before+1);
  }
  {
    const {sol,bo,captain}=ambush();
    action('all');action('holdfire');assert(alive().every(m=>m.holdFire));
    selectUnit(0);order(captain);selectUnit(2);order(captain);
    fireKey();shoreTick(1/30);
    assert(sol.holdFire&&!bo.holdFire&&captain.hp===3&&fx.length===1&&sol.cool===0);
    selectUnit(0);action('openfire');shoreTick(1/30);assert.equal(captain.hp,2);
  }
  {
    // Separate assignments stay separate when the shooters regroup for release.
    const {e,sol,bo,captain}=ambush(),guard=e.foes[4];
    pause();action('holdfire');order(guard);
    selectUnit(0);action('holdfire');order(captain);
    document.keydown({key:'#',code:'Digit3',shiftKey:true,target:{matches:()=>false}});
    assert.deepEqual(selected,[0,2]);assert.equal(bo.target,4);assert.equal(sol.target,0);
    fireKey();pause();shoreTick(1/30);
    assert.deepEqual([captain.hp,guard.hp,fx.length],[3,1,2]);
  }
  {
    // A direct attack in a mixed selection still engages. Only Sol may fire.
    const {e,sol,bo,captain}=ambush();
    action('holdfire');selectUnit(0,true);order(captain);
    assert(paused&&e.bands[0].alert&&bo.holdFire&&!sol.holdFire);
    pause();shoreTick(1/30);
    assert.deepEqual([captain.hp,bo.cool,sol.cool,fx.length],[3,0,CREW_RELOAD,1]);
  }
  {
    scoutAt(3,42);selectUnit(0);selectUnit(1,true);
    pause();order({x:-115,y:83});action('holdfire');
    const group=S.party.slice(0,2),start=group.map(copyPos);
    assert(group.every(m=>m.route.length&&m.holdFire));
    shoreTick(.5);assert.deepEqual(group.map(copyPos),start);
    pause();shoreTick(1/30);
    assert(group.every((m,j)=>dist(m,start[j])>0&&m.holdFire));
  }
  {
    const e=scoutAt(3,42),bo=lead(),captain=e.foes[0];
    pause();action('holdfire');bo.cool=.2;
    order({x:9,y:46});order(captain);
    assert(bo.route.length&&bo.holdFire&&bo.target===0&&!bo.holding);
    shoreTick(1);assert.deepEqual([bo.x,bo.y,bo.cool],[3,42,.2]);
    pause();for(let n=0;n<8;n++)shoreTick(1/30);
    assert(bo.x>3&&bo.route.length&&!bo.cool&&inSight(captain));
    action('hold');const stopped=copyPos(bo);
    shoreTick(1/30);assert.deepEqual(copyPos(bo),stopped);
    assert(bo.holding&&bo.holdFire&&bo.target===0&&!bo.route.length&&!paused);
    order({x:3,y:36});assert(!bo.holding&&bo.holdFire&&bo.route.length);
    for(let n=0;n<30&&!paused;n++)shoreTick(1/30);
    assert(paused&&e.bands[0].alert&&!concealed(bo)&&!fx.length);
    action('hold');action('openfire');assert(bo.holding&&!bo.holdFire&&!bo.route.length);
  }
  {
    const f=duel(),m=lead();
    action('hold');action('holdfire');order(f);
    assert(m.holding&&m.holdFire&&!m.route.length);
    m.cool=.1;shoreTick(.15);assert.equal(m.cool,0);
    action('openfire');shoreTick(1/30);
    assert(m.holding&&!m.route.length&&shotBlocker(m,f)&&!m.cool&&!fx.length);
    Object.assign(f,{x:40,y:74,cool:1,route:[]});
    m.cool=.3;action('holdfire');shoreTick(.1);action('openfire');shoreTick(.1);
    assert(f.hp===4&&m.cool>0&&!fx.length);
    shoreTick(.11);assert.equal(f.hp,3);assert.deepEqual(copyPos(m),behind);
  }
  {
    // Both weapons suppress automatic attacks. Unassigned sailors defend on release.
    const f=duel({x:9,y:46},{x:14,y:46}),m=lead();
    f.cool=10;S.party.push({...m,x:19,gun:false});selectAll();action('holdfire');
    shoreTick(.1);assert(!fx.length&&f.hp===4&&!flanking(S.party[1],f));
    selectUnit(1);action('openfire');shoreTick(.1);
    assert.equal(f.hp,3);assert.equal(fx.length,1);assert(!fx[0].gun);
    selectUnit(0);action('openfire');shoreTick(.1);assert.equal(f.hp,2);
  }
  {
    // A cutlass order waits to close the distance. Hold prevents pursuit even on release.
    const e=scoutAt(24,66),bo=lead(),captain=e.foes[0];
    bo.gun=false;action('holdfire');order(captain);shoreTick(1/30);
    assert(!bo.route.length&&!e.bands[0].alert&&bo.target===0);
    action('hold');action('openfire');shoreTick(1/30);
    assert(bo.holding&&!bo.route.length&&captain.hp===4);
    order(captain);shoreTick(1/30);assert(bo.route.length&&!bo.holding);
  }
  {
    // A sighting lost before release must not grant an alert, path, marker or shot.
    const {e,bo,captain}=ambush();
    pause();action('holdfire');order(captain);
    Object.assign(captain,{x:150,y:0});e.foes=[captain];e.cover=[];
    assert(!inSight(captain)&&!battleInfo());
    const lines=[];ctx.lineTo=(x,y)=>lines.push({x,y});
    selectUnit(0,true);zones(active,e,p=>p.x,p=>p.y);assert.deepEqual(lines,[]);
    selectUnit(2);zones(active,e,p=>p.x,p=>p.y);assert.deepEqual(lines,[]);
    action('openfire');pause();shoreTick(1/30);
    assert(!paused&&!e.bands[0].alert&&!fx.length&&!bo.route.length&&bo.target===null);
    action('holdfire');order(captain);
    assert(bo.target===null&&!e.bands[0].alert);
  }
  {
    const f=duel(behind,{x:31,y:53}),m=lead();
    action('holdfire');assert(inReach(f,m));shoreTick(1/30);
    const step=f.route[0];
    assert(step&&dist(f,step)<=12&&validWaypoints(f)&&shotBlocker(m,step));
    assert(!active.obstacles.some(o=>onStone(step,o))&&f.cool===ENEMY_RELOAD);
    for(let n=0;n<40;n++){
      if(f.route.length)assert.equal(f.route[0],step);
      shoreTick(1/30);
    }
    assert(shotBlocker(m,f)&&!f.route.length&&f.cool>0);
    roundTrip();pause();
    const guard=currentLand().foes[0];
    for(let n=0;n<120&&guard.cool<2;n++)shoreTick(1/30);
    assert(guard.cool>=2&&inReach(guard,lead())&&!guard.route.length);
  }
  {
    const f=duel(behind,{x:31,y:53}),m=lead(),z=active.z;
    active.z=(x,y)=>dist(f,{x,y})>1?-1:z(x,y);
    action('holdfire');shoreTick(1/30);
    assert(!f.route.length&&!f.coverTime&&f.cool>0);
    active.z=z;
    delete m.holdFire;delete m.prepared;save();restore();
    assert.equal(lead().holdFire,false);pause();shoreTick(1/30);
    assert.equal(currentLand().foes[0].hp,3);
  }
  console.log('Verified ambushes, paused group orders, detection, visibility, volleys, reloads, enemy cover and old saves.');
  start(700230);sail(null,isles[0]);sailTick(1/30);
  roundTrip();assert(S.ship.route.length);
  for(let f=0;f<250&&S.ship.route.length;f++)sailTick(.03);
  assert.equal(S.moor,0);
  action('port');trade('buy',0);trade('accept');closeModal();roundTrip();
  assert.equal(cargo(),1);assert(S.job);
  sail(null,isles[2]);for(let f=0;f<350&&S.ship.route.length;f++)sailTick(.03);
  assert.equal(S.moor,2);land();
  order(S.land[2].foes[0]);
  for(let f=0;active&&f<500;f++){
    shoreTick(1/30);save();assert(saveOK);
    if(f===32){roundTrip();assert(active&&active.id===2);pause();assert(!paused)}
  }
  if(active)embark();
  roundTrip();assert(!active);assert(S.moor===2);
  for(const str of ["cargo","menu","crew","log","guide","new"])show(str);
  closeModal();
  // The old release stored shore coordinates at the same scale as the sea.
  S.land[2]={site:'Rival captain',alarmed:false,loot:[
    {kind:'chest',gold:40,done:true,x:10,y:2},{kind:'spring',done:false,x:-14,y:1}],
    foes:[{hp:0,max:4,x:5,y:1,gun:true,cool:.5,route:[]}]};
  S.ashore=true;S.start={x:4,y:3};
  S.party.forEach((p,k)=>Object.assign(p,{x:4+k,y:3,route:[{x:5,y:4}],target:null}));
  const seed=S.seed,gold=S.gold,job=S.job;
  save();restore();
  assert(active&&paused);assert.equal(S.seed,seed);assert.equal(S.gold,gold);assert.deepEqual(S.job,job);
  assert.equal(S.start.x,12);assert.equal(S.party[0].route[0].y,12);
  assert.equal(currentLand().loot[0].x,30);assert(currentLand().loot[0].done);
  assert.equal(currentLand().foes[0].hp,0);assert(currentLand().bands[0].won);
  roundTrip();assert.equal(S.start.x,12);
  console.log('Legacy shore save migrated once with cargo, crew and finds intact.');
  const saved=JSON.stringify(S);
  let choices=0;
  for(const [kind,scene] of Object.entries(scenes))for(const choice of scene.slice(2)){
    S=JSON.parse(saved);prepareShore(true);paused=false;selectAll();
    const e=currentLand(),l=e.loot[1];
    l.kind=kind;l.seen=true;
    beginEncounter(e,l);
    assert.equal(modal,'encounter');
    const before=S.treasure;
    chooseEvent(choice[2]);assert.equal(S.treasure,before+1);
    assert(!modal&&l.done);
    chooseEvent(choice[2]);assert.equal(S.treasure,before+1);
    if(choice[2]==='duel'){
      assert(paused);assert.equal(e.foes.filter(f=>f.hp>0).length,3);
      assert.equal(e.bands.at(-1).bonus,35);
      assert(e.foes.every(f=>!active.obstacles.some(o=>onStone(f,o))));
    }
    choices++;
  }
  console.log('Verified',choices,'choices with single-use rewards.');
  // A stationary pistol user in cover blocks the first shot and takes the second.
  S=JSON.parse(saved);prepareShore(true);paused=false;
  const e=currentLand();
  e.loot.forEach(l=>l.done=true);
  e.bands=[{alert:true,won:false,name:'Raiders',home:{x:20,y:0}}];
  e.foes=[{x:20,y:0,group:0,gun:true,hp:3,cool:0,route:[]}];
  e.cover=[{x:0,y:0}];
  S.party.forEach((p,k)=>Object.assign(p,{x:0,y:0,hp:k?0:5,gun:false,route:[],cool:0,shield:false,target:null}));
  selectAll();
  shoreTick(.03);assert.equal(S.party[0].hp,5);assert(fx.at(-1).blocked);
  e.foes[0].cool=0;shoreTick(.03);assert.equal(S.party[0].hp,4);
  e.foes[0].x=5;e.foes[0].cool=5;
  assert(!flanking(S.party[0],e.foes[0]));
  Object.assign(S.party[1],{x:11,y:0,hp:3,gun:false,cool:5});
  assert(flanking(S.party[0],e.foes[0]));shoreTick(.03);assert.equal(e.foes[0].hp,1);
  order({x:20,y:15});holdPosition();assert(!S.party[0].route.length);
  roundTrip();assert(currentLand().bands[0].alert);
  console.log('Verified cover, flanking, hold and a live combat save.');
  console.log('Resume at sea, port, in combat, and after return passed.');
  // Sail directly from the start. No campaign state or patrols are moved
  // for this playthrough, including the trip home after a mid-ford reload.
  function driftwood(){
    start(52690);assert(runSea(isles[1]));land();
    assert.equal(active.name,'Driftwood Atoll');
    assert.equal(currentLand().bands.at(-1).name,'Bridge watch');
  }
  driftwood();
  const firstRiver=active.river,firstTerrain=active.terrain;
  function sameRiver(){
    assert.notEqual(active.river,firstRiver);
    for(const key of ['bridge','ford'])assert.deepEqual(active.river[key],firstRiver[key]);
    for(let y=-active.h;y<=active.h;y++)for(let x=-active.w;x<=active.w;x++){
      assert.equal(active.terrain(x,y),firstTerrain(x,y));
    }
  }
  driftwood();sameRiver();
  const freshRiver=JSON.stringify(S);
  function stepSafely(){
    const units=[...alive(),...currentLand().foes],before=units.map(copyPos);
    shoreTick(1/30);
    units.forEach((unit,j)=>{
      assert(dist(before[j],unit)<1.3,'jumped a bank');
      assert(active.river.clear(before[j],unit));
      assert.notEqual(active.terrain(unit.x,unit.y),DEEP);
    });
  }
  function finishMove(){
    for(let n=0;n<1500&&!paused&&!modal&&alive().some(m=>m.route.length);n++)stepSafely();
    assert(!paused&&currentLand().bands.every(b=>!b.alert));
    assert(modal||alive().every(m=>!m.route.length));
  }
  const go=p=>{order(p);finishMove()};
  assert(!currentLand().foes.some(inSight));
  selectUnit(2);go(currentLand().loot[1]);chooseEvent('coins');
  go({x:-108,y:11});
  assert(concealed(lead())&&currentLand().foes.some(inSight));
  assert(S.party.every((m,j)=>j===2||dist(m,S.start)<10));
  holdPosition();go({x:-114,y:-59});
  assert(!currentLand().foes.some(inSight));
  selectAll();go({x:-107,y:-73});
  order({x:-64,y:-73});
  for(const m of alive())assert.deepEqual(trace(m,m.route.at(-1),m.route),[FORD]);
  const orders=JSON.stringify(S.party);
  order({x:-80,y:-35});assert.match(notice,/Deep water/);assert.equal(JSON.stringify(S.party),orders);
  for(let n=0;n<150&&shorePace(lead())!==.5;n++)stepSafely();
  assert.equal(shorePace(lead()),.5);
  assert(!concealed(lead())&&lead().route.length);
  roundTrip();sameRiver();assert(written.length<15000&&!written.includes('"terrain"'));
  pause();finishMove();assert(alive().every(m=>m.x>-78));
  go(currentLand().loot[3]);assert.equal(modal,'encounter');chooseEvent('peace');
  assert(currentLand().loot[3].done);
  roundTrip();pause();go({x:-66,y:-73});go({x:-110,y:-73});
  assert(alive().every(m=>m.x<-98));
  embark();land();sameRiver();assert(currentLand().loot[3].done);
  console.log('Driftwood Atoll • scouted guards, crossed at the ford, reloaded and returned.');

  // Isolate each steering system on the same real river.
  function drill(start,end,alert){
    S=JSON.parse(freshRiver);prepareShore(true);paused=false;fx=[];
    const land=currentLand();
    land.loot.forEach(l=>l.done=true);
    land.bands=[{name:'Test patrol',alert,home:copyPos(end),time:0,patrol:1}];
    land.foes=[{...land.foes[1],...end,group:0,gun:false,cool:99,route:[]}];
    S.party=[{...S.party[1],...start,gun:false,cool:99,route:[],target:null}];selectAll();
    return land.foes[0];
  }
  for(const [c,rate] of [[firstRiver.ford,.5],[firstRiver.bridge,1]]){
    const fighter=drill(c,c.far,true),before=copyPos(lead());
    order(c.far);stepSafely();
    assert(Math.abs(dist(before,lead())-19*rate/30)<1e-8);
    Object.assign(lead(),c.near,{route:[]});Object.assign(fighter,copyPos(c),{route:[]});
    stepSafely();assert(Math.abs(dist(c,fighter)-8*rate/30)<1e-8);
  }
  // The endpoints and midpoint are dry, but a tiny part of the diagonal
  // clips the deep cell at (-96,18) just before reaching the deck.
  const a={x:-96.7,y:18},b={x:-95.7,y:20};
  assert([a,b,{x:-96.2,y:19}].every(p=>shoreWalkable(active,p.x,p.y)));
  assert(!shoreClear(active,a,b)&&!shoreClear(active,b,a));
  trace(a,b);
  const west={x:-97,y:0},east={x:-69,y:0};
  {
    const f=drill(west,east,true),m=lead();
    for(const u of [m,f])Object.assign(u,{gun:true,cool:0});
    assert(!shoreClear(active,m,f)&&!shotBlocker(m,f)&&!shotBlocker(f,m));
    assert.equal(GUN_RANGE,34);
    assert(inReach(m,{...f,x:west.x+34})&&!inReach(m,{...f,x:west.x+34.001}));
    assert(!inReach(m,{...f,hp:0})&&!inReach({...m,hp:0},f));
    order(f);assert(!m.route.length);stepSafely();
    assert.deepEqual([m.hp,f.hp,m.cool,f.cool,fx.length],[2,1,1.55,2.45,2]);
    assert.equal(gunProgress(m,false),0);assert.equal(gunProgress(f,true),0);
    shoreTick(.775);assert.equal(gunProgress(m,false),.5);
    assert(Math.abs(gunProgress(f,true)-.775/2.45)<1e-9);
    const reload=[m.cool,f.cool];
    pause();shoreTick(1);assert.deepEqual([m.cool,f.cool],reload);
    roundTrip();
    const foe=currentLand().foes[0];assert.deepEqual([lead().cool,foe.cool],reload);
    pause();shoreTick(.77);assert(foe.hp&&lead().cool>0);
    shoreTick(.01);assert.equal(foe.hp,0);assert.equal(lead().cool,1.55);
    shoreTick(1.56);assert.equal(gunProgress(lead(),false),1);
    console.log('Verified two-way fire over deep water, exact range, reload, pause, restore and readiness.');
  }
  const enemy=drill(west,east,false);
  assert(!shoreClear(active,west,east));
  assert(!landRoute(west,{x:-80,y:0}).length);
  order(enemy);assert(paused&&lead().target===0);
  assert.deepEqual(trace(west,east,lead().route),[BRIDGE]);
  pause();let met=false;
  for(let n=0;n<500&&!met;n++){stepSafely();met=dist(lead(),enemy)<=6}
  assert(met);
  const pursuer=drill({x:-92,y:-35},{x:-68,y:-35},true);
  let waded=false;
  for(let n=0;n<1000&&dist(lead(),pursuer)>6;n++){
    stepSafely();if(shorePace(pursuer)===.5)waded=true;
  }
  assert(waded&&dist(lead(),pursuer)<=6);
  const sentry=drill(S.start,west,false),patrol=currentLand();
  patrol.foes.unshift({...sentry,x:-120});
  patrol.bands[0].home=east;
  let crossed=false;
  for(let n=0;n<600;n++){
    stepSafely();
    if(active.terrain(sentry.x,sentry.y)===BRIDGE)crossed=true;
  }
  assert(crossed);
  // Separation cannot push a stationary sailor over the lip of the bank.
  drill({x:-92.6,y:0},east,false);
  S.party.push({...lead(),x:-93.2});currentLand().foes=[];
  stepSafely();assert.equal(lead().x,-92.6);
  // A stale saved segment must be replanned before the first frame.
  drill(west,east,true);lead().route=[east];save();restore();
  assert.deepEqual(trace(west,east,lead().route),[BRIDGE]);
  console.log('Verified bridge and ford speeds, pursuit, attacks, patrols, separation and route repair.');

  // Emulate version 2 saved both ashore and at anchor before a first landing.
  start(52690);assert(runSea(isles[1]));delete S.legacyCoasts;
  save();restore();land();assert(!active.river&&!currentLand().river);
  const oldTerrain=active.terrain,oldLoot=JSON.stringify(currentLand().loot);
  delete S.legacyCoasts;save();restore();assert(paused&&!active.river);
  assert.equal(JSON.stringify(currentLand().loot),oldLoot);
  embark();land();assert(!active.river);
  for(let y=-active.h;y<=active.h;y++)for(let x=-active.w;x<=active.w;x++){
    assert.equal(active.terrain(x,y),oldTerrain(x,y));
  }
  console.log('Verified pre-P03 landings remain river-free on restore and revisit.');

  // A real two-leg voyage. Don't move any fighters or edit the island for
  // the three approaches, either crossing, or the save in the ford.
  {
    function turtle(){
      start(941768);
      for(const name of ['Emerald Bay','Turtle Atoll'])assert(runSea(isles.find(i=>i.name===name)));
      land();
      assert.deepEqual(S.start,{x:-108,y:-123});
      assert.deepEqual(copyPos(active.river.ford),{x:89,y:-57});
      const e=currentLand(),r=e.rescue;
      assert.equal(r.state,'held');assert(!r.known&&!r.prisoner);
      assert.deepEqual(copyPos(e.loot[r.site]),{x:147,y:-18});
      assert.equal(e.foes.filter(f=>f.group===r.group).length,3);
      return e;
    }
    const mission=()=>currentLand().rescue;
    const guards=()=>currentLand().bands[mission().group];
    const post=()=>currentLand().loot[mission().site];
    const tick=()=>shoreTick(1/30);
    function untilPause(){
      for(let n=0;n<1000&&active&&!modal&&!paused;n++)tick();
      assert(active&&!modal&&paused);
    }
    function approach(method){
      turtle();
      if(method!=='fight'){selectUnit(2);setHoldFire(true)}
      order(post());untilPause();
      assert(mission().known&&!guards().alert);
      assert.match(S.log[0].s,/Found a prisoner/);
      assert.match(rescueHUD(currentLand()),/Pay 25 gold/);
      if(method==='pay'){
        S.gold=24;action('ransom');assert.equal(S.gold,24);assert(!guards().won);
        S.gold=120;action('ransom');action('ransom');
        assert.equal(S.gold,95);assert(guards().won&&!S.wins);
        roundTrip();action('ransom');assert.equal(S.gold,95);
      }
      if(method==='fight'){
        order({x:142,y:7});pause();
        for(let n=0;n<700&&!guards().won;n++){
          tick();
          if(paused)pause();
          const target=near(lead(),currentLand().foes.filter(f=>f.group===mission().group&&inSight(f)));
          if(target&&n%15===0)order(target);
          if(paused)pause();
        }
        assert(guards().won&&S.wins===1);
        assert.equal(S.gold,120,'no bounty for killing the guards');
        selectAll();order(post());
      }else pause();
      untilPause();
      assert.equal(mission().state,'escort');
      assert.deepEqual(copyPos(mission().prisoner),copyPos(post()));
      assert(dist(S.party[mission().guide],post())<=6);
      assert.equal(S.gold,method==='pay'?95:120);assert.equal(S.treasure,0);
      if(method==='sneak'){
        assert(!guards().alert&&!guards().won&&S.party[2].holdFire);
        assert.match(S.log[0].s,/freed the prisoner unseen/);
      }
    }
    function returnTrip(crossing,reload){
      const xp=S.party.map(m=>m.xp);
      xp[mission().guide]+=3;
      const gold=S.gold,seen=new Set();
      selectUnit(mission().guide);
      if(crossing===BRIDGE)order(active.river.bridge.near);
      else action('beach');
      const frozen=JSON.stringify(S);
      tick();assert.equal(JSON.stringify(S),frozen);
      pause();
      let restored=false;
      for(let n=0;n<1600&&mission().prisoner;n++){
        const p=mission().prisoner,from=copyPos(p),tile=active.terrain(p.x,p.y);
        assert.equal(S.gold,gold);
        if(tile===BRIDGE||tile===FORD){
          seen.add(tile);
          assert.equal(shorePace(p),tile===FORD?.5:1);
          if(reload&&!restored){
            assert(p.route.length&&S.party[mission().guide].route.length);
            restoreUnversioned();assert(!written.includes('"terrain"'));
            assert.equal(mission().guide,2);assert(S.party[2].holdFire);
            assert.deepEqual(copyPos(mission().prisoner),from);
            pause();restored=true;continue;
          }
        }
        tick();
        assert(dist(from,p)<=17*terrainPace[tile]/30+1e-8,'prisoner jumped or exceeded terrain speed');
        assert(shoreClear(active,from,p)&&shoreWalkable(active,p.x,p.y),'invalid escort step');
        if(modal){
          assert.equal(currentLand().loot[S.event].kind,'camp');
          closeModal();action('beach');
        }
        if(crossing===BRIDGE&&seen.has(BRIDGE)&&!lead().route.length)action('beach');
        assert(!paused);
        if(!mission().prisoner)assert(dist(p,S.start)<=BEACH_RADIUS&&alive().some(m=>dist(m,S.start)<=BEACH_RADIUS));
      }
      assert.equal(restored,reload);assert.deepEqual([...seen],[crossing]);
      assert.equal(mission().state,'saved');
      assert.equal(S.gold,gold+75);assert.equal(S.treasure,1);
      assert.match(S.log[0].s,/safe at the beach/);
      assert.deepEqual(S.party.map(m=>m.xp),xp);
      roundTrip();pause();tick();embark();roundTrip();land();
      assert.equal(mission().state,'saved');assert(!mission().prisoner&&post().done);
      assert.equal(S.gold,gold+75);assert.equal(S.treasure,1);
      assert.equal(S.log.filter(l=>l.s.includes('safe at the beach')).length,1);
      finishRescue(currentLand(),'saved');
      assert.deepEqual(S.party.map(m=>m.xp),xp);
    }
    approach('sneak');
    const released=JSON.stringify(S);
    returnTrip(FORD,true);
    approach('fight');returnTrip(FORD,false);
    approach('pay');returnTrip(BRIDGE,false);
    console.log('Turtle Atoll • stealth, combat, ransom, ford reload, bridge and single extraction reward passed.');

    function resumeEscort(){
      written=released;active=null;restore();
      assert(paused&&mission().prisoner);
    }
    resumeEscort();
    action('embark');assert.equal(modal,'abandon');action('close');
    assert(active&&mission().prisoner&&paused);
    action('embark');action('abandon');
    assert(!active);roundTrip();land();
    assert(S.party.every(m=>m.xp===0));
    assert.equal(mission().state,'abandoned');assert(!mission().prisoner&&post().done);
    assert.equal(S.gold,120);assert.equal(S.treasure,0);
    resumeEscort();
    S.party.forEach(m=>m.hp=0);pause();tick();
    assert(!active);roundTrip();land();
    assert.equal(mission().state,'defeated');assert(!mission().prisoner);
    assert.equal(S.gold,108);assert.equal(S.treasure,0);

    // Put the prisoner closer to a ready pistol than the scout. An individual
    // shot from a covering sailor can stop it while Bo heads for the beach.
    function lastShot(){
      resumeEscort();
      const p=mission().prisoner,f=currentLand().foes.find(f=>f.group===mission().group);
      Object.assign(f,{x:p.x+9,y:p.y,cool:0,hp:1});
      p.hp=1;pause();tick();assert(paused&&guards().alert);
      return f;
    }
    lastShot();pause();tick();assert.equal(mission().state,'lost');
    assert(!mission().prisoner&&S.party.length===5&&S.gold===120&&!S.treasure);
    roundTrip();embark();land();assert.equal(mission().state,'lost');
    const attacker=lastShot(),scout=S.party[2];
    selectUnit(2);action('beach');
    Object.assign(S.party[0],{x:140,y:-31,cool:0});
    selectUnit(0);holdPosition();setHoldFire(true);order(attacker);setHoldFire(false);
    assert(attacker.hp&&scout.route.length&&S.party[0].prepared&&paused);
    pause();tick();
    assert(!attacker.hp&&mission().prisoner.hp===1&&mission().guide===2&&scout.route.length);
    resumeEscort();
    S.party[2].hp=0;pause();tick();
    assert.notEqual(mission().guide,2);assert(dist(post(),mission().prisoner)<1);

    // Leaving before release keeps the captive and all guard indices.
    const original=turtle();selectUnit(2);order(post());untilPause();
    const count=original.foes.length;
    embark();roundTrip();land();
    assert.equal(mission().state,'held');assert.equal(currentLand().foes.length,count);
    assert(!mission().prisoner&&mission().known);
    // A pre-P06 outpost on exactly this seed must keep its old choice.
    const landSave=currentLand();
    landSave.foes=landSave.foes.filter(f=>f.group!==mission().group);
    landSave.bands.pop();delete landSave.rescue;
    roundTrip();embark();land();assert(!currentLand().rescue);
    console.log('Verified abandonment, defeat, prisoner death, covering fire, guide replacement and old outposts.');

    // At Pearl Isle a smoothed segment can skim the surf near (126, -20).
    // Walk the actual follower steps between waypoints, with no combat.
    start(2395);assert(runSea(isles.find(i=>i.name==='Pearl Isle')));land();
    assert.deepEqual(S.start,{x:149,y:-15});
    const guide=S.party[0],escort={guide:0,prisoner:{...copyPos(post()),route:[]}};
    Object.assign(guide,copyPos(post()),{route:landRoute(post(),S.start)});
    for(let n=0;n<1000&&dist(escort.prisoner,S.start)>BEACH_RADIUS;n++){
      const before=copyPos(escort.prisoner);
      walkShore(guide,19*shorePace(guide)/30);followGuide(escort,1/30);
      assert(shoreClear(active,before,escort.prisoner),'escort stepped off the coast');
    }
    assert(dist(escort.prisoner,S.start)<=BEACH_RADIUS);
    console.log('Verified Pearl Isle escort around the shoreline.');
  }

  // Port and tavern use the same berth and gold checks. No UI is needed
  // for the transaction, and old rosters don't gain a specialist on reload.
  {
    start(374994);assert(runSea(isles[0]));
    S.party.forEach(m=>delete m.role);save();restore();
    assert.deepEqual(S.party.map(m=>m.role),['captain','sailor','sailor','sailor','sailor']);
    action('port');action('tab-Crew');
    const offers=portHTML(here());
    for(const text of ['Hire sailor for 35 gold','Hire scout for 50 gold','Hire medic for 60 gold',
      'Normal weapon range','One dressing per inn rest'])assert(offers.includes(text));
    action('hire-scout');action('hire-medic');action('hire-sailor');
    assert.equal(S.gold,10);assert.equal(S.party.length,7);
    assert.deepEqual(S.party.slice(5).map(m=>[m.name,m.role,m.hp,m.gun]),
      [['Mar','scout',3,false],['Juno','medic',3,false]]);
    assert(S.party[6].dressing);
    closeModal();roundTrip();
    S.gold=200;
    assert(!recruit('unknown'));assert(recruit());assert.equal(S.party[7].role,'sailor');
    assert(!recruit('medic'));assert.equal(S.party.length,8);assert.equal(S.gold,165);
    action('port');action('equip-5');closeModal();
    assert(runSea(isles[1]));land();
    selectUnit(5);setHoldFire(true);moveSelection({x:-128,y:-23});
    assert(S.party[5].route.length&&!S.party[6].route.length);
    roundTrip();assert(S.party[5].gun&&S.party[5].holdFire&&S.party[5].route.length);
    embark();roundTrip();land();
    assert.equal(S.party[5].role,'scout');assert(S.party[5].gun&&!S.party[5].holdFire);
    assert.equal(S.party[6].role,'medic');assert(S.party[6].dressing);
    S.party[6].dressing=false;embark();roundTrip();land();
    assert(!S.party[6].dressing);embark();
    assert(runSea(isles[0]));action('port');action('rest');closeModal();
    assert(S.party[6].dressing);assert.equal(S.gold,115);
  }
  {
    start(374994);assert(runSea(isles[1]));land();
    const m=S.party[1];
    S.party.forEach(p=>delete p.role);
    Object.assign(m,{hp:0,target:0,prepared:true,route:[copyPos(S.start)]});
    save();restore();assert(paused&&!selected.includes(1));
    assert.equal(S.party[1].role,'sailor');assert(!S.party[1].route.length&&!S.party[1].prepared);
    assert.equal(S.party[1].target,null);assert.equal(S.party[1].hp,0);
    roundTrip();
  }
  console.log('Verified specialist costs, berths, old rosters, independent orders, equipment, revisits and rest.');

  // On the same Briar Cay patches as the ordinary sight checks, only the
  // observer changes. The extra range never grants a clear shot or an alert.
  for(const [y,range] of [[39,84],[42,63]]){
    const e=scoutAt(3,y),f=e.foes[0],m=lead();
    Object.assign(f,{x:3,y});m.x=3+range;
    assert(!inSight(f));
    m.role='scout';selectUnit(0);
    assert(inSight(f)&&!inReach(m,f)&&!detects(f,m,PATROL_SIGHT));
    m.x+=.1;assert(!inSight(f));m.x-=.1;
    m.hp=0;assert(!inSight(f));m.hp=m.max;
    assert(!e.bands[0].alert&&!paused);
    m.x=3+35;assert(!inReach(m,f));
    m.gun=false;m.x=3+7;assert(!inReach(m,f));
  }
  {
    const e=scoutAt(3,42),m=lead(),site={x:73,y:42,kind:'cache'};
    e.loot.forEach(l=>l.seen=true);e.loot.push(site);
    discoverShore();assert(!site.seen);
    m.role='scout';m.hp=0;discoverShore();assert(!site.seen);
    m.hp=m.max;discoverShore();assert(site.seen&&!site.done);
    discoverShore();assert.equal(m.xp,1);
    m.hp=0;discoverShore();assert(site.seen&&!site.done);
    roundTrip();assert.equal(S.party[2].xp,1);
  }
  {
    start(941768);
    for(const name of ['Emerald Bay','Turtle Atoll'])assert(runSea(isles.find(i=>i.name===name)));
    land();const e=currentLand(),r=e.rescue,p=e.loot[r.site],m=S.party[2];
    Object.assign(m,{role:'scout',x:p.x-74,y:p.y});
    discoverShore();assert(paused&&r.known&&p.seen&&!canPay(e,r));
    assert.equal(r.state,'held');assert(!e.bands[r.group].alert);
    m.x=p.x-60;assert(canPay(e,r));
  }
  console.log('Verified scout sight in jungle and clearings, shared discoveries, weapon range and rescue proximity.');

  start(52690);
  // A downed sailor is a destination, never a living target or a path
  // shortcut across the channel. The medic keeps their own fire order.
  {
    drill(west,east,false);currentLand().foes=[];
    const m=lead(),patient={...hired(1),...east,hp:0,route:[],cool:0,holdFire:false};
    S.party.push(patient);incapacitate(patient);action('treat-1');assert(!m.treatment);
    Object.assign(m,{role:'medic',dressing:true});
    action('treat-0');assert(!m.treatment);
    setHoldFire(true);pause();order(east);
    assert.deepEqual(trace(m,patient,m.route),[BRIDGE]);
    shoreTick(5);assert.deepEqual(copyPos(m),west);assert.equal(m.treatment.elapsed,0);
    pause();
    for(let n=0;n<500&&m.route.length;n++)stepSafely();
    assert(besidePatient(m,patient)&&m.holdFire&&m.treatment);
    assert.equal(patient.hp,0);assert(m.dressing);
    shoreTick(1);assert(m.treatment.elapsed>=1&&m.treatment.elapsed<1.1);
    pause();const elapsed=m.treatment.elapsed;
    shoreTick(5);assert.equal(m.treatment.elapsed,elapsed);
    roundTrip();assert.equal(S.party[0].treatment.elapsed,elapsed);
    assert.deepEqual(selected,[0]);
    moveSelection(west);assert(!lead().treatment&&lead().route.length&&lead().dressing);
    action('treat-1');pause();shoreTick(2.9);assert.equal(S.party[1].hp,0);
    assert.equal(lead().xp,0);
    assert.match($('#orders').innerHTML,/treating Kit/);
    shoreTick(.11);assert.equal(S.party[1].hp,1);assert(!lead().dressing&&!lead().treatment);
    assert(lead().holdFire);roundTrip();assert.equal(lead().xp,2);
    S.party[1].hp=0;selectUnit(0);action('treat-1');assert(!lead().treatment);
    pause();shoreTick(4);assert(!S.party[1].hp);
    findLoot({kind:'spring'});assert(S.party[1].hp===3&&!lead().dressing);
  }
  {
    // Two medics cannot both spend a dressing on one patient. Boarding
    // cancels the unfinished order, and spring water ends care for free.
    drill(west,east,false);currentLand().foes=[];
    const first=lead();
    Object.assign(first,{role:'medic',dressing:true});
    const second={...first,x:-109,name:'Bo'};
    S.party.push({...hired(1),x:-103,y:0,hp:0,route:[],cool:0},second);
    action('treat-1');selectUnit(2);action('treat-1');
    assert(first.treatment&&!second.treatment);
    shoreTick(1);findLoot({kind:'spring'});
    assert(!first.treatment&&first.dressing&&second.dressing);
    S.party[1].hp=0;action('treat-1');assert(second.treatment);
    embark();assert(!second.treatment&&second.dressing&&!S.party[1].hp);
  }
  {
    // Even on the final tick, a clear shot interrupts the treatment.
    const f=drill(west,east,true),m=lead();
    Object.assign(m,{role:'medic',dressing:true});
    S.party.push({...hired(1),x:-103,y:0,hp:0,route:[],cool:0});
    action('treat-1');shoreTick(1);action('hold');
    assert(!m.treatment&&m.dressing);
    action('treat-1');shoreTick(2.95);assert(m.treatment&&m.dressing);
    f.gun=true;f.cool=0;shoreTick(.1);
    assert.equal(m.hp,2);assert(!m.treatment&&m.dressing&&!S.party[1].hp);
    assert.match(notice,/interrupted/);
    action('treat-1');shoreTick(.1);assert(!m.treatment&&m.dressing); // still reloading
    action('treat-1');order(f);assert(!m.treatment&&m.target===0);
    action('treat-1');assert.equal(m.target,null);
    f.cool=0;m.hp=1;shoreTick(.1);
    assert(!active&&!m.treatment&&!S.party[1].hp); // last healthy crew member fell
  }
  {
    const f=drill(west,east,true),m=lead();
    Object.assign(m,{role:'medic',dressing:true,hp:1});
    S.party.push({...hired(1),x:-103,y:0,hp:0,route:[],cool:0},
      {...hired(2),x:-117,y:0,route:[],cool:0});
    action('treat-1');f.gun=true;f.cool=0;stepSafely();
    assert(!m.hp&&!m.treatment&&m.dressing&&active);
    assert.deepEqual(selected,[2]);selectUnit(0);assert.deepEqual(selected,[2]);
    assert(!m.route.length&&!m.prepared&&m.target===null);
    shoreTick(4);assert(!S.party[1].hp);
  }
  console.log('Verified medic routing, interruptions, timed stabilization, saved progress, limits and incapacity.');

  // Damage twice with one gun, reload the page, then let a second shooter
  // finish the fight. The third sailor only watches.
  {
    const foe=drill(west,east,true),m=lead();
    Object.assign(foe,{hp:3,max:3,gun:true});
    Object.assign(m,{gun:true,cool:0});
    S.party.push({...m,name:'Bo',y:5,holdFire:true},{...m,name:'Pip',y:-5,holdFire:true});
    shoreTick(.01);shoreTick(1.56);
    assert.equal(foe.hp,1);
    assert.deepEqual(S.party.map(p=>p.xp),[0,0,0]);
    roundTrip();selectUnit(1);setHoldFire(false);pause();shoreTick(.01);
    assert.equal(currentLand().foes[0].hp,0);
    assert.deepEqual(S.party.map(p=>p.xp),[1,1,0]);
    victory(currentLand(),0);shoreTick(2);roundTrip();
    assert.deepEqual(S.party.map(p=>p.xp),[1,1,0]);
  }
  // An old shore save with specialists, an injury and an unspent dressing.
  // Search a site, defer a choice, and try replaying both after reboarding.
  {
    start(374994);assert(runSea(isles[0]));recruit('scout');recruit('medic');
    assert(runSea(isles[1]));land();
    S.party[5].hp=1;
    for(const m of S.party){delete m.xp;delete m.skill}
    save();restore();assert(paused&&active);
    assert(S.party.every(m=>m.xp===0&&m.skill===null));
    assert.equal(S.party[5].hp,1);assert(S.party[6].dressing);
    const e=currentLand(),bo=S.party[2],camp=e.loot.find(l=>l.kind==='camp');
    selectUnit(2);order(camp);pause();
    for(let n=0;n<200&&!modal;n++)shoreTick(1/30);
    assert.equal(modal,'encounter');closeModal();
    assert(S.party.every(m=>!m.xp));
    order(camp);chooseEvent('coins');chooseEvent('coins');
    assert.equal(bo.xp,1);
    const cache=e.loot.find(l=>l.kind==='cache');
    Object.assign(bo,copyPos(cache));findLoot(cache);findLoot(cache);
    assert.equal(bo.xp,2);
    action('crew');action('promote-2-tough');closeModal();
    assert(!bo.skill&&bo.max===3);
    embark();roundTrip();land();embark();land();
    findLoot(currentLand().loot.find(l=>l.kind==='cache'));
    assert.deepEqual(S.party.map(m=>m.xp),[0,0,2,0,0,0,0]);

    // A pending promotion survives the journey and a reload at the tavern.
    const scout=S.party[5];
    earnXP(scout,3);earnXP(scout,1);
    assert.equal(S.log.filter(l=>l.s.includes('Mar is ready for promotion')).length,1);
    assert.match($('#resources').innerHTML,/Promote Mar/);
    embark();assert(runSea(isles[0]));enterTown();roundTrip();updateHUD();
    const tavern=town.plan.buildings.find(b=>b.label==='Tavern');
    walkTo({point:tavern.door,label:tavern.label});
    assert.deepEqual(promotionChoices(S.party[5]),['tough','pathfinder']);
    action('promote-5-surgeon');assert(!S.party[5].skill);
    action('promote-5-tough');action('promote-5-tough');action('promote-5-pathfinder');
    assert.match(crewHTML(),/4 XP .*Tough/);assert.doesNotMatch($('#resources').innerHTML,/Promote/);
    closeModal();roundTrip();updateHUD();walkTo({point:town.plan.quay,exit:'quay'});
    land();roundTrip();
    const veteran=S.party[5];
    assert.deepEqual([veteran.name,veteran.role,veteran.hp,veteran.max,veteran.xp,veteran.skill],
      ['Mar','scout',1,4,4,'tough']);
    assert.equal(S.party[2].xp,2);assert(S.party[6].dressing);
    healCrew(true);assert.equal(veteran.hp,4);
  }
  // Exercise each timed or terrain-dependent benefit using the real orders.
  {
    const f=drill(west,east,true),m=lead();
    Object.assign(m,{gun:true,cool:CREW_RELOAD/2});f.gun=true;
    earnXP(m,3);action('crew');action('promote-0-marksman');closeModal();
    assert.equal(gunProgress(m,false),.5);
    shoreTick(.62);assert.equal(f.hp,2);
    shoreTick(.01);assert.equal(f.hp,1);assert.equal(m.cool,1.25);
    assert.equal(reloadTime(f,true),2.45);
    start(374994);scoutAt(-166,94);const walker=S.party[1];
    Object.assign(walker,lanes[2]);earnXP(walker,3);
    action('crew');action('promote-1-pathfinder');closeModal();
    assert.equal(shorePace(walker),.9);assert.equal(shorePace(lead()),.7);
    assert.equal(shorePace({...walker,...lanes[0]}),1.25);
    assert.equal(shorePace({...walker,...lanes[1]}),1);
    assert(currentLand().foes.every(f=>!f.skill));
  }
  {
    start(52690);drill(west,east,false);currentLand().foes=[];
    const m=lead();
    Object.assign(m,{role:'medic',dressing:true});
    S.party.push({...hired(2),x:-103,y:0,hp:0,holdFire:false,cool:0});
    incapacitate(S.party[1]);
    action('treat-1');shoreTick(1.5);
    earnXP(m,3);action('crew');action('promote-0-surgeon');closeModal();
    assert.equal(m.treatment.elapsed,1);
    roundTrip();pause();shoreTick(.99);assert(!S.party[1].hp);
    shoreTick(.02);shoreTick(3);assert.equal(S.party[1].hp,1);
    assert.equal(lead().xp,5);assert(!lead().dressing);
  }
  console.log('Verified combat assists, exploration, promotion choices, all four skills and persistent veterans.');

  newShoreSpec=currentSpec;
  // A fresh two-leg Turtle landing now has a watched bridge. Approach the
  // prisoner from the south and take the same unguarded ford home.
  start(941768);
  for(const name of ['Emerald Bay','Turtle Atoll'])assert(runSea(isles.find(i=>i.name===name)));
  land();selectUnit(2);setHoldFire(true);
  {
    const mission=()=>currentLand().rescue;
    const west={x:-114,y:152},east={x:108,y:152};
    const post=currentLand().loot[mission().site];
    let reloaded=false;
    for(const goal of [west,east,post,east,west,S.start]){
      if(paused)pause();
      if(dist(goal,S.start)===0)action('beach');else order(goal);
      assert(lead().route.length);
      for(let n=0;n<2000&&(lead().route.length||dist(goal,S.start)===0&&mission().prisoner);n++){
        shoreTick(1/30);
        assert(!modal&&active&&alive().length===5);
        if(paused){
          if(mission().state==='escort')break;
          assert(canPay(currentLand(),mission()));
          action('ransom');assert.equal(S.gold,95);pause();
        }
        const p=mission().prisoner;
        if(!reloaded&&p&&active.terrain(p.x,p.y)===FORD){
          assert.equal(shorePace(p),.5);assert(p.route.length&&lead().route.length);
          roundTrip();selectUnit(2);assert(lead().holdFire);
          assert.deepEqual(mission().prisoner,p);assert.equal(currentLand().shoreScale,6);
          reloaded=true;pause();
        }
      }
      assert(dist(lead(),goal)<6);
      if(goal===post)assert.equal(mission().state,'escort');
    }
    assert(reloaded);assert.equal(mission().state,'saved');
    assert.equal(S.gold,170);roundTrip();embark();land();
    assert.equal(S.gold,170);assert.equal(mission().state,'saved');
    assert.deepEqual(S.party.map(m=>m.xp),[0,0,xpRewards.rescue,0,0]);
  }
  console.log('Verified factor 6 ransom, mid-ford escort reload and one-time extraction.');

  // Resolve a real fork, follow the ridge and unlock a physical shortcut.
  start(941768);assert(runSea(isles[0]));land();selectUnit(2);
  {
    const e=currentLand(),{ridge,hollow,tower}=e.trails;
    const camp=e.loot[ridge[0]],watch=e.loot[tower];
    const approach=l=>{
      order(l);
      for(let n=0;n<1000&&!modal&&lead().route.length;n++)shoreTick(1/30);
      assert(dist(lead(),l)<=6);
    };
    approach(camp);assert.equal(modal,'encounter');
    assert(e.loot[ridge[1]].marked&&e.loot[hollow[1]].marked);
    chooseEvent('map');
    const before=active.terrain;
    for(const k of ridge.slice(1,-1)){
      assert(mappedSite(e,e.loot[k]));
      approach(e.loot[k]);assert(e.loot[k].done&&!modal);
    }
    assert(watch.done);assert.equal(S.gold,120);
    const earned=S.party[2].xp;
    assert.equal(earned,(ridge.length-1)*xpRewards.site);
    assert.equal(active.terrain(active.gate.x,active.gate.y),TRAIL);
    const improved=[];
    for(let j=1;j<100;j++){
      const x=camp.x+(watch.x-camp.x)*j/100,y=camp.y+(watch.y-camp.y)*j/100;
      if(before(x,y)!==TRAIL&&active.terrain(x,y)===TRAIL)improved.push({x,y});
    }
    assert(improved.length>50);
    modal='chart';action('camp');assert.deepEqual(lead().route.at(-1),copyPos(camp));
    roundTrip();assert(!written.includes('"terrain"')&&!written.includes('"tiles"'));
    embark();land();assert.deepEqual(currentLand().loot,e.loot);
    assert(improved.every(p=>active.terrain(p.x,p.y)===TRAIL));
    assert.equal(S.party[2].xp,earned);
    const first=currentLand();
    embark();start(941768);assert(runSea(isles[0]));land();
    assert.deepEqual(currentLand().trails,first.trails);
    assert.deepEqual(currentLand().loot.map(copyPos),first.loot.map(copyPos));
    // The hollow has a separate payoff, with no added purse or combat band.
    const fresh=currentLand();
    selectUnit(2);approach(fresh.loot[ridge[0]]);chooseEvent('map');
    S.party[2].hp=1;
    for(const k of hollow.slice(1,-1)){
      const site=fresh.loot[k];
      assert(mappedSite(fresh,site));
      approach(site);
      if(site.kind==='supplies')assert.equal(S.party[2].hp,2);
      if(site.kind==='grove'){
        assert.equal(modal,'encounter');chooseEvent('heal');
        assert.equal(S.party[2].hp,3);
      }
      assert(site.done);
    }
    assert.equal(S.gold,120);assert.equal(fresh.bands.length,0);
    roundTrip();
  }
  console.log('Verified repeatable forks, clues and the saved watchtower shortcut.');

  // A walkable destination isolated by a completely blocked strip. The
  // generic sea solver returns its best effort, which shore orders must reject.
  const from={x:-6,y:0},to={x:6,y:0},ok=x=>Math.abs(x)>1;
  const partial=route(from,to,ok,{x:8,y:8},2);
  assert(partial.length&&dist(partial.at(-1),to)>0);
  active={w:8,h:8,z:x=>ok(x)?2:-1};
  assert.deepEqual(landRoute(from,to),[]);
  assert.equal(lootFailure,0);
  assert.equal(sailFailure,0);
  assert.equal(shipOverlap,0);
  assert.equal(noLanding,0);
}
