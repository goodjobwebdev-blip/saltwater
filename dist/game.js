"use strict";
const $=s=>document.querySelector(s), ocean=$('#ocean');
const storageKey='saltwind-v1',goods=['Timber','Coffee','Spices','Pearls'],bases=[8,13,22,32],capacity=24;
let S,isles,active=null,selected=[],paused=false,modal='',tab='Market',lastFocus,saveOK=true;
let notice='',until=0,travelTip=true,shoreTip=true,fx=[],portMsg='',selectedPort=null;
const labels=['Sol','Kit','Bo','Nell','Pip','Mar','Juno','Rey','Finn','Lux','Uma','Tess','Ada'];
const hired=(j,gun=false)=>({name:labels[j],gun,hp:j?3:5,max:j?3:5});
const cargo=()=>S.cargo.reduce((a,b)=>a+b,0);
const here=()=>isles[S.moor];
const alive=()=>S.party.filter(p=>p.hp>0);
function start(seed){
  S={seed,ship:{x:0,y:0,route:[],dir:1},day:1,clock:0,gold:120,party:[hired(0,true),hired(1),hired(2,true),hired(3),hired(4)],cargo:[0,0,0,0],
    moor:null,goal:null,shoal:null,scouted:[],seen:[0,1,2,3],visited:[],land:{},job:null,log:[],chores:{},treasure:0,wins:0,ashore:false};
  isles=world(seed);active=null;paused=false;selected=[];fx=[];travelTip=true;shoreTip=true;notice='';
  log('Set sail on the Saltwind with 120 gold and four sailors.');
}
function restore(){
  try{
    let raw=localStorage.getItem(storageKey);
    if(raw){S=JSON.parse(raw);isles=world(S.seed);travelTip=!S.visited.length;
      if(S.ashore){active=here();selectAll();paused=true}
      return;
    }
  }catch(e){saveOK=false}
  start(int(Math.random,100000,999999));
}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(S));saveOK=true}catch(e){saveOK=false}}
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
  if(active)return;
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
      if(S.gold<35||S.party.length>=8)return;
      S.party.push(hired(S.party.length));S.gold-=35;result='A sailor joined your crew.';break;
    case 'equip':
      if(S.gold<40||S.party[j].gun)return;
      S.gold-=40;S.party[j].gun=true;result=S.party[j].name+' now carries a pistol.';break;
    case 'rest':
      if(!S.party.some(m=>m.hp<m.max))return;
      S.gold-=Math.min(10,S.gold);S.day++;S.party.forEach(m=>m.hp=m.max);result='Everyone is healthy after a night in port.';break;
    default:return;
  }
  if(!['buy','sell'].includes(action))log(result);
  save();portMsg=result;show('port');updateHUD();
}
function landPoint(i,p,level=2){
  if(i.z(p.x,p.y)>=level)return p;
  for(let r=1;r<i.w*2;r+=1){
    for(let k=0;k<12;k++){
      let a=k*TAU/12,x=p.x+Math.sin(a)*r,y=p.y+Math.cos(a)*r;
      if(i.z(x,y)>=level)return {x,y};
    }
  }
  return {x:0,y:0};
}
function createEncounter(i){
  const r=random(i.seed+7427),site=pick(r,['Rival captain','Coast guard','Smugglers','Reef raiders']);
  const loot=[],foes=[];
  // Guards gather at the main chest. Smaller finds may be safe to reach.
  for(let k=0;k<(i.town?2:int(r,2,4));k++){
    let p;
    for(let j=0;j<100;j++){
      p={x:int(r,-i.rx,i.rx),y:int(r,-i.ry,i.ry)};
      if(i.z(p.x,p.y)>7&&loot.every(l=>dist(p,l)>20)&&dist(p,{x:0,y:0})>10)break;
    }
    const kind=k===0?'chest':pick(r,['cache','spring','cargo','castaway']);
    loot.push({...landPoint(i,p,5),kind,gold:int(r,24,64),good:int(r,0,3),done:false});
  }
  if(!i.town){
    const count=int(r,2,5);
    for(let k=0;k<count;k++){
      let p=landPoint(i,{x:loot[0].x+int(r,-10,10),y:loot[0].y+int(r,-10,10)},5);
      p=freeSpot(i,p,[...foes,loot[0]],5.8);
      foes.push({...p,hp:k?2:4,max:k?2:4,gun:k===0&&site!=='Coast guard',cool:r()+.8,route:[]});
    }
  }
  return {loot,foes,site,alarmed:false};
}
function freeSpot(i,point,others,gap){
  const valid=p=>i.z(p.x,p.y)>=1.2&&others.every(o=>dist(o,p)>=gap);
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
  let i=here();if(!i)return;
  active=i;S.ashore=true;shoreTip=true;travelTip=false;
  let e=S.land[i.id]??=createEncounter(i);
  let a=Math.atan2((S.ship.y-i.y)/i.ry,(S.ship.x-i.x)/i.rx);
  let start=i.edge(a,5);
  for(let k=0;k<16&&!e.alarmed&&e.foes.some(u=>dist(u,start)<33);k++){
    start=i.edge(a+(k+1)*TAU/16,5);
  }
  start=landPoint(i,start,8);
  S.start=start;
  S.party.forEach((p,j)=>{
    let f=freeSpot(i,formation(start,j,S.party.length),S.party.slice(0,j),5.6);
    Object.assign(p,f,{route:[],target:null,cool:.1+j*.1});
  });
  selectAll();resetCamera();save();notify(i.name+'  /  '+(e.foes.some(f=>f.hp>0)?e.site+' ahead':'Quiet shores'),2.6);
}
function embark(lost=false){
  if(!active)return;
  if(lost){
    let fee=Math.floor(S.gold*.1);S.gold-=fee;S.party[0].hp=3;
    let text='Rescued at sea. Lost '+fee+' gold.';log(text);notify(text);
  }
  S.ashore=false;active=null;selected=[];paused=false;fx=[];S.day++;
  resetCamera();save();updateHUD();
}
function formation(p,k,count){
  if(count===1||k===0)return landPoint(active,{x:p.x,y:p.y});
  const a=(k-1)*TAU/(count-1),r=count>6?8:6;
  return landPoint(active,{x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});
}
function selectAll(){selected=S.party.map((m,j)=>j).filter(j=>S.party[j].hp>0)}
function selectUnit(j,multi=false){
  if(!S.party[j]?.hp)return;
  if(!multi)selected=[j];
  else if(selected.includes(j)){if(selected.length>1)selected=selected.filter(n=>n!==j)}
  else selected.push(j);
  updateHUD();
}
function landRoute(unit,p){
  return route(unit,p,(x,y)=>active.z(x,y)>=.4,{x:active.w,y:active.h},2);
}
function order(p,multi=false){
  const e=S.land[active.id],mate=near(p,alive()),foe=near(p,e.foes.filter(f=>f.hp>0)),chest=near(p,e.loot.filter(l=>!l.done));
  if(mate&&dist(mate,p)<4&&(!foe||dist(mate,p)<=dist(foe,p))){
    selectUnit(S.party.indexOf(mate),multi);return;
  }
  const attack=foe&&dist(foe,p)<6&&(!chest||dist(foe,p)<dist(chest,p));
  if(attack)p=foe;
  else if(chest&&dist(chest,p)<7)p=chest;
  else if(active.z(p.x,p.y)<-4){notify('Choose a spot on the island.');return}
  shoreTip=false;
  selected.forEach((id,j)=>{
    let m=S.party[id];if(m.hp<=0)return;
    m.target=attack?e.foes.indexOf(foe):null;
    m.route=landRoute(m,attack?foe:formation(p,j,selected.length));m.pathAge=0;
  });
  save();updateHUD();
}
function findLoot(l){
  l.done=true;S.treasure++;
  let msg;
  if(l.kind==='spring'){
    S.party.forEach(m=>m.hp=m.max);msg='Fresh spring! All crew healed.';
  }else if(l.kind==='castaway'&&S.party.length<8){
    let m=hired(S.party.length);S.party.push({...m,x:l.x,y:l.y,cool:0,route:[],target:null});msg=m.name+' joined your crew!';
  }else if(l.kind==='cargo'&&cargo()<capacity){
    let count=Math.min(capacity-cargo(),3);S.cargo[l.good]+=count;msg='Recovered '+count+' '+goods[l.good].toLowerCase()+'.';
  }else{
    let gold=l.kind==='chest'?l.gold+25:l.gold;
    S.gold+=gold;msg=(l.kind==='chest'?'Treasure! ':'Found a purse! ')+'+'+gold+' gold';
  }
  log(active.name+' • '+msg);notify(msg);save();
}
function shoreTick(dt){
  const e=S.land[active.id],foes=e.foes.filter(f=>f.hp>0),pals=alive();
  fx=fx.filter(f=>(f.life-=dt)>0);
  if(!pals.length){embark(true);return}
  if(!e.alarmed&&foes.some(f=>pals.some(p=>dist(p,f)<25))){
    e.alarmed=true;log('Skirmish with '+e.site.toLowerCase()+' on '+active.name+'.');notify(e.site+' attacking!',2);
  }
  function act(m,targets,bad){
    if(m.hp<=0)return;
    m.cool=Math.max(0,m.cool-dt);m.pathAge=(m.pathAge||0)+dt;
    let focus=bad?null:e.foes[m.target];
    if(focus&&focus.hp<=0){m.target=null;m.route=[];focus=null}
    let target=focus||near(m,targets.filter(v=>v.hp>0));
    const range=m.gun?21:6,canHit=target&&dist(m,target)<=range;
    if((bad||focus)&&target){
      if(canHit)m.route=[];
      else if(!m.route.length||m.pathAge>.48){m.route=landRoute(m,target);m.pathAge=0}
    }
    if(!bad||target)walk(m,dt*(bad?6:11));
    if(canHit&&!m.cool&&(!bad||e.alarmed)){
      m.cool=m.gun?(bad?2.45:1.55):(bad?1.8:1.03);
      target.hp=Math.max(0,target.hp-1);
      fx.push({x:m.x,y:m.y,tx:target.x,ty:target.y,gun:m.gun,life:.27,bad});
      if(!target.hp&&!bad&&e.foes.every(f=>!f.hp)){
        S.gold+=28;S.wins++;log('Won a skirmish on '+active.name+'.');notify('Coast clear! +28 gold');
      }
      if(!target.hp&&bad){
        selected=selected.filter(j=>S.party[j].hp>0);
        if(!selected.length)selectAll();
        notify(target.name+' is down. Rest at a port to recover.');
      }
      updateHUD();
    }
  }
  for(const m of pals)act(m,foes,false);
  if(e.alarmed)for(const m of foes)act(m,pals,true);
  // Keep stationary fighters individually selectable even in a melee.
  const fighters=[...pals,...foes];
  for(let j=1;j<fighters.length;j++)for(let k=0;k<j;k++){
    const a=fighters[j],b=fighters[k],d=dist(a,b);
    if(d>=4.75||!a.hp||!b.hp)continue;
    const dx=d?(a.x-b.x)/d:1,dy=d?(a.y-b.y)/d:0;
    const push=Math.min((4.8-d)*.5,dt*12);
    for(const unit of [a,b]){
      const f=unit===a?push:-push;
      if(unit.route.length===0&&active.z(unit.x+dx*f,unit.y+dy*f)>1){unit.x+=dx*f;unit.y+=dy*f}
    }
  }
  for(const l of e.loot)if(!l.done&&pals.some(p=>p.hp>0&&dist(p,l)<5.4)){
    if(l.kind==='chest'&&foes.some(f=>f.hp>0&&dist(f,l)<14))continue;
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
  const title=S.party[0];
  markup($('#health'),Array.from({length:5},(_,i)=>ico(i<title.hp?'heart':'empty')).join(''));
  $('#captain').title='Captain '+title.name+' • '+title.hp+'/5 health';
  markup($('#resources'),button('log',ico('coin')+S.gold,'coins',false,S.gold+' gold')+
    button('crew',ico('people')+alive().length+'/'+S.party.length,'',false,alive().length+' healthy out of '+S.party.length+' crew')+
    button('cargo',ico('crate')+cargo()+'/'+capacity,'',false,cargo()+' of '+capacity+' cargo spaces used')+
    button('log',ico('sun')+'Day '+S.day,'',false,'Voyage day '+S.day));
  markup($('#pause'),ico(paused?'play':'pause'));$('#pause').ariaLabel=paused?'Resume':'Pause';$('#pause').title=paused?'Resume (Space)':'Pause (Space)';
  markup($('#notices'),(paused?button('pause',active?'Paused • Give orders or resume':'Paused • Resume','paused'):'')+(notice?'<div>'+notice+'</div>':''));
  let hint='',controls='';
  if(active){
    const members=S.party.map((m,j)=>button('select-'+j,'<span><i style="--c:'+(j?'#53d4ff':'#ffce42')+'"></i>'+ico(m.gun?'gun':'sword')+'</span><div class="hp"><b style="width:'+100*m.hp/m.max+'%"></b></div>','unit'+(selected.includes(j)?' selected':''),!m.hp,(j?'':'Captain ')+m.name+' • '+m.hp+' HP • '+(m.gun?'Pistol':'Cutlass'))).join('');
    controls=(shoreTip?'<div class="legend">Pick a dot, then tap land to move or red to attack. Search the X marks.</div>':'')+
      '<div class="bar plank">'+button('all','All',selected.length===alive().length?'gold':'soft',false,'Select all crew')+members+button('embark','Board ship','soft')+'</div>';
  }else if(here()){
    let i=here();
    hint='<div class="bar plank"><div class="loc">'+ico(i.town?'anchor':'palm')+i.name+'</div>'+
      (i.town?button('port',S.job?.id===i.id?'Deliver parcel':'Visit port','gold'):'')+
      button('land','Go ashore',i.town?'soft':'gold')+'</div>';
  }else if(travelTip){
    hint='<div class="hint">'+ico('cursor')+'Click to sail <span class="dot">•</span> Drag to explore</div>';
  }else if(S.ship.route.length){
    let label=S.shoal?'Sandbar':S.goal==null?'Under sail':(S.seen.includes(S.goal)?isles[S.goal].name:'Unknown coast');
    hint='<div class="bar plank"><div class="loc">'+label+'</div>'+button('stop','Stop')+'</div>';
  }
  markup($('#action'),hint);markup($('#orders'),controls);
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
    content=row('Rest at the inn','Restore everyone’s health in one day.',button('rest','Rest '+Math.min(10,S.gold),'gold',S.party.every(m=>m.hp===m.max)))+
      row('Hire a sailor',S.party.length+' of 8 berths filled',button('hire','Hire 35','gold',S.gold<35||S.party.length>=8))+crewHTML(true);
  }
  return summary+'<div class="tabs">'+['Market','Jobs','Crew'].map(t=>button('tab-'+t,t,'tab'+(tab===t?' selected':''))).join('')+'</div>'+content+
    '<div id="outcome" role="status">'+portMsg+'</div>';
}
function crewHTML(port=false){
  return S.party.map((m,j)=>row((j?'':'Captain ')+m.name,m.hp+'/'+m.max+' health • '+(m.gun?'Pistol':'Cutlass'),port&&!m.gun?button('equip-'+j,'Pistol 40','soft',S.gold<40):'',m.gun?'gun':'sword')).join('');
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
    '<h2>On foot</h2><p>Gold is your captain, blue is your crew and red marks enemies. Select a dot or crew button, then click a destination or enemy. Pick All to regroup. Reach an X to search it. Defeat any nearby guards to open the treasure.</p>'+
    '<p>Pistols fire at range. A sailor with a cutlass can chase a target you select. Wounded sailors recover at an inn. Losing the whole party costs 10% of your gold.</p>'+
    '<h2>Controls</h2><p>Space pauses time so you can issue orders ashore. Use 1–8 to select a sailor, Shift to group them, A for all, M for the chart, L for the log and Esc to close.</p><div class="line">'+button('close','Back to voyage','gold')+'</div>';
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
    title=here().name;img='anchor';html=portHTML(here());
  }
  if(mode==='crew'){
    title='Your crew';img='people';html='<p class="small">Gold marks your captain. Blue marks your sailors. Visit a port to heal, recruit or buy pistols.</p>'+crewHTML();
  }
  if(mode==='cargo'){
    title='Cargo hold';img='crate';html='<p>'+cargo()+' of '+capacity+' spaces used.</p>'+goods.map((g,j)=>row(g,'',S.cargo[j]+' units')).join('')+
      '<p class="small">Buy and sell goods at a port with an anchor marker.</p>';
  }
  if(mode==='log'){title="Captain's log";html=journal()}
  if(mode==='guide'){title='How to play';img='map';html=guide()}
  if(mode==='chart'){
    title='Sea chart';img='map';selectedPort=S.job?.id??null;
    html='<small>Choose a coast to plot a route. Gold anchors mark ports. Uncharted islands are marked with a question mark.</small><canvas id="chart" width="810" height="520" aria-label="World chart"></canvas><div id="chartInfo"></div>';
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
  if(mode==='chart')drawChart();
  if(old!==mode)box.querySelector('.close').focus({preventScroll:true});
}
function pause(){
  if(modal){closeModal();return}
  if(!active){save();show('menu');return}
  paused=!paused;save();updateHUD();
}
function action(cmd,shift){
  const [a,k]=cmd.split('-'),j=Number(k);
  if(['guide','log','cargo','crew','chart','new'].includes(a)){show(a);return}
  switch(a){
    case 'close':closeModal();break;
    case 'pause':pause();break;
    case 'in':zoomBy(1.22);break;
    case 'out':zoomBy(1/1.22);break;
    case 'home':resetCamera();break;
    case 'stop':S.ship.route=[];S.goal=null;S.shoal=null;save();updateHUD();break;
    case 'land':land();break;
    case 'embark':embark();break;
    case 'all':selectAll();updateHUD();break;
    case 'select':selectUnit(j,shift);break;
    case 'plot':closeModal();sail(null,isles[selectedPort]);break;
    case 'port':tab=S.job?.id===S.moor?'Jobs':'Market';portMsg='';show('port');break;
    case 'tab':tab=k;portMsg='';show('port');$('#panel').scrollTop=0;break;
    case 'restart':{
      const s=$('#seed').value.trim();
      if(s&&!/^[0-9]{1,9}$/.test(s)){$('#seed').setCustomValidity('Use up to nine digits.');$('#seed').reportValidity();break}
      start(s?Number(s):int(Math.random,100000,999999));resetWorld();resetCamera();closeModal();save();break;
    }
    default:if(modal==='port')trade(a,j);
  }
}
document.addEventListener('click',e=>{
  let b=e.target.closest('button');
  if(b&&!b.disabled)action(b.dataset.do,e.shiftKey);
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
  if(k==='+'||k==='=')zoomBy(1.22);
  if(k==='-')zoomBy(1/1.22);
  if(active){
    if(k==='a'){selectAll();updateHUD()}
    if(/^[1-8]$/.test(k))selectUnit(Number(k)-1,e.shiftKey);
  }
});
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){save();if(active&&!paused){paused=true;updateHUD()}}
});
