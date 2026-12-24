"use strict";

const $ = selector => document.querySelector(selector);
const worldNumber = 941768;
const ports = world(worldNumber).filter(i => i.town && ['Roseport','Brinebay'].includes(i.name));
const samples = {
  Tavern: {
    'Recruit a sailor': 'Kit offers to join the crew for 12 gold.',
    'Ask for a room': 'Two hammocks are free until sunrise.',
  },
  Shop: {
    'Browse cargo': 'A bale of cloth costs 9 gold.',
    'Inspect a pistol': 'The gunsmith has one flintlock for sale.',
  },
  'Port master': {
    'Check deliveries': 'A sealed parcel is waiting for a captain.',
    'Find dock work': 'Unload the morning catch for 5 gold.',
  },
  Shipyard: {
    'Inspect the ship': 'The hull is sound. A sail needs patching.',
    'Ask about timber': 'The yard needs six logs for a new mast.',
  },
  Church: {
    'Read the register': 'Three sailors signed in from the morning tide.',
    'Ask about lost items': 'A brass compass is waiting for its owner.',
  },
};
const symbols = {Tavern:'people', Shop:'crate', 'Port master':'log', Shipyard:'anchor', Church:'heart'};
let town, view, captain, destination, paused, entry = 'quay';

function position(element, point) {
  element.style.left = view.x(point.x) + 'px';
  element.style.top = view.y(point.y) + 'px';
}

function drawCourse() {
  position($('#gold'), captain);
  $('svg').style.display = destination ? 'block' : 'none';
  if (!destination) return;
  $('polyline').setAttribute('points', [captain, ...captain.route].map(p => view.x(p.x)+','+view.y(p.y)).join(' '));
  $('circle').setAttribute('cx', view.x(destination.point.x));
  $('circle').setAttribute('cy', view.y(destination.point.y));
}

function layout() {
  const top = $('header').getBoundingClientRect().bottom + 8;
  const bottom = innerHeight - $('footer').getBoundingClientRect().top + 8;
  view = townView(innerWidth, innerHeight, top, bottom);
  drawTown($('#town'), town, view);
  placeSigns();
  drawCourse();
}

function placeSigns() {
  for (const button of $('#signs').children) {
    const {point} = button.place;
    position(button, point);
    if (point === town.quay) {
      button.style.left = view.x(point.x) - view.unit*13 - button.offsetWidth/2 + 'px';
    } else if (point === town.gate) {
      button.style.top = view.y(point.y) - view.unit*15 + 'px';
    } else {
      button.style.width = 43*view.unit + 'px';
      const sign = button.firstChild;
      const space = Math.min(view.x(point.x), innerWidth - view.x(point.x));
      // On short screens move signs beside their roofs to clear the road.
      const above = view.sy * 41 > sign.offsetHeight + 27*view.unit || space < 24*view.unit + sign.offsetWidth;
      const inset = Math.max(0, sign.offsetWidth/2 + 8 - space);
      sign.style.translate = -Math.sign(point.x)*inset + 'px';
      button.style.height = (above ? 27*view.unit + sign.offsetHeight : 30*view.unit) + 'px';
      button.className = above ? '' : point.x < 0 ? 'west' : 'east';
      button.classList.toggle('target', button.place === destination);
    }
  }
}

function updateHUD(message) {
  $('#pause').toggleAttribute('data-paused', paused);
  $('#pause').replaceChildren(icon(paused ? 'play' : 'pause'), document.createElement('span'));
  const action = paused ? 'Resume' : 'Pause';
  $('#pause span').textContent = action;
  $('#pause').ariaLabel = action;
  $('#pause').title = action + ' (Space)';
  $('#hold').hidden = !destination;
  for (const button of $('#signs').children) button.classList.toggle('target', button.place === destination);
  const target = destination?.label || 'Road';
  $('#status').textContent = message || (paused
    ? 'Paused · ' + (destination ? target + ' queued' : 'Give an order or resume')
    : destination ? 'Walking · ' + target : 'Tap a road to walk or a building to visit.');
  if (view) drawCourse();
}

function start(at) {
  entry = at;
  captain = {...town[entry], route:[]};
  destination = null;
  paused = false;
  for (const button of $('#start').children) button.ariaPressed = String(button.id === at);
  updateHUD();
}

function switchPort(port) {
  town = makeTown(port);
  for (const button of $('nav').children) button.ariaPressed = String(button.textContent === town.name);
  $('#signs').replaceChildren();
  function sign(place, symbol) {
    const button = document.createElement('button'), span = document.createElement('span');
    button.place = place;
    if (place.exit) button.className = 'exit';
    span.append(icon(symbol), place.label);
    button.append(span);
    button.onclick = () => order(place);
    $('#signs').append(button);
  }
  for (const {door, label} of town.buildings) sign({point:door, label}, symbols[label]);
  sign({point:town.gate, label:'To jungle', exit:'Jungle gate · The road leads into the jungle.'}, 'palm');
  sign({point:town.quay, label:'To ship', exit:'Quay · Board your ship here.'}, 'anchor');
  start(entry);
  layout();
}

function order(place) {
  const route = townRoute(town, captain, place.point);
  if (!route.length) return;
  captain.route = route;
  destination = place;
  updateHUD();
}

function openMenu(label) {
  $('#heading').textContent = label;
  $('#outcome').textContent = '';
  $('#services').replaceChildren();
  for (const [service, reply] of Object.entries(samples[label])) {
    const button = document.createElement('button');
    button.className = 'soft';
    button.type = 'button';
    button.textContent = service;
    button.onclick = () => $('#outcome').textContent = reply;
    $('#services').append(button);
  }
  $('#panel').showModal();
}

function frame(now) {
  const elapsed = clamp((now - previous) / 1000, 0, .05);
  previous = now;
  if (!paused && destination && !$('#panel').open) {
    walk(captain, 60 * elapsed);
    if (captain.route.length) drawCourse();
    else {
      const {exit, label} = destination;
      destination = null;
      updateHUD(exit);
      if (label && !exit) openMenu(label);
    }
  }
  requestAnimationFrame(frame);
}

$('#town').onclick = event => {
  const point = view.point(event.clientX, event.clientY);
  // The trail beyond the gate and the far end of the pier lead to exits.
  for (const button of document.querySelectorAll('#signs .exit')) {
    const exit = button.place.point;
    const beyond = exit === town.gate ? point.y <= exit.y : point.y >= exit.y && point.y <= exit.y + 10;
    if (beyond && Math.abs(point.x - exit.x)*view.sx <= 10*view.unit) return order(button.place);
  }
  const street = nearestStreet(town, point, view.sx, view.sy);
  if (street.distance <= Math.max(view.unit*8, 15)) order({point:street.point});
};
$('#pause').onclick = () => { paused = !paused; updateHUD(); };
$('#hold').onclick = () => { destination = null; captain.route = []; updateHUD(); };
document.addEventListener('keydown', event => {
  if ($('#panel').open || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === 'Space' || event.key === 'Escape') {
    event.preventDefault();
    if (!event.repeat) $('#pause').click();
  } else if (event.key.toLowerCase() === 'h') $('#hold').click();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !paused && !$('#panel').open) $('#pause').click();
});
window.addEventListener('resize', layout);
$('#portrait').append(portrait());
$('#world').textContent = 'World ' + worldNumber;
$('#message').prepend(icon('cursor'));
$('#quay').prepend(icon('anchor'));
$('#gate').prepend(icon('palm'));
$('#quay').onclick = () => start('quay');
$('#gate').onclick = () => start('gate');
for (const port of ports) {
  const button = document.createElement('button');
  button.textContent = port.name;
  button.className = 'tab';
  button.onclick = () => switchPort(port);
  $('nav').append(button);
}
switchPort(ports[0]);
document.fonts.ready.then(placeSigns);
let previous = performance.now();
requestAnimationFrame(frame);
