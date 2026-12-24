"use strict";

// Only position belongs to the voyage. The street graph, current order and
// open door are transient, so a reload can never trigger a service or exit.
const townServices = {
  Tavern: {tabs:['Crew']},
  Shop: {tabs:['Market', 'Equipment']},
  'Port master': {tabs:['Jobs']},
  Shipyard: {info:'The shipwrights are fitting a new mast. Ask the port master for work on the docks.'},
  Church: {info:'The bell rings for sailors still at sea. The parish register is closed today.'},
};

function prepareTown(position) {
  const plan = makeTown(here());
  const valid = position && Number.isFinite(position.x) && Number.isFinite(position.y) &&
    nearestStreet(plan, position).distance < .001;
  const captain = {...copyPos(valid ? position : plan.quay), route:[]};
  town = {plan, captain, destination:null, door:null, map:null};
  paused = false;
  notice = '';
}

function enterTown() {
  if (town || active || !here()?.town || S.ship.route.length) return;
  prepareTown();
  save();
  updateHUD();
}

function townBar() {
  const dest = town.destination, label = dest?.label || 'Road';
  const status = paused ? 'Paused · ' + (dest ? label + ' queued' : 'Give an order')
    : dest ? 'Walking · ' + label : 'Tap a road or building';
  return '<div class="bar plank"><div class="loc">' + ico('anchor') + town.plan.name +
    '</div><span id="town-status" aria-live="polite">' + status + '</span>' +
    button('hold', 'Hold', 'soft', !dest, 'Hold position (H)') + '</div>';
}

function townOrder(place) {
  if (!town || modal) return;
  const route = place ? townRoute(town.plan, town.captain, place.point) : [];
  if (place && !route.length) return;
  town.captain.route = route;
  town.destination = place;
  town.door = null;
  town.map.drawCourse(town.captain, place);
  save();
  updateHUD();
}

function townTick(dt) {
  const {captain, destination, map} = town;
  if (!destination) return;
  walk(captain, 60 * dt);
  if (captain.route.length) return map.drawCourse(captain, destination);

  if (destination.exit === 'quay') {
    town = null;
    delete S.town;
    resetCamera();
  } else {
    town.destination = null;
    map.drawCourse(captain, null);
    if (destination.label) {
      town.door = destination.label;
      tab = townServices[town.door].tabs?.[0];
      portMsg = '';
      show('port');
    }
  }
  save();
  updateHUD();
}
