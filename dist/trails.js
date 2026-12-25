"use strict";
// Build the two branches *after* rivers, guards and prisoners. Indices into
// loot are stable across saves. Neither a patrol moving nor a choice made on
// the previous visit should influence the route of a trail.
function planTrails(i,e){
  const sites=e.loot,camp=sites.findIndex(l=>l.kind==='camp'),start=sites[camp];
  const r=random(i.seed+1349),side=r()<.5?1:-1;
  const path=[start,...landRoute(start,sites[0])];
  const length=path.slice(1).reduce((sum,p,j)=>sum+dist(path[j],p),0);
  if(!length)return;
  // Measure along the actual walk, including detours around inlets. Offset
  // sites from the direct order so that discovering and investigating differ.
  function place(kind,d,offset){
    let a,b;
    for(let j=1;j<path.length;j++){
      a=path[j-1];b=path[j];
      if(d<=dist(a,b))break;
      d-=dist(a,b);
    }
    const n=dist(a,b)||1,dx=(b.x-a.x)/n,dy=(b.y-a.y)/n;
    for(const shift of [0,-24,24,-47,47])for(const across of [offset,offset*.6,-offset*.6,0]){
      const x=Math.round(a.x+(d+shift)*dx-across*dy),y=Math.round(a.y+(d+shift)*dy+across*dx);
      const p={x,y,kind,done:false};
      if(i.z(x,y)<15||dist(e.beach,p)<60||sites.some(l=>dist(p,l)<42)
        ||i.gate&&dist(p,i.gate)<GATE_CLEARANCE
        ||e.cover.some(c=>dist(p,c)<22)||e.bands.some(b=>dist(p,b.home)<58)
        ||i.river&&!i.river.dry(p,16))continue;
      if(!landRoute(start,p).length||!landRoute(p,start).length)continue;
      return sites.push(p)-1;
    }
  }

  const legs=Math.max(2,Math.ceil(length/155)),step=length/legs;
  const ridge=[camp],hollow=[camp];
  for(let j=1;j<legs;j++){
    const k=place(j===legs-1?'tower':'marker',step*j,side*int(r,23,39));
    if(k!=null)ridge.push(k);
  }
  // The tower is a shared destination, even if a bank displaced the last stop.
  if(ridge.length===1)return;
  const tower=ridge.at(-1);
  sites[tower].kind='tower';
  const stops=Math.max(2,legs-1);
  for(let j=0;j<stops;j++){
    const kind=j===0?'firepit':j===stops-1?'grove':j===1?'supplies':'marker';
    const k=place(kind,step*(legs-1)*(j+1)/(stops+1),-side*int(r,78,116));
    if(k!=null)hollow.push(k);
  }
  ridge.push(0);hollow.push(tower);
  e.trails={ridge,hollow,tower};
}

const trailNames={marker:'Stone marker',firepit:'Abandoned camp',grove:'Sacred grove',
  supplies:'Hidden supplies',tower:'Ruined watchtower',chest:'Treasure'};
function forkText(e){
  if(!e.trails||e.trails.hollow.length<3)return '';
  const sites=e.trails.hollow.map(k=>e.loot[k].kind);
  const clue=sites.includes('supplies')?'look for supplies':sites.includes('grove')?'visit the sacred grove':'follow the tracks';
  return '<p class="em">Two trails meet here. Follow the ridge to a watchtower or '+clue+' in the hollow.</p>';
}
function pointAhead(e,l){
  if(!e.trails)return '';
  const leads=[];
  for(const trail of [e.trails.ridge,e.trails.hollow]){
    const j=trail.indexOf(e.loot.indexOf(l)),next=e.loot[trail[j+1]];
    if(j<0||!next||next.done||leads.includes(next))continue;
    if(!next.seen)next.marked=true;
    leads.push(next);
  }
  return leads.map(p=>trailNames[p.kind]).join(' • ');
}
function trailFind(e,l){
  const next=pointAhead(e,l);
  let msg=trailNames[l.kind];
  if(l.kind==='tower'){
    // Repaint the direct cut using the same terrain rules on reload. No
    // teleport, change of pace, or exception to crossing rules.
    active.terrain=footpaths(active,e);active.img=null;
    return msg+' • Back to camp is now on the chart.';
  }else if(l.kind==='supplies'){
    for(const m of alive())m.hp=Math.min(m.max,m.hp+1);
    msg+=' • +1 HP for each wounded sailor';
  }else if(l.kind==='firepit')msg+=' • Fresh tracks by cold ashes';
  else if(l.kind==='marker'){
    const camp=near(l,e.bands.filter(b=>!b.won).map(b=>b.home));
    if(camp&&dist(l,camp)<135)msg+=' • Boot prints nearby';
    else if(active.river&&[active.river.bridge,active.river.ford].some(c=>dist(l,c)<135))msg+=' • Water rushing nearby';
    else msg+=' • A carved arrow points ahead';
  }
  return msg+(next?' • '+next:'');
}
