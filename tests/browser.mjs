import assert from 'node:assert/strict';
import {mkdtemp, mkdir, rm, writeFile, readFile, readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {build, preview} from 'vite';
import {PerspectiveCamera, Vector3} from 'three';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = process.env.ARTIFACT_DIR || await mkdtemp(path.join(tmpdir(),'lightstreet-evidence-'));
const temporary = await mkdtemp(path.join(tmpdir(),'lightstreet-dist-'));
const key = 'bunny-light-street-v1';
const answers = ['三朵','红伞','三盏','杯子','两个盘子','香蕉','圆形','蓝彩带','圆旗','苹果','四个苹果','红杯'];
// Keep the expected routes independent of the game's route table.
const expectedRoutes = [
  [1,2,8,9,3],
  [4,5,10,11,6],
  [7,8,2,1,9],
  [10,11,4,5,12],
];
const stopsPerTrip = expectedRoutes[0].length;
const plannedStops = expectedRoutes.flat();
const records = {};
const landscape = {width:1024,height:768};
const portrait = {width:768,height:1024};
let browserServer, browser, server, url;
await mkdir(output,{recursive:true});
async function record(name, run) {
  if(process.env.CASE==='journey') {
    if(name!=='full-game' && name!=='cup-two-waves') return;
  } else if(process.env.CASE==='faults') {
    if(name==='full-game' || name==='cup-two-waves') return;
  } else if(process.env.CASE && !name.includes(process.env.CASE)) return;
  try { records[name] = {passed:true, details:await run()}; }
  catch(error) { records[name] = {passed:false,error:String(error.stack)}; process.exitCode=1; }
  console.log(name, JSON.stringify(records[name]));
  await writeFile(path.join(output,'browser.json'),JSON.stringify(records,null,2));
}
async function session(options, action) {
  const ctx = await browser.newContext({viewport:landscape,hasTouch:true});
  const p = await ctx.newPage();
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on('pageerror', e=>errors.push(String(e)));
  await p.addInitScript(({key,options})=>{
    // This suite covers the original 12 questions and their teaching aids.
    // challenge-browser.mjs exercises the new default without any preference.
    localStorage.setItem('bunny-light-street-level','easy');
    window.testAudio = [];
    window.playedClips = [];
    const NativeAudio = window.Audio;
    window.Audio = new Proxy(NativeAudio, {
      construct(target,args) {
        const el=Reflect.construct(target,args);
        window.testAudio.push(el);
        el.addEventListener('playing', () => {
          window.playedClips.push(new URL(el.currentSrc).pathname.split('/').pop());
        });
        return el;
      }
    });
    if(options.seed && !sessionStorage.getItem('seeded')) {
      localStorage.setItem(key,options.seed);
      sessionStorage.setItem('seeded','yes');
    }
    if(options.deny) Storage.prototype.setItem=()=>{throw new DOMException('Test injection','QuotaExceededError')};
    if(options.gl && !sessionStorage.getItem('retried')) {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args) {
        return type.includes('webgl') ? null : original.call(this,type,...args);
      };
    }
  },{key,options});
  if(options.asset) await p.route(options.asset, route=>route.abort());
  try {
    await p.goto(url);
    const details = await action(p);
    assert.deepEqual(errors,[]);
    return details;
  } catch(error) {await shot(p,'failure-'+Date.now()); throw error;} finally {await ctx.close();}
}
const tap=(p,id)=>p.locator('#'+id).tap();
const visible=(p,id)=>p.locator('#'+id).waitFor({state:'visible'});
const shot=(p,name)=>p.screenshot({path:path.join(output,name+'.png')});
const choice=(p,name)=>p.getByRole('button',{name,exact:true}).tap();
const saved=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const game=p=>p.evaluate(()=>JSON.parse(window.render_game_to_text()));
const friends=[null,'picnic','parade','balloon'];
const joinStages=[null,2,1,1];
async function arrive(p){await tap(p,'go'); await visible(p,'question');}
async function waitForSave(p,n) {
  await p.waitForFunction(({key,n,stopsPerTrip})=>{const s=JSON.parse(localStorage.getItem(key));return s?.trip*stopsPerTrip+s?.step===n;},{key,n,stopsPerTrip});
  return saved(p);
}
function projectPoint(p, position, focus, target) {
  const {width,height}=p.viewportSize();
  const aspect=width/height;
  const fov=Math.max(38,2*Math.atan(Math.tan(14*Math.PI/180)/aspect)*180/Math.PI);
  const camera=new PerspectiveCamera(fov,aspect,.1,120);
  camera.position.set(...position);
  camera.lookAt(...focus); camera.updateMatrixWorld();
  const hit=new Vector3(...target).project(camera);
  return [Math.round((1+hit.x)*width/2),Math.round((1-hit.y)*height/2)];
}
function groundPoint(p, ax,az,x,y,z) {
  return projectPoint(p,[ax*.55,5.5,az+9],[ax*.55,1,az-2.1],[x,y,z]);
}
function shopPoint(p, z, target) {
  const {width,height}=p.viewportSize();
  const point = width > height ?
    projectPoint(p,[1.40,3.62,z+7.64],[.82,1.08,z+.80],target) :
    projectPoint(p,[1.98,3.62,z+8.46],[2.16,1.08,z+.80],target);
  assert.ok(point[0]>0 && point[0]<width && point[1]>0 && point[1]<height);
  return point;
}
async function waitForWalking(p) {
  assert.equal(await p.locator('#go').isDisabled(),true);
  await p.waitForFunction(()=>!document.querySelector('#go').disabled);
}
async function abortAt(p,phase) {
  await tap(p,'start');
  await arrive(p);
  const prompt=await p.locator('#prompt').textContent();
  if(phase!=='question') await choice(p,answers[0]);
  if(phase==='effect') await tap(p,'fire');
  await tap(p,'home');
  await visible(p,'start');
  assert.ok(await p.evaluate(()=>window.testAudio.length>0 && window.testAudio.every(el=>el.paused)));
  await p.waitForTimeout(1900);
  const s=await saved(p);
  assert.equal((s?.trip??0)*stopsPerTrip+(s?.step??0),0);
  await p.reload();
  await tap(p,'start');
  await arrive(p);
  assert.equal(await p.locator('#prompt').textContent(),prompt);
  await tap(p,'home');
}

async function hear(p, id, count = 1) {
  await p.waitForFunction(({clip, count}) =>
    window.playedClips.filter(name => name === clip).length >= count,
    {clip: id + '.mp3', count});
}

async function replayMemories(p) {
  const kept = await saved(p);
  const cards = p.locator('#trip-story .story-picture');
  assert.equal(await cards.count(), stopsPerTrip);
  for (const i of [1, 0, 3, 4, 2, 1]) {
    const card = cards.nth(i);
    const picture = card.locator('canvas');
    const finalFrame = await picture.evaluate(canvas => canvas.toDataURL());
    const nextClip = await p.evaluate(()=>window.playedClips.length);
    const questionId = expectedRoutes[kept.trip - 1][i];
    await card.tap();
    await p.waitForFunction(index => window.playedClips.length > index, nextClip);
    assert.equal(await p.evaluate(index => window.playedClips[index], nextClip),
      'ok' + String(questionId).padStart(2,'0') + '.mp3');
    await p.waitForFunction(({i, finalFrame}) => {
      const button = document.querySelectorAll('#trip-story .story-picture')[i];
      return button.dataset.replay === 'playing' && button.querySelector('canvas').toDataURL() !== finalFrame;
    }, {i, finalFrame});
    await p.waitForFunction(i => document.querySelectorAll('#trip-story .story-picture')[i].dataset.replay === 'complete', i);
    assert.equal(await picture.evaluate(canvas => canvas.toDataURL()), finalFrame);
    assert.deepEqual(await saved(p), kept);
  }
}

async function playGuideAudio(p) {
  await tap(p,'start');
  await hear(p,'outing-1');
  await hear(p,'go-guide');
  await shot(p,'guide-arrow');
  await choice(p,'走到下一站');
  await hear(p,'01');
  await choice(p,'三朵');
  await tap(p,'fire');
  await waitForSave(p,1);
  const departure = await p.evaluate(()=>window.playedClips);

  await p.reload();
  await tap(p,'start');
  await hear(p,'go-02');
  await choice(p,'走到下一站');
  await hear(p,'02');
  await p.evaluate(()=>{
    window.endedClips = [];
    for (const audio of window.testAudio) {
      audio.addEventListener('ended', () => {
        window.endedClips.push(new URL(audio.currentSrc).pathname.split('/').pop());
      });
    }
  });
  await choice(p,'红伞');
  await hear(p,'ok02');
  await choice(p,'点星星发光波');
  assert.ok(await p.evaluate(()=>!window.endedClips.includes('ok02.mp3')),
    '按下星星时应仍在朗读确认词');
  await p.waitForFunction(()=>window.endedClips.includes('ok02.mp3'));
  await waitForSave(p,2);
  await hear(p,'go-08');
  await p.waitForFunction(()=>window.endedClips.includes('go-08.mp3'));
  const clips = await p.evaluate(()=>({played:window.playedClips, ended:window.endedClips}));
  assert.ok(!clips.played.includes('magic.mp3') && !clips.played.includes('cast-guide.mp3'));
  await tap(p,'home');
  await visible(p,'start');
  // Leave the home screen idle past the delayed walk reminder.
  await p.waitForTimeout(5100);
  assert.deepEqual(await p.evaluate(()=>window.playedClips),clips.played);
  assert.ok(await p.evaluate(()=>window.testAudio.every(audio=>audio.paused)));
  return {departure, ...clips};
}

async function playPicnic(p) {
  await tap(p,'start');
  await arrive(p);
  await hear(p,'05');
  assert.equal(await p.locator('.pair-board').count(), 0);
  await choice(p,'三个盘子');
  await hear(p,'h05');
  const pairs=p.locator('.pair-board[data-mode=serve] button');
  assert.equal(await pairs.count(), 2);
  assert.equal(await p.locator('.pair-board [aria-pressed=true]').count(), 0);
  await pairs.nth(1).tap();
  await hear(p,'count-1');
  await pairs.nth(1).tap();
  await hear(p,'count-1',2);
  assert.equal(await p.locator('.pair-board [aria-pressed=true]').count(), 1);
  await pairs.nth(0).tap();
  await hear(p,'count-2');
  await shot(p,'picnic-plates');
  const before = await saved(p);
  await choice(p,'两个盘子');
  await hear(p,'ok05');
  await visible(p,'fire');
  assert.deepEqual(await saved(p),before);
  await tap(p,'fire'); await waitForSave(p,7);
  for (const [question, completed] of [[10, 8], [11, 9]]) {
    await arrive(p);
    await hear(p,String(question));
    await choice(p,answers[question-1]);
    await tap(p,'fire');
    await waitForSave(p,completed);
  }
  await arrive(p);
  await hear(p,'06');
  assert.doesNotMatch(await p.locator('#who').innerText(),/香蕉|🍌/);
  assert.ok(await p.locator('#scene-cue').isHidden());
  await tap(p,'replay');
  await hear(p,'06',2);
  await choice(p,'苹果');
  await hear(p,'h06');
  await choice(p,'香蕉');
  await hear(p,'ok06');
  await tap(p,'fire');
  await waitForSave(p,10);
  await visible(p,'finish');
  await p.setViewportSize({width:390,height:844});
  await replayMemories(p);
  await shot(p,'picnic-replay');
  const clips = await p.evaluate(()=>window.playedClips);
  await tap(p,'finish-home');
  await visible(p,'start');
  assert.equal((await saved(p)).trip,2);
  return {clips, memoriesReplayed:6};
}

async function playFruitStalls(p) {
  await p.setViewportSize({width:568,height:320});
  await tap(p,'start');
  await hear(p,'story-4');
  await arrive(p);
  await hear(p,'10');
  assert.doesNotMatch(await p.locator('#who').innerText(),/苹果|🍎/);
  assert.ok(await p.locator('#scene-cue').isHidden());
  await choice(p,'苹果');
  await hear(p,'ok10');
  const before=await saved(p);
  await hear(p,'cast-guide');
  assert.deepEqual(await saved(p),before);
  await tap(p,'fire'); await waitForSave(p,16);
  await arrive(p);
  await tap(p,'hint');
  await hear(p,'h11');
  const board=p.locator('.pair-board[data-mode=compare]');
  assert.equal(await board.locator('button').count(),2);
  assert.equal(await board.locator('.leftover').count(),2);
  const card = p.locator('.question-card');
  assert.ok(await card.evaluate(el=>el.scrollHeight<=el.clientHeight+1),'幼儿应能同时看到提示和两个答案');
  await board.locator('button').first().tap(); await hear(p,'count-1');
  await board.locator('button').last().tap(); await hear(p,'count-2');
  await shot(p,'fruit-pairs-568');
  await choice(p,'四个苹果'); await hear(p,'ok11'); await visible(p,'fire');
  assert.equal((await saved(p)).step,1);
  return {viewport:p.viewportSize(),clips:await p.evaluate(()=>window.playedClips)};
}

async function playWheelHint(p) {
  await p.setViewportSize({width:390,height:844});
  await tap(p,'start');
  await arrive(p);
  await hear(p,'07');
  const before = await saved(p);
  const wheel = p.locator('#scene-cue .trace-wheel');
  assert.equal(await wheel.count(),0);
  await tap(p,'hint');
  await hear(p,'h07');
  await wheel.tap();
  const dot = wheel.locator('span');
  assert.ok(await dot.evaluate(el=>el.getAnimations().length > 0));
  const {x,y,width,height} = await wheel.boundingBox();
  await p.mouse.move(x + width / 2,y + 4);
  await p.mouse.down();
  await p.mouse.move(x + width - 4,y + height / 2,{steps:5});
  await p.mouse.up();
  assert.match(await dot.evaluate(el=>el.style.transform),/^rotate\(/);
  await p.emulateMedia({reducedMotion:'reduce'});
  await wheel.press('Enter');
  assert.equal(await dot.evaluate(el=>el.getAnimations().length),0);
  await shot(p,'wheel-hint');
  await choice(p,'圆形');
  await visible(p,'fire');
  assert.deepEqual(await saved(p),before);
}

async function playFlagHint(p) {
  await p.setViewportSize({width:568,height:320});
  await tap(p,'start');
  await arrive(p);
  await hear(p,'09');
  const before = await saved(p);
  const flags = p.locator('#scene-cue .flag-sequence button');
  assert.equal(await flags.count(),0);
  await choice(p,'三角旗');
  await hear(p,'h09');
  assert.equal(await flags.count(),4);
  for (const [index,shape] of ['circle','triangle','circle','triangle'].entries()) {
    await flags.nth(index).tap();
    await hear(p,'shape-' + shape,index < 2 ? 1 : 2);
  }
  assert.ok(await p.locator('.question-card').evaluate(el=>
    el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1));
  await shot(p,'flag-hint');
  await choice(p,'圆旗');
  await visible(p,'fire');
  assert.deepEqual(await saved(p),before);
  return {clips:await p.evaluate(()=>window.playedClips)};
}

async function fullGame(p) {
  const waves=[], targetTaps=[], heardQuestions=[], resumed=[];
  const total=plannedStops.length;
  for (let i=0;i<=total;i++) {
    const step=i%stopsPerTrip;
    const trip=Math.floor(i/stopsPerTrip);
    const question=plannedStops[i%total];
    const expectedAnswer=answers[question-1];
    const id=String(i+1).padStart(2,'0');
    if(step===0) {
      await tap(p,'start');
      if(i<total) {
        // Starting can wait for another tab's Web Lock while the welcome screen stays visible.
        const sidewalk=groundPoint(p,-3.8,3,-3.55,0,.1);
        await p.locator('#screen').waitFor({state:'hidden'});
        await visible(p,'go');
        await hear(p,trip===0?'outing-1':'story-'+(trip+1));
        assert.equal((await game(p)).companion,null);
        await p.waitForFunction(([x,y])=>!document.querySelector('#go').disabled &&
          document.elementFromPoint(x,y)===document.querySelector('#world canvas'),sidewalk);
        await p.touchscreen.tap(...sidewalk);
        await waitForWalking(p);
        await p.waitForTimeout(450);
        await p.touchscreen.tap(...groundPoint(p,-3.55,.1,-2.9,0,1.55));
        await waitForWalking(p);
      }
    }
    const clip=String(question).padStart(2,'0')+'.mp3';
    const prior=await p.evaluate(clip=>window.playedClips.filter(name=>name===clip).length,clip);
    await arrive(p);
    await hear(p,clip.slice(0,-4),prior+1);
    if(i<total) heardQuestions.push(question);
    if(i === 14) {
      await p.setViewportSize(portrait);
      await shot(p,'15-portrait-question');
    }
    if(i===0) {
      await shot(p,'01-question');
      await tap(p,'replay'); await tap(p,'hint');
      assert.ok((await p.locator('#feedback').innerText()).trim());
      const buds=p.locator('#scene-cue button');
      assert.equal(await buds.count(),3);
      for(const index of [1,1,2,0]) await buds.nth(index).tap();
      assert.equal(await buds.nth(1).textContent(), '🌷1');
      assert.equal(await buds.nth(2).textContent(), '🌷2');
      assert.equal(await buds.nth(0).textContent(), '🌷3');
      await choice(p,'两朵');
      assert.match(await p.locator('#feedback').innerText(),/试/);
    }
    if(i===1 || i===4) {
      await tap(p,'hint');
      if(i===1) assert.match(await p.locator('#scene-cue').innerText(),/红色/);
      if(i===4) {
        const lights=p.locator('#scene-cue button');
        assert.equal(await lights.count(),3);
        for(let j=0;j<3;j++) await lights.nth(j).tap();
        assert.equal(await p.locator('#scene-cue button[aria-pressed=true]').count(),3);
      }
    }
    if(i>0 && i<total) {
      const choices=p.locator('#choices button');
      assert.equal(await choices.count(),2);
      const labels=await choices.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')));
      const wrong=labels.filter(label=>label!==expectedAnswer);
      assert.equal(wrong.length,1);
      await choice(p,wrong[0]); await visible(p,'question');
      assert.match(await p.locator('#feedback').innerText(),/试/);
      await tap(p,'replay');
    }
    await choice(p,expectedAnswer); await visible(p,'fire');
    await p.waitForTimeout(800);
    if(i<total) await shot(p,id+'-before');
    if(i<stopsPerTrip || i===14) {
      await p.touchscreen.tap(28,200);
      assert.ok(await p.locator('#fire').isVisible());
      const z=-1.5-4.5*step;
      // Aim at the visible bud, duck body or last lantern using the settled camera.
      const target=question===1?[2.9,1.82,z+.62]:question===2?[2.34,.34,z+1.75]:
        question===3?[3.38,2.09,z+1.37]:[2.9,1.55,z+.58];
      const point=shopPoint(p,z,target);
      assert.ok(await p.evaluate(([x,y])=>document.elementFromPoint(x,y)===document.querySelector('#world canvas'),point));
      targetTaps.push({station:id,point,viewport:p.viewportSize()});
      await p.touchscreen.tap(...point);
      await p.touchscreen.tap(...point);
      await p.locator('#fire').waitFor({state:'hidden',timeout:2000});
    } else await tap(p,'fire');
    if(i===0) {
      await p.waitForTimeout(420);
      await shot(p,'01-wave');
    }
    const progress=await waitForSave(p,i===total?1:i+1);
    assert.ok(Number.isInteger(progress.last));
    waves.push(progress.last);
    if(i<total) {
      await p.waitForTimeout(step===stopsPerTrip-1?1650:1450);
      await shot(p,id+'-after');
      if(trip>0 && step+1>=joinStages[trip] && step+1<stopsPerTrip) {
        const buddy=(await game(p)).companion;
        assert.equal(buddy?.name,friends[trip]);
        assert.equal(buddy.stage,step+1);
        if(step+1===joinStages[trip]) {
          await hear(p,'friend-'+(trip+1));
          await playWithFriend(p,trip);
        }
      }
      if(step===stopsPerTrip-1) {
        await visible(p,'finish');
        await hear(p, trip === 0 ? 'festival-bye' : 'bye-'+(trip+1));
        const cards=p.locator('#trip-story .story-picture');
        const picturedQuestions=await cards.evaluateAll(items=>items.map(button=>Number(button.dataset.question)));
        assert.deepEqual(picturedQuestions,expectedRoutes[trip]);
        const end=await p.locator('#end-text').innerText();
        assert.ok(end.includes((await p.locator('#walk-label').textContent()).trim()));
        await p.waitForFunction(() => Number(getComputedStyle(document.querySelector('#home-transition')).opacity) < .02);
        await shot(p,id+'-finish');
        await tap(p,'finish-home');
        if(i===14) await p.setViewportSize(landscape);
      } else if(step===0 || (trip === 0 && (step === 2 || step === 3))) {
        await tap(p,'home'); await p.reload(); await tap(p,'start');
        await visible(p,'go');
        const sign=p.locator('#route-stops');
        assert.equal(await sign.locator('[data-state=done]').count(),step+1);
        assert.equal(await sign.locator('[data-state=current]').count(),1);
        assert.deepEqual(await saved(p),progress);
        resumed.push({trip, nextStation:step+2});
        await shot(p,id+'-restored');
      }
    }
    console.log('completed',id,'wave',progress.last);
    if(i===total-1) {
      assert.match(await p.locator('#resume').innerText(),/四趟/);
      await tap(p,'start'); await tap(p,'home'); await visible(p,'start');
      assert.doesNotMatch(await p.locator('#start').innerText(),/再去/);
    }
  }
  assert.deepEqual(heardQuestions,plannedStops);
  for(let i=0;i<total;i+=stopsPerTrip) {
    assert.equal(new Set(waves.slice(i,i+stopsPerTrip)).size,stopsPerTrip);
  }
  assert.equal(new Set(waves.slice(0,12)).size,12);
  assert.notEqual(waves[total-1],waves[total]);
  return {heardQuestions,waves,targetTaps,resumed};
}

async function playWithFriend(p,trip){
  const before=await saved(p);
  const buttons=p.locator('#friends button');
  assert.equal(await buttons.count(),trip===1?2:1);
  for(let i=0;i<await buttons.count();i++){
    const button=buttons.nth(i);
    const rect=await button.boundingBox();
    assert.ok(rect.width>=44 && rect.height>=44);
    await button.tap();
    const s=await game(p);
    assert.equal(s.companion.selected,i);
    assert.equal(s.companion.reacting,true);
    assert.equal(s.walking,false);
    assert.deepEqual(await saved(p),before);
    await p.waitForTimeout(240);
    await shot(p,friends[trip]+'-tap-'+i+'-'+p.viewportSize().width);
  }
}

async function restoreFriend(p,trip){
  await p.setViewportSize({width:390,height:844});
  await tap(p,'start');
  await visible(p,'go');
  await p.locator('.friend').first().waitFor({state:'visible'});
  await playWithFriend(p,trip);
  const initial=(await game(p)).companion;
  assert.equal(initial.stage,4);
  assert.equal(initial.name,friends[trip]);
  await tap(p,'go');
  await p.waitForFunction(()=>JSON.parse(window.render_game_to_text()).companion?.travelling);
  await p.waitForTimeout(1050);
  assert.ok((await game(p)).companion.position[2]<initial.position[2]-.5);
  await shot(p,friends[trip]+'-walking');
  await tap(p,'home');
  await visible(p,'start');
  assert.equal((await game(p)).companion,null);
  await p.emulateMedia({reducedMotion:'reduce'});
  await tap(p,'start');
  await p.locator('.friend').first().waitFor({state:'visible'});
  const resumed=(await game(p)).companion;
  assert.equal(resumed.stage,4);
  assert.equal(resumed.reacting,false);
  await arrive(p);
  assert.equal(await p.locator('.friend').count(),0);
  await choice(p,answers[expectedRoutes[trip][4]-1]);
  await tap(p,'fire');
  await waitForSave(p,(trip+1)*stopsPerTrip);
  await shot(p,friends[trip]+'-final-quiet');
  await visible(p,'finish');
  await hear(p,'bye-'+(trip+1));
  await shot(p,friends[trip]+'-album');
  await tap(p,'finish-home');
  await visible(p,'start');
  assert.equal((await game(p)).companion,null);
  return {name:initial.name,from:initial.position,resumed:resumed.position};
}
try {
  await build({root,build:{outDir:temporary,emptyOutDir:true},logLevel:'warn'});
  const files=(await readdir(temporary,{recursive:true,withFileTypes:true})).filter(entry=>entry.isFile());
  const manifest=[];
  for(const entry of files) {
    const file=path.join(entry.parentPath,entry.name);
    const hash=createHash('sha256').update(await readFile(file)).digest('hex');
    manifest.push(hash+'  '+path.relative(temporary,file));
  }
  await writeFile(path.join(output,'dist.sha256'),manifest.sort().join('\n')+'\n');
  server=await preview({root,build:{outDir:temporary},preview:{host:'127.0.0.1',port:0,open:false},logLevel:'warn'});
  url='http://127.0.0.1:'+server.httpServer.address().port;
  browserServer=await chromium.launchServer({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const chrome=browserServer.process();
  // The macOS updater can retain a departed Chrome's log pipes. The CDP
  // transport is separate, so close these two readers once Chrome itself exits.
  if (process.platform === 'darwin') chrome.once('exit', () => {
    chrome.stdout?.destroy();
    chrome.stderr?.destroy();
  });
  browser=await chromium.connect(browserServer.wsEndpoint());
  for(const phase of ['question','ready','effect']) {
    await record('interrupt-'+phase,()=>session({},async p=>{
      if(phase==='question') await p.setViewportSize(portrait);
      await abortAt(p,phase);
    }));
  }
  await record('readonly',()=>session({deny:true},async p=>{
    await tap(p,'start');
    for(const answer of expectedRoutes[0].map(id=>answers[id-1])) {await arrive(p); await choice(p,answer); await tap(p,'fire');}
    await visible(p,'finish'); await visible(p,'storage-notice');
    assert.equal(await saved(p),null);
    await tap(p,'finish-home'); assert.match(await p.locator('#resume').innerText(),/2/);
  }));
  for(const [seed,answer] of [['{"trip":0,"step":1}','红伞'],['{"trip":3,"step":2}','杯子'],['{"trip":4,"step":0}','三朵'],['{"trip":0.5,"step":1}','三朵'],['broken','三朵']]) {
    await record('legacy-'+seed,()=>session({seed},async p=>{
      await tap(p,'start'); await arrive(p); await choice(p,answer); await visible(p,'fire');
    }));
  }
  for(const options of [{gl:true},{asset:'**/*.glb'}]) {
    await record('boot-'+JSON.stringify(options),()=>session(options,async p=>{
      await visible(p,'retry');
      assert.ok((await p.locator('#loading').innerText()).trim());
      if(options.gl) await p.evaluate(()=>sessionStorage.setItem('retried','yes'));
      else await p.unroute(options.asset);
      await tap(p,'retry'); await visible(p,'start');
    }));
  }
  await record('audio-retry',()=>session({asset:'**/*.mp3'},async p=>{
    await tap(p,'start'); await arrive(p); await tap(p,'replay'); await visible(p,'audio-notice');
    await p.unroute('**/*.mp3');
    const sound=p.waitForResponse(r=>r.ok() && r.url().includes('/01.mp3'));
    await tap(p,'replay'); await sound; await p.locator('#audio-notice').waitFor({state:'hidden'});
  }));
  await record('two-tabs-stale-progress',()=>session({},async first=>{
    const second=await first.context().newPage();
    const errors=[];
    second.on('pageerror',error=>errors.push(String(error)));
    await second.goto(url);
    await Promise.all([first,second].map(async p=>{await tap(p,'start');await arrive(p);await choice(p,'三朵');}));
    await tap(first,'fire'); await waitForSave(first,1);
    await arrive(first); await choice(first,'红伞'); await tap(first,'fire');
    const previous=await waitForSave(first,2);
    await tap(second,'fire');
    await second.waitForFunction(()=>document.querySelector('#progress').textContent.includes('2 / 5'));
    assert.deepEqual(await saved(second),previous);
    await arrive(second); await choice(second,'蓝彩带'); await visible(second,'fire');
    assert.deepEqual(errors,[]);
    return {preservedStep:previous.step,preservedRevision:previous.revision};
  }));
  await record('guide-audio',()=>session({},playGuideAudio));
  for(const trip of [1,2,3]){
    await record('friend-'+friends[trip],()=>session({seed:JSON.stringify({trip,step:4})},p=>restoreFriend(p,trip)));
  }
  await record('closing-audio',()=>session({seed:'{"trip":0,"step":4}'},async p=>{
    await p.emulateMedia({reducedMotion:'reduce'});
    await tap(p,'start');
    await arrive(p);
    await p.evaluate(()=>{
      window.heardLastAnswer = false;
      window.testAudio[0].addEventListener('ended', e=>{
        if (e.target.currentSrc.endsWith('/ok03.mp3')) window.heardLastAnswer = true;
      });
    });
    await choice(p,'三盏');
    await hear(p,'ok03');
    await tap(p,'fire');
    await visible(p,'finish');
    assert.equal(await p.evaluate(()=>window.heardLastAnswer),true);
    await hear(p,'festival-bye');
    for (const [width,height] of [[1024,768],[768,1024],[390,844],[320,568],[568,320],[844,390]]) {
      await p.setViewportSize({width,height});
      await p.waitForFunction(()=>document.querySelector('#world canvas').clientWidth === innerWidth);
      // Let Chrome composite the resized WebGL scene before capturing it.
      await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      const fits=await p.locator('#finish').evaluate(panel=>{
        const buttons=[...panel.querySelectorAll('button')];
        return buttons.length===6 && buttons.every(button=>{
          const r=button.getBoundingClientRect();
          return r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth &&
            r.top>=0 && r.bottom<=innerHeight && button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        });
      });
      assert.ok(fits, '纪念画与回家按钮需要同屏可点 '+width+'x'+height);
      await shot(p,'album-'+width);
    }
    return {clips:await p.evaluate(()=>window.playedClips)};
  }));
  await record('learning-picnic',()=>session({seed:'{"trip":1,"step":1}'},playPicnic));
  await record('learning-fruit',()=>session({seed:'{"trip":3,"step":0}'},playFruitStalls));
  await record('learning-shape-wheel',()=>session({seed:'{"trip":2,"step":0}'},playWheelHint));
  await record('learning-shape-flags',()=>session({seed:'{"trip":0,"step":3}'},playFlagHint));
  await record('cup-two-waves',async ()=>{
    const waves=[];
    for(const index of [2,7]) {
      await session({seed:JSON.stringify({trip:1,step:0,last:1,waves:[index]})},async p=>{
        await tap(p,'start'); await arrive(p); await choice(p,'杯子');
        await p.waitForTimeout(750); await shot(p,'cup-'+index+'-before');
        await tap(p,'fire'); const save=await waitForSave(p,6);
        assert.equal(save.last,index);
        await p.waitForTimeout(1200); await shot(p,'cup-'+index+'-after');
        assert.equal(await p.locator('#walk-label').innerText(),'去找野餐伙伴');
        waves.push(index);
      });
    }
    return {waves};
  });
  await record('full-game',()=>session({},fullGame));
} finally {
  await browser?.close(); await browserServer?.close(); await server?.close(); await rm(temporary,{recursive:true,force:true});
  console.log('Evidence',output);
}
