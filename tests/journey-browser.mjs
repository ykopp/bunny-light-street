// The bank tests check answers independently. Here we follow the real itinerary,
// including the walk, spoken questions, wave, save, and five replay buttons.
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openChrome} from './chrome.mjs';
import {build, preview, createServer} from 'vite';
import {journey} from '../src/journey.js';

const root=fileURLToPath(new URL('../',import.meta.url));
// Only the dev build permits manual time steps. The default smoke test still
// runs a production build with real-time walking, waves and narration.
const fast=process.env.JOURNEY_FAST==='1';
const seek=ms=>page.evaluate(t=>window.advanceTime(t),ms);
const output=process.env.ARTIFACT_DIR || await mkdtemp(path.join(tmpdir(),'lightstreet-journey-'));
const temp=await mkdtemp(path.join(tmpdir(),'lightstreet-journey-build-'));
const key='bunny-light-street-journey-v1';
const classicKey='bunny-light-street-v1';
const levelKey='bunny-light-street-level';
const classic=JSON.stringify({trip:1,step:2,revision:7,last:5,waves:[8,0,3],puzzles:[0],challenges:[1]});
const screens=[{width:1024,height:768},{width:768,height:1024},{width:390,height:844}];
const errors=[],log=[];
let server,browserServer,browser,page;
const shot=name=>page.screenshot({path:path.join(output,name+'.png')});
const tap=id=>page.locator('#'+id).tap();
const visible=id=>page.locator('#'+id).waitFor({state:'visible'});
const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const heard=()=>page.evaluate(()=>window.clips.length);
const hear=(id,from)=>page.waitForFunction(({id,from})=>window.clips.slice(from).includes(id),{id,from});
const pick=name=>page.locator('#choices').getByRole('button',{name,exact:true}).tap();

async function checkClassic() {
  const values=await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[classicKey,levelKey]);
  assert.deepEqual(values,[classic,'easy'],'Journey play must preserve the classic save and level');
}

async function checkPanel() {
  const issues=await page.locator('.question-card').evaluate(card=>{
    const issues=[];
    if(card.scrollHeight>card.clientHeight+1 || card.scrollWidth>card.clientWidth+1) issues.push('scroll');
    for(const b of [...card.querySelectorAll('button'),document.getElementById('home')]){
      const r=b.getBoundingClientRect();
      if(!r.width || b.disabled) continue;
      if(r.width<44 || r.height<44 || !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        issues.push(b.id || b.getAttribute('aria-label') || b.className);
    }
    return issues;
  });
  assert.deepEqual(issues,[]);
}

async function solvePlay(q) {
  // Read the random board actually on screen, not a regenerated puzzle.
  const board=(await state()).puzzle;
  const sample=board.sample?.split('，');
  const buttons=page.locator('#choices button');
  switch(board.kind){
    case 'flowers': {
      const labels=await buttons.evaluateAll(nodes=>nodes.map(b=>b.getAttribute('aria-label')));
      for(const name of labels.filter(name=>name.endsWith(sample[1]))) await pick(name);
      break;
    }
    case 'flags': {
      const start=sample.indexOf('空位')-sample.length/3;
      await pick(sample[start]);
      await pick(sample[start+1]);
      break;
    }
    case 'lanterns':
    case 'dance':
      for(const name of sample) await pick(name);
      break;
    case 'wheel': await pick(sample[1]); break;
    case 'dots': await pick((await page.locator('.apple-dot').count())+'个苹果'); break;
    case 'share':
      for(const [i,n] of board.portions.entries()){
        for(let k=n;k<(q.station===7?2:3);k++) await buttons.nth(i).tap();
      }
      break;
    case 'balance': {
      const [a,b]=board.portions;
      for(let i=0;i<Math.abs(a-b)/2;i++) await buttons.nth(a>b?0:1).tap();
      break;
    }
    default: assert.fail('Unknown board '+q.audio);
  }
}

async function solve(q) {
  if(q.mode==='bank'){
    const indices=q.rule==='collect' ? Array.from({length:q.answer},(_,i)=>i) : q.answer;
    for(const i of indices) await page.locator('#question.bank [data-index="'+i+'"]').tap();
    if(q.rule==='collect') await page.locator('#question .bank-check').tap();
  } else if(q.kind) {
    await solvePlay(q);
  } else {
    for(const i of [q.answer].flat()) await pick(q.options[i].label);
  }
}

async function arrive(q) {
  const start=await heard();
  await tap('go');
  if(fast) await seek(6200);
  await visible('question');
  await hear(q.audio,start);
  const game=await state();
  assert.equal(game.level,'journey');
  assert.equal(game.questionId,q.audio);
  assert.equal((await page.locator('#prompt').textContent()).trim(),q.text);
  assert.equal(await page.locator('#fire').isVisible(),false);
  await checkPanel();
}

async function homeAndResume(q,before) {
  await tap('home');
  await visible('journey');
  assert.deepEqual(await save(),before);
  await checkClassic();
  await page.reload();
  await visible('journey');
  assert.match(await page.locator('#journey-note').innerText(),/1\s*\/\s*150/);
  await shot('resume');
  await tap('journey');
  await arrive(q);
  assert.deepEqual(await save(),before);
}

async function complete(round,step) {
  const n=round*5+step+1;
  const q=journey[round].steps[step];
  const before=await save();
  await arrive(q);
  assert.equal((await state()).round,round);
  assert.equal(await page.locator('#route-stops [data-state=done]').count(),step);
  if(!fast || n%10===1 || q.rule==='collect' || q.rule?.startsWith('remember')) await shot('question-'+n);
  const again=await heard();
  await tap('replay');
  await hear(q.audio,again);
  if(n===2) {
    const wrong=q.options.findIndex((_,index)=>!q.answer.includes(index));
    await page.locator('#question.bank [data-index="'+wrong+'"]').tap();
    assert.equal(await page.locator('#fire').isVisible(),false);
    assert.deepEqual(await save(),before);
  }
  const hint=await heard();
  await tap('hint');
  await hear('h'+q.audio,hint);
  await checkPanel();
  assert.deepEqual(await save(),before);
  const confirm=await heard();
  await solve(q);
  await visible('fire');
  await hear('ok'+q.audio,confirm);
  assert.equal(await page.locator('#cast-label strong').textContent(),q.confirmation);
  assert.deepEqual(await save(),before,'The wave has not been fired yet');
  if(n===2) {
    // Even a correct answer must not count if the child goes home before firing.
    await homeAndResume(q,before);
    await tap('hint');
    await solve(q);
    await visible('fire');
    assert.deepEqual(await save(),before);
  }
  await tap('fire');
  if(fast) await seek(2700);
  await page.waitForFunction(({key,n})=>{
    const p=JSON.parse(localStorage.getItem(key));
    return p?.round===Math.floor(n/5) && p.step===n%5;
  },{key,n});
  const after=await save();
  assert.equal(after.revision,(before?.revision ?? 0)+1);
  assert.ok(Number.isInteger(after.last));
  if(after.round<journey.length) assert.equal(after.trip,journey[after.round].trip);
  await checkClassic();
  assert.deepEqual(errors,[]);
  log.push({n,mode:q.mode,audio:q.audio,round:after.round,step:after.step,viewport:page.viewportSize()});
  console.log('Passed',n,q.mode,q.audio);
}

async function replay(round) {
  if(fast) await seek(6000);
  await visible('finish');
  const before=await save();
  const cards=page.locator('#trip-story button');
  assert.equal(await cards.count(),5);
  assert.equal(await page.locator('#album span').count(),10);
  assert.equal(await page.locator('#album span:not(:empty)').count(),round%10+1);
  assert.equal(await page.locator('#album .new-stamp').count(),1);
  if(round===29) assert.equal(await page.locator('#album .new-stamp').textContent(),'🏆');
  assert.equal(await page.locator('#end-title').textContent(),journey[round].title);
  assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(b=>b.dataset.question)),journey[round].steps.map(q=>q.audio));
  assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(b=>b.dataset.level)),journey[round].steps.map(q=>q.mode));
  await page.waitForFunction(()=>getComputedStyle(document.getElementById('home-transition')).opacity==='0');
  await page.locator('#album .new-stamp').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
  await shot('story-'+(round+1));
  for(const [i,q] of journey[round].steps.entries()) {
    const start=await heard();
    await cards.nth(i).tap();
    await hear('ok'+q.audio,start);
  }
  assert.deepEqual(await save(),before);
  await tap('finish-home');
  await visible('journey');
  const note=(await page.locator('#journey-note').innerText()).replaceAll(/\s/g,'');
  if(round<29) assert.ok(note.includes((round+1)*5+'/150'),note);
  else assert.match(note,/150题都完成/);
  await checkClassic();
  assert.deepEqual(errors,[]);
}

async function seed(round,step) {
  // Skip to representative later chapters in this disposable browser only.
  await page.evaluate(({key,seed})=>localStorage.setItem(key,JSON.stringify(seed)),
    {key,seed:{round,step,trip:journey[round].trip}});
  await page.reload();
  await visible('journey');
}

try {
  assert.equal(journey.length,30);
  assert.equal(new Set(journey.flatMap(r=>r.steps.map(q=>q.audio))).size,150);
  await mkdir(output,{recursive:true});
  const config={root,cacheDir:path.join(temp,'cache'),build:{outDir:path.join(temp,'dist'),emptyOutDir:true},logLevel:'warn'};
  if(fast){
    server=await createServer({...config,server:{host:'127.0.0.1',port:0,open:false,hmr:false}});
    await server.listen();
  } else {
    await build(config);
    server=await preview({...config,preview:{host:'127.0.0.1',port:0,open:false}});
  }
  const url='http://127.0.0.1:'+server.httpServer.address().port+'/'+(fast?'?stepFrames':'');
  ({browser,browserServer}=await openChrome());
  page=await browser.newPage({viewport:screens[0],hasTouch:true});
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  await page.addInitScript(({classicKey,classic,levelKey})=>{
    if(!sessionStorage.getItem('seeded')){
      localStorage.setItem(classicKey,classic);
      localStorage.setItem(levelKey,'easy');
      sessionStorage.setItem('seeded','yes');
    }
    window.clips=[];
    window.Audio=new Proxy(window.Audio,{construct(target,args){
      const el=Reflect.construct(target,args);
      el.addEventListener('playing',()=>window.clips.push(el.currentSrc.split('/').pop().replace(/\.mp3$/,'')));
      return el;
    }});
  },{classicKey,classic,levelKey});
  await page.goto(url);
  await visible('journey');
  assert.equal(page.url(),url);
  assert.equal(await page.title(),'小兔的光波大街');
  assert.equal(await page.locator('vite-error-overlay').count(),0);
  await shot('welcome');
  await checkClassic();

  // JOURNEY_ALL=1 walks all 150 stops consecutively. The smoke test uses
  // two full outings and the last stop of the last outing.
  const full=fast || process.env.JOURNEY_ALL==='1';
  const segments=full ? journey.map((_,index)=>[index,0]) : [[0,0],[14,0],[29,4]];
  for(const [round,start] of segments) {
    await page.setViewportSize(screens[journey[round].tier-1]);
    if(!full && round) await seed(round,start);
    await tap('journey');
    for(let step=start;step<5;step++) await complete(round,step);
    await replay(round);
  }

  await page.reload();
  await visible('journey');
  const completed=await save();
  assert.equal(completed.round,30);
  assert.equal(completed.step,0);
  await shot('all-complete');
  // Returning to the old outing from the same title screen must still work.
  await tap('start'); await tap('go'); await visible('question');
  await hear('10',0);
  assert.deepEqual(await save(),completed);
  await tap('home'); await visible('journey');
  await checkClassic();
  await tap('journey');
  await arrive(journey[0].steps[0]);
  const restarted=await save();
  assert.equal(restarted.round,0);
  assert.equal(restarted.step,0);
  await checkClassic();
  assert.deepEqual(errors,[]);
  await shot('restart');
  console.log('Passed classic resume and journey restart');
} catch(error) {
  if(page) {
    await shot('failure').catch(()=>{});
    console.error(await state().catch(()=>{}),await save().catch(()=>{}));
  }
  errors.push(String(error.stack));
  throw error;
} finally {
  await writeFile(path.join(output,'journey.json'),JSON.stringify({log,errors},null,2));
  await page?.close();
  await browser?.close();
  await browserServer?.close();
  server?.httpServer.closeAllConnections();
  await server?.close();
  await rm(temp,{recursive:true,force:true});
  console.log('Evidence',output);
}
