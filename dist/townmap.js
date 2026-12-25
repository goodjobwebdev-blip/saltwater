"use strict";

// Shared by the game and the standalone preview. Only redraw the scenery on
// entry or resize. The signs, route and captain use the same projection.
const townSymbols = {Tavern:'people', Shop:'crate', 'Port master':'log', Shipyard:'anchor', Church:'heart'};

function townMap(town, order, exits) {
  const signs = $('#signs'), canvas = $('#town'), course = $('#course');
  let view, target;
  signs.replaceChildren();
  function sign(place, symbol) {
    const button = document.createElement('button'), span = document.createElement('span');
    button.place = place;
    if (place.exit) button.className = 'exit';
    span.append(icon(symbol), place.label);
    button.append(span);
    button.onclick = () => order(place);
    signs.append(button);
  }
  for (const {door, label} of town.buildings) sign({point:door, label}, townSymbols[label]);
  if (exits.gate) sign({point:town.gate, label:exits.gate, exit:'gate'}, 'palm');
  sign({point:town.quay, label:exits.quay, exit:'quay'}, 'anchor');

  function position(element, point) {
    element.style.left = view.x(point.x) + 'px';
    element.style.top = view.y(point.y) + 'px';
  }

  function drawCourse(captain, destination) {
    position($('#gold'), captain);
    if (target !== destination) {
      target = destination;
      for (const button of signs.children) button.classList.toggle('target', button.place === target);
    }
    course.style.display = destination ? 'block' : 'none';
    if (!destination) return;
    course.querySelector('polyline').setAttribute('points', [captain, ...captain.route].map(p => view.x(p.x)+','+view.y(p.y)).join(' '));
    course.querySelector('circle').setAttribute('cx', view.x(destination.point.x));
    course.querySelector('circle').setAttribute('cy', view.y(destination.point.y));
  }

  function layout(top, bottom) {
    view = townView(innerWidth, innerHeight, top, bottom);
    drawTown(canvas, town, view);
    for (const button of signs.children) {
      const {point} = button.place;
      position(button, point);
      if (point === town.quay) {
        const half = button.offsetWidth / 2;
        button.style.left = Math.max(half + 4, view.x(point.x) - view.unit*13 - half) + 'px';
      } else if (point === town.gate) {
        // Keep the flagpoles and the returning captain visible on short screens.
        const x = view.x(point.x), half = button.offsetWidth/2;
        const offset = (point.x < 0 ? 1 : -1)*(view.unit*23 + half);
        button.style.left = clamp(x+offset, half+4, innerWidth-half-4) + 'px';
        button.style.top = Math.max(top+button.offsetHeight/2, view.y(point.y)-view.unit*15) + 'px';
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
        button.classList.toggle('target', button.place === target);
      }
    }
    return view;
  }

  canvas.onclick = event => {
    const point = view.point(event.clientX, event.clientY);
    for (const button of signs.querySelectorAll('.exit')) {
      const exit = button.place.point;
      const beyond = exit === town.gate ? point.y <= exit.y : point.y >= 55 && point.y <= exit.y + 10;
      if (beyond && Math.abs(point.x - exit.x)*view.sx <= 11*view.unit) return order(button.place);
    }
    const street = nearestStreet(town, point, view.sx, view.sy);
    if (street.distance <= Math.max(view.unit*8, 15)) order({point:street.point});
  };
  return {layout, drawCourse};
}
