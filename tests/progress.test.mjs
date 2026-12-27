import assert from 'node:assert/strict';
import test from 'node:test';
import {trips} from '../src/questions.js';
import {routeQuestionIds, STOPS_PER_OUTING} from '../src/routes.js';
import {createProgressStore} from '../src/progress.js';

const key = 'bunny-light-street-v1';
function open(entries, deny = false) {
  const data = new Map(entries);
  const writes = [];
  const notices = [];
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
    getItem: name => data.get(name) ?? null,
    setItem(name, value) {
      if (deny) throw new DOMException('Quota exceeded', 'QuotaExceededError');
      writes.push(name);
      data.set(name, value);
    }
  }});
  const store = createProgressStore(12, () => notices.push(true));
  return {store, data, writes, notices};
}
for (const [trip, step] of [[0,0], [0,1], [3,2], [1,3], [3,4], [4,0]]) {
  test('读取 v1 进度 ' + trip + '/' + step + ' 与剩余波形', () => {
    const {store, writes, data} = open([[key, JSON.stringify({trip, step})], [key+'-waves','[5,3]'], [key+'-last','2']]);
    assert.deepEqual(store.current, {trip, step, waves:[5,3], last:2, recent:[2]});
    const wave = store.draw();
    assert.equal(wave.index, 5);
    store.commit({trip, step, last:wave.index, waves:wave.remaining});
    assert.deepEqual(writes, [key]);
    assert.deepEqual(JSON.parse(data.get(key)), {...store.current, revision:1});
  });
}
for (const raw of ['{', '{"trip":0.5,"step":2}', '{"trip":0,"step":1.5}', 'null']) {
  test('恢复异常存档 ' + raw, () => {
    const {store} = open([[key, raw]]);
    assert.equal(store.current.trip, 0);
    assert.equal(store.current.step, 0);
  });
}
test('拒写可在内存中完成一轮；抽完一袋再抽不会与上一发重复', () => {
  const {store, notices, writes} = open([], true);
  let last;
  const drawn = [];
  for (let i = 1; i <= 13; i++) {
    const wave = store.draw();
    assert.notEqual(wave.index, last);
    last = wave.index;
    drawn.push(last);
    store.commit({trip:Math.floor(i/5)%4, step:i%5, last, waves:wave.remaining});
    assert.equal(store.current.step, i%5);
  }
  assert.equal(new Set(drawn.slice(0,12)).size,12);
  assert.ok(notices.length > 0);
  assert.equal(writes.length,0);
});

test('同一浏览器的旧页面采用较新进度，拒绝覆盖波形和进度', () => {
  const {store: active, writes, data} = open([[key, '{"trip":0,"step":0}']]);
  const stale = createProgressStore(12, () => assert.fail('storage available'));
  assert.equal(active.commit({step:1, waves:[9, 3], last:4}), true);
  assert.equal(active.commit({step:2, waves:[3], last:9}), true);
  assert.equal(stale.commit({step:1, waves:[8], last:0}), false);
  assert.deepEqual(stale.current, {trip:0, step:2, waves:[3], last:9, recent:[4,9]});
  assert.equal(writes.length, 2);
  assert.equal(JSON.parse(data.get(key)).revision, 2);
});
test('旧页面在新一轮回到同一站时仍能识别新存档', () => {
  const snapshot = {trip:0, step:0, waves:[], last:null, recent:[]};
  const {store: active, writes} = open([[key, JSON.stringify({...snapshot, revision:1})]]);
  const stale = createProgressStore(12, () => assert.fail('storage available'));
  assert.equal(active.commit({trip:4, step:0, waves:[], last:7}), true);
  assert.equal(active.commit(snapshot), true);
  assert.equal(stale.commit({step:1, waves:[3], last:0}), false);
  assert.deepEqual(stale.current, snapshot);
  assert.equal(writes.length, 2);
});

test('四趟各有五道独立题，完整用到十二题', () => {
  assert.equal(trips.length, 4);
  assert.equal(new Set(routeQuestionIds.flat()).size, 12);
  for (const [index, trip] of trips.entries()) {
    const ids = trip.questions.map(q => Number(q.audio));
    assert.equal(ids.length, 5);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(ids, routeQuestionIds[index]);
  }
});

test('在两袋光波交界存档重开，每趟仍有五种光波', () => {
  const {store} = open([[key, JSON.stringify({
    trip:2, step:2, waves:[], last:3, recent:[0,1,2,3]
  })]]);
  let active = store;
  const draws = [2,3];
  for (let step = 2; step < STOPS_PER_OUTING; step++) {
    const {index, remaining} = active.draw();
    draws.push(index);
    active.commit({trip:step === 4 ? 3 : 2, step:(step+1)%5, last:index, waves:remaining});
    active = createProgressStore(12, () => assert.fail('storage available'));
  }
  assert.equal(new Set(draws).size, 5);
  assert.deepEqual([active.current.trip, active.current.step],[3,0]);
});
