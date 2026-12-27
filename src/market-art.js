import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Little painted wooden models. Static pieces share one vertex-colour mesh per assembly.
const paint = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.88, side:THREE.DoubleSide});
const color = {
  cream:'#fff2cb', dark:'#283d42', timber:'#9c5837', honey:'#dd9b51', trim:'#f9cf86',
  rose:'#c95169', petal:'#f384a0', leaf:'#498862', mint:'#559e91', teal:'#286961',
  night:'#34556e', sun:'#ffd25c', orange:'#e98335', red:'#d74440', blue:'#398cbf',
  oat:'#b7a58a', shade:'#6d7777', plum:'#765172', berry:'#b14e65', milk:'#fffcdf',
};
const v = (x,y,z) => new THREE.Vector3(x,y,z);
function group(parent,x=0,y=0,z=0) {
  const node=new THREE.Group(); node.position.set(x,y,z); parent.add(node); return node;
}
function part(parent,geometry,tint,x=0,y=0,z=0) {
  // Author in linear colour so pastels match THREE's sRGB output.
  const c=new THREE.Color(color[tint] || tint);
  const array=new Float32Array(geometry.getAttribute('position').count*3);
  for(let i=0;i<array.length;i+=3) {array[i]=c.r; array[i+1]=c.g; array[i+2]=c.b;}
  geometry.setAttribute('color',new THREE.BufferAttribute(array,3));
  const mesh=new THREE.Mesh(geometry,paint); mesh.position.set(x,y,z); parent.add(mesh); return mesh;
}
function cube(parent,x,y,z,w,h,d,tint,round=0) {
  const geometry=round ? new RoundedBoxGeometry(w,h,d,1,Math.min(round,w/2,h/2,d/2)) : new THREE.BoxGeometry(w,h,d);
  return part(parent,geometry,tint,x,y,z);
}
function ellipsoid(parent,x,y,z,w,h,d,tint) {
  const mesh=part(parent,new THREE.SphereGeometry(1,14,10),tint,x,y,z);
  mesh.scale.set(w,h,d); return mesh;
}
function cylinder(parent,x,y,z,rTop,rBottom,h,tint,sides=18) {
  return part(parent,new THREE.CylinderGeometry(rTop,rBottom,h,sides),tint,x,y,z);
}
function ring(parent,x,y,z,r,tube,tint,arc=Math.PI*2) {
  return part(parent,new THREE.TorusGeometry(r,tube,7,24,arc),tint,x,y,z);
}
function rod(parent,a,b,r,tint) {
  const direction=b.clone().sub(a);
  const node=cylinder(parent,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,r,direction.length(),tint,8);
  node.quaternion.setFromUnitVectors(v(0,1,0),direction.normalize());return node;
}
function cutout(parent,outline,tint,x,y,z,depth=.045) {
  const shape=new THREE.Shape(); outline(shape);
  return part(parent,new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:2,bevelSize:.011,bevelThickness:.011,curveSegments:9}),tint,x,y,z);
}
// Merge only the direct, stationary parts. Moving children retain their local pivots.
function bake(node) {
  const pieces=node.children.filter(child=>child.isMesh);
  if(!pieces.length) return node;
  const geometries=pieces.map(mesh=>{
    let geometry=mesh.geometry;
    if(geometry.index){const plain=geometry.toNonIndexed();geometry.dispose();geometry=plain;}
    geometry.deleteAttribute('uv'); mesh.updateMatrix(); geometry.applyMatrix4(mesh.matrix);
    return geometry;
  });
  const combined=mergeGeometries(geometries,false);
  for(const geometry of geometries) geometry.dispose();
  node.remove(...pieces); node.add(new THREE.Mesh(combined,paint));return node;
}
// Soft, texture-free contact and light washes preserve the chunky painted silhouettes.
export const washMaterial=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
function wash(parent,x,y,z,width,height,tint,opacity,ground=false){
  const paintColor=new THREE.Color(tint);const pos=[0,0,0],rgba=[paintColor.r,paintColor.g,paintColor.b,opacity],idx=[];
  for(let i=0;i<=22;i++){
    const a=i*Math.PI*2/22;pos.push(Math.cos(a)*width,Math.sin(a)*height,0);
    rgba.push(paintColor.r,paintColor.g,paintColor.b,0);if(i>0)idx.push(0,i,i+1);
  }
  const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));geom.setIndex(idx);
  const mesh=new THREE.Mesh(geom,washMaterial);mesh.position.set(x,y,z);if(ground)mesh.rotation.x=-Math.PI/2;
  parent.add(mesh);return mesh;
}
function scallopedAwning(node,x0,x1,frontZ,backZ,y,tint) {
  const n=8; const width=(x1-x0)/n;
  const position=[], indices=[];
  for(let i=0;i<=n;i++){
    const u=i/n,x=x0+i*width,frontY=y-.18;
    position.push(x,y+.12,backZ, x,y+.13,(backZ+frontZ)*.5, x,frontY,frontZ, x,frontY-.07-.12*Math.sin(Math.PI*u),frontZ+.016);
    if(i<n) for(let j=0;j<3;j++){const k=4*i+j;indices.push(k,k+1,k+4,k+1,k+5,k+4);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geo.setIndex(indices);geo.computeVertexNormals();part(node,geo,tint);
}
function parasol(parent,x,y,z,r,height,colours) {
  const g=group(parent,x,y,z);const segments=8;
  for(let i=0;i<segments;i++) {
    const pos=[], idx=[];
    for(let j=0;j<=6;j++){
      const u=j/6,a=(i+u)*Math.PI*2/segments;
      const hem=1-.05*Math.sin(Math.PI*u);
      for(const [radius,h] of [[.015,height],[.46,height*.72],[hem,.04-.10*Math.sin(Math.PI*u)]]) pos.push(r*radius*Math.cos(a),h,r*radius*Math.sin(a));
      if(j<6) for(let k=0;k<2;k++){const a=3*j+k;idx.push(a,a+3,a+1,a+3,a+4,a+1);}
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();part(g,geo,colours[i%colours.length]);
  }
  ellipsoid(g,0,height+.025,0,.05,.075,.05,'honey');return bake(g);
}
function arch(parent,span,height,z,tint) {
  cutout(parent,s=>{
    s.moveTo(-span,0);s.lineTo(-span,.19);s.bezierCurveTo(-.66,.23,-.55,height,0,height);s.bezierCurveTo(.55,height,.66,.23,span,.19);s.lineTo(span,0);s.bezierCurveTo(.48,.05,.45,height-.17,0,height-.17);s.bezierCurveTo(-.45,height-.17,-.48,.05,-span,0);
  },tint,0,2.35,z,.14);
}
// Keep the same shop identity when a familiar request returns on another route.
function leaf(parent,x,y,z,rotation,size=1,tint='leaf') {
  const l=ellipsoid(parent,x,y,z,.08*size,.21*size,.035*size,tint);l.rotation.z=rotation;return l;
}
function duck(parent,x,y,z,scale=1,walking=false) {
  const g=group(parent,x,y,z);g.scale.setScalar(scale);
  if (!walking) for (const dx of [-.14,.14]) ellipsoid(g,dx,.054,.10,.10,.049,.16,'orange');
  ellipsoid(g,0,.31,0,.34,.27,.29,'sun');ellipsoid(g,0,.65,.025,.26,.255,.23,'sun');
  for(const dx of [-1,1]){
    const wing=ellipsoid(g,dx*.29,.33,0,.1,.15,.17,'#eeb03f');wing.rotation.z=dx*.3;
    ellipsoid(g,dx*.116,.69,.229,.031,.039,.019,'dark');ellipsoid(g,dx*.116-.008,.70,.246,.008,.009,.006,'milk');
    ellipsoid(g,dx*.17,.605,.204,.043,.019,.013,'#e99758');
  }
  ellipsoid(g,0,.584,.244,.116,.05,.103,'orange');
  const tuft=ellipsoid(g,-.07,.883,.005,.05,.095,.055,'sun');tuft.rotation.z=.58;
  bake(g);
  if (!walking) wash(g,0,.009,0,.42,.30,'#774827',.30,true);
  return g;
}
function duckUmbrella(ducky) {
  const g=group(ducky,-.32,0,0);rod(g,v(0,.27,0),v(.15,1.12,0),.026,'timber');bake(g);
  const canopy=parasol(g,.15,1.06,0,.57,.30,['red','#fb7971']);canopy.rotation.z=.12;
  return g;
}
function cup(parent,x,y,z,tint='cream') {
  const g=group(parent,x,y,z);const points=[[.018,.015],[.13,.015],[.187,.055],[.21,.34],[.202,.372],[.172,.372],[.155,.09],[.018,.08]].map(([x,y])=>new THREE.Vector2(x,y));
  part(g,new THREE.LatheGeometry(points,22),tint);ring(g,.208,.208,0,.10,.032,tint);return bake(g);
}
function plate(parent,x,y,z,r=.29) {
  const g=group(parent,x,y,z);ellipsoid(g,0,.015,0,r,.056,r,'mint');ellipsoid(g,0,.045,0,r*.86,.03,r*.86,'milk');return bake(g);
}
function banana(parent,x,y,z){
  const g=group(parent,x,y,z);cutout(g,s=>{s.moveTo(-.25,.21);s.quadraticCurveTo(-.19,-.09,.12,-.11);s.quadraticCurveTo(.31,-.10,.34,.12);s.quadraticCurveTo(.23,-.01,.09,.025);s.quadraticCurveTo(-.09,.04,-.19,.24);s.lineTo(-.21,.29);s.lineTo(-.26,.27);},'sun',0,0,0,.075);return bake(g);
}
function apple(parent,x,y,z) {
  const g=group(parent,x,y,z);
  ellipsoid(g,-.055,.15,0,.14,.155,.15,'red');ellipsoid(g,.055,.15,0,.14,.16,.15,'red');
  rod(g,v(0,.27,0),v(.025,.365,0),.017,'timber');leaf(g,.07,.325,.012,-.95,.34,'leaf');return bake(g);
}
function basket(parent,x,y,z){
  const g=group(parent,x,y,z);cylinder(g,0,.135,0,.32,.24,.25,'honey');cylinder(g,0,.25,0,.33,.32,.055,'timber');
  ring(g,0,.25,-.04,.275,.024,'honey',Math.PI);return bake(g);
}
function wagon(parent,x,y,z,missingWheel=false){
  const g=group(parent,x,y,z);cube(g,0,.40,0,.95,.34,.44,'mint',.06);cube(g,0,.57,0,1.03,.07,.49,'cream',.025);
  rod(g,v(.43,.27,0),v(.72,.69,0),.034,'timber');cube(g,.73,.69,0,.10,.06,.35,'honey',.02);
  for(const dx of [-.32,.32])for(const dz of [-.23,.23]){
    if(missingWheel&&dx===-.32&&dz===.23){ellipsoid(g,dx,.18,dz,.045,.045,.035,'honey');continue;}
    ring(g,dx,.18,dz,.12,.041,'dark');ellipsoid(g,dx,.18,dz,.072,.072,.035,'trim');
  }
  return bake(g);
}
function ribbon(parent,x,y,z){
  const g=group(parent,x,y,z);
  for(const d of [-1,1]){
    const side=ellipsoid(g,d*.12,.025,0,.15,.084,.045,'blue');side.rotation.z=d*.32;
    const tail=cube(g,d*.05,-.1,0,.075,.23,.036,'blue',.015);tail.rotation.z=d*.34;
  }
  ellipsoid(g,0,0,.045,.065,.064,.05,'night');return bake(g);
}
function flag(parent,x,y,round){
  const g=group(parent,x,y,0);const tint='honey';
  if(round) ellipsoid(g,0,-.10,0,.104,.107,.019,tint);
  else cutout(g,s=>{s.moveTo(-.114,0);s.lineTo(.114,0);s.lineTo(0,-.215);s.closePath();},tint,0,0,-.01,.016);
  return bake(g);
}

export {
  v, group, part, cube, ellipsoid, cylinder, ring, rod, cutout, bake, wash, scallopedAwning, parasol, arch, leaf, duck, duckUmbrella, cup, plate, banana, apple, basket, wagon, ribbon, flag
};
