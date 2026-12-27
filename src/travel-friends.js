import {MathUtils, Vector3} from 'three';
import {createPicnicFriends} from './picnic-friends.js';
import {createParadeCart} from './parade-cart.js';
import {createFruitBalloon} from './fruit-balloon.js';
import {routeQuestionIds} from './routes.js';

// Question IDs identify the stall where a prop leaves the counter for the road.
// All later decorations can be reconstructed from the existing five-stop save.
const friends = [
  null,
  {make:createPicnicFriends, id:5, name:'picnic', start:.79, height:1.26, depth:.60,
    targets:[['点点绿领巾小鸭',-.29,.32,-.08],['点点粉领巾小鸭',.29,.32,.08]]},
  {make:createParadeCart, id:7, name:'parade', start:.73, height:1.27, depth:.65,
    targets:[['点点小花车',0,.48,0]]},
  {make:createFruitBalloon, id:10, name:'balloon', start:.75, height:1.08, depth:.65,
    targets:[['点点苹果气球',0,1.04,0]]},
];

export function joinsAt(trip, completed) {
  return Boolean(friends[trip] && routeQuestionIds[trip][completed - 1] === friends[trip].id);
}

export function leavesCounterAt(trip, questionId) {
  if(trip===2 && questionId===2)return .62; // The duck boards the cart.
  if(trip===2 && questionId===9)return .88; // The five flags are now on the cart.
  return friends[trip]?.id === questionId ? friends[trip].start : Infinity;
}

export function createTravelFriend(parent, trip, stops) {
  const story = friends[trip];
  if (!story) return;
  const {root,update:pose}=story.make(parent);
  root.name=story.name;
  root.visible=false;
  const route=routeQuestionIds[trip];
  const join=route.indexOf(story.id)+1;
  const from=new Vector3(trip===3 ? 3.10 : 2.92, story.height, stops[join-1]+story.depth);
  const pickup=trip===2 ? new Vector3(2.92,1.275,stops[route.indexOf(2)]+.65) :
    trip===3 ? new Vector3(3.20,1.274,stops[route.indexOf(12)]+.68) : null;
  const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const frame={stage:0, age:0, distance:0, moving:false, heading:null, dt:0,
    selected:0, tap:Infinity, reduced:false, pickup};
  let placed=false;
  const targets=story.targets.map(([label,x,y,z],i)=>({
    label, point:new Vector3(),
    update(){this.point.set(x,y,z).add(root.position);},
    tap(){frame.selected=i;frame.tap=0;},
  }));
  function decorate(step,immediate) {
    frame.stage=step+1;
    frame.age=immediate ? 10 : 0;
    frame.tap=Infinity;
  }
  function update(dt,actorZ,actorX) {
    if(frame.stage<join)return;
    frame.dt=dt;
    frame.age+=dt;
    frame.tap+=dt;
    frame.reduced=Boolean(reducedMotion?.matches);
    const launch=frame.stage===join ? MathUtils.smoothstep(frame.age,story.start,story.start+.88) : 1;
    root.visible=launch>0;
    if(!root.visible)return;
    frame.distance=0;
    frame.heading=null;
    if(frame.stage===5 && trip===2 && !frame.reduced){
      // Once the flags are up, turn the cart past the last stall and
      // drive a short parade into the square, then face the child again.
      const t=MathUtils.smoothstep(frame.age,1.46,3.97);
      const turn=MathUtils.smoothstep(frame.age,1.12,2.00)-MathUtils.smoothstep(frame.age,3.35,4.24);
      const pos=root.position;
      const z=stops.at(-1)+1.98-4.68*t;
      frame.distance=Math.abs(z-pos.z);
      frame.heading=Math.PI;
      pos.set(2.07-.22*turn-.27*MathUtils.smoothstep(t,.78,1),.021,z);
      root.rotation.y=1.30*turn;
    }else if(Number.isFinite(actorX)){
      // Leave the companions a lane on the right, swinging out past each counter.
      const z=actorZ+.68;
      let gap=Infinity;
      for(const stop of stops)gap=Math.min(gap,Math.abs(z-stop));
      const curb=trip===3 ? 2.37 : 2.07;
      const edge=1.83+(curb-1.83)*MathUtils.smoothstep(gap,1,1.88);
      const x=MathUtils.clamp(actorX+1.11,-1.98,edge);
      const pos=root.position;
      if(!placed){
        pos.set(x,.021,z);
        if(launch<1) {
          pos.lerp(from,1-launch);
          pos.y+=.43*Math.sin(Math.PI*launch);
        } else placed=true;
      } else {
        const dx=x-pos.x, dz=z-pos.z;
        const distance=Math.hypot(dx,dz);
        if(distance>.001){
          frame.distance=Math.min(distance,dt*1.86);
          frame.heading=Math.atan2(dx,dz);
          pos.x+=dx/distance*frame.distance;
          pos.z+=dz/distance*frame.distance;
        }
      }
    }
    frame.moving=frame.distance>0;
    pose(frame);
    for(const target of targets)target.update();
  }
  return {
    decorate, update,
    targets:()=>root.visible && placed ? targets : null,
    performing:()=>frame.stage===5 && !frame.reduced && frame.age<(trip===2 ? 4.90 : 3.32),
    state:()=>root.visible ? {name:story.name,stage:frame.stage,position:root.position.toArray(),
      reacting:frame.tap<.9,selected:frame.selected,travelling:frame.moving} : null,
  };
}

// Real buttons let a child tap moving companions without redirecting her walk.
// Keep the street itself unobstructed while she is listening or choosing.
export function createFriendControls(host,camera) {
  const screen=new Vector3();
  const buttons=[];
  let lastTargets;
  function update(targets) {
    if(targets!==lastTargets){
      lastTargets=targets;
      host.replaceChildren();
      buttons.length=0;
      targets?.forEach(target=>{
        const button=document.createElement('button');
        button.type='button';
        button.className='friend';
        button.setAttribute('aria-label',target.label);
        button.onclick=()=>{
          target.tap();
          const heart=document.createElement('span');
          heart.textContent='♥';
          button.replaceChildren(heart);
        };
        buttons.push(button);
        host.append(button);
      });
    }
    const focus=targets?.length===2 ? .28 : .46;
    for(const [i,button] of buttons.entries()){
      const point=targets[i].point;
      screen.copy(point).project(camera);
      const x=(1+screen.x)*innerWidth/2;
      const y=(1-screen.y)*innerHeight/2;
      const size=innerHeight*camera.projectionMatrix.elements[5]*focus/camera.position.distanceTo(point);
      button.style.width=Math.max(44,size)+'px';
      button.style.height=Math.max(52,size*1.28)+'px';
      button.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-50%)';
    }
  }
  return {update};
}
