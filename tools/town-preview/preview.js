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
let town, map, view, captain, destination, paused, entry = 'quay';

function drawCourse() {
  map.drawCourse(captain, destination);
}

function layout() {
  const top = $('header').getBoundingClientRect().bottom + 8;
  const bottom = innerHeight - $('footer').getBoundingClientRect().top + 8;
  view = map.layout(top, bottom);
  drawCourse();
}

function updateHUD(message) {
  $('#pause').toggleAttribute('data-paused', paused);
  $('#pause').replaceChildren(icon(paused ? 'play' : 'pause'), document.createElement('span'));
  const action = paused ? 'Resume' : 'Pause';
  $('#pause span').textContent = action;
  $('#pause').ariaLabel = action;
  $('#pause').title = action + ' (Space)';
  $('#hold').hidden = !destination;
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
  map = townMap(town, order, {gate:'To jungle', quay:'To ship'});
  view = null;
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
      updateHUD(exit === 'gate' ? 'Jungle gate · The road leads into the jungle.' :
        exit === 'quay' ? 'Quay · Board your ship here.' : '');
      if (label && !exit) openMenu(label);
    }
  }
  requestAnimationFrame(frame);
}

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
document.fonts.ready.then(layout);
let previous = performance.now();
requestAnimationFrame(frame);
