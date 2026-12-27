// A complete outing with a clean browser. Derive moves from the visible puzzle,
// without importing the board generator or the game's solution functions.
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openChrome} from './chrome.mjs';
import {build, preview} from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = process.env.ARTIFACT_DIR || await mkdtemp(path.join(tmpdir(),'lightstreet-play-'));
const temp = await mkdtemp(path.join(tmpdir(),'lightstreet-play-dist-'));
const key = 'bunny-light-street-v1';
const english = {
  2:['02','红伞'], 3:['08','蓝彩带'], 6:['04','白杯'], 8:['10','红苹果'], 10:['06','香蕉'],
  12:['quest-12','长蓝彩带'], 13:['quest-13','蓝彩带','红伞'], 16:['quest-16','绿苹果','红苹果'],
  18:['quest-18','小盘子','大杯子'], 20:['quest-20','大蓝杯','小红杯'],
};
const voice = n=>english[n]?.[0] || 'play-'+n;
const screens = [{width:1024,height:768},{width:768,height:1024},{width:390,height:844},{width:568,height:320}];
let server, browserServer,browser, page;
const log=[], errors=[];
const tap=id=>page.locator('#'+id).tap();
const shot=name=>page.screenshot({path:path.join(output,name+'.png')});
const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const hear=(id,count=1)=>page.waitForFunction(({id,count})=>window.clips.filter(c=>c===id).length>=count,{id,count});
const visible=id=>page.locator('#'+id).waitFor({state:'visible'});
const pick=label=>page.locator('#choices').getByRole('button',{name:label,exact:true}).tap();

async function checkPanel() {
  const issues=await page.locator('.question-card').evaluate(card=>{
    const errors=[];
    if (card.scrollHeight>card.clientHeight+1 || card.scrollWidth>card.clientWidth+1) errors.push('overflow');
    for (const b of [...card.querySelectorAll('button'),document.querySelector('#home')]) {
      const r=b.getBoundingClientRect();
      if (!r.width) continue;
      if (r.height<44 || r.width<44 || !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        errors.push(b.id || b.getAttribute('aria-label'));
    }
    return errors;
  });
  assert.deepEqual(issues,[]);
}

async function solve(n) {
  const getBoard=async()=>(await state()).puzzle;
  const buttons=page.locator('#choices button');
  const labels=await buttons.evaluateAll(nodes=>nodes.map(el=>el.getAttribute('aria-label')));
  const board=await getBoard();
  if (english[n]) {
    assert.equal(labels.length,3);
    const [,first,second]=english[n];
    if (second) {
      await pick(first);
      assert.deepEqual((await state()).selected,[first]);
      await page.locator('.undo-step').tap();
      assert.deepEqual((await state()).selected,[]);
    }
    await pick(first);
    if (second) await pick(second);
    return;
  }
  const sample=board.sample?.split('，');
  switch (board.kind) {
    case 'flowers': {
      const flowers=labels.filter(label=>label.endsWith(sample[1]));
      assert.ok(flowers.length===2 || flowers.length===3);
      await pick(flowers[0]);
      await pick(flowers[0]);
      await pick(labels.find(label=>!flowers.includes(label)));
      assert.equal((await getBoard()).selected.length,1);
      await shot('flowers');
      for (const label of flowers.slice(1)) await pick(label);
      break;
    }
    case 'flags': {
      const length=sample.length/3;
      const start=sample.indexOf('空位');
      await pick(labels.find(label=>label!==sample[start-length]));
      await pick(sample[start-length]);
      assert.equal((await getBoard()).step,1);
      await pick(sample[start+1-length]);
      break;
    }
    case 'lanterns':
    case 'dance':
      assert.ok(sample.every(label=>labels.includes(label)));
      await pick(sample[0]);
      await pick(labels.find(label=>label!==sample[1]));
      assert.equal((await getBoard()).step,1);
      for(const label of sample.slice(1)) await pick(label);
      break;
    case 'share': {
      const target=n===7?2:3;
      for(let i=board.portions[0];i<target;i++) await buttons.first().tap();
      await buttons.first().tap();
      assert.equal((await getBoard()).portions[0],target);
      await shot('share-'+n);
      for(let i=board.portions[1];i<target;i++) await buttons.last().tap();
      break;
    }
    case 'balance':
      for(let i=0;i<3;i++) {
        const {portions:[a,b]}=await getBoard();
        if(a===b) break;
        await buttons.nth(a>b?0:1).tap();
      }
      break;
    case 'dots': {
      const amount=await page.locator('.apple-dot').count();
      for(let i=1;i<=amount;i++) {
        await page.locator('.play-sample').tap();
        await hear('count-'+i);
      }
      assert.equal(await page.locator('.apple-dot.marked').count(),amount);
      await pick(amount+'个苹果');
      break;
    }
    case 'wheel':
      for(let i=0;i<3;i++) await pick(labels.find(label=>label!==sample[1]));
      assert.equal(await page.locator('.play-tile.coach').getAttribute('aria-label'),sample[1]);
      await pick(sample[1]);
      break;
    default: assert.fail('unexpected station '+n);
  }
}

try {
  await mkdir(output,{recursive:true});
  const config={root,cacheDir:path.join(temp,'cache'),build:{outDir:path.join(temp,'dist'),emptyOutDir:true},logLevel:'warn'};
  await build(config);
  server=await preview({...config,preview:{host:'127.0.0.1',port:0,open:false}});
  const url='http://127.0.0.1:'+server.httpServer.address().port+'/';
  ({browser,browserServer}=await openChrome());
  page=await browser.newPage({viewport:screens[0],hasTouch:true});
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.addInitScript(()=>{
    window.clips=[];
    window.Audio=new Proxy(window.Audio,{construct(target,args) {
      const el=Reflect.construct(target,args);
      el.addEventListener('playing',()=>window.clips.push(el.currentSrc.split('/').pop().replace(/\.mp3$/,'')));
      return el;
    }});
  });
  await page.goto(url);
  await visible('start');
  assert.equal(page.url(),url);
  assert.equal(await page.title(),'小兔的光波大街');
  assert.equal(await page.locator('vite-error-overlay').count(),0);
  assert.equal((await state()).level,'play');
  await shot('start');
  for(let n=1;n<=20;n++) {
    const step=(n-1)%5;
    if (n===4 || n===5 || n===13) {
      await page.reload();
      await visible('start');
      assert.equal((await state()).level,'play');
    }
    if(n===14) await page.emulateMedia({reducedMotion:'reduce'});
    if(n===15) await page.emulateMedia({reducedMotion:'no-preference'});
    if(step===0 || n===4 || n===5 || n===13) await tap('start');
    const before=await save();
    await page.setViewportSize(screens[step===0?0:step===4?1:(n%4)]);
    await tap('go');
    await visible('question');
    const clip=voice(n);
    await hear(clip);
    await checkPanel();
    await shot('question-'+n);
    await tap('replay');
    await hear(clip,2);
    if(n===5) {
      await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).puzzle?.lit);
      await shot('lantern-beat');
    }
    await tap('hint');
    await hear('h'+clip);
    await checkPanel();
    await shot('hint-'+n);
    await solve(n);
    await visible('fire');
    await hear('ok'+clip);
    if(n===4 || n===15) await shot('completed-flags-'+n);
    assert.deepEqual(await save(),before);
    await tap('fire');
    await page.waitForFunction(({n,key})=>{
      const data=JSON.parse(localStorage.getItem(key));
      return data?.trip*5+data?.step===n;
    },{n,key});
    const after=await save();
    assert.equal(after.revision,n);
    if (n===4) assert.equal(new Set(after.flagPair).size,2);
    else assert.equal(after.flagPair,undefined);
    assert.deepEqual(after.puzzles,Array.from({length:n%5},(_,i)=>i));
    if(step===4) {
      await visible('finish');
      await shot('story-'+n);
      const cards=page.locator('.story-picture');
      assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(el=>el.dataset.level)),Array(5).fill('play'));
      for(let i=0;i<5;i++) {
        const id='ok'+voice(n-4+i);
        const count=await page.evaluate(id=>window.clips.filter(c=>c===id).length,id);
        await cards.nth(i).tap();
        await hear(id,count+1);
      }
      assert.deepEqual(await save(),after);
      await tap('finish-home');
    }
    assert.deepEqual(errors,[]);
    log.push({n,clip,revision:after.revision,viewport:page.viewportSize()});
    console.log('Passed',n,clip);
  }
  // Changing difficulty at home must not reinterpret the pictures or sound of earlier stops.
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({trip:0,step:4,puzzles:[0,3],challenges:[2]})),key);
  await page.reload();
  await tap('easy');
  await tap('start'); await tap('go'); await visible('question');
  await pick('三盏'); await tap('fire'); await visible('finish');
  const cards=page.locator('.story-picture');
  assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(el=>el.dataset.level)),['play','easy','challenge','play','easy']);
  for(const [i,id] of ['okplay-1','ok02','okquest-3','okplay-4','ok03'].entries()) {
    await cards.nth(i).tap();
    await hear(id,id==='ok03'?2:1);
  }
  await shot('mixed');
  assert.deepEqual(errors,[]);
  console.log('Passed mixed replay');
} catch(error) {
  await shot('failed').catch(()=>{});
  console.error(errors,await state().catch(()=>{}));
  throw error;
} finally {
  await writeFile(path.join(output,'play.json'),JSON.stringify({log,errors},null,2));
  await browser?.close();
  await browserServer?.close();
  await server?.close();
  await rm(temp,{recursive:true,force:true});
  console.log('Evidence',output);
}
