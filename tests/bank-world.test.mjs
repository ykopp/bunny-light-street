import assert from 'node:assert/strict';
import test from 'node:test';
import {worldBank} from '../src/bank-world.js';
import {challengeAt, evaluateTurn} from '../src/challenges.js';
import {puzzleAt} from '../src/puzzles.js';
import {trips} from '../src/questions.js';

const segments = new Intl.Segmenter('zh',{granularity:'grapheme'});
const pictures = row=>Array.from(segments.segment(row),s=>s.segment);

test('生活题每档每个故事三道，36 个录音编号，题干与原 42 题不重复',()=>{
  const key = text=>text.toLowerCase().replace(/[\p{P}\s]/gu,'');
  const seen = new Set();
  for(const [trip,story] of trips.entries()){
    for(const [step,easy] of story.questions.entries()){
      for(const q of [easy,challengeAt(trip,step),puzzleAt(trip,step)]) if(q) seen.add(key(q.text));
    }
  }
  assert.equal(seen.size,42);
  assert.equal(worldBank.length,36);
  for(const [i,q] of worldBank.entries()){
    assert.equal(q.audio,'world-'+String(i+1).padStart(2,'0'));
    for(const text of [q.skill,q.text,q.hint,q.confirmation]) assert.match(text,/\p{Script=Han}/u);
    assert.equal(seen.has(key(q.text)),false,q.text);
    seen.add(key(q.text));
  }
  for(const tier of [1,2,3]) for(let trip=0;trip<4;trip++){
    assert.equal(worldBank.filter(q=>q.tier===tier && q.trip===trip).length,3);
  }
});

test('生活图卡无需识字，选项清晰不重复，空间关系示意图大小受限',()=>{
  for(const {audio,tier,options,cue} of worldBank){
    assert.ok((tier===1?[2,3]:[3,4]).includes(options.length),audio);
    assert.equal(new Set(options.map(o=>o.label)).size,options.length,audio);
    assert.equal(new Set(options.map(o=>o.art.replaceAll('\uFE0F',''))).size,options.length,audio);
    for(const {art,label} of options){
      assert.match(label,/\p{Script=Han}/u);
      const glyphs=pictures(art);
      assert.ok(glyphs.length>=1 && glyphs.length<=3,audio);
      for(const glyph of glyphs) assert.match(glyph,/\p{Extended_Pictographic}/u);
    }
    if(!cue) continue;
    const rows=cue.split('\n');
    assert.ok(rows.length<=2,audio);
    for(const row of rows) assert.ok(pictures(row).length<=5,audio);
  }
});

test('36 道生活题按实际图片独立核对答案，按顺序选的题必须完整且不能颠倒',()=>{
  const expected=[
    '🐸','🔦','👟','🥄','🐰','🍯','🥁','🖌️','⛵','🍋','🍇','🧊',
    '🐱','🌈','🧒','🍪','🐷','🚰 🥪','⬇️','💧','🌻','⚫','🔑 🧃','🍉',
    '🦉','🫘 🌱 🌼','🐶','🫙','🥕 🍌','🧀','🥁 🎺 👏','🦊 🐯','⭐🎈','🍎','🌳 🍊 🥤','🐰 🍓',
  ];
  for(const [i,q] of worldBank.entries()){
    const ids=expected[i].split(' ').map(art=>q.options.findIndex(o=>o.art===art));
    assert.ok(ids.every(id=>id>=0),q.audio);
    assert.deepEqual(ids,q.answer,q.audio);
    assert.equal(evaluateTurn(q,ids),'correct');
    for(let n=1;n<ids.length;n++) assert.equal(evaluateTurn(q,ids.slice(0,n)),'pending');
    if(ids.length>1) assert.equal(evaluateTurn(q,ids.toReversed()),'retry');
  }
});

test('按实际题图的行列检查上下、中间和点单线索',()=>{
  for(const [n,reference,answer] of [[13,'⭐','🐱'],[24,'🐯','🍉'],[32,'🥁','🦊']]){
    const rows=worldBank[n-1].cue.split('\n').map(pictures);
    if(n===24)rows.reverse();
    assert.equal(rows[0].length,rows[1].length);
    assert.equal(rows[1][rows[0].indexOf(reference)],answer);
  }
  assert.ok(worldBank[16].cue.includes('🐵🐷🐰'));
  const [sample,missing]=worldBank[20].cue.split('\n');
  assert.equal(missing.replace('❔','🌻'),sample);
  const [full,packed]=worldBank[29].cue.split('\n').map(pictures);
  assert.deepEqual(full.filter(glyph=>!packed.includes(glyph)),['🧀']);
  assert.deepEqual(worldBank[35].cue.split('\n').sort(),['🐰🍉','🐻🍓'].sort());
});
