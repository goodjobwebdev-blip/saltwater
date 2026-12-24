"use strict";
// One permanent choice per sailor. Keep counting lifetime XP after promotion.
const PROMOTION_XP=3;
const xpRewards={site:1,scouting:1,combat:1,treatment:2,rescue:3};
const fieldSkills={
  tough:{name:'Tough',info:'+1 maximum health. Injuries still need care.'},
  pathfinder:{name:'Pathfinder',info:'Walk at 90% speed in dense jungle instead of 70%.'},
  marksman:{name:'Marksman',info:'Reload a pistol in 1.25 seconds instead of 1.55.'},
  surgeon:{name:'Field surgeon',info:'Stabilize a sailor in 2 seconds instead of 3.'}
};
function promotionReady(m){return m.xp>=PROMOTION_XP&&!m.skill}
function promotionChoices(m){
  if(!promotionReady(m))return [];
  if(m.role==='medic')return ['tough','surgeon'];
  if(m.role==='scout'||!m.gun)return ['tough','pathfinder'];
  return ['tough','marksman'];
}

// Call at the event's single completion point, before its outcome is saved.
function earnXP(m,amount){
  const before=m.xp;
  m.xp+=amount;
  if(before<PROMOTION_XP&&promotionReady(m)){
    log(m.name+' is ready for promotion. Choose a field skill in Crew.');
    updateHUD();
  }
}
function exploreSite(site){
  const explorer=near(site,alive());
  if(explorer&&dist(explorer,site)<9)earnXP(explorer,xpRewards.site);
}
function scoutDiscovery(m,site){
  // Cover has no site kind. Only the scout's extra reach earns a discovery.
  if(m.role==='scout'&&site.kind&&!site.done&&dist(m,site)>=LANDMARK_SIGHT)earnXP(m,xpRewards.scouting);
}
function combatHit(m,foe){
  // Crew slots are stable through recruitment, boarding and reloads.
  // A defeated foe can pay each contributor once. Ransomed guards never pay.
  const slot=S.party.indexOf(m);
  foe.hitBy??=[];
  if(!foe.hitBy.includes(slot))foe.hitBy.push(slot);
  if(!foe.hp){
    for(const j of foe.hitBy)earnXP(S.party[j],xpRewards.combat);
    delete foe.hitBy;
  }
}
function treatmentSeconds(m){return m.skill==='surgeon'?2:TREAT_SECONDS}
function promote(j,skill){
  const m=S.party[j];
  if(!m||!promotionChoices(m).includes(skill))return;
  if(skill==='tough'){
    if(m.hp===m.max)m.hp++;
    m.max++;
  }
  // Keep the fraction of a reload or treatment already completed.
  m.skill=skill;
  if(skill==='marksman'&&m.cool)m.cool*=reloadTime(m,false)/CREW_RELOAD;
  if(skill==='surgeon'&&m.treatment)m.treatment.elapsed*=treatmentSeconds(m)/TREAT_SECONDS;
  log(m.name+' learned '+fieldSkills[skill].name+'.');
  save();updateHUD();show(modal);
}

function experienceHTML(m){
  if(m.skill){
    const skill=fieldSkills[m.skill];
    return m.xp+' XP • <span class="good">'+skill.name+'</span> • '+skill.info;
  }
  return promotionReady(m)?m.xp+' XP • <span class="em">Promotion ready</span>':m.xp+'/'+PROMOTION_XP+' XP';
}
function promotionHTML(m,j){
  const choices=promotionChoices(m);
  if(!choices.length)return '';
  return '<div class="promotion"><small>Choose one permanent skill for '+m.name+'</small>'+
    choices.map(id=>{
      const skill=fieldSkills[id];
      return button('promote-'+j+'-'+id,'<strong>'+skill.name+'</strong><small>'+skill.info+'</small>',
        'decision',false,'Teach '+m.name+' '+skill.name+'. '+skill.info);
    }).join('')+'</div>';
}
