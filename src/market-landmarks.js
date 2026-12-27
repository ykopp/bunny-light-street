import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  washMaterial, v, group, cube, ellipsoid, cylinder, ring, rod, cutout, bake, wash, scallopedAwning, parasol, arch, leaf, duck, duckUmbrella, cup, plate, banana, apple, basket, wagon, ribbon, flag
} from './market-art.js';
import * as THREE from 'three';
import { routeQuestionIds } from './routes.js';
import {createTravelFriend, leavesCounterAt} from './travel-friends.js';
const counterStyles = {
  1: ['scallops','rose'], 2: ['parasol','teal'], 3: ['arch','night'],
  4: ['scallops','mint'], 5: ['trellis','teal'], 6: ['produce','honey'],
  7: ['workshop','night'], 8: ['roll','plum'], 9: ['trellis','night'],
  10: ['produce','leaf'], 11: ['scallops','honey'], 12: ['parasol','mint'],
};
function createCounter(parent,questionId) {
  const g=group(parent); const [roof,base]=counterStyles[questionId];
  const awning=group(g);
  cube(g,0,.66,0,2.05,.95,1.0,base,.07);
  cube(g,0,.19,0,2.13,.16,1.08,'timber',.045);
  cube(g,0,1.16,.155,2.30,.13,1.52,'trim',.045);
  cube(g,0,1.22,.155,2.31,.055,1.53,'cream',.02);
  // Carved frame and narrow painted flutes keep the front edge legible in portrait.
  cube(g,0,.7,.515,1.83,.66,.035,'cream',.055);
  cube(g,0,.7,.54,1.74,.56,.03,base,.04);
  for(const x of [-.66,-.53,.53,.66]) cube(g,x,.70,.563,.025,.38,.02,'trim',.008);
  if(roof==='scallops'){
    for(const x of [-.90,.90]){
      cube(awning,x,1.96,-.36,.11,1.44,.12,'timber',.025);
      rod(awning,v(x,2.14,-.35),v(x,2.44,.29),.045,'trim');
    }
    for(let i=0;i<7;i++) scallopedAwning(awning,-1.18+i*.337,-1.18+(i+1)*.337,.40,-.64,2.74,i%2?'cream':base);
  }else if(roof==='parasol'){
    cube(g,.46,1.78,-.22,.11,1.29,.11,'timber',.035);
    const shade=parasol(awning,.21,2.38,-.24,1.43,.62,[base,'cream']);shade.scale.z=.86;
  }else if(roof==='arch'){
    for(const x of [-.98,.98]){
      cube(awning,x,1.85,-.30,.13,1.24,.13,base,.025);
      cube(awning,x,2.38,-.30,.21,.13,.21,'trim',.025);
    }
    arch(awning,1.14,.62,-.33,'trim');arch(awning,1.08,.60,-.25,base);
  }else{
    for(const x of [-.92,.92])cube(awning,x,1.90,-.36,.088,1.34,.095,'timber',.025);
    if(roof==='roll'){
      // A haberdashery has an oversized bolt of cloth with turned wooden ends.
      const spool=cylinder(awning,0,2.55,-.22,.145,.145,2.12,base);spool.rotation.z=Math.PI/2;
      for(const x of [-1.08,1.08]){const end=cylinder(awning,x,2.55,-.22,.18,.18,.085,'trim');end.rotation.z=Math.PI/2;}
      for(let i=0;i<5;i++){
        const cloth=cube(awning,-.66+i*.33,2.42,-.18,.34,.29,.07,i%2?'cream':base,.03);cloth.rotation.x=-.27;
      }
    }else if(roof==='trellis'){
      cube(awning,0,2.53,-.32,2.17,.116,.14,'honey',.027);
      for(let i=0;i<6;i++)cube(awning,-.90+i*.36,2.61,-.23,.115,.088,.70,'trim',.025);
    }else if(roof==='workshop'){
      const sign=cube(awning,0,2.51,-.35,2.10,.31,.145,base,.045);sign.rotation.z=.055;
      for(const x of [-.92,.92])ellipsoid(awning,x,2.51+x*.055,-.265,.044,.044,.021,'trim');
      const wrench=group(awning,0,2.51,-.24);wrench.rotation.z=.20;
      cube(wrench,0,0,0,.47,.060,.045,'cream',.018);
      ring(wrench,-.24,0,0,.065,.021,'cream');ring(wrench,.24,0,0,.075,.025,'cream',Math.PI*1.48);bake(wrench);
    }else if(roof==='produce'){
      const ridge=group(awning,0,2.56,-.32);
      for(const side of [-1,1]){
        const panel=cube(ridge,0,-.064,side*.23,2.18,.08,.55,side===1?'honey':'trim',.025);panel.rotation.x=side*.35;
      }
      for(const x of [-.55,.55])cube(ridge,x,0,-.02,.052,.14,.62,'cream',.015);bake(ridge);
    }
  }
  bake(awning);bake(g);
  return {awning, fold:0, parasol:roof==='parasol'};
}
// Low entrance furniture frames the family door without adding another task icon.
function dressStreet(parent, stops){
  // Sunlit pavements need contact shadows beneath the stalls and porch.
  // Merge the soft washes once, without enabling a per-frame shadow pass.
  const shade = group(parent);
  for (const z of stops) wash(shade, 3.41, .088, z, 1.34, 1.11, '#645349', .38, true);
  wash(shade, -4.40, .088, .38, .76, 1.12, '#74563d', .38, true);
  wash(shade, -4.31, .088, 3.31, .38, .43, '#765a42', .32, true);
  const shadows = shade.children.map(spot => {
    spot.updateMatrix();
    return spot.geometry.applyMatrix4(spot.matrix);
  });
  shade.clear();
  shade.add(new THREE.Mesh(mergeGeometries(shadows), washMaterial));
  for (const geometry of shadows) geometry.dispose();

  const porch=group(parent,-4.36,0,2.20);
  cube(porch,.36,.143,0,.59,.045,.87,'teal',.025);
  for(const z of [-.30,0,.30])cube(porch,.36,.169,z,.49,.012,.018,'mint');
  const hood=group(porch); hood.rotation.y=Math.PI/2;
  for(let i=0;i<5;i++)scallopedAwning(hood,-.89+i*.356,-.89+(i+1)*.356,.30,-.36,2.41,i%2?'cream':'mint');
  bake(hood);
  for(const z of [-.67,.67])rod(porch,v(-.28,1.94,z),v(.20,2.26,z),.043,'timber');
  const box=group(porch,.02,0,1.12);cube(box,0,.49,0,.105,.91,.105,'timber',.025);
  cube(box,0,1.05,0,.30,.31,.46,'teal',.08);cube(box,.155,1.05,0,.025,.042,.27,'dark',.009);
  cube(box,.17,.99,.05,.018,.058,.12,'trim',.012);bake(box);
  const bench=group(porch,0,0,-1.86);
  for(const z of [-.48,.48]){
    cube(bench,-.23,.49,z,.08,.78,.09,'timber',.025);cube(bench,.14,.26,z,.07,.33,.09,'timber',.02);
  }
  for(const x of [-.16,.04,.23])cube(bench,x,.45,0,.17,.065,1.30,'honey',.025);
  for(const y of [.65,.80])cube(bench,-.24,y,0,.07,.115,1.31,'honey',.025);
  bake(bench);bake(porch);

  const paving=group(parent);
  for(const side of [-1,1]){
    cube(paving,side*2.55,.012,-10,.13,.09,65,'#cbb899');
    for(let i=0;i<31;i++){
      const z=7-i*1.60;
      cube(paving,side*3.55,.083,z,1.88,.006,.014,'#dfcaab');
      cube(paving,side*2.55,.058,z,.13,.006,.024,'#b8a78d');
    }
  }
  bake(paving);

  // A distant park gate breaks the straight road silhouette; fog keeps it behind the task props.
  const park=group(parent,0,0,-39.5);
  for(const [x,z,r,h] of [[-9,-5,8,5.4],[-3,-8,7,5.7],[5,-8,8.7,6.65],[13,-5,8,4.9]])
    ellipsoid(park,x,-.32,z,r,h,3.65,'#9cbf9c');
  for(const x of [-2.32,2.32]){
    cube(park,x,1.23,0,.39,2.55,.44,'#b9b895',.09);
    cube(park,x,2.41,0,.53,.15,.52,'#d3ccb1',.04);
  }
  cutout(park,s=>{s.moveTo(-2.58,0);s.lineTo(-2.58,.37);s.quadraticCurveTo(0,2.29,2.58,.37);s.lineTo(2.58,0);s.quadraticCurveTo(0,1.57,-2.58,0);},'#8cac9b',0,2.43,0,.36);
  for(const sign of [-1,1]){
    for(let i=0;i<6;i++)ellipsoid(park,sign*(3.62+i*1.83),.25,-.63,1.3,.75+(i%3)*.12,.73,'#8cad90');
  }
  bake(park);
}
function flowerBed(parent) {
  const pot=group(parent);cube(pot,0,.115,0,1.50,.23,.36,'timber',.045);cube(pot,0,.23,0,1.55,.065,.40,'honey',.025);bake(pot);
  const blossoms=[];
  for(const [i,x] of [-.48,0,.48].entries()){
    const height=i===1?.72:.56;
    const stem=group(parent,x,.23,0);rod(stem,v(0,0,0),v(0,height,0),.026,'teal');leaf(stem,-.08,.2,.01,.78,.75);leaf(stem,.06,.31,.02,-.68,.62);bake(stem);
    const blossom=group(stem,0,height,0);
    const bud=group(blossom);ellipsoid(bud,0,.045,0,.112,.185,.105,'rose');leaf(bud,-.058,-.015,.055,.59,.47);leaf(bud,.058,-.015,.055,-.59,.47);bake(bud);
    const open=group(blossom);for(let j=0;j<6;j++){const a=j*Math.PI/3;const p=ellipsoid(open,Math.cos(a)*.13,Math.sin(a)*.13,0,.135,.092,.06,'petal');p.rotation.z=a;}
    ellipsoid(open,0,0,.077,.092,.092,.045,'sun');bake(open);open.visible=false;blossoms.push({bud,open});
  }
  function bloom({bud,open},u) {
    bud.visible=u<.55;open.visible=u>.01;open.scale.setScalar(.18+.82*u);
  }
  return {
    update:t=>blossoms.forEach((flower,i)=>bloom(flower,THREE.MathUtils.smoothstep(t-i*.18,0,.48))),
    preview:({lit})=>blossoms.forEach((flower,i)=>bloom(flower,i===lit?1:0)),
  };
}
// The festival's umbrella recipient keeps the very same body and umbrella all
// the way to the lights. Its shadow stays level while the two feet alternate.
function festivalDuck(parent, stallZ, stops) {
  const friend = group(parent, 2.34, .021, stallZ + 1.75);
  friend.name = 'festival-duck';
  friend.scale.setScalar(.76);
  const body = duck(friend, 0, 0, 0, 1, true);
  const umbrella = duckUmbrella(body);
  umbrella.rotation.z = -.12;
  const feet = [-.14,.14].map(x => ellipsoid(friend, x,.054,.10,.10,.049,.16,'orange'));
  wash(friend, 0, .009, 0, .42, .30, '#774827', .30, true);
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let stride = 0;
  let departure;
  let moving = false;

  function open(t) {
    const u = THREE.MathUtils.smoothstep(t, .03, .8);
    umbrella.visible = u > 0;
    umbrella.scale.set(.07 + .93 * u, .5 + .5 * u, .07 + .93 * u);
    body.rotation.z = Math.sin(Math.PI * u) * .12;
  }

  function follow(dt, actorZ, actorX) {
    if (!Number.isFinite(actorX) || !Number.isFinite(actorZ)) return;
    const pos = friend.position;
    // The awnings and counters occupy the right sidewalk. Walk just inside
    // the curb there and come alongside the child in the clear gaps.
    const z = actorZ + .61;
    let clearance = Infinity;
    for (const stop of stops) clearance = Math.min(clearance, Math.abs(stop - z));
    const rightEdge = 1.91 + .43 * THREE.MathUtils.smoothstep(clearance, 1.02, 1.84);
    const x = THREE.MathUtils.clamp(actorX + 1.09, -1.88, rightEdge);
    if (!departure) {
      departure = {x:actorX, z:actorZ};
      // Restoring a later stop should never make the duck run up from offscreen.
      if (actorZ < stallZ) {
        pos.set(x, .021, z);
        moving = true;
      }
    }
    if (!moving && Math.hypot(actorX - departure.x, actorZ - departure.z) < .09) return;
    moving = true;
    const dx = x - pos.x, dz = z - pos.z;
    const distance = Math.hypot(dx, dz);
    const advance = Math.min(distance, dt * 1.62);
    if (distance > 0) {
      pos.x += advance * dx / distance;
      pos.z += advance * dz / distance;
    }
    const walking = distance > .001;
    const heading = walking ? Math.atan2(dx, dz) : .64;
    const angle = heading - friend.rotation.y;
    friend.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 9));
    umbrella.rotation.z = THREE.MathUtils.damp(umbrella.rotation.z, walking ? -.04 : -.12, 8, dt);
    stride += advance * 13;
    const gait = walking && !reduced?.matches ? Math.sin(stride) : 0;
    body.rotation.z = .08 * gait;
    body.position.y = .042 * Math.abs(gait);
    feet.forEach((foot, i) => {
      const swing = i ? gait : -gait;
      foot.position.z = .10 + swing * .104;
      foot.position.y = .054 + Math.max(0, swing) * .048;
    });
  }
  return {open, follow};
}

function lights(parent){
  const g=group(parent);rod(g,v(-.78,.76,0),v(.78,.76,0),.025,'timber');
  const bulbs=[];
  for(const x of [-.56,0,.56]){
    rod(g,v(x,.76,0),v(x,.59,0),.014,'timber');
    for(const [lit,tint] of [[false,'shade'],[true,'sun']]){
      const bulb=group(g,x,.39,0);ellipsoid(bulb,0,0,0,.19,.215,.15,tint);
      cylinder(bulb,0,.19,0,.105,.12,.05,lit?'honey':'dark');
      cylinder(bulb,0,-.19,0,.105,.11,.045,lit?'honey':'dark');
      if(lit) ellipsoid(bulb,-.055,.045,.129,.026,.09,.018,'milk');
      bake(bulb);if(lit)wash(bulb,0,0,-.008,.33,.35,'#ffcb52',.49);bulb.visible=lit ? x!==.56 : x===.56; bulbs.push({node:bulb,lit,x});
    }
  }
  bake(g);
  return {
    update:t=>{for(const b of bulbs) b.node.visible=b.lit===(b.x!==.56||t>.23);},
    preview:({lit})=>bulbs.forEach((b,i)=>{b.node.visible=b.lit===(Math.floor(i/2)===lit);}),
  };
}

// The shop shows the same gaps as the puzzle. The wave sets the finished string in motion.
function flagLine(parent) {
  let pieces=[-.48,-.24,0,.24,.48].map((x,i)=>flag(parent,x,.99,i%2===0));
  pieces.forEach(f=>{f.position.z=-.145;});
  let custom=false;
  function preview({pattern,start,step}) {
    if(!custom) {
      pieces.forEach(f=>{f.visible=false;});
      const gap=1.2/pattern.length;
      pieces=pattern.map((shape,i)=>{
        const f=group(parent,-.6+gap*(i+.5),.99,-.145);
        if(shape===0) ellipsoid(f,0,-.1,0,.10,.10,.02,'#369e92');
        if(shape===1) cutout(f,s=>{s.moveTo(0,0);s.lineTo(.1,-.19);s.lineTo(-.1,-.19);s.closePath();},'#ed7756',0,0,-.01,.016);
        if(shape===2) cube(f,0,-.1,0,.19,.19,.035,'#5488cd',.012);
        f.scale.setScalar(gap/.24);
        f.name='flag-'+i+'-'+shape;
        return bake(f);
      });
      custom=true;
    }
    pieces.forEach((f,i)=>{f.visible=i<start+step || i>=start+2;});
  }
  function update(t) {
    pieces.forEach((f,i)=>{
      if(!custom) f.visible=i!==4||t>.09;
      else if(t>.09) f.visible=true;
      f.rotation.x=Math.sin(t*7-i*.4)*.26*Math.sin(Math.PI*Math.min(1,t/1.55));
    });
  }
  return {preview,update};
}
function setVisibleAfter(node,t,delay=.05){node.visible=t>=delay;}

// All twelve stops have an unfulfilled request and a physically different helped state.
function display(parent,questionId,z,companion,trip) {
  const model=group(parent,2.92,1.255,z+.65); const type=questionId-1;let update, preview;
  if(type===0) ({update,preview}=flowerBed(model));
  if (type === 1 && companion) update = companion.open;
  else if(type===1){
    const d=duck(model,0,.02,0,.86), umbrella=duckUmbrella(d);
    update=t=>{const u=THREE.MathUtils.smoothstep(t,.03,.8);umbrella.visible=u>0;umbrella.scale.set(.07+.93*u,.5+.5*u,.07+.93*u);d.rotation.z=Math.sin(Math.PI*u)*.12;};
  }
  if(type===2){
    ({update,preview}=lights(group(model,-.02,.51,.36)));
  }
  if(type===3){
    const d=duck(model,.02,.018,-.04,.84);const mug=cup(model,-.22,.02,.20);
    update=t=>{setVisibleAfter(mug,t);const u=THREE.MathUtils.smoothstep(t,0,.72);mug.position.y=.02+.25*u;mug.rotation.z=-.21*u;d.rotation.z=-.10*u;};
  }
  if(type===4){
    for(const x of [-.38,.38]) duck(model,x,0,-.05,.73);
    const dishes=[-.38,.38].map(x=>plate(model,x,.012,.33,.235));
    update=t=>dishes.forEach((p,i)=>{const u=THREE.MathUtils.smoothstep(t,i*.25,i*.25+.44);p.visible=u>0;p.scale.setScalar(.25+.75*u);});
  }
  if(type===5){
    const d=duck(model,0,0,0,.9);const peel=group(d,0,.96,.035);
    for(const angle of [-.8,.8,2.7]){const slice=banana(peel,0,0,0);slice.rotation.set(.2,angle,-.12);slice.scale.setScalar(.70);}
    update=t=>{const u=THREE.MathUtils.smoothstep(t,0,.85);peel.visible=u>0;peel.position.y=.96+.65*(1-u);peel.rotation.y=.75*(1-u);d.rotation.z=Math.sin(Math.PI*u)*.09;};
  }
  if(type===6){
    wagon(model,0,.02,0,true);const wheel=group(model,-.32,.20,.265);ring(wheel,0,0,0,.12,.042,'dark');ellipsoid(wheel,0,0,0,.072,.072,.035,'trim');bake(wheel);
    update=t=>{const u=THREE.MathUtils.smoothstep(t,0,.71);wheel.visible=u>0;wheel.position.x=-.79+.47*u;wheel.position.z=.41-.145*u;wheel.rotation.z=-4*u;};
  }
  if(type===7){
    if(trip===2){
      // A ribbon rack, so there is only one cart on the parade route.
      for(const x of [-.45,.45])rod(model,v(x,0,0),v(x,.55,0),.035,'timber');
      rod(model,v(-.52,.48,0),v(.52,.48,0),.035,'honey');
      for(const side of [-1,1]){
        const spool=cylinder(model,side*.24,.48,0,.12,.12,.22,side===1?'rose':'blue');
        spool.rotation.z=Math.PI/2;
      }
      bake(model);
    } else wagon(model,0,.02,0);
    const bow=ribbon(model,0,.45,.265);
    update=t=>{const u=THREE.MathUtils.smoothstep(t,0,.62);bow.visible=u>0;bow.scale.setScalar(.2+.80*u);bow.rotation.z=.45*(1-u);};
  }
  if(type===8){
    if(trip!==2)wagon(model,0,.02,.05);
    const pennants=group(model,0,trip===2?-.14:0,0);
    for(const x of [-.61,.61])rod(pennants,v(x,.15,-.15),v(x,1.01,-.15),.021,'timber');
    rod(pennants,v(-.61,1.01,-.15),v(.61,1.01,-.15),.012,'honey');bake(pennants);
    ({update,preview}=flagLine(pennants));
  }
  if(type===9){
    basket(model,.18,.02,0);const fruit=apple(model,-.6,.30,.015);
    update=t=>{const u=THREE.MathUtils.smoothstep(t,.02,.87);fruit.visible=u>0;fruit.position.set(-.68+.86*u,.36+.32*Math.sin(Math.PI*u)-.16*u,.025);fruit.rotation.z=-Math.PI*2*u;};
  }
  if(type===10){
    plate(model,0,.025,.07,.65);const fruit=[[-.34,0],[0,.34],[.34,0],[0,-.34]].map(([x,z])=>apple(model,x,.075,z+.07));
    update=t=>fruit.forEach((a,i)=>{const u=THREE.MathUtils.smoothstep(t,i*.15,i*.15+.42);a.visible=u>0;a.position.y=.075+.23*(1-u);});
  }
  if(type===11){
    const jug=group(model,-.26,.025,0);
    cylinder(jug,0,.20,0,.155,.23,.36,'mint');cylinder(jug,0,.395,0,.16,.15,.06,'mint');
    const handle=ring(jug,-.19,.25,0,.113,.029,'teal');handle.scale.y=1.2;
    cutout(jug,s=>{s.moveTo(.092,.424);s.lineTo(.258,.476);s.lineTo(.15,.27);s.closePath();},'mint',0,0,-.04,.09);bake(jug);
    const mug=cup(model,.28,.019,.03,'red');const stream=cylinder(model,.28,.447,.04,.028,.030,.20,'orange',10);const juice=cylinder(model,.28,.316,.03,.163,.155,.015,'orange');
    update=t=>{
      const u=THREE.MathUtils.smoothstep(t,.15,.65)-THREE.MathUtils.smoothstep(t,1.18,1.58);
      mug.visible=t>=.03 && t<1.27;
      jug.position.y=.025+.385*u;
      jug.rotation.z=-.90*u;
      stream.visible=t>.52&&t<1.27;
      juice.visible=t>.55&&t<1.27;
      juice.position.y=.13+.20*THREE.MathUtils.smoothstep(t,.55,1.18);
    };
  }
  update(0);
  const departure = leavesCounterAt(trip,questionId);
  return {model,preview,update:t=>{update(t);if(t>=departure)model.userData.departed=true;},
    duration: type===2?2.1:type===8||type===11?1.7:1.25};
}

export function createMarketLandmarks(parent,stops){
  const scenery=group(parent);scenery.name='painted-market-street';dressStreet(scenery, stops);
  const tasks=group(parent);let tripId=-1, models=[], stalls=[];
  const completed=new Set(), animating=new Map();
  const umbrellaStop = routeQuestionIds[0].indexOf(2);
  let companion,friend;
  function changeTrip(trip){
    if(trip===tripId)return;
    clear();tripId=trip;
    if (trip === 0) companion = festivalDuck(tasks, stops[umbrellaStop], stops);
    else friend=createTravelFriend(tasks,trip,stops);
    stops.forEach((z,step)=>{
      const id=routeQuestionIds[trip][step];
      const booth=group(tasks,3.43,0,z);booth.name=`stall-${step+1}-q${id}`;
      stalls.push(createCounter(booth,id));
      const task=display(tasks,id,z,companion,trip);task.model.name=`request-${step+1}-q${id}`;
      models.push(task);
    });
  }
  function clear(){
    companion = undefined;
    friend = undefined;
    tasks.traverse(object=>object.geometry?.dispose());tasks.clear();models=[];stalls=[];tripId=-1;completed.clear();animating.clear();
  }
  function decorate(trip,step,immediate=false){
    changeTrip(trip);if(completed.has(step))return 0;
    completed.add(step);const task=models[step];
    friend?.decorate(step,immediate);
    if(immediate) task.update(task.duration);
    else animating.set(step,0);
    return immediate?0:task.duration;
  }
  function update(dt,actorZ,actorX){
    if (companion && completed.has(umbrellaStop)) companion.follow(dt, actorZ, actorX);
    friend?.update(dt,actorZ,actorX);
    for(const [step,age] of animating){
      const task=models[step],t=Math.min(age+dt,task.duration);task.update(t);
      if(t>=task.duration)animating.delete(step);else animating.set(step,t);
    }
    if(Number.isFinite(actorZ)){
      // Roll a roof to the far side once the player has passed it, so the
      // nearer shop cannot hide her face during the following interaction.
      for(let i=0;i<stalls.length;i++){
        const stall=stalls[i];const passed=completed.has(i)&&actorZ<stops[i]-.55;
        // Pack away foreground props before they can hide the two walkers.
        // Keep their completed state for a walk back down the street.
        const behind = passed && actorZ < stops[i] - 2.7;
        models[i].model.visible = !behind && !models[i].model.userData.departed;
        stall.awning.parent.visible = !behind;
        const next=THREE.MathUtils.damp(stall.fold,passed?1:0,6,dt);
        stall.fold=next;stall.awning.scale.x=1-.66*next;
        stall.awning.position.x=next*(stall.parasol?.24:.76);
        if(stall.parasol)stall.awning.scale.z=1-.38*next;
      }
    }
  }
  return {changeTrip,clear,decorate,update,preview:(step,state)=>models[step]?.preview?.(state),
    isAnimating:()=>animating.size>0 || friend?.performing(),
    friendTargets:()=>friend?.targets(),friendState:()=>friend?.state()};
}
