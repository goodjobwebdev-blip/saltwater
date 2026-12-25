"use strict";
function paper(w,h=w){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  c.getContext('2d').imageSmoothingEnabled=false;return c;
}
function box(c,color,x,y,w=1,h=1){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
function oval(c,color,x,y,w,h){
  for(let k=-h;k<=h;k++){
    let u=Math.round(Math.sqrt(1-k*k/((h+.4)**2))*w);
    box(c,color,x-u,y+k,2*u+1);
  }
}
function line(c,color,x,y,u,v,size=1){
  let n=Math.max(Math.abs(x-u),Math.abs(y-v),1);
  for(let i=0;i<=n;i++)box(c,color,x+(u-x)*i/n,y+(v-y)*i/n,size,size);
}
function poly(c,color,pts){
  let xs=[],ys=[];
  for(let j=0;j<pts.length;j+=2){xs.push(pts[j]);ys.push(pts[j+1])}
  for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
    let hits=[];
    for(let i=0,j=ys.length-1;i<ys.length;j=i++){
      if((ys[i]<=y&&ys[j]>y)||(ys[j]<=y&&ys[i]>y))hits.push(Math.round(xs[i]+(y-ys[i])/(ys[j]-ys[i])*(xs[j]-xs[i])));
    }
    hits.sort((a,b)=>a-b);
    for(let j=0;j+1<hits.length;j+=2)box(c,color,hits[j],y,hits[j+1]-hits[j]+1);
  }
}
const pal={k:'#101f32',b:'#284864',n:'#172f47',B:'#49768b',w:'#fff9da',o:'#d88432',y:'#ffcb4b',Y:'#fff096',t:'#42d9c3',T:'#178e95',g:'#56b665',G:'#a7e570',a:'#93ced6',r:'#ef5146',R:'#983732',s:'#c78b51',S:'#f2c583',d:'#87482d',D:'#562e25',h:'#ffdc9c',p:'#eb9963',f:'#bd6145'};
function sprite(c,rows,x,y,palette=pal){
  rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(palette[row[i]])box(c,palette[row[i]],x+i,y+j)});
}
const glyphs={
 coin:['....kkkkkk','..kkooyyyokk','.koyYYYYYYyok','.kyYYyyyyooyk','koYyyoooyyyook','kyYyoyYYoyyook','kyYyoyyyoyyook','kyyyoyyyoyyook','koyyyooyyyooDk','.koyyyyyyooDk','.kDoooooooDDk','..kkDDDDDDkk','....kkkkkk'],
 people:['.....kkkk','....kwwwwk','...kwwwwwak','...kakkkkak','...kSpppSpk','.kkkShhhSpkkk','kwwbkSSSpkbwwk','kaakkkddkkkaak','kSpkwwwwwwkpSk','.kkkbbbbbbkkk','kkbkwaaaawkbbk','kbbkBBBBBBkbbk','kkkkkkkkkkkkkk'],
 crate:['kkkkkkkkkkkkkk','khSSSSSSSSSSsk','kSdddddddddddk','kSsSdddddssDsk','kSdsSdddsSDdsk','kSddssdsSDddsk','kSdddsSSDdddsk','kSdddsSsddddsk','kSddsSDssdddsk','kSdsSDddsSddsk','kSsSDddddssDsk','kSddddddddddsk','kSSSsssssssssk','kkkkkkkkkkkkkk'],
 sun:['......yy','..y...yy...y','..yy......yy','.....oooo','....oyYYyo','...oyYYYYyo','yy.oyYYYYyo.yy','yy.oyYYYYyo.yy','...oyyyyyyo','....oyyyyo','.....oooo','..yy......yy','..y...yy...y','......yy'],
 map:['....kkk....kk','..kkYYsk.kkYhk','kkwwwwhkkwwwhk','kwggwwShhwwghk','khgggwShwaaghk','khatawShwaawhk','kwttawShwaawhk','kwaawwShwwrwrk','kwwwwwShwwwrwk','kwggwwShwwrwrk','kwwwYYSshwwwhk','kYhskkkShwhhsk','kkk....kkhskk','.........kk'],
 log:['..kkkkkkkkkkk','.kwwwwwwwwwwk','kdhhhhhhhhhhk','koooooooooook','kyddsssssssdk','kyddssYYsssdk','kyddsssssssdk','kyddshhhhssdk','kyddsssssssdk','kyddsssssssdk','kyddsssssssdk','kyddddddddddk','kkkkkkkkkkkkk','.......rrr','.......r.r'],
 pause:['.kkkkk..kkkkk','.kwwwk..kwwwk','.kwwwk..kwwwk','.kwwwk..kwwwk','.kwwwk..kwwwk','.kwwwk..kwwwk','.kwwwk..kwwwk','.kwwwk..kwwwk','.kwwwk..kwwwk','.kaSSk..kaSSk','.kkkkk..kkkkk'],
 play:['..kk','..kwkk','..kwwwkk','..kwwwwwkk','..kwwwwwwwkk','..kwwwwwwwkk','..kwwwwwkk','..kwwwkk','..khkk','..kk'],
 cursor:['kk','kwk','kwwk','kwwwk','kwwwwk','kwwwwwk','kwwwwwwk','kwwwwwwwk','kwwwwkkkkk','kwwkawk','kwk.kawk','kk..kawk','.....kk'],
 anchor:['.....yyyy','....yy..yy','....yy..yy','.....yyyy','......yy','...yyyyyyyy','......yy','......yy','.y....yy....y','yyy...yy...yyy','.yyy..yy..yyy','..yyyyyyyyyy','....yyyyyy','......yy'],
 palm:['......ggg','..GGGggggg','..gggGGgg.GGG','....ggggGggggg','..ggGGGGgg','.ggGgggSgggg','..g...sS..ggg','......sS....g','......sS','.....sS','.....sS','....sS','...ssSS'],
 sword:['...........kkk','..........kawk','.........kawak','........kawak','.......kawak','......kawak','..kk.kawak','..kykawak','...kokak','...kkyk','..kdkkyk','.kdk..kk','kyk','kk'],
 gun:['..........kkk','.........kBBk','........kBBk','.......kBak','......kBak','.....kBak','....ksak','...kssk','..kskkk','.ksk.k','ksSk','kSdk','kdk','kk'],
 heart:['.kkk.kkk.','krrrkrrrk','khrrrrrrk','krrrrrrrk','.krrrrRk.','..krRRk..','...kRk...','....k....'],
 empty:['.kkk.kkk.','kbbbkbbbk','kbbbbbbbk','kbbbbbbbk','.kbbbbbk.','..kbbbk..','...kbk...','....k....']
};
function icon(name){
  let rows=glyphs[name]||glyphs.coin;
  const heart=name==='heart'||name==='empty';
  let c=paper(heart?9:16,heart?8:16);
  sprite(c.getContext('2d'),rows,Math.floor((c.width-Math.max(...rows.map(s=>s.length)))/2),Math.floor((c.height-rows.length)/2));
  c.className='ico';c.setAttribute('aria-hidden','true');return c;
}
function portrait(){
  const p=paper(28),c=p.getContext('2d');
  box(c,'#529bad',0,0,28,28);box(c,'#7ecac4',0,11,28,17);
  sprite(c,[
  '..........kkkkkkk',
  '........kkbbbbbbnkk',
  '......kkbyyyyyyyynbkk',
  '.....kbyynnnnnnnnyynbk',
  '..kkkbyynnnnYYnnnnnyybkkk',
  '.kbyyyynnnnYYYYnnnnnyyyybk',
  '.kbybnnnnnnYnnYnnnnnnnnybk',
  '.kbybnnnnnnnYYnnnnnnnnnybk',
  '..kbyynnnnnnnnnnnnnnnnyyk',
  '...kbyyyyyyyyyyyyyyyyyyk',
  '....kkRRrrrrrrrrrrrrrkk',
  '.....kddddkkkkkkkkkddk',
  '.....kddphhhSSSSSSSkdk',
  '....kSdkphkkhSSSkkkSdk',
  '....kSpdphhkhSSSSkSSdk',
  '....kpfddphhhSSSSSSSdk',
  '.....kydddpSSSSppSSddk',
  '......kddDddDDDDDDddDk',
  '......kddDddddhhddDdDk',
  '.....kkddDDddddddddDDk',
  '....kbbkddDDdddddDDDk',
  '...kbyyykddDDDDDDDDkbk',
  '..kbybbbykddDDDDDdknyyk',
  '.kbybbbbbykkdddddkwknbyk',
  'kyybbbbbbynwkkkkkwbnkbyyk',
  'kbbbbkbbyynwwwwwbbyynbbbk',
  'kbbbbkbbynnnwwwbnnyynbbbk'],0,1);return p;
}
function compass(){
  let p=paper(57),c=p.getContext('2d');
  const ring=(r,k)=>oval(c,k,28,29,r,r);
  ring(23,pal.k);ring(21,'#b0743d');ring(20,'#ffdb85');ring(18,pal.k);ring(17,'#193d52');
  for(let i=0;i<32;i++){
    let a=TAU*i/32;
    line(c,i%4?'#90b8b2':'#ffdc84',28+Math.cos(a)*16,29+Math.sin(a)*16,28+Math.cos(a)*(i%4?15:13),29+Math.sin(a)*(i%4?15:13));
  }
  for(let j=0;j<8;j++){
    c.save();c.translate(28,29);c.rotate(j*Math.PI/4);
    let len=j%2?13:25;
    poly(c,pal.k,[-5,0,0,-len,5,0]);poly(c,j%2?'#ce9355':j?'#fff5ce':'#ff6a46',[-4,0,0,-len+2,0,0]);
    poly(c,j%2?'#8f623b':j?'#cf975b':'#c43532',[1,-len+6,3,0,1,0]);c.restore();
  }
  ring(4,pal.k);ring(3,pal.y);ring(1,pal.d);
  box(c,pal.k,24,0,9,8);
  sprite(c,['w...w','ww..w','ww..w','w.w.w','w..ww','w..ww','w...w'],26,0);return p;
}
function boat(){
  const p=paper(60,54),c=p.getContext('2d'),ink='#2c2731',brown='#763d29';
  const b=(...a)=>box(c,...a),l=(...a)=>line(c,...a),s=(...a)=>poly(c,...a);
  // Bowsprit, standing rigging, mainmast and foremast
  l(ink,38,43,58,35,2);l('#b3783b',43,40,58,35);
  for(let [x,y] of [[15,14],[30,4],[42,17]]){
    b(ink,x-1,y,3,39-y);b('#a15730',x,y,1,39-y);
    l('#493331',x,y+3,x-12,40);l('#493331',x,y+4,x+13,39);
  }
  s(ink,[31,1,24,0,19,2,13,1,16,5,12,8,19,8,24,6,31,7]);
  s('#d53a34',[30,2,24,1,19,3,15,2,18,5,15,7,19,7,24,5,30,6]);
  l('#ff7441',21,3,28,2);
  function sail(x,y,w,h){
    const v=Math.floor(h*.55);
    b(ink,x-3,y-1,w+5,2);b('#ca8846',x-2,y-1,w+3);
    s(ink,[x,y,x+w,y,x+w+3,y+v,x+w+2,y+h+1,x+6,y+h,x-3,y+h+2,x+1,y+v]);
    s('#dbc398',[x+1,y,x+w-1,y,x+w+2,y+v,x+w+1,y+h,x+6,y+h-1,x-1,y+h+1,x+2,y+v]);
    s('#fff7d6',[x+1,y,x+w-2,y,x+w+1,y+v,x+w-1,y+h-2,x+3,y+h-2,x+2,y+v]);
    b('#fffcdf',x+3,y+1,w-5,2);b('#f1dda9',x+3,y+h-2,w-3);
  }
  sail(7,19,12,8);sail(6,29,13,8);sail(35,21,11,7);sail(35,30,12,7);
  sail(22,10,13,8);sail(19,20,17,13);
  // Small red wind rose on the mainsail
  s('#ce5037',[29,22,30,26,34,27,30,28,29,32,28,28,24,27,28,26]);b('#ed9c52',29,27);
  s(ink,[4,36,17,36,20,39,43,39,54,36,51,43,44,49,13,49,7,44]);
  s('#ac562d',[6,37,16,37,19,40,43,40,52,38,49,43,43,48,14,48,8,43]);
  b('#592f2b',10,43,38,3);b('#f5a442',10,42,38);b('#ffcf66',7,38,10);b('#d98337',14,46,30);
  for(let i=12;i<=44;i+=6){b(ink,i,42,3,3);b('#fbba56',i,42,2)}
  b('#654231',15,47,26);b(ink,13,48,30);
  return p;
}
function palm(c,x,y,v=0){
  oval(c,'#487738',x-2,y,5,1);
  let rows=[
   '....kkk....kkk',
   '..kgGGgkk.kGGgk',
   '.kgggggggkgGggkkk',
   '...kk.ggGgGgkgTggk',
   '..kgGGGgggggkk.kkk',
   '.kgGggkggooggGGgk',
   'kgTkkkgooskkgggGgk',
   'kkk..kgTksk.kTkkgk',
   '.....kTkksk..kk.kk',
   '.....kk.kdsk',
   '........kssk',
   '........kdsk',
   '........kssk',
   '.......kdsk',
   '.......kssk',
   '......kddsk',
   '......kkkkk'];
  const colors={...pal,k:'#145343',g:v===1?'#52af43':'#63bd42',G:v===2?'#f0e554':'#c3dd48',T:'#218454',s:'#f7b14e',d:'#8b4e29'};
  if(v>1)rows=rows.map(s=>s.padEnd(18,'.').split('').reverse().join(''));
  sprite(c,rows,x-8,y-16,colors);
}
function rock(c,x,y,w,h,peak=false){
  const k='#364757',p='#616569',m='#8e8879',b='#c3ae89',a='#eed49c';
  let top=y-h,t=x-Math.floor(w*.16);
  poly(c,k,[x-w,y+1,x-w+1,y-h*.28|0,t-3,top,t+2,top,x+w,y-2,x+w,y+2,x+2,y+4]);
  poly(c,p,[x-w+2,y,t-2,top+1,t+2,top+1,x+w-1,y-1,x+w-3,y+1]);
  poly(c,m,[x-w+1,y,t-2,top+1,t,top+1,x+1,y-3,x-3,y+1]);
  poly(c,b,[x-w+2,y-2,t-2,top+1,t+1,top+1,t-2,top+6,x-4,y-4]);
  box(c,a,t-2,top+1,4);
  if(peak){
    line(c,k,x+3,top+8,x+6,y-3);line(c,p,x-1,y-8,x-3,y-2);
    box(c,'#568543',x-w+3,y-1,5,2);
  }
}
function bush(c,x,y,r,n,col){
  const [k,p,m,b,h]=col;
  oval(c,k,x,y,r,r-1);oval(c,p,x-1,y-1,r-1,r-1);
  oval(c,m,x-1,y-2,r-2,r-2);
  for(let i=0;i<r+1;i++){
    let u=int(n,-r+2,r-2),v=int(n,-r+2,1);
    if(u*u+v*v>r*r)continue;
    box(c,n()>.4?b:m,x+u-1,y+v-1,3,2);
    if(n()>.48)box(c,h,x+u-1,y+v-1,2);
  }
}
function house(c,x,y,v,cool){
  oval(c,'#776e40',x,y,7,2);
  sprite(c,[
  '.........k',
  '...kkkkkksk',
  '..krrrrrrrk',
  '.krooooooork',
  'kroooooororrk',
  'kkkkkkkkkkkkk',
  '.kwwwwwhhssk',
  '.kwkkwhhkssk',
  '.khkkwhhkssk',
  '.kkkkkkkkkkk'],x-6,y-9,{...pal,o:(cool?['#61a8cf','#f59c4c','#5995ba']:['#f57839','#f9a846','#e65d38'])[v],r:(cool?['#335d83','#b45832','#235774']:['#ae3f28','#c56729','#ac342a'])[v],k:'#573729'});
}
function lighthouse(c,x,y){
  sprite(c,[
   '.....k',
   '....krk',
   '...korkk',
   '..krrrrrk',
   '...kYYYk',
   '...kYoyk',
   '..kkkkkkk',
   '...kwwsk',
   '...kwwsk',
   '...krRdk',
   '...krrRk',
   '..kwwwssk',
   '..kwwwssk',
   '..kwkwssk',
   '..krrrRRk',
   '..krrrRRk',
   '.kwwwwhssk',
   '.kwwkkhssk',
   '.kwwkkhssk',
   '.kwwkkhssk',
   'kkkkkkkkkkk'],x-5,y-20);
}
function ruins(c,x,y){
  oval(c,'#376b37',x,y,16,5);
  for(let k=0;k<4;k++){
    const w=14-2*k;
    box(c,'#484f41',x-w,y-4*k-4,w*2+1,5);
    box(c,'#a8925d',x-w+1,y-4*k-3,w*2-1,3);
    box(c,'#e1c37a',x-w,y-4*k-4,w*2+1);
    for(let j=x-w+2;j<x+w-2;j+=5)box(c,'#866e50',j+(k%2?2:0),y-4*k-3,1,2);
  }
  for(let j=0;j<7;j++)box(c,'#ffe199',x-3,y-j*2,7);
  box(c,'#664d34',x-5,y-23,11,8);box(c,'#d7ad64',x-4,y-22,9,7);
  box(c,'#263934',x-2,y-20,5,6);box(c,'#d1ae65',x-6,y-24,13,2);
  box(c,'#579032',x+2,y-25,5,3);box(c,'#95bf45',x-7,y-24,5,3);
  box(c,'#55922f',x-6,y-21,2,6);box(c,'#4e8d33',x+6,y-10,6,2);
}
function windmill(c,x,y){
  oval(c,'#527338',x,y,8,2);
  poly(c,'#674234',[x-6,y+1,x-3,y-17,x+3,y-17,x+6,y+1]);
  poly(c,'#ffe5ac',[x-4,y,x-2,y-16,x+2,y-16,x+4,y]);
  box(c,'#663632',x-1,y-4,3,5);
  poly(c,'#b14533',[x-5,y-13,x,y-20,x+5,y-13]);
  for(let a of [-1,1])for(let b of [-1,1]){
    line(c,'#7f4828',x,y-14,x+a*9,y-14+b*9,2);
    line(c,'#fff5cd',x+a*4-b,y-14+b*4,x+a*9-b,y-14+b*9,2);
  }
  box(c,'#984b33',x-1,y-15,3,3);
}
// Find the actual centerline crossings on shore, then sample the channel
// at sea-pixel centers in a short strip across the beach and surf.
function riverMouths(c,i,attempt){
  const shore=shoreIsland(i),scale=shore.shoreScale,{point,row,limit}=riverChannel(shore,attempt);
  let inland=false;
  for(let t=-limit;t<=limit;t++){
    const bed=row(t),mid=point((bed.lo+bed.hi)/2,t);
    const land=shore.z(mid.x,mid.y)>=0;
    if(land===inland)continue;
    inland=land;
    const mouth=Math.round(t/scale);
    for(let v=mouth-9;v<=mouth+9;v++){
      const {lo,hi}=row(v*scale);
      for(let u=Math.ceil(lo/scale);u<=hi/scale;u++){
        const {x,y}=point(u,v),d=i.z(x,y);
        if(d< -2.5||d>7)continue;
        const edge=Math.min(u*scale-lo,hi-u*scale);
        box(c,d< -1?'#67ddeb':edge<scale?'#33c7cb':d<1?'#159fcb':'#137bb7',x,y);
      }
    }
  }
}
function islandArt(i,attempt){
  const {w,h,seed,z,rx,ry}=i,p=paper(w*2+1,h*2+1),c=p.getContext('2d'),n=random(seed);
  const temple=i.id===2||(!i.town&&i.id>3&&i.palm===1),mill=i.id===3||(i.town&&i.id>3&&i.palm===2);
  const forest=[
    ['#0c604a','#13764e','#27934a','#55ac38','#99c73e'],
    ['#115d4e','#127655','#238845','#46a443','#80c64a'],
    ['#0b5b4b','#117651','#2b9143','#58ac3b','#b0d342']][i.palm];
  c.translate(w,h);
  for(let y=-h;y<=h;y++)for(let x=-w;x<=w;x++){
    let d=z(x,y),k=n(),v=noise(x/9,y/6,seed+7),su=d+v*1.6;
    if(d<-19)continue;
    let col=
      su< -16?null:
      su< -12?'#149dbdaa':
      su< -9?'#17b5c8':
      su< -6?'#1cc7c8':
      su< -3?'#3ed6c4':
      d< -1.1?'#7de4ce':
      d< .65?'#edfff0':
      d< 1.7?'#ffc565':
      d< 3?'#ffe593':
      su< 5?'#ffeb9c':
      su< 6.3?'#dfbd59':
      su< 7.6?'#8fba39':
      su< 10?'#abd342': v>.1?'#86c23d':'#72b83c';
    if(col){
      if(d< -2&&d> -12&&k<.028)col='#82e4ce';
      if(d>2&&d<5&&k<.075)col='#e9b958';
      if(d>8&&k<.07)col=k>.04?'#bbd844':'#5ea535';
      if(d>.65&&d<2&&z(x,y-2)>d)col='#cd8e43';
      box(c,col,x,y);
    }
  }
  let objects=[];
  const place=(y,draw)=>objects.push({y,draw});
  // Split the high ground into groves and clearings.
  for(let j=0;j<rx*ry*.19;j++){
    const x=int(n,-rx,rx),y=int(n,-ry,ry),d=z(x,y);
    if(d<11||(temple&&Math.abs(x)<17&&y>-10&&y<18)||(i.town&&Math.abs(x)<28&&y> -10&&y<i.dock.y))continue;
    if(noise(x/16,y/14,seed+19)+d/ry<.29)continue;
    place(y,()=>bush(c,x,y,int(n,4,7),n,forest));
  }
  const ridgeX=i.town?int(n,-22,-9):int(n,-11,11);
  if(temple)place(8,()=>ruins(c,0,6));
  else if(!mill){
    for(let j=-1;j<=1;j++){
      const x=ridgeX+j*9,y=-Math.floor(ry*.29)+int(n,-2,2);
      if(z(x,y)<10)continue;
      place(y+4,()=>rock(c,x,y,int(n,8,12),j?int(n,11,17):int(n,19,24),true));
    }
  }
  for(let j=0;j<rx*.8;j++){
    const x=int(n,-rx,rx),y=int(n,-ry,ry);
    if(z(x,y)>6&&z(x,y)<12){
      if(n()<.35)place(y,()=>rock(c,x,y,3,3));
      else if(n()<.6)place(y,()=>bush(c,x,y,3,n,forest));
    }
  }
  let palms=[];
  for(let j=0;j<rx*5&&palms.length<Math.ceil(rx*.205);j++){
    let x=int(n,-rx,rx),y=int(n,-ry,ry),d=z(x,y);
    if(d<5||d>19||i.town&&Math.abs(x)<29&&y>-10||palms.some(p=>dist(p,{x,y})<14))continue;
    palms.push({x,y});place(y+3,()=>palm(c,x,y,int(n,0,3)));
  }
  for(let j=0;j<rx/11;j++){
    const {x,y}=i.edge(n()*TAU,-int(n,7,13));
    if(i.town&&Math.abs(x)<12)continue;
    const a=int(n,2,4);oval(c,'#c7f5de',x,y+1,a+2,2);rock(c,x,y-1,a,a+1);
  }
  if(i.town){
    // Winding lane leading to a timber jetty.
    let dock=i.dock.y;
    for(let y=-3;y<=dock-2;y++){
      const x=Math.round(Math.sin(y*.19)*3);
      if(z(x,y)>3)box(c,'#e1ba60',x-4,y,9);
    }
    const houses=[[-13,-1],[0,-5],[13,0],[-20,9],[-7,12],[10,12],[22,9]];
    for(let [x,y] of houses){
      x+=int(n,-2,2);y+=int(n,-2,2);
      if(z(x,y)>4)place(y+2,()=>house(c,x,y,int(n,0,2),mill));
    }
    const a=i.edge(.45,6);
    if(mill)place(12,()=>windmill(c,Math.min(a.x,rx-8),Math.min(10,a.y)));
    else place(a.y+4,()=>lighthouse(c,a.x,a.y));
    place(dock+19,()=>{
      box(c,'#633f2c',-5,dock-3,11,18);
      for(let y=dock-3;y<dock+15;y+=2)box(c,y%3?'#bb783d':'#d59b52',-4,y,9,1);
      for(let y=dock-2;y<dock+16;y+=6)for(let x of [-5,4]){
        box(c,'#583927',x,y-2,2,4);box(c,'#f1bb6b',x,y-2,2);
      }
    });
    place(16,()=>{box(c,pal.D,0,-13,1,17);box(c,pal.r,1,-13,7,4);box(c,pal.Y,1,-12,2,2)});
  }
  objects.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
  if(attempt)riverMouths(c,i,attempt);
  return p;
}
function waterTile(seed){
  let p=paper(320,300),c=p.getContext('2d');
  // Periodic noise tiles so an ocean uses just one small texture.
  for(let y=0;y<300;y++)for(let x=0;x<320;x++){
    let u=x/320,v=y/300;
    function seamless(k,j,t){
      const a=noise(u*k,v*j,t)*(1-u)+noise((u-1)*k,v*j,t)*u;
      const b=noise(u*k,(v-1)*j,t)*(1-u)+noise((u-1)*k,(v-1)*j,t)*u;
      return a*(1-v)+b*v;
    }
    let b=seamless(4,6,seed)+.4*seamless(11,24,seed+1)+.14*seamless(28,66,seed+4);
    box(c,b<-.6?'#0c78a7':b<-.34?'#0d80ad':b<-.12?'#0f87b3':b<.22?'#108db8':b<.5?'#1093bb':'#1299bd',x,y);
  }
  let n=random(seed);
  for(let j=0;j<650;j++){
    let x=int(n,0,317),y=int(n,0,298),w=int(n,1,5);
    box(c,j%4?'#5ad9e04c':'#08699956',x,y,w);
    if(j%6===0)box(c,'#4fc3d858',x+w,y-1,3);
  }
  return p;
}
