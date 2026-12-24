"use strict";
const BERTHS=8, TREAT_SECONDS=3;
const SCOUT_SIGHT={open:84,jungle:63};
const recruits={
  sailor:{name:'Sailor',cost:35,info:'A cutlass fighter with 3 HP.'},
  scout:{name:'Scout',cost:50,info:'Spots enemies farther away, even in jungle. Reveals sites sooner. Normal weapon range.'},
  medic:{name:'Medic',cost:60,info:'Restores a fallen sailor to 1 HP in '+TREAT_SECONDS+' safe seconds. One dressing per inn rest.'}
};
// Both the port and a tavern can use the same offers and transaction.
// The caller owns navigation, logging and saving.
function canRecruit(role){
  return Object.hasOwn(recruits,role)&&S.party.length<BERTHS&&S.gold>=recruits[role].cost;
}
function recruit(role='sailor'){
  if(!canRecruit(role))return;
  const m=hired(S.party.length,false,role);
  if(role==='medic')m.dressing=true;
  S.party.push(m);S.gold-=recruits[role].cost;
  return m.name+' joined your crew as a '+role+'.';
}
function recruitmentHTML(){
  return '<h2>Recruit • '+S.party.length+' of '+BERTHS+' berths filled</h2>'+
    Object.entries(recruits).map(([role,{name,cost,info}])=>
      row(roleBadge(role)+name,info,button('hire-'+role,'Hire '+cost,'gold',!canRecruit(role),'Hire '+role+' for '+cost+' gold'))
    ).join('');
}
function roleBadge(role){
  return role==='scout'||role==='medic'?'<i class="badge '+role+'" aria-hidden="true"></i>':'';
}
function specialty(m){
  if(m.role==='scout')return ' • Scout';
  if(m.role==='medic')return ' • Medic • '+(m.dressing?'1 dressing':'No dressing');
  return '';
}
function needsRest(m){return m.hp<m.max||m.role==='medic'&&!m.dressing}
function healCrew(rest=false){
  for(const m of S.party){
    cancelTreatment(m);m.hp=m.max;
    if(rest&&m.role==='medic')m.dressing=true;
  }
}
function canTreat(m){return m.hp>0&&m.role==='medic'&&m.dressing}
function selectedMedic(){
  if(selected.length===1&&canTreat(lead()))return lead();
}
function treatmentHUD(medic){
  const orders=S.party.filter(m=>m.treatment).map(m=>
    m.name+(m.route.length?' moving to ':' treating ')+S.party[m.treatment.patient].name);
  if(medic&&!medic.treatment&&S.party.some(m=>!m.hp))orders.push('Tap a fallen sailor to treat • '+treatmentSeconds(medic)+'s');
  return orders.length?'<div class="objective good">'+orders.join(' · ')+'</div>':'';
}
function cancelTreatment(m){
  if(!m.treatment)return;
  delete m.treatment;m.route=[];
}
function clearOrders(m){
  cancelTreatment(m);
  m.route=[];m.target=null;m.prepared=false;m.holding=false;
}
function incapacitate(m){
  clearOrders(m);
  selected=selected.filter(j=>S.party[j].hp>0);
  if(!selected.length)selectAll();
}
function besidePatient(m,p){
  return dist(m,p)<=6&&shoreClear(active,m,p);
}
function orderTreatment(j){
  const m=selectedMedic(),p=S.party[j];
  if(!m||!p||p.hp!==0)return;
  if(S.party.some(u=>u.treatment?.patient===j))return notify(p.name+' already has a medic.');
  const route=landRoute(m,p);
  if(!route.length)return notify('No clear path to '+p.name+'.');
  clearOrders(m);
  m.route=besidePatient(m,p)?[]:route;
  // Crew slots stay stable across a reload, unlike object references.
  m.treatment={patient:j,elapsed:0};
  shoreTip=false;resetCamera(false);save();updateHUD();
}
// Resolve after enemy actions so a hit on the last tick still interrupts.
// Use real weapon reach, including walls, even when the shooter is reloading.
function updateTreatment(m,hostile,dt){
  const job=m.treatment,p=S.party[job.patient];
  const nearby=besidePatient(m,p);
  if(hostile.some(f=>f.hp>0&&(weaponReaches(f,m)||nearby&&weaponReaches(f,p)))){
    cancelTreatment(m);notify('Danger! Treatment interrupted.');save();return;
  }
  if(m.route.length)return;
  if(!nearby||p.hp||!canTreat(m)){
    cancelTreatment(m);updateHUD();return;
  }
  if(!job.elapsed)updateHUD();
  job.elapsed+=dt;
  if(job.elapsed<treatmentSeconds(m))return;
  cancelTreatment(m);m.dressing=false;p.hp=1;
  earnXP(m,xpRewards.treatment);
  const msg=m.name+' stabilized '+p.name+' • 1 HP';
  log(msg);notify(msg);save();
}
