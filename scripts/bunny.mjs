// Original toy rabbit, modelled from ellipsoids. Run with Node 22 after npm ci.
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {writeFile} from 'node:fs/promises';
globalThis.FileReader=class {
  async readAsArrayBuffer(blob) {
    this.result=await blob.arrayBuffer();
    this.onloadend?.();
  }
};
const root=new T.Group();
root.name='Rabbit';
const mat=new Map();
const ivory=0xfff4dc, apricot=0xff9c8b, shoe=0xb94a2f, ink=0x361b29, teal=0x118378, mint=0x71c9ab, gold=0xffbb34;
function part(parent,name,x,y,z){
  const g=new T.Group();
  g.name=name;g.position.set(x,y,z);parent.add(g);return g;
}
const ball=new T.SphereGeometry(1,24,16);
function orb(parent,c,x,y,z,w,h,d){
  if(!mat.has(c))mat.set(c,new T.MeshStandardMaterial({color:c,roughness:.76}));
  const mesh=new T.Mesh(ball,mat.get(c));
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
const body=part(root,'Jacket',0,.32,0);
const head=part(body,'Face',0,.234,0);
orb(body,teal,0,0,0,.154,.157,.138);
orb(body,mint,0,-.038,.089,.111,.102,.059);
orb(body,shoe,0,.007,-.119,.134,.139,.085);
orb(body,ivory,0,-.105,-.144,.067,.062,.066);
orb(body,gold,0,.104,0,.158,.056,.147);
orb(body,gold,.069,.082,.124,.081,.034,.033).rotation.z=-.91;
orb(body,shoe,.029,.085,.147,.045,.044,.031);
orb(body,gold,.029,.085,.172,.024,.024,.009);
orb(head,ivory,0,0,0,.224,.19,.192);
const arms=[],legs=[],ears=[];
for (const s of [-1,1]){
  const ear=part(head,'Ear'+s,.089*s,.129,-.012);
  ears.push(ear);
  ear.rotation.z=-s*.20;
  orb(ear,ivory,0,.113,0,.060,.151,.054);
  orb(ear,apricot,0,.12,.037,.036,.111,.021);
  orb(head,ink,.085*s,.003,.179,.023,.032,.017);
  orb(head,0xffffff,.085*s-.005,.015,.195,.007,.008,.004);
  orb(head,apricot,.133*s,-.035,.152,.034,.018,.009).rotation.y=s*.56;
  orb(head,0xfffcf6,s*.031,-.049,.179,.047,.033,.025);
  const arm=part(body,'Sleeve'+s,.134*s,.036,0);
  arms.push(arm);
  orb(arm,teal,.024*s,-.027,0,.053,.066,.057);
  orb(arm,ivory,.043*s,-.082,.024,.046,.061,.049);
  const leg=part(root,'Boot'+s,.077*s,.217,0);
  legs.push(leg);
  orb(leg,ivory,0,-.072,0,.060,.106,.061);
  orb(leg,shoe,0,-.152,.025,.071,.064,.100);
  orb(leg,gold,0,-.183,.027,.074,.032,.098);
}
orb(head,ink,0,-.033,.207,.021,.013,.011);
const clips=[true,false].map(walk=>{
  const duration=walk?.9:3.3, times=Array.from({length:25},(_,i)=>duration*i/24);
  const tracks=[];
  function turn(o,angles){
    const q=times.flatMap(t=>new T.Quaternion().setFromEuler(new T.Euler(...angles(2*Math.PI*t/duration))).toArray());
    tracks.push(new T.QuaternionKeyframeTrack(o.name+'.quaternion',times,q));
  }
  arms.forEach((a,i)=>{
    const s=i===0?-1:1;
    turn(a,t=>[(walk?.59:.07)*s*Math.sin(t)-.12,0,s*.06]);
    turn(legs[i],t=>[walk?-.60*s*Math.sin(t):0,0,0]);
    turn(ears[i],t=>[(walk?.11:.04)*Math.sin(2*t+.3),0,-s*(.2+.045*Math.cos(t))]);
  });
  turn(head,t=>[.04*Math.sin(t),.10*Math.sin(t),.048*Math.cos(t)]);
  tracks.push(new T.VectorKeyframeTrack('Jacket.position',times,times.flatMap(t=>[0,.32+(walk?.021*Math.sin(4*Math.PI*t/duration):.007*Math.sin(2*Math.PI*t/duration)),0])));
  return new T.AnimationClip(walk?'Walk':'Idle',duration,tracks);
});
await writeFile('public/models/bunny-walk.glb',new Uint8Array(await new GLTFExporter().parseAsync(root,{binary:true,animations:clips})));
