import {BufferGeometry, Float32BufferAttribute, MathUtils, Quaternion} from 'three';
import {v, group, part, ellipsoid, cylinder, ring, rod, bake, wash, leaf, plate, cup} from './market-art.js';

const {smoothstep, damp} = MathUtils;
const sides = [-1, 1];

// Lower lobes, a plump shoulder and the dimple by the stalk. Eight
// gently inflated panels give the apple its hot-air balloon silhouette.
function envelope() {
  const profile = [
    [0,-.318],[.105,-.338],[.18,-.318],[.252,-.262],[.328,-.17],
    [.387,-.05],[.409,.066],[.4,.156],[.359,.245],[.30,.297],
    [.216,.325],[.148,.319],[.075,.285],[.034,.265],[0,.25],
  ];
  const positions = [], triangles = [];
  const n = 48;
  profile.forEach(([r,y], row) => {
    for (let i = 0; i < n; ++i) {
      const a = 2*Math.PI*i/n;
      const radius = r*(.986 + .014*Math.cos(8*a));
      positions.push(radius*Math.cos(a), y, .86*radius*Math.sin(a));
      if (row) {
        const k = (row-1)*n+i;
        const next = (row-1)*n+(i+1)%n;
        triangles.push(k,k+n,next,next,k+n,next+n);
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions,3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry;
}

function appleFace(parent) {
  const head = group(parent,0,.69,0);
  head.rotation.x = -.27;
  part(head,envelope(),'#ed4840');
  rod(head,v(0,.235,0),v(-.054,.455,0),.027,'timber');
  const sprout = leaf(head,.108,.417,0,-1.19,.86,'#4f9854');
  sprout.rotation.x = -.38;
  rod(head,v(-.03,.36,.034),v(.20,.45,.04),.009,'#b1cc69');
  ellipsoid(head,-.226,.223,.245,.068,.028,.019,'#ffe8c8').rotation.z=.55;
  ellipsoid(head,-.303,.158,.216,.021,.02,.014,'#ffe8c8');
  const eyes = group(head,0,.018,0);
  for(const side of sides) {
    ellipsoid(eyes,side*.137,0,.321,.045,.057,.028,'#47272b');
    ellipsoid(eyes,side*.137-.009,.019,.347,.014,.015,.008,'milk');
    ellipsoid(head,side*.213,-.058,.264,.059,.032,.02,'#ffae98').rotation.y=side*.58;
  }
  ring(head,0,-.012,.338,.066,.013,'#542b2a',2.14).rotation.z=1.5*Math.PI-1.07;
  bake(head);
  bake(eyes);

  // Four petals echo the four apples arranged on the plate.
  const flower = group(head,.255,.243,.232);
  flower.rotation.y = .38;
  for(let i=0;i<4;i++){
    const a = i*Math.PI/2;
    ellipsoid(flower,.067*Math.cos(a),.067*Math.sin(a),0,.065,.053,.038,'#fff4dc').rotation.z=a;
  }
  ellipsoid(flower,0,0,.039,.047,.047,.03,'sun');
  bake(flower);
  return {head, eyes, flower};
}

function gondola(parent) {
  const box = group(parent);
  cylinder(box,0,.30,0,.204,.158,.185,'honey');
  cylinder(box,0,.21,0,.166,.152,.041,'timber');
  cylinder(box,0,.397,0,.218,.219,.047,'timber');
  cylinder(box,0,.416,0,.199,.199,.016,'#8d5036');
  for(let i=0;i<14;i++) {
    const a=i*Math.PI/7;
    rod(box,v(.156*Math.cos(a),.226,.156*Math.sin(a)),
      v(.2*Math.cos(a),.382,.2*Math.sin(a)),.012,'trim');
  }
  ellipsoid(box,0,.388,.213,.04,.042,.021,'sun');
  bake(box);

  // Each wing hinges at the rim, so the dishes flap without detaching.
  const wings = sides.map(side=>{
    const pivot = group(parent,side*.187,.35,-.018);
    const dish = plate(pivot,side*.149,-.02,0,.157);
    dish.rotation.x = .42;
    return pivot;
  });

  const mug = cup(parent,0,0,0);
  const toast = cup(parent,0,0,0,'red');
  cylinder(toast,0,.36,0,.165,.161,.016,'orange');
  rod(toast,v(-.076,.34,.034),v(-.178,.54,.048),.019,'mint');
  bake(toast);
  return {wings, mug, toast};
}

export function createFruitBalloon(parent) {
  const root = group(parent);
  root.name = 'fruit-balloon';
  const shadow = wash(root,0,.012,0,.42,.3,'#753914',.31,true);
  const floating = group(root);
  const canopy = group(floating,0,.402,0);
  for(const side of sides) {
    for(const z of [-.084,.084]) rod(canopy,v(side*.174,0,z),v(side*.278,.635,z),.012,'timber');
  }
  bake(canopy);
  const {head, eyes, flower} = appleFace(canopy);
  const {wings, mug, toast} = gondola(floating);
  const destination = v(-.03,.425,.14);
  const unroll = new Quaternion();
  let time = 0, lean = 0, flapPhase = 0;

  function update({dt,stage,age,moving,heading,tap=Infinity,reduced,pickup}) {
    time += dt;
    const t = reduced ? Infinity : age;
    const final = stage === 5;
    const launch = final ? smoothstep(t,1.78,2.75) : 0;
    const cheer = final ? smoothstep(t,1.04,1.77) : 0;
    const phase = reduced ? 0 : time;
    const hop = !reduced && tap < .92 ? Math.sin(Math.PI*tap/.92) : 0;
    const bob = .035*Math.sin(phase*3);
    const height = 1.04*launch + .21*hop + bob;
    lean = reduced ? 0 : damp(lean,moving && heading !== null ? Math.sin(heading)*.087 : 0,7,dt);
    // Move into the space above the street before flying past the shop.
    const slide = final ? smoothstep(t,1.8,2.29) : 0;
    const away = launch**3;
    floating.position.set(-.45*slide-.15*away,height,-1.5*away);
    floating.rotation.z = lean + .032*Math.sin(phase*2.1) + .19*hop;
    shadow.position.z = floating.position.z;
    shadow.position.x = floating.position.x;
    shadow.scale.setScalar(1-.36*height);
    shadow.visible = stage !== 1 || t > 1.55;
    const inflate = stage === 1 ? smoothstep(t,.75,1.65) : 1;
    canopy.visible = inflate > 0;
    canopy.scale.setScalar(inflate);
    head.position.y = .69 + .107*cheer;
    head.rotation.x = -.27 + .24*hop;
    eyes.scale.y = !reduced && (phase%3.9 > 3.76 || (tap>.13 && tap<.39)) ? .12 : 1;
    flower.visible = stage >= 2;
    const bloom = stage === 2 ? smoothstep(t,.3,.94) : 1;
    flower.scale.setScalar(bloom);
    flower.rotation.z = .74 + 1.56*(1-bloom);

    mug.visible = stage >= 3 && (!final || t < 1.27);
    const load = stage === 3 ? smoothstep(t,.28,.89) : 1;
    mug.position.set(-.03,.375+.12*Math.sin(Math.PI*load),.048);
    mug.scale.setScalar(.79*load*(final ? 1-smoothstep(t,.83,1.27) : 1));

    // At 1.27 s the jug has finished pouring and the counter releases the
    // red cup. Keep it level in world space until it settles in the basket.
    toast.visible = final && t >= 1.27;
    if (toast.visible) {
      const caught = smoothstep(t,1.27,1.89);
      toast.position.copy(destination);
      if (pickup && caught < 1) {
        unroll.copy(floating.quaternion).invert();
        toast.position.copy(pickup).sub(root.position).sub(floating.position)
          .applyQuaternion(unroll).lerp(destination,caught);
        // Swing out to the side first, clearing the apple and its rigging.
        const arc = Math.sin(Math.PI*caught);
        toast.position.x += .31*arc;
        toast.position.z += .96*arc;
        toast.position.y += .16*arc*(1-caught);
      }
      toast.rotation.z = -floating.rotation.z*(1-caught);
      toast.scale.setScalar(1-.11*caught);
    }
    const spread = stage === 4 ? smoothstep(t,.34,.95) : 1;
    const flapping = moving || final;
    flapPhase += dt*(flapping ? 10 : 4);
    const flutter = reduced ? 0 : Math.sin(flapPhase)*(flapping ? .41 : .13);
    wings.forEach((wing,i)=>{
      wing.visible = stage >= 4;
      wing.scale.setScalar(spread);
      wing.rotation.z = sides[i]*(.23+flutter+.6*hop+.24*cheer);
    });
  }
  return {root,update};
}
