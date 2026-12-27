import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {build, preview} from 'vite';

// Use independent answers and isolated saves, so a wrong solution in the game cannot pass by construction.
const solutions = [
  ['5朵花'], ['小红伞'], ['红彩带','蓝彩带'], ['圆形接三角形'], ['6颗星星'],
  ['大白杯'], ['5块饼干'], ['2个红苹果'], ['3个苹果'], ['2个苹果','1根香蕉'],
  ['5个孔的轮子'], ['长蓝彩带'], ['蓝彩带','红伞'], ['6片叶子'], ['三角形接圆形'],
  ['绿苹果','红苹果'], ['2个苹果'], ['小盘子','大杯子'], ['4块饼干'], ['大蓝杯','小红杯'],
];
// A repeated tap on the first flower replays its count. Station 9 counts
// paired and unpaired apples separately. Station 17 moves one apple back.
const counting = {
  1: [[0,0,1,2,3,4], [1,1,2,3,4,5]],
  5: [[0,1,2], [2,4,6]],
  7: [[0,2,1], [2,3,5]],
  9: [[0,0,0,0,0,0,0], [1,2,3,4,1,2,3]],
  11:[[0,0,0,0,0], [1,2,3,4,5]],
  14:[[0,1,2], [2,4,6]],
  17:[[0,0,1,0], [1,2,1,2]],
  19:[[0,1,0,1,0,1,0,1], [1,1,2,2,3,3,4,4]],
};
const stations = process.env.STATIONS ? process.env.STATIONS.split(',').map(Number) : solutions.map((_,i)=>i+1);
assert.ok(stations.every(n=>solutions[n-1]) && new Set(stations).size===stations.length);
const key = 'bunny-light-street-v1';
const screens = [{width:1024,height:768}, {width:768,height:1024}];
const root = fileURLToPath(new URL('../', import.meta.url));
const output = process.env.ARTIFACT_DIR || await mkdtemp(path.join(tmpdir(),'lightstreet-challenge-'));
await mkdir(output,{recursive:true});
const temp = await mkdtemp(path.join(tmpdir(),'lightstreet-build-'));
const config = {root, cacheDir:path.join(temp,'cache'), build:{outDir:path.join(temp,'dist'),emptyOutDir:true}, logLevel:'warn'};
const results = {};
let server, browserServer, browser, url;

async function checkPanel(p) {
  const issues = await p.locator('.question-card').evaluate(card=>{
    const issues = [];
    if (card.scrollHeight > card.clientHeight+1 || card.scrollWidth > card.clientWidth+1) issues.push('panel needs scrolling');
    for (const button of card.querySelectorAll('#hint, #replay, .choice, .math-tile, .undo-step')) {
      const r = button.getBoundingClientRect();
      if (r.width<44 || r.height<44 || r.x<0 || r.y<0 || r.right>innerWidth || r.bottom>innerHeight ||
          !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) {
        issues.push(button.id || button.getAttribute('aria-label'));
      }
    }
    return issues;
  });
  assert.deepEqual(issues, [], 'Inaccessible controls in '+p.viewportSize().width+'px layout: '+issues.join(', '));
}

async function run(n) {
  const ctx = await browser.newContext({viewport:screens[n%2],hasTouch:true});
  const p = await ctx.newPage();
  p.setDefaultTimeout(13000);
  const errors = [];
  p.on('pageerror',err=>errors.push(String(err)));
  p.on('console',msg=>{if (msg.type()==='error') errors.push(msg.text());});
  const shot = suffix=>p.screenshot({path:path.join(output,String(n).padStart(2,'0')+'-'+suffix+'.png')});
  const tap = id=>p.locator('#'+id).tap();
  const saved = ()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const clips = ()=>p.evaluate(()=>window.played);
  const hear = (clip,total=1)=>p.waitForFunction(({clip,total})=>
    window.played.filter(name=>name===clip).length>=total,{clip,total},{timeout:5000});
  const isHinted = async ()=>(await p.locator('#question').getAttribute('data-hinted'))==='true';
  const buttons = p.locator('#choices .choice');
  const fire = p.locator('#fire');
  const choices = ()=>buttons.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label')));
  const pressed = p.locator('#choices [aria-pressed=true]');
  const answer = solutions[n-1];
  const question = 'quest-'+n;
  const trip = Math.floor((n-1)/5), step = (n-1)%5;
  const seed = {trip,step,challenges:Array.from({length:step},(_,i)=>i)};
  async function select(labels, capture=false) {
    for (const [i,label] of labels.entries()) {
      await p.locator('#choices').getByRole('button',{name:label,exact:true}).tap();
      if (i+1<labels.length) {
        assert.ok(await p.locator('#question').isVisible() && await fire.isHidden());
        assert.deepEqual(await saved(),seed);
        assert.equal(await pressed.getAttribute('aria-label'),label);
        if (capture) await shot('first-tap');
      }
    }
  }
  try {
    await p.addInitScript(({key,seed})=>{
      localStorage.setItem(key,JSON.stringify(seed));
      window.played=[];
      window.Audio=new Proxy(window.Audio,{
        construct(target,args) {
          const audio=Reflect.construct(target,args);
          audio.addEventListener('playing',()=>window.played.push(new URL(audio.currentSrc).pathname.split('/').pop().replace(/\.mp3$/,'')));
          return audio;
        },
      });
    },{key,seed});
    await p.goto(url);
    await p.locator('#start').waitFor({state:'visible'});
    assert.equal(await p.locator('#challenge').getAttribute('aria-pressed'),'true');
    if (n===12) {
      await tap('easy');
      assert.equal(await p.locator('#easy').getAttribute('aria-pressed'),'true');
      await tap('challenge');
      assert.deepEqual(await saved(),seed);
    }
    await tap('start'); await tap('go');
    await p.locator('#question').waitFor({state:'visible'});
    await hear(question);
    const prompt = await p.locator('#prompt').innerText();
    const labels = await choices();
    assert.ok(prompt.trim());
    assert.equal(labels.length,4);
    assert.equal(new Set(labels).size,4);
    assert.ok(labels.every(Boolean) && answer.every(label=>labels.includes(label)),JSON.stringify({labels,answer}));
    assert.equal(await isHinted(),false);
    if(counting[n]) assert.ok(await p.locator('#scene-cue .math-guide').isVisible());
    if(n===11) assert.ok(await p.getByRole('img',{name:'3个孔的轮子样品'}).isVisible());
    await checkPanel(p);
    await shot('question');
    await tap('replay'); await hear(question,2);
    if(n===3) {
      await select([answer[0]]);
      await p.getByRole('button',{name:'撤回上一步'}).tap();
      assert.equal(await pressed.count(),0);
      await select([answer[1],answer[1]]);
      assert.equal(await pressed.count(),0);
      assert.equal(await isHinted(),false);
    }
    if (n===1 || n===20) {
      const others = labels.filter(label=>!answer.includes(label));
      if(n===1) {
        await p.locator('.math-tile').first().tap();
        await hear('count-1');
        assert.equal(await isHinted(),false);
      }
      // Reverse a two-step instruction: both objects are right but the order is wrong.
      await select(n===20 ? answer.toReversed() : [others[0]]);
      await hear(question,3);
      assert.equal(await isHinted(),false);
      assert.ok(await fire.isHidden());
      assert.deepEqual(await choices(),labels);
      assert.ok(!(await clips()).includes('h'+question));
      await shot('retry');
      await select(n===20 ? [answer[0],others[0]] : [others[1]]);
    } else await tap('hint');
    await hear('h'+question);
    assert.equal(await isHinted(),true);
    assert.equal(await p.locator('#choices .coach').count(),0);
    assert.ok((await p.locator('#feedback').innerText()).trim());
    assert.deepEqual(await saved(),seed);
    await checkPanel(p);
    await shot('hint');
    await p.setViewportSize(screens[1-n%2]);
    await p.waitForFunction(()=>document.querySelector('#world canvas').clientWidth===innerWidth);
    await checkPanel(p);
    if(n===20) {
      await select(answer.toReversed());
      await hear('h'+question,2);
      assert.equal(await p.locator('#choices .coach').getAttribute('aria-label'),answer[0]);
      // A stray tap cannot move the gold outline onto the undo target.
      await select([answer[1]]);
      assert.equal(await pressed.count(),0);
      assert.equal(await p.locator('#choices .coach').getAttribute('aria-label'),answer[0]);
      await select([answer[0],labels.find(label=>!answer.includes(label))]);
      assert.equal(await pressed.getAttribute('aria-label'),answer[0]);
      assert.equal(await p.locator('#choices .coach').getAttribute('aria-label'),answer[1]);
      await p.getByRole('button',{name:'撤回上一步'}).tap();
      assert.equal(await pressed.count(),0);
      assert.ok(await fire.isHidden());
    }
    if (counting[n]) {
      const controls = p.locator('#scene-cue .math-tile');
      const [taps,spoken] = counting[n];
      if(n===1) assert.equal(await controls.first().getAttribute('aria-pressed'),'true');
      for(const [i,index] of taps.entries()) {
        await controls.nth(index).tap();
        const previous=n===1 && spoken[i]===1 ? 1 : 0;
        await hear('count-'+spoken[i],previous+spoken.slice(0,i+1).filter(v=>v===spoken[i]).length);
      }
      if (n===17) assert.equal(await p.locator('.math-equal .math-moved').count(),2);
      if (n===19) {
        assert.equal(await p.locator('.math-basket').textContent(),'');
        assert.deepEqual(await controls.evaluateAll(nodes=>nodes.map(node=>node.querySelectorAll('.math-dot').length)),[4,4]);
      }
      assert.ok(await fire.isHidden());
      await checkPanel(p);
      await shot('count');
    }
    await select(answer,true);
    await fire.waitFor({state:'visible'});
    await hear('ok'+question);
    assert.deepEqual(await saved(),seed,'No progress should be saved until the child fires the wave');
    await tap('fire');
    await p.waitForFunction(({key,n})=>{
      const s=JSON.parse(localStorage.getItem(key));
      return s.trip*5+s.step===n && Number.isInteger(s.last);
    },{key,n});
    const after=await saved();
    assert.equal(after.revision,1);
    assert.deepEqual(after.challenges,step===4?[]:[...seed.challenges,step]);
    if (step===4) {
      await p.locator('#finish').waitFor({state:'visible'});
      const cards=p.locator('#trip-story .story-picture');
      assert.equal(await cards.count(),5);
      await cards.first().tap();
      await hear('okquest-'+(n-4));
      assert.deepEqual(await saved(),after);
    }
    assert.deepEqual(errors,[]);
    results[n]={passed:true,prompt,labels,answer,clips:await clips(),wave:after.last};
    console.log('Passed',n,prompt);
  } catch(error) {
    await shot('failed').catch(()=>{});
    results[n]={passed:false,error:String(error.stack),errors,clips:await clips().catch(()=>[])};
    console.error('Failed',n,results[n]);
    process.exitCode=1;
  } finally { await ctx.close(); }
}

try {
  await build(config);
  server=await preview({...config,preview:{host:'127.0.0.1',port:5246,strictPort:true,open:false}});
  url='http://127.0.0.1:'+server.httpServer.address().port;
  browserServer=await chromium.launchServer({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const chrome=browserServer.process();
  if (process.platform==='darwin') chrome.once('exit',()=>{chrome.stdout?.destroy();chrome.stderr?.destroy();});
  browser=await chromium.connect(browserServer.wsEndpoint());
  const files = await readdir(config.build.outDir,{recursive:true,withFileTypes:true});
  const hashes=[];
  for (const entry of files.filter(f=>f.isFile())) {
    const file=path.join(entry.parentPath,entry.name);
    hashes.push(createHash('sha256').update(await readFile(file)).digest('hex')+'  '+path.relative(config.build.outDir,file));
  }
  await writeFile(path.join(output,'dist.sha256'),hashes.sort().join('\n')+'\n');
  for(let i=0;i<stations.length;i+=2) {
    await Promise.all(stations.slice(i,i+2).map(run));
    await writeFile(path.join(output,'browser.json'),JSON.stringify(results,null,2)+'\n');
  }
} finally {
  await browser?.close();
  await browserServer?.close();
  await server?.close();
  await rm(temp,{recursive:true,force:true});
  console.log('Evidence',output);
}
