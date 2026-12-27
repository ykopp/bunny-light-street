import assert from 'node:assert/strict';
import test from 'node:test';
import {statSync} from 'node:fs';
import {puzzleAt, createBoard, nextMove, tapBoard} from '../src/puzzles.js';
import {playEnglishAt} from '../src/challenges.js';
import {createProgressStore} from '../src/progress.js';

// Station → kind, number of distinct boards, branching factor of each draw.
// Include the Fisher–Yates swaps. Midpoints visit each branch without sampling.
const variants = {
  1: ['flowers',320, [4,2,5,4,3,2]],
  4: ['flags',12, [3,2,2]],
  5: ['lanterns',6, [3,2]],
  7: ['share',1, []],
  9: ['dots',72, [4,3,2,3]],
  11: ['wheel',36, [6,3,2]],
  14: ['dance',12, [3,2,2]],
  15: ['flags',48, [3,2,4,2]],
  17: ['balance',6, [3,2]],
  19: ['share',2, [2]],
};

function boards(n) {
  const [kind,count,draws] = variants[n];
  const q = puzzleAt(Math.floor((n-1)/5),(n-1)%5);
  let paths = [[]];
  for(const width of draws) {
    paths = paths.flatMap(path=>Array.from({length:width},(_,i)=>[...path,(i+.5)/width]));
  }
  const distinct = new Map();
  for(const path of paths) {
    let i=0;
    const board = createBoard(q,()=>path[i++]);
    assert.equal(i,path.length);
    assert.equal(board.kind,kind);
    distinct.set(JSON.stringify(board),board);
  }
  assert.equal(distinct.size,count,'站点 '+n);
  return distinct.values();
}

function unchanged(board,index,result) {
  const before = structuredClone(board);
  assert.equal(tapBoard(board,index),result);
  assert.deepEqual(board,before);
}
function finished(board) {
  assert.equal(board.solved,true);
  for(const i of (board.choices ?? board.portions).keys()) unchanged(board,i,'idle');
}

test('四趟每站恰好一道题，十道中文谜题的题干、提示和回答共三十段录音',()=>{
  const texts = new Set(), clips = new Set();
  for(let n=1;n<=20;n++) {
    const trip=Math.floor((n-1)/5), step=(n-1)%5;
    const puzzle=puzzleAt(trip,step), english=playEnglishAt(trip,step);
    assert.equal(Boolean(puzzle),n in variants);
    assert.equal(Boolean(english),!puzzle);
    const question=puzzle ?? english;
    assert.equal(question.station,n);
    assert.ok(question.text && question.hint && question.confirmation);
    texts.add(question.text);
    if(!puzzle) continue;
    assert.equal(puzzle.audio,'play-'+n);
    for(const prefix of ['','h','ok']) {
      const name=prefix+puzzle.audio+'.mp3';
      assert.ok(statSync(new URL('../public/audio/'+name,import.meta.url)).size>1000,name);
      clips.add(name);
    }
  }
  assert.equal(texts.size,20);
  assert.equal(clips.size,30);
});

test('每种题板忽略越界、非整数和非数字索引',()=>{
  for(const n of Object.keys(variants)) {
    const board=boards(Number(n)).next().value;
    const size=(board.choices ?? board.portions).length;
    for(const i of [-1,.5,size,NaN,'0',null]) unchanged(board,i,'idle');
  }
});

test('花朵同时匹配花色和瓣数，换顺序点也能完成，错点或重复点不增加数量',()=>{
  for(const board of boards(1)) {
    const {choices,sample,picked}=board;
    const targets=choices.flatMap((v,i)=>v===sample?[i]:[]);
    assert.ok([2,3].includes(targets.length));
    assert.ok(choices.some(v=>v!==sample && Math.floor(v/2)===Math.floor(sample/2)));
    assert.ok(choices.some(v=>v!==sample && v%2===sample%2));
    const order=targets.toReversed();
    for(const [step,index] of order.entries()) {
      for(const i of choices.keys()) if(!targets.includes(i)) unchanged(board,i,'retry');
      assert.ok(order.slice(step).includes(nextMove(board)));
      assert.equal(tapBoard(board,index),step===order.length-1?'solved':'progress');
      assert.deepEqual(picked,order.slice(0,step+1));
      unchanged(board,index,'idle');
    }
    finished(board);
  }
});

test('点数题与车轮题各有唯一匹配，孔数一样但位置不同不能过关',()=>{
  for(const n of [9,11]) for(const board of boards(n)) {
    const {sample,choices}=board;
    assert.equal(new Set(choices).size,3);
    if(n===9) assert.ok(choices.every(v=>[2,3,4,5].includes(v)));
    else assert.equal(choices.filter(v=>Math.floor(v/2)===Math.floor(sample/2)).length,2);
    const correct=choices.indexOf(sample);
    assert.ok(correct>=0);
    for(const i of choices.keys()) if(i!==correct) unchanged(board,i,'retry');
    assert.equal(nextMove(board),correct);
    assert.equal(tapBoard(board,correct),'solved');
    finished(board);
  }
});

test('从完整的第一组推断两面旗，灯笼和花舞按演示顺序，错一步不清空前面',()=>{
  for(const n of [4,5,14,15]) for(const board of boards(n)) {
    const {choices,pattern,start,group}=board;
    let answer=board.sequence;
    if(pattern) {
      assert.equal(group,n===4?2:3);
      assert.ok(n===4 ? start===4 : [3,4].includes(start));
      const first=pattern.slice(0,group);
      assert.ok(new Set(first).size>=2);
      assert.deepEqual(pattern,[...first,...first,...first]);
      answer=[first[start%group],first[(start+1)%group]];
    } else {
      assert.equal(answer.length,n===5?2:3);
      for(let i=1;i<answer.length;i++) assert.notEqual(answer[i],answer[i-1]);
    }
    for(const [step,value] of answer.entries()) {
      const correct=choices.indexOf(value);
      assert.ok(correct>=0);
      for(const i of choices.keys()) if(i!==correct) unchanged(board,i,'retry');
      assert.equal(nextMove(board),correct);
      assert.equal(tapBoard(board,correct),step===answer.length-1?'solved':'progress');
      assert.equal(board.step,step+1);
    }
    finished(board);
  }
});

test('从任一侧先喂到满，再点不多分，换一侧继续；两边都分完才成功',()=>{
  for(const n of [7,19]) for(const initial of boards(n)) for(const first of [0,1]) {
    const board=structuredClone(initial);
    const {portions,total}=board;
    assert.equal(total,n===7?4:6);
    assert.deepEqual(portions.toSorted(),n===7?[0,0]:[0,1]);
    for(const side of [first,1-first]) {
      while(portions[side]<total/2) {
        const expected=portions.slice();
        expected[side]++;
        assert.equal(portions[nextMove(board)],Math.min(...portions));
        assert.equal(tapBoard(board,side),expected[0]+expected[1]===total?'solved':'progress');
        assert.deepEqual(portions,expected);
      }
      if(side===first) unchanged(board,side,'retry');
    }
    assert.deepEqual(portions,[total/2,total/2]);
    finished(board);
  }
});

test('移错苹果可移回，空盘不再扣，来回移动总量不变，首次相等即完成',()=>{
  for(const board of boards(17)) {
    const {portions}=board;
    assert.ok(['0,4','1,5','2,4'].includes(portions.toSorted().join()));
    const total=portions[0]+portions[1];
    const small=portions.indexOf(Math.min(...portions)), big=1-small;
    const initial=portions.slice();
    for(let left=initial[small];left>0;left--) {
      assert.equal(tapBoard(board,small),'retry');
      assert.equal(portions[small],left-1);
      assert.equal(portions[big],total-left+1);
    }
    unchanged(board,small,'idle');
    for(let i=1;i<=total/2;i++) {
      assert.equal(nextMove(board),big);
      assert.equal(tapBoard(board,big),i===total/2?'solved':'progress');
      assert.equal(portions[small],i);
      assert.equal(portions[big],total-i);
      if(i===initial[small]) assert.deepEqual(portions,initial);
    }
    finished(board);
  }
});

test('旧档不补写，过滤非法和重复的谜题记录，三种模式混玩刷新后仍按站区分',t=>{
  const key='bunny-light-street-v1';
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:name=>data.get(name)??null,
    setItem:(name,value)=>data.set(name,value),
  }});
  t.after(()=>{
    if(old) Object.defineProperty(globalThis,'localStorage',old);
    else delete globalThis.localStorage;
  });
  const load=()=>createProgressStore(12,()=>assert.fail('storage'));
  assert.equal(load().hasSave,false);
  const legacy={trip:1,step:3,challenges:[1],waves:[8,5],last:2};
  data.set(key,JSON.stringify(legacy));
  assert.equal(load().hasSave,true);
  assert.equal(load().current.puzzles,undefined);
  assert.deepEqual(JSON.parse(data.get(key)),legacy);
  for(const puzzles of [null,'1',{},[1,3,4,-1,'2',1.5,null]]) {
    data.set(key,JSON.stringify({...legacy,puzzles}));
    assert.equal(load().current.puzzles,undefined);
  }
  data.set(key,JSON.stringify({...legacy,puzzles:[0,0,1,3,-1,.5,'2']}));
  const store=load();
  assert.deepEqual(store.current.puzzles,[0]);
  assert.deepEqual(store.current.challenges,[1]);
  assert.ok(store.commit({step:4,puzzles:[0,3]}));
  const resumed=load();
  assert.deepEqual(resumed.current.puzzles,[0,3]);
  assert.deepEqual(resumed.current.challenges,[1]);
  assert.deepEqual(resumed.current.waves,[8,5]);
  assert.equal(resumed.current.last,2);
  assert.ok(resumed.commit({trip:2,step:0,puzzles:[],challenges:[]}));
  assert.equal(load().current.puzzles,undefined);
  assert.equal(load().current.challenges,undefined);
});

test('只恢复第一趟解谜站已完成的两面旗，不采信其他模式或损坏的图案',t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(()=>{
    if(old) Object.defineProperty(globalThis,'localStorage',old);
    else delete globalThis.localStorage;
  });
  const data={trip:0,step:4,puzzles:[3]};
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:name=>name==='bunny-light-street-v1'?JSON.stringify(data):null,
  }});
  const load=()=>createProgressStore(12,()=>assert.fail('storage')).current.flagPair;
  for (const p of [null,[1],[1,1],[0,1,2],[0,3],[0,'1'],[-1,1]]) {
    data.flagPair=p;
    assert.equal(load(),undefined);
  }
  data.flagPair=[2,1];
  assert.deepEqual(load(),[2,1]);
  data.step=3;
  assert.equal(load(),undefined);
  Object.assign(data,{step:4,challenges:[3]});
  assert.equal(load(),undefined);
});

test('街景里正确的旗子逐面出现，灯笼按手指位置亮，发光波后全部亮起', async()=>{
  const {Group}=await import('three');
  const {createMarketLandmarks}=await import('../src/market-landmarks.js');
  const root=new Group();
  const market=createMarketLandmarks(root,[-1.5,-6,-10.5,-15,-19.5]);
  const pattern=[2,0,2,0,2,0];
  market.changeTrip(0);
  for (const step of [0,1,2]) {
    market.preview(3,{pattern,start:4,step});
    const flags=pattern.map((v,i)=>root.getObjectByName('flag-'+i+'-'+v));
    assert.equal(flags.filter(f=>f.visible).length,4+step);
    assert.ok(flags.every((f,i)=>!i || f.position.x>flags[i-1].position.x));
  }
  const lamps=root.getObjectByName('request-5-q3');
  function glows() {
    const xs=[];
    lamps.traverseVisible(node=>{if(node.material?.transparent) xs.push(node.parent.position.x);});
    return xs;
  }
  for (const lit of [1,2,0,undefined]) {
    market.preview(4,{lit});
    assert.deepEqual(glows(),lit===undefined ? [] : [[-.56,0,.56][lit]]);
  }
  market.decorate(0,4,true);
  assert.equal(glows().length,3);
  market.clear();
});
