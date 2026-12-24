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
const documentStub = {body: querySelector('body'), querySelector, addEventListener() {}};
const game = ['world','game','jungle'].map(name=>fs.readFileSync('dist/'+name+'.js','utf8')).join('\n');
const suite = `
function resetCamera() {}
` + tests.toString() + '\ntests();';
new Function("document", "window", "localStorage", "assert", game + '\n' + suite)(
  documentStub, {addEventListener() {}}, storage, assert
);

function tests() {
  let islands=0,worldCount=0,sailFailure=0,lootFailure=0,shipOverlap=0,colonies=0,noLanding=0;
  function runSea(i){
    sail(null,i);
    for(let k=0;k<2000&&S.ship.route.length;k++)sailTick(1/30);
    if(S.moor!==i.id){sailFailure++;console.log('Route failed',S.seed,i.id,dist(i,S.ship),i.z(S.ship.x-i.x,S.ship.y-i.y));return false}
    assert(!S.ship.route.length);
    assert(seaFree(S.ship.x,S.ship.y));
    return true;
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
      land();const e=S.land[i.id],spawn=S.start;
      assert(active.rx===3*i.rx&&active.ry===3*i.ry);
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
  start(374994);
  const briar=isles[1];
  assert.equal(briar.name,'Briar Cay');assert(runSea(briar));land();
  const terrain=active.terrain,sites=currentLand().loot.map(copyPos);
  function checkTerrain(){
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
    patrols(patrol,[{x:0,y:0}],1/30);
    assert(Math.abs(dist(walker,p)-7*paces[j]/30)<1e-8);
  });
  console.log('Verified Briar Cay terrain, restore, revisit, crew, pursuit and patrol speeds.');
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
  assert.equal(lootFailure,0);
  assert.equal(sailFailure,0);
  assert.equal(shipOverlap,0);
  assert.equal(noLanding,0);
}
