import assert from 'node:assert/strict';
import test from 'node:test';
import {getStreetMission} from '../src/gameplay.js';
import {drawStoryPicture} from '../src/story-pictures.js';
import {getSourceStop} from '../src/routes.js';

test('纪念画题签只按本站难度选取，旧进度默认轻松版，随机题不写固定答案',()=>{
  const caption=(trip,step,level)=>getStreetMission(trip,step,level).keepsake;
  assert.equal(caption(0,0,'challenge'),'凑齐八朵花');
  assert.equal(caption(0,0,'play'),'花儿开了');
  assert.equal(caption(0,0),'三朵花开了');
  assert.equal(caption(0,2,'challenge'),'先红彩带，再蓝彩带');
  assert.equal(caption(0,2,'play'),'车把系上蓝彩带');
  assert.equal(caption(1,3,'challenge'),'红盘多三个');
  assert.equal(caption(1,3,'play'),'带上苹果');
  assert.equal(caption(1,3,'easy'),'四个苹果摆成花');
});

test('挑战纪念画从三朵开到八朵，补完的旗阵和原题一致',t=>{
  // Record the centres and flags actually painted, without requiring WebGL.
  const before=globalThis.Path2D;
  globalThis.Path2D=class {};
  t.after(()=>{if(before) globalThis.Path2D=before; else delete globalThis.Path2D;});
  function paints(trip,step,time) {
    const fills=[];
    const c={
      canvas:{width:288,height:172}, save(){},restore(){},setTransform(){},fillRect(){},
      translate(){},scale(){},rotate(){},stroke(){},beginPath(){},ellipse(){},
      fill(){fills.push(this.fillStyle);},
    };
    const source=getSourceStop(trip,step);
    drawStoryPicture(c,source.trip,source.step,time,trip,step,'challenge');
    return fills;
  }
  const centres=time=>paints(0,0,time).filter(color=>color==='#f6b342').length;
  assert.equal(centres(0),3);
  assert.equal(centres(1),8);
  const symbols={'#408379':'○','#cd6445':'△'};
  const flags=(trip,step,time)=>paints(trip,step,time).map(color=>symbols[color]).join('');
  assert.equal(flags(0,3,0),'○○△○○△○');
  assert.equal(flags(0,3,1),'○○△○○△○○△');
  assert.equal(flags(2,4,1),'○△○○△○○△○');
});
