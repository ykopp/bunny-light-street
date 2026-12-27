import assert from 'node:assert/strict';
import test from 'node:test';
import {englishBank} from '../src/bank-english.js';
import {challengeAt, playEnglishAt, evaluateTurn} from '../src/challenges.js';
import {puzzleAt} from '../src/puzzles.js';
import {trips} from '../src/questions.js';

test('英语新题 36 道，每档四个故事各三题，与原题去重',()=>{
  const canonical = text=>text.toLowerCase().replace(/[\p{P}\s]/gu,'');
  const texts = new Set();
  for(const [trip,story] of trips.entries()) {
    for(const [step,easy] of story.questions.entries()) {
      for(const q of [easy,challengeAt(trip,step),puzzleAt(trip,step),playEnglishAt(trip,step)]) {
        if(q) texts.add(canonical(q.text));
      }
    }
  }
  assert.equal(englishBank.length,36);
  for(const [i,q] of englishBank.entries()) {
    assert.equal(q.audio,'en-'+String(i+1).padStart(2,'0'));
    assert.equal(q.tier,1+Math.floor(i/12));
    assert.equal(texts.has(canonical(q.text)),false,q.text);
    texts.add(canonical(q.text));
    for(const field of [q.skill,q.hint]) assert.match(field,/\p{Script=Han}/u);
    for(const field of [q.text,q.confirmation]) assert.match(field,/^[A-Za-z][A-Za-z !?,.']+$/);
  }
  for(const tier of [1,2,3]) for(const trip of [0,1,2,3]) {
    const group=englishBank.filter(q=>q.tier===tier && q.trip===trip);
    assert.equal(group.length,3);
    assert.equal(group.filter(q=>q.answer.length===2).length,tier===3?1:0);
  }
});

test('图卡按图形和大小区分，每种题目的图卡和中文无障碍标签都不重复',()=>{
  const segmenter = new Intl.Segmenter('zh',{granularity:'grapheme'});
  for(const q of englishBank) {
    const {options}=q;
    assert.ok((q.tier===1?[2,3]:[3,4]).includes(options.length),q.audio);
    assert.equal(new Set(options.map(o=>o.label)).size,options.length,q.audio);
    const pictures=options.map(({label,art,size})=>{
      assert.match(label,/\p{Script=Han}/u);
      assert.ok([undefined,'small','big'].includes(size));
      const glyphs=[...segmenter.segment(art)];
      assert.ok(glyphs.length>=1 && glyphs.length<=3);
      for(const {segment} of glyphs) assert.match(segment,/\p{Extended_Pictographic}/u);
      return art.replaceAll('\uFE0F','')+(size??'');
    });
    assert.equal(new Set(pictures).size,options.length,q.audio);
  }
});

test('独立按英语题意核对答案和图形，四道双步指令不能反选或只点一步',()=>{
  const solutions = [
    '🐸','☀️','😴','🥕','🥄','🐱','👋','🥁','🏃','🍓','🥛','🧊',
    '👢👢','🦩','🕯️big','🧼','🍪','🍒','🦓','👏','✈️','🍋','🍐small','👃',
    '🌊','🐌','🌙 ⭐','🐰','🪑','🥪 🥛','🚲','🦁','🥁 👏','🍉','🍇🥤','🍑 🧊',
  ];
  for(const [i,q] of englishBank.entries()) {
    const answer=solutions[i].split(' ').map(key=>q.options.findIndex(o=>o.art+(o.size??'')===key));
    assert.ok(answer.every(index=>index>=0),q.audio);
    assert.deepEqual(q.answer,answer,q.audio);
    assert.equal(evaluateTurn(q,answer),'correct');
    if(answer.length===2) {
      assert.equal(evaluateTurn(q,answer.slice(0,1)),'pending');
      assert.equal(evaluateTurn(q,answer.toReversed()),'retry');
    }
  }
});
