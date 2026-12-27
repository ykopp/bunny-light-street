import { MathUtils } from 'three';
import {
  v, group, cube, ring, rod, ellipsoid, cylinder, bake, wash, leaf, duck,
  duckUmbrella, ribbon, flag,
} from './market-art.js';

const ease = MathUtils.smoothstep;
const wheelRadius = .163;

// Settle without a repeating idle bounce. A tap can start another little wave.
function hop(time, delay, duration) {
  const t = (time - delay) / duration;
  return t > 0 && t < 1 ? 4 * t * (1 - t) : 0;
}

function woodenCart(frame) {
  const deck = group(frame);
  cube(deck, -.065, .246, 0, .90, .083, .39, 'timber', .02);
  cube(deck, -.065, .388, 0, .94, .26, .46, 'mint', .048);
  cube(deck, -.065, .528, 0, 1, .065, .506, 'cream', .021);
  cube(deck, -.065, .562, 0, .90, .01, .395, 'teal', .004);
  for (const x of [-.44, .31]) {
    cube(deck, x, .40, .23, .048, .205, .02, 'teal', .009);
    ellipsoid(deck, x, .453, .246, .017, .017, .01, 'trim');
  }
  for (const z of [-.146, .146]) rod(deck, v(.37,.28,z), v(.57,.68,z), .024, 'timber');
  rod(deck, v(.57,.68,-.21), v(.57,.68,.21), .044, 'honey');
  for (const x of [-.365, .235]) rod(deck, v(x,.16,-.24), v(x,.16,.24), .041, 'timber');
  bake(deck);

  // One shared spoked wheel geometry, with four independent axle pivots.
  const template = group(frame);
  ring(template,0,0,0,wheelRadius-.034,.034,'dark');
  ring(template,0,0,0,.097,.012,'honey');
  for (let i = 0; i < 3; i++) {
    const x = .098 * Math.cos(i * Math.PI / 3), y = .098 * Math.sin(i * Math.PI / 3);
    rod(template,v(-x,-y,0),v(x,y,0),.012,'trim');
  }
  cylinder(template,0,0,0,.044,.044,.084,'honey').rotation.x = Math.PI / 2;
  ellipsoid(template,0,0,.041,.025,.025,.015,'milk');
  bake(template);
  const wheels = [];
  for (const x of [-.365,.235]) for (const z of [-.26,.26]) {
    const wheel = wheels.length ? template.clone() : template;
    wheel.position.set(x, wheelRadius, z);
    if (z < 0) wheel.rotation.y = Math.PI;
    frame.add(wheel);
    wheels.push(wheel);
  }
  wash(frame,-.06,.005,0,.67,.47,'#774827',.33,true);
  return {deck, wheels};
}

function flower(deck, index) {
  const stem = group(deck, -.39 + index * .274, .36, .259);
  const height = index === 1 ? .25 : .184;
  rod(stem,v(0,0,0),v(0,height,0),.014,'teal');
  leaf(stem,-.04,.088,.004,.92,.31);
  leaf(stem,.038,.074,.004,-.82,.30);
  for (let n = 0; n < 5; n++) {
    const a = Math.PI * (.5 + .4 * n);
    const petal = ellipsoid(stem,.059*Math.cos(a),height+.059*Math.sin(a),0,
      .052,.041,.038, index === 1 ? 'milk' : 'petal');
    petal.rotation.z = a;
  }
  ellipsoid(stem,0,height,.036,.045,.045,.025,'sun');
  return bake(stem);
}

function bunting(deck) {
  const frame = group(deck, -.065, .55, -.21);
  const point = x => v(x, .64 + .27*x*x, 0);
  for (const side of [-.47,.47]) {
    const end = point(side);
    rod(frame, v(side,0,0), end, .015, 'timber');
    ellipsoid(frame,side,end.y,0,.029,.032,.029,'trim');
  }
  for (let i = -2; i < 2; i++) rod(frame,point(i*.235),point((i+1)*.235),.008,'teal');
  bake(frame);
  // The fifth pennant is the child's answer. Preserve the exact ABABA row.
  const pennants = [-.36,-.18,0,.18,.36].map((x, i) => flag(frame,x,point(x).y,i%2===0));
  return {frame, pennants};
}

export function createParadeCart(parent) {
  const root = group(parent);
  const chassis = group(root);
  const {deck,wheels} = woodenCart(chassis);
  const bow = ribbon(deck,.488,.624,.241);
  const rider = duck(deck,0,0,0,1,true);
  const feet = group(rider);
  for (const side of [-.14,.14]) ellipsoid(feet,side,.054,.10,.10,.049,.16,'orange');
  bake(feet);
  const hand = group(rider,-.32,.27,0);
  duckUmbrella(hand).position.set(0,-.27,0);
  const seat = v(-.16,.49,.016);
  const flowers = [0,1,2].map(index => flower(deck,index));
  const {frame,pennants} = bunting(deck);
  let roll = 0;

  function update({dt,stage,age,distance,moving,heading,tap=Infinity,reduced,pickup}) {
    const t = reduced ? Infinity : age;
    const touch = reduced ? Infinity : tap;
    const underway = moving && heading != null && !reduced;
    const yaw = underway ? -.35*Math.cos(heading) : 0;
    chassis.rotation.y = reduced ? 0 : MathUtils.damp(chassis.rotation.y,yaw,8,dt);
    if (underway) roll += (Math.sin(heading) < -.06 ? 1 : -1) * distance / wheelRadius;
    const cheer = stage === 5 ? hop(t,1.03,.44) + .6*hop(t,1.5,.34) : 0;
    const rock = hop(touch,0,.35) - .54*hop(touch,.35,.29);
    const jolt = stage === 3 ? hop(t,1.42,.27) : 0;
    for (const wheel of wheels) wheel.rotation.z = (roll - .55*rock) * Math.sign(wheel.position.z);
    deck.rotation.z = .092*rock + .05*cheer;
    deck.position.y = .032*rock + .025*cheer - .025*jolt + (underway ? .008*Math.sin(roll*2) : 0);

    bow.visible = stage >= 2;
    const tie = stage === 2 ? ease(t,.10,.68) : 1;
    bow.scale.setScalar(.63*tie);
    bow.rotation.z = .77*(1-tie) + .37*rock;

    rider.visible = stage > 3 || (stage === 3 && t >= .62);
    if (rider.visible) {
      // Start on the actual counter, even while the camera and cart are moving.
      const leap = stage === 3 && pickup ? ease(t,.62,1.42) : 1;
      if (leap < 1) {
        deck.worldToLocal(rider.position.copy(pickup)).lerp(seat,leap);
        rider.position.y += 1.54*leap*(1-leap);
      } else rider.position.copy(seat);
      const bounce = hop(touch,.11,.46) + cheer;
      // Tip the parasol aside to make space for all five flags. The duck
      // moves towards the centre of the seat to keep the canopy on the cart.
      const salute = stage === 5 ? ease(t,0,.55) : 0;
      rider.position.x += .13*salute;
      rider.position.y += .13*bounce;
      rider.scale.setScalar(.86 - .34*leap);
      rider.rotation.y = -.16*leap + .5*bounce;
      rider.rotation.z = -.15*bounce + .14*jolt;
      hand.scale.set(1-.40*salute,1-.18*salute,1-.40*salute);
      hand.rotation.x = -.23*leap;
      hand.rotation.z = -.09*leap + .13*bounce + .79*salute;
    }

    for (const [i,stem] of flowers.entries()) {
      stem.visible = stage >= 4;
      const bloom = stage === 4 ? ease(t,.14+i*.19,.58+i*.19) : 1;
      stem.scale.setScalar(bloom);
      stem.rotation.z = .26*hop(touch,.10+i*.09,.37) + .15*cheer;
    }
    frame.visible = stage === 5;
    if (frame.visible) {
      frame.scale.y = ease(t,.03,.42);
      for (const [i,pennant] of pennants.entries()) {
        const lag = .095*i;
        pennant.scale.setScalar(.68*ease(t,.35+lag,.64+lag));
        pennant.rotation.x = -.57*(hop(t,.96+lag,.42) + hop(touch,lag,.42));
      }
    }
  }

  return {root,update};
}
