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
const game = ['world','game'].map(name=>fs.readFileSync('dist/'+name+'.js','utf8')).join('\n');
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
  for(let k=0;k<5;k++){
    let foe=chapter.foes.find(m=>m.hp>0);
    if(!foe||!active)break;
    order(foe);for(let z=0;z<300&&foe.hp&&active;z++)shoreTick(1/30);
  }
  if(active){order(chapter.loot[0]);for(let z=0;z<500&&active;z++)shoreTick(1/30)}
  console.log('Skirmish & loot',S.wins,S.treasure,'crew',alive().length,'sailors');
  assert(S.wins&&S.treasure);embark();
  for(let seed=1;seed<=12;seed++){
    start(seed*2395);
    worldCount++;
    const all=isles.slice();
    assert(new Set(all.map(i=>i.name)).size===isles.length);
    for(let i of all){
      islands++;if(i.town)colonies++;
      if(!runSea(i))continue;
      land();const e=S.land[i.id],spawn=S.start;
      if(e.foes.some(u=>dist(u,spawn)<25))noLanding++;
      for(let k=0;k<S.party.length;k++){
        if(S.party.some((m,j)=>j<k&&dist(m,S.party[k])<3))shipOverlap++;
      }
      for(let l of e.loot){
        let r=landRoute(spawn,l);
        if(!r.length||dist(r.at(-1),l)>3)lootFailure++;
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
  console.log('Resume at sea, port, in combat, and after return passed.');
  assert.equal(lootFailure,0);
  assert.equal(sailFailure,0);
  assert.equal(shipOverlap,0);
  assert.equal(noLanding,0);
}
