import {MathUtils} from 'three';
import {apple, bake, banana, cube, duck, ellipsoid, group, plate, wash} from './market-art.js';

const ease = MathUtils.smoothstep;
const hop = t => t > 0 && t < 1 ? Math.sin(Math.PI*t) : 0;

export function createPicnicFriends(parent) {
  const root = group(parent);
  const cloth=group(root,-.1,0,.12);
  for(let row=0;row<6;row++)for(let col=0;col<8;col++){
    const color=['milk','#f7af9b','#d56659'][(row%2)+(col%2)];
    cube(cloth,(col-3.5)*.163,0,(row-2.5)*.163,.163,.007,.163,color);
  }
  bake(cloth);
  const guests = ['teal','berry'].map((tint, i) => {
    const base = group(root, i ? .29 : -.29, 0, i ? .08 : -.08);
    const body = duck(base,0,0,0,.61,true);
    const feet = [-.083,.083].map(x=>ellipsoid(base,x,.032,.06,.059,.032,.097,'orange'));
    wash(base,0,.005,0,.3,.21,'#774827',.38,true);
    const scarf = group(body);
    ellipsoid(scarf,0,.465,0,.272,.052,.226,tint);
    for (const dx of [-1,1]) {
      const end = ellipsoid(scarf,dx*.076,.46,.231,.08,.052,.04,tint);
      end.rotation.z=dx*.28;
    }
    ellipsoid(scarf,0,.46,.258,.039,.04,.032,'cream');
    bake(scarf);
    const tray=plate(body,0,.24,.39,.28);
    const fruit=apple(tray,0,.065,.005);
    const hat=group(body,0,.933,.024);
    for(const angle of [-.85,.9,2.8]) {
      const peel=banana(hat,0,0,0);
      peel.rotation.set(.09,angle,-.1);
      peel.scale.setScalar(.77);
    }
    ellipsoid(hat,0,.157,0,.078,.105,.078,'honey');
    return {base,body,feet,fruit,hat};
  });
  let stride=0, heading=0;
  function update(frame) {
    const {dt,stage,age,distance,moving,tap,selected,reduced}=frame;
    cloth.visible=stage===5;
    cloth.scale.x=stage===5 ? ease(age,0,.62) : 0;
    stride += distance*14;
    const direction = moving ? frame.heading : 0;
    const angle = direction-heading;
    heading += Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*12));
    guests.forEach(({base,body,feet,fruit,hat},i)=>{
      const unlocked=stage>=3+i;
      const receiving = stage===3+i ? ease(age,.32,.91) : 1;
      fruit.visible=unlocked && receiving>0;
      fruit.position.y=.065+.52*(1-receiving);
      fruit.scale.setScalar(.69*receiving);
      hat.visible=stage===5 && age>.25+i*.25;
      const land=ease(age,.25+i*.25,1+i*.25);
      hat.position.y=.933+.94*(1-land);
      hat.rotation.y=1-land;
      const surprise=hop((tap-(selected===i ? 0 : .27))/.53);
      const party=stage===5 ? hop((age-1.02-i*.23)/.48)+hop((age-1.82-i*.15)/.57) : 0;
      const jump=Math.max(surprise,party,unlocked ? .42*hop((age-.68)/.46) : 0);
      const gait=moving && !reduced ? Math.sin(stride+Math.PI*i) : 0;
      base.rotation.y=heading+(i ? -.24 : .22);
      base.position.y=reduced ? 0 : jump*(i===selected ? .34 : .24);
      body.position.y=.025*Math.abs(gait);
      body.rotation.z=.12*gait+(reduced ? 0 : (i ? -.18 : .18)*jump);
      feet.forEach((foot,index)=>{
        const step=gait*(index ? 1 : -1);
        foot.position.y=.032+.052*Math.max(0,step);
        foot.position.z=.06+.07*step;
      });
    });
  }
  return {root,update};
}
