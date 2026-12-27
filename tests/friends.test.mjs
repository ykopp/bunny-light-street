import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {createTravelFriend, joinsAt, leavesCounterAt} from '../src/travel-friends.js';

const stops=[-1.5,-6,-10.5,-15,-19.5];
const cast=(friend,step,instant=false)=>friend.decorate(step,instant);
const frame=(friend,step)=>friend.update(1/60,stops[step]+1.3,1.25);
for (const [trip,name,join,question,count] of [[1,'picnic',2,5,2],[2,'parade',1,7,1],[3,'balloon',1,10,1]]) {
  test(name+' 从柜台交接到街上，发波前没有同伴',()=>{
    const scene=new Group();
    const friend=createTravelFriend(scene,trip,stops);
    for(let step=0;step<join;step++){
      assert.equal(joinsAt(trip,step),false);
      assert.equal(friend.state(),null);
      cast(friend,step);
      frame(friend,step);
    }
    assert.equal(joinsAt(trip,join),true);
    assert.equal(friend.state(),null);
    const departure=leavesCounterAt(trip,question);
    for(let i=2;i<=110;i++){
      frame(friend,join-1);
      if(i/60<departure-.001)assert.equal(friend.state(),null);
      if(i/60>departure+.001)assert.equal(friend.state().name,name);
    }
    assert.equal(friend.targets().length,count);
    assert.ok(friend.state().position[1]<.03);
  });

  test(name+' 各站恢复与现场完成的伙伴一致，点按、绕行不改变站数',()=>{
    const active=createTravelFriend(new Group(),trip,stops);
    for(let step=0;step<4;step++){
      cast(active,step);
      for(let i=0;i<260;i++)frame(active,step);
      if(step+1<join)continue;
      const restored=createTravelFriend(new Group(),trip,stops);
      for(let i=0;i<=step;i++)cast(restored,i,true);
      frame(restored,step);
      assert.equal(active.state().stage,restored.state().stage);
      assert.equal(restored.state().name,name);
      assert.ok(active.state().position.every((v,i)=>Math.abs(v-restored.state().position[i])<.002));
      active.targets().at(-1).tap();
      assert.equal(active.state().reacting,true);
      for(let i=0;i<150;i++)active.update(1/60,stops[step]+1.3,-2.5);
      assert.equal(active.state().reacting,false);
      assert.ok(active.state().position[0]<-1);
      assert.equal(active.state().stage,step+1);
    }
  });

  test(name+' 三维场景在最后一站仍能完成表演，且不会无限等待',()=>{
    const scene=new Group();
    const friend=createTravelFriend(scene,trip,stops);
    for(let step=0;step<4;step++)cast(friend,step,true);
    frame(friend,4);
    cast(friend,4);
    assert.equal(friend.performing(),true);
    for(let i=0;i<300;i++){
      friend.update(1/60,stops[4]+1.3,undefined);
      if(i%10===0){
        scene.updateMatrixWorld();
        scene.traverse(node=>assert.ok(node.matrixWorld.elements.every(Number.isFinite)));
      }
    }
    assert.equal(friend.performing(),false);
    if(trip===2)assert.ok(friend.state().position[2]<stops[4]);
  });
}
