import * as THREE from 'three';
import { routeQuestionIds } from './routes.js';
import { createMarketLandmarks } from './market-landmarks.js';

export function createStreetScene(scene, stops) {
  const root = new THREE.Group();
  scene.add(root);
  const market = createMarketLandmarks(root, stops);
  const paint = color => new THREE.MeshStandardMaterial({color, roughness:.82});
  const butter = paint('#ffd16a');
  const wood = paint('#a66e4a');
  const teal = paint('#518779');
  const cream = paint('#fff1c9');
  const blue = paint('#5992b3');
  const tile = (x,y,z,w,h,d,mat) => {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    mesh.position.set(x,y,z);root.add(mesh);
  };
  // The home door stays on the opposite pavement throughout all four trips.
  tile(-4.72,1.12,2.2,.18,2.15,1.35,wood);
  tile(-4.61,1.1,2.2,.06,1.85,1.03,cream);
  tile(-4.56,1.04,2.2,.06,1.65,.85,blue);
  tile(-4.50,1.37,2.2,.06,.55,.57,teal);
  tile(-4.44,1.37,2.2,.05,.034,.60,cream);
  tile(-4.44,1.37,2.2,.05,.55,.034,cream);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.055,12,8),butter);
  knob.position.set(-4.49,1.02,2.49);root.add(knob);
  tile(-4.15,.09,2.2,1.1,.08,1.45,cream);

  const hitMaterial=new THREE.MeshBasicMaterial({visible:false});
  const hitbox=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),hitMaterial);
  root.add(hitbox);
  let tripId=0, activeStep=null;
  function target(step) {
    const id=routeQuestionIds[tripId][step];
    if(id===2 && tripId===0)return new THREE.Vector3(2.34,.72,stops[step]+1.75);
    if(id===3)return new THREE.Vector3(2.9,2.09,stops[step]+1.37);
    return new THREE.Vector3(2.9,1.55,stops[step]+.58);
  }
  function setActive(trip,step,ready=false) {
    activeStep=step;
    if(!Number.isInteger(trip)||!Number.isInteger(step))return;
    market.changeTrip(trip);tripId=trip;
    const point=target(step);
    // While travelling the full shopfront is a destination. For casting the
    // hit area moves onto the specific object that the spell will change.
    if(!ready){
      hitbox.position.set(3.43,1.50,stops[step]+.28);hitbox.scale.set(2.65,3.05,2.55);
    }else{
      hitbox.position.copy(point);
      const id=routeQuestionIds[trip][step];
      if(id===2)hitbox.scale.set(1.32,1.50,1.26);
      else if(id===3)hitbox.scale.set(2.4,1.25,1.44);
      else hitbox.scale.set(2.4,2.5,1.44);
    }
    hitbox.updateMatrixWorld(true);
  }
  function update(delta,actorZ,actorX) {
    market.update(delta, actorZ, activeStep === null ? undefined : actorX);
  }
  function hitTest(raycaster,step) {
    return activeStep!==null&&step===activeStep&&raycaster.intersectObject(hitbox,false).length>0;
  }
  setActive(0,0);
  return {
    setActive,target,hitTest,update,preview:market.preview,
    friendTargets:market.friendTargets,friendState:market.friendState,
    decorate:(trip,step,{immediate=false}={})=>market.decorate(trip,step,immediate),
    clear:market.clear,isAnimating:market.isAnimating,home:new THREE.Vector3(-3.8,0,3),
  };
}
