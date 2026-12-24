"use strict";
const RANSOM=25,RESCUE_REWARD=75,PRISONER_COLOR='#f699ff',BEACH_RADIUS=16;

// Roll once, after the old sites, river and bridge watch are fixed. Keep the
// toll encounter if the island can't fit a sentry post with a way past it.
function setupRescue(i,e){
  const site=e.loot.findIndex(l=>l.kind==='outpost'),post=e.loot[site];
  const r=random(i.seed+1100);
  if(!post||r()>=.45||dist(post,e.beach)<85||e.foes.some(f=>dist(f,post)<50))return;
  if(!landRoute(post,e.beach).length||!landRoute(e.beach,post).length)return;
  // Stationary guards leave the ropes just outside open sight. The moving
  // lookout sweeps into range, so a scout can wait for a gap in the patrol.
  const approach=Math.atan2(e.beach.y-post.y,e.beach.x-post.x),side=pick(r,[-1,1]);
  for(let k=0;k<16;k++){
    const a=approach+side*(k%2?1:-1)*Math.floor((k+1)/2)*TAU/16;
    const home={x:Math.round(post.x+50*Math.cos(a)),y:Math.round(post.y+50*Math.sin(a))};
    if(i.z(home.x,home.y)<19||!shoreClear(i,post,home)||dist(home,e.beach)<85
      ||e.loot.some(l=>dist(l,home)<30)||e.bands.some(b=>dist(b.home,home)<65))continue;
    if(i.river&&(!i.river.dry(home,18)||dist(home,i.river.ford)<65||dist(home,i.river.bridge)<65))continue;
    // Face the second (patrolling) guard toward the post, with the two
    // stationary guards on the far side of the watch.
    const group=makeBand(i,e,home,r,3,'Outpost guards',a+TAU/6);
    e.rescue={site,group,state:'held'};
    return;
  }
}
function discoverRescue(e,pals){
  const r=e.rescue;
  if(!r||r.state!=='held'||r.known||!pals.some(m=>spotsSite(m,e.loot[r.site])))return;
  r.known=true;shoreTip=false;paused=true;
  log(active.name+' • Found a prisoner at the rival outpost.');
  notify('Prisoner spotted • Reach the pink dot',4);save();
}
function canPay(e,r){
  return r?.state==='held'&&r.known&&!e.bands[r.group].won&&S.gold>=RANSOM
    &&alive().some(m=>dist(m,e.loot[r.site])<LANDMARK_SIGHT);
}
function payRansom(){
  const e=currentLand(),r=e.rescue;
  if(!canPay(e,r))return;
  S.gold-=RANSOM;r.paid=true;
  // Keep the indices of other bands and all outstanding attack orders stable.
  e.bands[r.group].won=true;
  for(const f of e.foes)if(f.group===r.group){f.hp=0;f.route=[];delete f.hitBy}
  for(const m of S.party)if(e.foes[m.target]?.group===r.group){
    if(!m.prepared)m.route=[];
    m.target=null;m.prepared=false;
  }
  log(active.name+' • Paid '+RANSOM+' gold for the prisoner. The guards left.');
  notify('Guards paid • Go to the pink dot');save();
}
function releasePrisoner(e){
  const r=e.rescue,post=e.loot[r.site],band=e.bands[r.group];
  const guide=near(post,alive());
  if(r.state!=='held'||!guide||dist(guide,post)>6||band.alert&&!band.won)return;
  r.state='escort';r.guide=S.party.indexOf(guide);
  r.prisoner={...copyPos(post),hp:3,max:3,route:[]};
  const how=r.paid?'after paying ransom':band.won?'after defeating the guards':'unseen';
  log(active.name+' • '+guide.name+' freed the prisoner '+how+'.');
  paused=true;
  notify('Prisoner follows '+guide.name+' • Return to the white landing',5);save();
}
function followGuide(r,dt){
  const p=r.prisoner;
  let guide=S.party[r.guide];
  if(!guide.hp){
    guide=near(p,alive());
    r.guide=S.party.indexOf(guide);p.route=[];
    notify('Prisoner now follows '+guide.name);
  }
  // Follow one rescuer even if the player selects or moves the rear guard.
  // Stop short only on the same bank. Never copy a sailor's position.
  p.pathAge=(p.pathAge??REPATH_DELAY)+dt;
  if(dist(p,guide)<=6&&shoreClear(active,p,guide)){p.route.length=0;return}
  if(p.pathAge>=REPATH_DELAY){
    // Leave room between the smoothed path and the surf. The follower's
    // shorter steps can otherwise hit a shallow dip between route samples.
    if(!p.route.length||dist(p.route.at(-1),guide)>3){
      p.route=landRoute(p,landPoint(active,guide,1.2),undefined,1.2);
    }
    p.pathAge=0;
  }
  walkShore(p,dt*17*shorePace(p));
}
function finishRescue(e,state){
  const r=e.rescue;
  if(r?.state!=='escort')return;
  r.state=state;e.loot[r.site].done=true;
  delete r.prisoner;
  let msg;
  if(state==='saved'){
    S.gold+=RESCUE_REWARD;S.treasure++;
    earnXP(S.party[r.guide],xpRewards.rescue);
    msg='Prisoner safe at the beach! +'+RESCUE_REWARD+' gold';
  }else if(state==='abandoned')msg='Left the prisoner behind. Rescue abandoned.';
  else if(state==='defeated')msg='Crew defeated. Rescue failed.';
  else msg='Prisoner fell in battle. Rescue failed.';
  log(active.name+' • '+msg);notify(msg,5);save();
}
function checkExtraction(e){
  const r=e.rescue,p=r?.prisoner;
  if(!p)return;
  if(!p.hp){finishRescue(e,'lost');return}
  const atBeach=m=>dist(m,S.start)<=BEACH_RADIUS&&shoreClear(active,m,S.start);
  if(atBeach(p)&&alive().some(atBeach))finishRescue(e,'saved');
}
function rescueHUD(e){
  const r=e.rescue;
  if(!r?.known)return '';
  let goal,cmd='';
  if(r.state==='held'){
    const band=e.bands[r.group];
    goal=band.won?'Reach the prisoner':band.alert?'Defeat the outpost guards':'Free the prisoner • Sneak or fight';
    if(!band.won)cmd=button('ransom','Pay '+RANSOM+' gold','soft',!canPay(e,r));
  }else if(r.state==='escort'){
    goal='Escort with '+S.party[r.guide].name+' • '+r.prisoner.hp+' HP';
    cmd=button('beach','To beach','soft',false,'Send selected crew to the landing beach');
  }else return '';
  return '<div class="objective"><i></i>'+goal+cmd+'</div>';
}
