"use strict";

// Save the position and whether a shore day is pending. The street graph,
// current order and open door are transient and cannot replay on reload.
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
  const entrance = active ? plan.gate : plan.quay;
  const captain = {...copyPos(valid ? position : entrance), route:[]};
  // Park the actual island, including its terrain and fog, while in town.
  town = {plan, captain, shore:active, destination:null, door:null, map:null};
  active = null;
  S.ashore = false;
  selected = [];
  fx = [];
  paused = false;
  notice = '';
}

function enterTown() {
  if (town || active || !here()?.town || S.ship.route.length) return;
  prepareTown();
  save();
  updateHUD();
}

// Use the captain regardless of selection. An alerted band can still be
// pursuing the party outside its current field of view.
function gateStatus() {
  const captain = S.party[0], gate = active?.gate;
  if (!gate || !captain.hp || dist(captain,gate) > 14) return null;
  if (currentLand().bands.some(b => b.alert && !b.won)) return {combat:true};
  const missing = alive().filter(m => dist(m,gate) > 20);
  return {missing, ready:!missing.length};
}

function gateHUD() {
  const status = gateStatus();
  if (!status) return '';
  const message = status.combat ? 'Finish combat to enter town' :
    status.ready ? active.name + ' gate' + button('gate','Enter town') :
    'Waiting for ' + status.missing.map(m => m.name).join(', ') + button('regroup','Regroup');
  return '<div class="objective">' + message + '</div>';
}

function regroupAtGate() {
  if (modal || !gateStatus()?.missing?.length) return;
  selectAll();
  moveSelection(active.gate);
}

function enterFromJungle() {
  if (modal || !gateStatus()?.ready) return;
  S.party.forEach(clearOrders);
  prepareTown();
  save();
  updateHUD();
}

function leaveTown() {
  if (modal !== 'gate' || !town || dist(town.captain,town.plan.gate) > .001) return;
  closeModal();
  active = town.shore;
  town = null;
  delete S.town;
  if (!active) startExpedition();
  deployParty(active.gate);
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
  walkTown(captain, dt);
  if (captain.route.length) return map.drawCourse(captain, destination);

  if (destination.exit === 'quay') {
    active = town.shore;
    town = null;
    delete S.town;
    if (active) return embark();
    resetCamera();
  } else {
    town.destination = null;
    map.drawCourse(captain, null);
    if (destination.exit === 'gate') {
      show('gate');
    } else if (destination.label) {
      town.door = destination.label;
      tab = townServices[town.door].tabs?.[0];
      portMsg = '';
      show('port');
    }
  }
  save();
  updateHUD();
}
