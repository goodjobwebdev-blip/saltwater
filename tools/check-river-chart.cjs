// Run from the repository root. Exercise the real chart, sailing and saves
// without a browser, animation loop or canvas dependency.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const noop=()=>{},controls=new Map();
const storage={getItem(key){return this[key]},setItem(key,value){this[key]=value}};
function element(){
  const c={setTransform:noop,fillRect:noop,translate:noop,rotate:noop,save:noop,restore:noop,
    beginPath:noop,closePath:noop,moveTo:noop,lineTo:noop,bezierCurveTo:noop,
    fill:noop,stroke:noop,fillText:noop,drawImage:noop,arc:noop};
  return {classList:{toggle:noop},focus:noop,append:noop,addEventListener:noop,
    setAttribute:noop,querySelector,querySelectorAll:()=>[],getContext:()=>c,
    getBoundingClientRect:()=>({x:10,y:20,width:405,height:260})};
}
function querySelector(key){
  if(!controls.has(key))controls.set(key,element());
  return controls.get(key);
}
const documentStub={body:element(),querySelector,createElement:element,addEventListener:noop};
const game=['world','art','game','jungle','trails','rivers','combat','specialists','veterans','rescue','jungledraw','view']
  .map(name=>fs.readFileSync('dist/'+name+'.js','utf8')).join('\n');
new Function('document','window','localStorage','assert','devicePixelRatio','setInterval','requestAnimationFrame',
  game+'\n'+tests.toString()+'\ntests();')(
  documentStub,{addEventListener:noop,innerWidth:810,innerHeight:520},storage,assert,1,noop,noop);

function tests(){
  const chart=$('#chart'),c=chart.getContext('2d');
  const island=name=>isles.find(i=>i.name===name);
  const waves=[],anchors=[],rings=[];
  c.bezierCurveTo=(a,b,x,y,endX,endY)=>waves.push({x:endX,y:endY});
  c.drawImage=img=>anchors.push(img);
  c.arc=(x,y,r)=>rings.push([x,y,r]);
  const channel=riverChannel;
  let channels=0;
  riverChannel=(...args)=>{channels++;return channel(...args)};

  function check(name,state){
    const i=island(name),before=JSON.stringify(S),built=channels;
    assert.equal(riverDiscovery(i),state,name);
    show('chart');
    waves.length=anchors.length=rings.length=0;
    const x=(i.x+W)/2,y=(i.y+H)/2;
    chart.onclick({clientX:10+x/2,clientY:20+y/2});
    assert.equal(selectedPort,i.id);
    const info=$('#chartInfo').innerHTML;
    assert(info.includes('data-do="plot"'));
    if(!S.seen.includes(i.id)){
      assert.match(info,/Uncharted coast/);
      assert(!info.includes(name));
    }else assert(info.includes(name));
    if(state)assert.match(info,state==='possible'?/Possible river.*ashore/:/Confirmed river/);
    else assert.doesNotMatch(info,/river/i);
    assert.equal(waves.filter(p=>dist(p,{x,y})<18).length,state==='confirmed'?2:state?1:0);
    assert.equal(anchors.filter(a=>a===artIcons.anchor).length,isles.filter(a=>a.town&&S.seen.includes(a.id)).length);
    assert.deepEqual(rings.at(-1),[(S.ship.x+W)/2,(S.ship.y+H)/2,9]);
    assert.equal(channels,built,'chart generated a channel');
    assert.equal(JSON.stringify(S),before,'chart changed the voyage');
    closeModal();
  }
  function reach(name){
    sail(null,island(name));
    for(let n=0;n<2000&&S.ship.route.length;n++)sailTick(1/30);
    assert.equal(here()?.name,name);
  }
  function confirm(name,attempt,vertical){
    const i=here(),built=channels,before=seaIslandArt(i);
    assert.equal(channels,built,'previewed an unconfirmed channel');
    check(name,'possible');
    land();
    assert.equal(currentLand().river,attempt);
    const river=active.river;
    assert.equal(river.vertical,vertical);
    // Every painted pixel must project back into the real channel. Both
    // ends should meet the surf without disclosing the interior.
    const mouths=new Set();
    riverMouths({fillRect(x,y){
      const d=i.z(x,y);
      assert(d>=-2.5&&d<=7);
      assert(river.tile(x*active.shoreScale,y*active.shoreScale));
      if(Math.abs(d)<1)mouths.add(Math.sign(vertical?y:x));
    }},i,attempt);
    assert.deepEqual(mouths,new Set([-1,1]));
    embark();
    const count=channels,after=seaIslandArt(i);
    assert.notEqual(after,before,'stale pre-landing sprite');
    assert.equal(seaIslandArt(i),after,'rebuilt cached art');
    assert.equal(channels,count+1,'rebuild the saved channel only once for the sprite');
    check(name,'confirmed');
    save();restore();
    assert.equal(S.land[here().id].river,attempt);
    check(name,'confirmed');
    land();assert.equal(currentLand().river,attempt);embark();
  }

  const live=newShoreSpec;
  newShoreSpec=()=>({generation:1,shoreScale:3});
  start(941768);
  check('Emerald Bay',null);
  check('Brinebay',null); // Port that would pass the roll.
  discover(island('Cinder Cay'));
  check('Cinder Cay',null); // Small wilderness island that passes the roll.
  check('Turtle Atoll',null);
  check('Orchid Cay',null);
  assert.equal(waves.length,0);
  reach('Emerald Bay');
  discover(island('Turtle Atoll'));
  check('Turtle Atoll','possible');
  reach('Turtle Atoll');
  confirm('Turtle Atoll',18,true);

  // The first beach depends on the approach. Repeat the direct leg from
  // Emerald Bay to reproduce Orchid Cay's unsuccessful geography check.
  start(941768);reach('Emerald Bay');reach('Orchid Cay');
  check('Orchid Cay','possible');
  land();assert(!active.river);embark();
  check('Orchid Cay',null);
  save();restore();check('Orchid Cay',null);
  land();assert(!active.river);embark();

  start(52690);
  S.job={id:3};
  check('Driftwood Atoll','possible');
  assert(rings.some(([x,y])=>x===(isles[3].x+W)/2&&y===(isles[3].y+H)/2));
  S.job=null;
  reach('Driftwood Atoll');
  confirm('Driftwood Atoll',30,true);
  start(52690);reach('Fern Key');
  confirm('Fern Key',5,false);

  // Restore an unversioned river alongside an ungenerated island. The
  // next chart and both mouths must use each coast's own walking scale.
  const fern=S.land[here().id];
  delete fern.generation;delete fern.shoreScale;
  newShoreSpec=live;
  save();restore();check('Fern Key','confirmed');
  land();assert.equal(active.shoreScale,3);assert.equal(currentLand().river,5);embark();
  reach('Driftwood Atoll');land();assert.equal(active.shoreScale,6);embark();
  save();restore();
  assert.equal(S.land[island('Fern Key').id].shoreScale,3);
  assert.equal(S.land[island('Driftwood Atoll').id].shoreScale,6);

  start(941768);reach('Emerald Bay');reach('Turtle Atoll');
  confirm('Turtle Atoll',5,true);
  start(941768);reach('Emerald Bay');reach('Orchid Cay');
  confirm('Orchid Cay',2,true);
  start(52690);reach('Driftwood Atoll');
  confirm('Driftwood Atoll',1,true);
  start(52690);reach('Fern Key');
  confirm('Fern Key',1,false);

  // A generation 2 survey can also exhaust its attempts. Never retry
  // a saved dry result, even if the ship approaches from another angle.
  start(2395);reach('Sable Bay');reach('Moon Atoll');
  check('Moon Atoll','possible');
  land();assert.equal(active.shoreScale,6);assert(!active.river);embark();
  check('Moon Atoll',null);save();restore();
  reach('Parrot Key');reach('Moon Atoll');check('Moon Atoll',null);
  const attempts=channels;
  land();assert(!active.river);assert.equal(channels,attempts);embark();

  start(52690);reach('Driftwood Atoll');
  delete S.legacyCoasts;save();restore();
  assert(S.legacyCoasts.includes(here().id));
  check('Driftwood Atoll',null);
  land();assert(!active.river);embark();
  delete S.legacyCoasts;save();restore();
  check('Driftwood Atoll',null);
  land();assert(!active.river);
  console.log('River chart, landings, both mouth orientations and save compatibility passed (941768, 52690, 2395).');
}
