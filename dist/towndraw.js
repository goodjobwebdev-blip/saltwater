"use strict";

// Static pixel art. Reuse Saltwind's palette, sprites, and drawing primitives
// from art.js. Stretch the gaps between landmarks on tall or wide screens,
// keeping the sprites square and the same streets under the pointer.
function townView(width, height, top, bottom) {
  const sx = Math.min(width / 234, (height - top - bottom) / 100);
  const sy = Math.min((height - top - bottom) / 174, sx * 1.85);
  const unit = Math.min(sx * 1.18, sy);
  const cx = width / 2, cy = (height + top - bottom) / 2;
  return {
    unit, sx, sy,
    x: x => cx + x * sx, y: y => cy + y * sy,
    point: (x, y) => ({x: (x - cx) / sx, y: (y - cy) / sy}),
  };
}

function drawTown(canvas, town, view) {
  const {seed, quay, gate} = town, r = random(seed + 4001);
  const {unit, sx} = view;
  const X = x => Math.round(view.x(x) / unit), Y = y => Math.round(view.y(y) / unit);
  const w = canvas.width = Math.ceil(canvas.clientWidth / unit);
  const h = canvas.height = Math.ceil(canvas.clientHeight / unit);
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  const forest = ['#0c604a','#13764e','#27934a','#55ac38','#99c73e'];
  const coast = x => Y(60) + Math.round(5*noise(x/28, 1, seed) + 2*noise(x/7, 1, seed));
  const clearing = (x, y) => Math.max(Math.abs(x-X(0)) - 97*sx/unit, Y(-57)-y)
    + noise(x/23, y/18, seed+8)*12;

  // Jungle, beach and bands of surf.
  c.fillStyle = c.createPattern(waterTile(seed), 'repeat');
  c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x++) {
    const shore = coast(x);
    for (let y = 0; y < Math.min(h, shore+19); y++) {
      const d = shore-y, v = noise(x/14, y/12, seed+1), n = r();
      const depth = d + v*3;
      const color = depth < -15 ? '#149dbdaa' : depth < -11 ? '#17b5c8' :
        depth < -7 ? '#1cc7c8' : depth < -4 ? '#3ed6c4' : d < -1 ? '#7de4ce' :
        d < 1 ? '#edfff0' : d < 2 ? '#ffc565' : depth < 6 ? '#ffeb9c' :
        depth < 9 ? '#f6cd71' : depth < 11 ? '#b8c845' :
        clearing(x,y) > 0 ? '#196440' : v > .05 ? '#9ec545' : '#80b33a';
      box(c, n > .94 ? (d < 0 ? '#b8f5de' : d < 10 ? '#deb354' : '#93cf42') : color, x, y);
    }
  }
  for (let y = 0; y < Y(54); y += 5) {
    for (let x = 0; x < w; x += 6) {
      const u = x + int(r,0,5), v = y + int(r,0,4);
      if (coast(u)-v < 13) continue;
      if (clearing(u,v) > -3) {
        bush(c,u,v,int(r,5,9),r,forest);
        if (r() < .09) palm(c,u,v,int(r,0,2));
      } else if (r() < .08) {
        const flower = pick(r,['#ff7352','#ffe668','#fff6c1']);
        for (let i=0; i<3; i++) {
          const a = u + int(r,-3,3), b = v + int(r,-2,2);
          box(c,'#487738',a,b,2,2);
          box(c,flower,a,b-1,2);
        }
      }
    }
  }

  // Stamp the whole network in each color so the borders join at forks.
  const entrance = [{x: gate.x, y: -Math.ceil(view.y(0)/view.sy)-10}, gate];
  for (const [radius, color] of [[8,'#88943c'],[7,'#bd904c'],[6,'#edc477']]) {
    for (const [a,b] of [...town.streets, entrance]) {
      const dx = X(b.x)-X(a.x), dy = Y(b.y)-Y(a.y);
      const n = Math.ceil(Math.hypot(dx,dy));
      for (let i=0; i<=n; i++) {
        const x = X(a.x)+dx*i/n, y = Y(a.y)+dy*i/n;
        oval(c,color,x,y,radius,radius);
      }
    }
  }

  // Speckle the surface after stamping so later stamps do not erase it.
  for (const [a,b] of town.streets) {
    const dx = X(b.x)-X(a.x), dy = Y(b.y)-Y(a.y);
    for (let i=0; i<Math.hypot(dx,dy); i++) {
      const t = r();
      box(c,r() < .55 ? '#dca95e' : '#ffe094',X(a.x)+dx*t+int(r,-5,5),Y(a.y)+dy*t+int(r,-5,5),int(r,1,2));
    }
  }

  // Keep groves clear of every road and doorway.
  for (const sign of [-1,1]) {
    for (const [x,y] of [[42,-39],[96,-32],[96,26],[43,27]]) {
      const u = X(sign*x), v = Y(y);
      bush(c,u-4,v,6,r,forest);
      bush(c,u+5,v+1,4,r,forest);
      palm(c,u,v,int(r,0,2));
    }
    for (let i=0; i<5; i++) {
      const x = X(sign*int(r,88,135));
      const y = coast(x) + int(r,6,26);
      oval(c,'#b3f4db',x,y+1,6,2);
      rock(c,x,y-1,int(r,3,6),int(r,3,7));
    }
  }
  if (town.square) {
    const x = X(0), y = Y(12);
    oval(c,'#678236',x,y+3,12,8);
    oval(c,'#344757',x,y+1,11,8);
    oval(c,'#d1bea1',x,y,10,7);
    oval(c,'#178e95',x,y,8,5);
    oval(c,'#42d9c3',x,y+1,7,3);
    box(c,'#fff9da',x-1,y-8,3,9);
    oval(c,'#49768b',x,y-8,5,2);
    oval(c,'#93ced6',x,y-9,5,1);
    box(c,'#fff9da',x,y-13,1,5);
    for (const d of [-1,1]) line(c,'#edfff0',x+4*d,y-8,x+5*d,y-2);
  } else {
    for (const x of [-29,-17,-8]) palm(c,X(x),Y(4),int(r,0,2));
    for (const x of [17,27]) palm(c,X(x),Y(32),int(r,0,2));
  }

  for (const {door, roof} of town.buildings) drawHouse(c,X(door.x),Y(door.y),roof);
  drawTownGate(c,X(gate.x),Y(gate.y));
  for (const side of [-1,1]) {
    for (let i=0; i<5; i++) bush(c,X(gate.x)+side*(19+i*5),Y(gate.y)+1,5,r,forest);
  }

  const q = X(quay.x), end = Y(quay.y)+9;
  for (let y=Y(53); y<end; y+=3) {
    box(c,pal.D,q-10,y,21,3);
    box(c,pick(r,[pal.s,'#d59b52']),q-9,y,19,2);
    box(c,pal.S,q-9,y,int(r,4,15));
    if ((end-y)%12 < 3) for (const x of [q-10,q+10]) {
      box(c,pal.D,x-2,y-2,4,6);
      box(c,pal.S,x-1,y-1,2,2);
    }
  }
  c.drawImage(boat(),q+14,Y(78)-30,49,44);
  sprite(c,glyphs.crate,q-24,Y(57)-8);
}

function drawTownGate(c, gx, gy) {
  for (const side of [-1,1]) {
    const x = gx + 12*side;
    box(c,pal.D,x-3,gy-14,7,19);
    box(c,pal.s,x-2,gy-12,4,15);
    box(c,pal.S,x-2,gy-12,1,15);
    box(c,pal.D,x,gy-24,1,12);
    box(c,pal.r,x,gy-24,8,5);
    box(c,pal.Y,x,gy-23,5);
  }
  box(c,pal.D,gx-17,gy-15,35,6);
  box(c,pal.s,gx-16,gy-14,33,3);
  box(c,pal.S,gx-16,gy-14,33);
}

function drawHouse(c, x, y, roof) {
  const [shade, tile, shine] = {
    red: ['#a4382b','#ef5146','#ff9260'], amber: ['#b45832','#f59c4c','#ffda73'],
    blue: ['#235774','#438fc0','#93ced6'], teal: ['#176065','#20ad99','#70e7c2'],
    violet: ['#503664','#9265bc','#d5a5ef'],
  }[roof];
  const k = '#492e29';
  oval(c,'#687733',x+2,y-3,22,5);
  box(c,k,x-18,y-18,37,16);
  box(c,'#fff3c9',x-16,y-14,33,10);
  box(c,'#de9d60',x-16,y-14,33,3);
  box(c,k,x-5,y-12,11,10);
  box(c,pal.d,x-3,y-10,7,8);
  box(c,pal.y,x+1,y-7,2,2);
  box(c,pal.S,x-5,y-3,11,2);
  for (const side of [-1,1]) {
    const a = x + side*11;
    box(c,k,a-3,y-11,7,6);
    box(c,pal.b,a-2,y-10,5,4);
    box(c,pal.a,a-2,y-10,2,3);
    box(c,pal.d,a-4,y-5,9);
  }
  for (let i=0; i<15; i++) {
    const w = 14 + Math.floor(i/2);
    box(c,k,x-w,y-28+i,w*2+1,2);
    if (i) box(c,i%4 === 0 ? shade : tile,x-w+2,y-28+i,w*2-3);
    if (i%4 === 1) box(c,shine,x-w+2,y-28+i,w+4);
    if (i%4 === 3) for (let j=-12; j<=12; j+=6) box(c,shade,x+j+(i%8===3?0:3),y-29+i,1,2);
  }
  box(c,k,x-16,y-29,33,3);
  box(c,shine,x-15,y-28,31);
  if (roof === 'amber') {
    for (let i=-3; i<=3; i++) box(c,i%2 ? '#fff5da' : '#e64b32',x+i*5-2,y-15,5,4);
  } else if (roof === 'violet') {
    box(c,pal.w,x-1,y-25,3,10);
    box(c,pal.w,x-4,y-22,9,2);
  } else if (roof === 'red') {
    box(c,k,x+7,y-32,7,9);
    box(c,pal.s,x+8,y-31,5,7);
    box(c,k,x+6,y-33,9,3);
  } else {
    sprite(c,glyphs.anchor,x-7,y-27);
  }
}
