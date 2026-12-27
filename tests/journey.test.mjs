import assert from 'node:assert/strict';
import test from 'node:test';
import {journey} from '../src/journey.js';
import {routeQuestionIds} from '../src/routes.js';
import {trips} from '../src/questions.js';
import {challengeAt,evaluateTurn} from '../src/challenges.js';
import {puzzleAt,createBoard,nextMove,tapBoard} from '../src/puzzles.js';
import {englishBank} from '../src/bank-english.js';
import {handsBank} from '../src/bank-hands.js';
import {worldBank} from '../src/bank-world.js';
import {createActivity} from '../src/activity.js';
import {getStreetMission} from '../src/gameplay.js';

const questions = journey.flatMap(round=>round.steps);
const english = q=>/^[A-Za-z]/.test(q.text);

test('三十趟各五站，循序走过四条街，每趟穿插一到两道英语',()=>{
  assert.equal(journey.length,30);
  assert.deepEqual(journey.map(r=>r.trip),[
    0,1,2,3,0,1,2,3,0,1,
    2,3,0,1,2,3,0,1,2,3,
    0,1,2,3,0,1,2,3,0,3,
  ]);
  assert.equal(new Set(journey.map(r=>r.title)).size,30);
  for(const [index,{tier,title,steps}] of journey.entries()) {
    assert.equal(tier,1+Math.floor(index/10));
    assert.match(title,/^[\p{Script=Han}]{2,10}$/u);
    assert.equal(steps.length,5);
    assert.ok([1,2].includes(steps.filter(english).length),title);
    assert.ok(steps.every((q,i)=>!i || !english(q) || !english(steps[i-1])),title);
    assert.ok(steps.filter(q=>q.mode==='bank').length>=2,title);
  }
  assert.equal(questions.filter(english).length,52);
  assert.deepEqual(journey[0].steps.map(q=>q.audio),['play-1','en-02','hands-05','world-02','en-03']);
  assert.equal(questions.at(-1).audio,'quest-20');
});

test('150 站录音编号和题干不重样，每档完整保留三套新题各十二道',()=>{
  assert.equal(questions.length,150);
  const key=text=>text.toLowerCase().replace(/[\p{P}\s]/gu,'');
  assert.equal(new Set(questions.map(q=>q.audio)).size,150);
  assert.equal(new Set(questions.map(q=>key(q.text))).size,150);
  const bank = new Map([...englishBank,...handsBank,...worldBank].map(q=>[q.audio,q]));
  assert.equal(bank.size,108);
  for(const tier of [1,2,3]) {
    const rounds=journey.filter(r=>r.tier===tier);
    const extra=rounds.flatMap(r=>r.steps).filter(q=>q.mode==='bank');
    assert.equal(extra.length,36);
    for(const prefix of ['en-','hands-','world-']) {
      assert.equal(extra.filter(q=>q.audio.startsWith(prefix)).length,12);
    }
    for(const {mode,...q} of extra) {
      assert.equal(q.tier,tier);
      assert.deepEqual(q,bank.get(q.audio));
    }
    const transfers=rounds.flatMap(r=>r.steps.filter(q=>q.mode==='bank' && q.trip!==r.trip));
    assert.equal(transfers.length,tier===1?0:4);
  }
});

test('旧题只在原摊位出现，启蒙题用首次出现场景，挑战题按难度分到后两档',()=>{
  const expected = new Map();
  for(const [trip,route] of routeQuestionIds.entries()) for(const [step,id] of route.entries()) {
    const easy=trips[trip].questions[step];
    assert.equal(Number(easy.audio),id);
    if(!expected.has(easy.audio)) {
      expected.set(easy.audio,{trip,step,tier:1,q:{...easy,mode:'easy'}});
    }
    const p=puzzleAt(trip,step);
    if(p) expected.set(p.audio,{trip,step,tier:[1,7].includes(p.station)?1:2,q:{...p,mode:'play'}});
    const c=challengeAt(trip,step);
    const tier=[2,6,8,11,12,16].includes(c.station)?2:3;
    expected.set(c.audio,{trip,step,tier,q:{...c,mode:'challenge'}});
  }
  assert.equal(expected.size,42);
  for(const {trip,tier,steps} of journey) for(const [step,q] of steps.entries()) {
    if(q.mode==='bank') continue;
    assert.deepEqual({trip,step,tier,q},expected.get(q.audio),q.audio);
    expected.delete(q.audio);
  }
  assert.equal(expected.size,0);
});

test('按保存的趟和站逐一取题，全部摊位有路标、反馈和可达的解法',()=>{
  for(let n=0;n<150;n++) {
    const {trip,steps}=journey[Math.floor(n/5)];
    const step=n%5, q=steps[step];
    const mission=getStreetMission(trip,step,q.mode);
    assert.ok(mission.destination && mission.cast && mission.keepsake,q.audio);
    assert.ok(q.text && q.confirmation && q.hint,q.audio);
    if(q.mode==='play') {
      const board=createBoard(q,()=>.5);
      for(let i=0;i<8 && !board.solved;i++) {
        assert.ok(['progress','solved'].includes(tapBoard(board,nextMove(board))),q.audio);
      }
      assert.equal(board.solved,true,q.audio);
    } else if(q.mode==='bank') {
      const game=createActivity(q);
      const actions=q.rule==='collect' ? [...Array(q.answer).keys(),'check'] : q.answer;
      for(const [i,index] of actions.entries()) {
        assert.equal(game.move(index),i===actions.length-1?'solved':'progress',q.audio);
      }
      assert.equal(game.snapshot().solved,true,q.audio);
    } else {
      const answer=[q.answer].flat();
      assert.ok(answer.every(i=>q.options[i]?.label),q.audio);
      if(q.mode==='challenge') assert.equal(evaluateTurn(q,answer),'correct',q.audio);
      else assert.equal(q.mode,'easy');
    }
  }
});

test('每站均有本地题干、提示、确认三段语音和必要的拿取提示',async()=>{
  const {stat}=await import('node:fs/promises');
  const clips=questions.flatMap(q=>['','h','ok'].map(prefix=>prefix+q.audio));
  assert.equal(new Set(clips).size,450);
  clips.push('basket-guide','basket-less','basket-more');
  for(let i=1;i<=6;i++) clips.push('count-'+i);
  for(const id of clips) {
    const file=await stat(new URL('../public/audio/'+id+'.mp3',import.meta.url));
    assert.ok(file.isFile() && file.size>1000,id);
  }
});
