import test from 'node:test';
import assert from 'node:assert/strict';
import {handsBank} from '../src/bank-hands.js';
import {createActivity} from '../src/activity.js';
import {createProgressStore} from '../src/progress.js';
import {journey} from '../src/journey.js';

test('36 个动手任务的实物数量、形状、位置和排序符合题意',()=>{
  const answers=[
    2,3,'🥁small 🥁medium 🥁big','🧺','🌙 🌙','🍓','🔺','🍇 🍉','☁️\n⭐',2,1,'🥤\n🥤\n🥤',
    2,5,'🐻 🐹🐹 🐰🐰🐰',2,'🔔','🥕🥕🥕 🍓🍓🍓','🐱 🐰','🟦 🔺','🏮🏮🏮 🏮🏮 🏮',3,'🚕 🚓','🍓',
    '🌳 🌷','🍞 🍞 🧀','🌷 🌙 🍎',4,'❤️ 🌙',2,'🐷 🐶 🐰',4,'🔴🟡 🟡🔴',3,'🥁 🔔 🥁','🍌 🍉',
  ];
  assert.equal(handsBank.length,answers.length);
  for(const [i,q] of handsBank.entries()){
    assert.equal(q.tier,1+Math.floor(i/12));
    const result=q.rule==='collect'?q.answer:q.answer.map(j=>q.options[j].art+(q.options[j].size ?? '')).join(' ');
    assert.equal(result,answers[i],q.audio);
    if(q.rule==='collect'){
      assert.ok(q.answer>0 && q.answer<q.options.length && q.options.length<=6);
      assert.equal(new Set(q.options.map(o=>o.art)).size,1);
    }
  }
});

test('按数取物可从任意位置拿、放回，三次没对会提示加、减或确认',()=>{
  const board=createActivity(handsBank[0]);
  for(const i of [3,0,1]) assert.equal(board.move(i),'progress');
  for(let n=1;n<=3;n++){
    assert.equal(board.move('check'),'less');
    assert.equal(board.coach(),n<3?undefined:3);
  }
  assert.equal(board.move(3),'progress');
  assert.equal(board.coach(),'check');
  assert.equal(board.move(1),'progress');
  assert.equal(board.move('check'),'more');
  assert.equal(board.coach(),1);
  assert.equal(board.move(2),'progress');
  assert.equal(board.move('check'),'solved');
  assert.equal(board.move('check'),'idle');
  assert.equal(board.move(0),'idle');
  assert.deepEqual(board.snapshot().picked,[0,2]);
});

test('不分先后可以反选，顺序题保留已经点对的步骤，配方可重复取同一物品',()=>{
  for(const q of handsBank.filter(q=>Array.isArray(q.answer))){
    const game=createActivity(q);
    for(const bad of [undefined,-1,1.2,'check',q.options.length]) assert.equal(game.move(bad),'idle');
    const any=['all','rememberAll','fixedAll'].includes(q.rule);
    const sequence=any?q.answer.toReversed():q.answer;
    for(const [step,i] of sequence.entries()){
      if(!any) {
        const wrong=q.options.findIndex((_,x)=>x!==i && (q.rule==='recipe' || !sequence.slice(0,step).includes(x)));
        if(wrong!==-1){
          for(let j=0;j<3;j++) assert.equal(game.move(wrong),'retry');
          assert.equal(game.coach(),i);
          assert.deepEqual(game.snapshot().picked,sequence.slice(0,step));
        }
      }
      const last=step===sequence.length-1;
      assert.equal(game.move(i),last?'solved':'progress');
      if(!last && q.rule!=='recipe') assert.equal(game.move(i),'idle');
    }
    assert.equal(game.snapshot().solved,true,q.audio);
  }
});

test('探险逐站重开、结束、跨标签页冲突及损坏存档均不更改原四趟',t=>{
  const key='bunny-light-street-journey-v1';
  const old=globalThis.localStorage;
  const saved=new Map([['bunny-light-street-v1','{"trip":3,"step":2}']]);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),
  }});
  t.after(()=>Object.defineProperty(globalThis,'localStorage',{configurable:true,value:old}));
  const open=()=>createProgressStore(12,()=>assert.fail('unexpected storage error'),journey);
  for(let n=0;n<=150;n++){
    const round=Math.floor(n/5);
    saved.set(key,JSON.stringify({trip:99,round,step:n%5}));
    const active=open().current;
    assert.equal(active.round,round);
    assert.equal(active.step,n%5);
    assert.equal(active.trip,journey[round]?.trip??4);
  }
  for(const round of [-1,1.2,31,'22',null]){
    saved.set(key,JSON.stringify({trip:1,round,step:4}));
    assert.deepEqual([open().current.round,open().current.step],[0,0]);
  }
  const first=open(),other=open();
  assert.ok(first.commit({step:1}));
  assert.equal(other.commit({step:2}),false);
  assert.equal(other.current.step,1);
  assert.equal(saved.get('bunny-light-street-v1'),'{"trip":3,"step":2}');
});
