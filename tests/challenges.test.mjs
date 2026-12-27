import assert from 'node:assert/strict';
import test from 'node:test';
import {statSync} from 'node:fs';
import {challengeAt, evaluateTurn, playEnglishAt, shuffleChoices} from '../src/challenges.js';
import {routeQuestionIds} from '../src/routes.js';
import {createProgressStore} from '../src/progress.js';

const questions = routeQuestionIds.flatMap((ids, trip)=>ids.map((_,step)=>challengeAt(trip,step)));
test('动手玩的英语有三张图，两趟单步再加长短和顺序，录音与答案对应',()=>{
  const expected = {
    2:['02','红伞'], 3:['08','蓝彩带'], 6:['04','白杯'], 8:['10','红苹果'], 10:['06','香蕉'],
    12:['quest-12','长蓝彩带'], 13:['quest-13','蓝彩带','红伞'], 16:['quest-16','绿苹果','红苹果'],
    18:['quest-18','小盘子','大杯子'], 20:['quest-20','大蓝杯','小红杯'],
  };
  for(const {station,guide} of questions) {
    const q=playEnglishAt(Math.floor((station-1)/5),(station-1)%5);
    if(guide!=='english') {
      assert.equal(q,null);
      continue;
    }
    assert.equal(q.station,station);
    assert.equal(q.options.length,3);
    assert.equal(new Set(q.options.map(o=>o.label)).size,3);
    assert.ok(q.text && q.hint && q.confirmation);
    assert.equal(q.clue.length,q.answer.length);
    assert.deepEqual([q.audio,...q.answer.map(i=>q.options[i].label)],expected[station]);
    if(q.answer.length===2) {
      assert.equal(evaluateTurn(q,[q.answer[1]]),'pending');
      assert.equal(evaluateTurn(q,q.answer.toReversed()),'retry');
    }
    for(const prefix of ['','h','ok']) {
      assert.ok(statSync(new URL('../public/audio/'+prefix+q.audio+'.mp3',import.meta.url)).size>1000);
    }
  }
});
test('每个站次有自己的题干，四张不同的图，英语与数学各十题',()=>{
  assert.equal(questions.length,20);
  assert.equal(new Set(questions.map(q=>q.text)).size,20);
  assert.equal(questions.filter(q=>q.guide==='english').length,10);
  for(const q of questions){
    assert.equal(q.options.length,4);
    assert.equal(new Set(q.options.map(o=>o.label)).size,4);
    assert.ok(q.answer.every(i=>q.options[i]));
    assert.ok(q.hint && q.confirmation);
    const original = q.options.slice();
    assert.deepEqual(shuffleChoices(q.options,()=>.999),[0,1,2,3]);
    assert.deepEqual(shuffleChoices(q.options,()=>0),[1,2,3,0]);
    assert.deepEqual(q.options,original);
  }
});
test('数字、图案和数量关系相符，空位还原后每组三面旗完全相同',()=>{
  const expected = {1:8-3,5:3*2,7:2*2+1,9:7-4,11:3+2,14:3*2,17:(6-2)/2,19:8/2};
  for(const q of questions.filter(q=>q.guide!=='english')){
    const option=q.options[q.answer[0]];
    if(q.pattern){
      assert.ok(q.pattern.includes('??'));
      const filled=q.pattern.replace('??',option.pair);
      assert.equal(filled,filled.slice(0,3).repeat(3));
    } else assert.equal(option.n ?? option.holes,expected[q.station]);
  }
});
test('遍历每题所有可能的点按顺序，不能仅凭第一步判对或判错',()=>{
  let pairs=0;
  for(const q of questions){
    const ids=q.options.map((_,i)=>i);
    const two=q.answer.length===2;
    if(two){
      pairs++;
      for(const i of ids)assert.equal(evaluateTurn(q,[i]),'pending');
      assert.equal(evaluateTurn(q,[...q.answer].reverse()),'retry');
    }
    const turns=two ? ids.flatMap(i=>ids.map(j=>[i,j])) : ids.map(i=>[i]);
    assert.deepEqual(turns.filter(turn=>evaluateTurn(q,turn)==='correct'),[q.answer]);
  }
  assert.equal(pairs,6);
});
test('两种难度混合续玩只恢复已经完成的挑战站，原有光波进度不变',()=>{
  let raw=JSON.stringify({trip:1,step:3,last:8,waves:[1,7],challenges:[-1,1,1,2,3,4.5,'2']});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>raw,setItem:(_,value)=>{raw=value;}
  }});
  const load=()=>createProgressStore(12,()=>assert.fail('storage'));
  const store=load();
  assert.deepEqual(store.current.challenges,[1,2]);
  assert.deepEqual(store.current.waves,[1,7]);
  store.commit({step:4,challenges:[1,2,3]});
  assert.deepEqual(load().current.challenges,[1,2,3]);
  store.commit({trip:2,step:0,challenges:[]});
  assert.deepEqual(load().current.challenges??[],[]);
});
test('每道挑战的题干、引导、讲解和操作数数都有本地音频',()=>{
  const voices=questions.flatMap(q=>[q.audio,'h'+q.audio,'ok'+q.audio]);
  for(let i=1;i<=6;i++)voices.push('count-'+i);
  assert.equal(new Set(voices).size,66);
  for(const id of voices)assert.ok(statSync(new URL('../public/audio/'+id+'.mp3',import.meta.url)).size>1000,id);
});
