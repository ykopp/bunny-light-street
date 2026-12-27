// Fast, isolated layout and interaction sweep. The integrated game and media
// pipeline are exercised separately in journey-browser.mjs.
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {openChrome} from './chrome.mjs';
import {createServer} from 'vite';

const output=process.env.ARTIFACT_DIR || await mkdtemp(path.join(tmpdir(),'lightstreet-cards-'));
const temp=await mkdtemp(path.join(tmpdir(),'cards-cache-'));
await mkdir(output,{recursive:true});
const viewportSizes=[[320,568],[360,640],[390,844],[428,926],[568,320],[640,360],[667,375],[844,390],[812,507],[768,1024],[1024,768],[1366,768]];
const cases=[[320,'hands-14'],[568,'hands-30'],[390,'world-32'],[390,'world-33'],[390,'hands-27'],[768,'hands-03'],[1024,'hands-12'],[1024,'world-22'],[1024,'en-35']];
const server=await createServer({cacheDir:temp,server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'warn'});
let browserServer,browser;
const errors=[],runs=[];
try{
  await server.listen();
  ({browser,browserServer}=await openChrome({webgl:false}));
  const page=await browser.newPage({hasTouch:true});
  page.on('pageerror',error=>errors.push(String(error)));
  await page.route('**/src/main.js*',route=>route.fulfill({contentType:'application/javascript',body:`
    import {journey} from '/src/journey.js';
    import {renderBank} from '/src/bank-view.js';
    import '/src/route-sign.css?import';
    import '/src/puzzles.css?import';
    import '/src/challenge.css?import';
    import '/src/style.css?import';
    import '/src/journey.css?import';
    const $=id=>document.getElementById(id);
    $('startup-help').remove();
    $('app').hidden=false;
    const bank=journey.flatMap(outing=>outing.steps).filter(q=>q.mode==='bank');
    const clips=[];
    let solved,view;
    const voice={speak:id=>clips.push(id),cancelGuide(){},guide(){},stop(){}};
    $('screen').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('walkbar').classList.add('hidden');
    $('question').className='question bank';
    function load(q) {
      view?.stop();
      solved=0;
      clips.length=0;
      $('prompt').textContent=q.text;
      $('who').textContent='第 21 趟 · '+q.skill;
      $('feedback').textContent='';
      $('scene-cue').classList.add('hidden');
      $('scene-cue').replaceChildren();
      view=renderBank(q,voice,()=>true,()=>solved++);
    }
    window.mount=id=>load(bank.find(q=>q.audio===id));
    window.exercise=()=>{
      const problems=[];
      for(const q of bank) {
        load(q);
        const check=(ok,what)=>{if(!ok) problems.push(q.audio+' '+what);};
        const tiles=[...document.querySelectorAll('.bank-tile')];
        const pick=i=>tiles.find(b=>Number(b.dataset.index)===i).click();
        const send=()=>document.querySelector('.bank-check').click();
        if(q.rule?.startsWith('fixed')) check(tiles.every((b,i)=>Number(b.dataset.index)===i),'fixed order');
        $('hint').click();
        $('replay').click();
        check(clips.join(',')===[q.audio,'h'+q.audio,q.audio].join(','),'replay');
        const card=document.querySelector('.question-card');
        const layout=()=>{
          const dx=card.scrollWidth-card.clientWidth, dy=card.scrollHeight-card.clientHeight;
          check(dx<=1 && dy<=1,'overflow '+dx+'/'+dy);
          for(const b of card.querySelectorAll('button')){
            const r=b.getBoundingClientRect();
            check(r.width>=44 && r.height>=44 && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)), 'target '+(b.id||b.className));
          }
          for(const pic of card.querySelectorAll('.bank-art')){
            const s=pic.getBoundingClientRect(), p=pic.parentNode.getBoundingClientRect();
            check(s.left>=p.left-2 && s.right<=p.right+2 && s.bottom<=p.bottom+2,'cropped art '+pic.innerText);
            check(parseFloat(getComputedStyle(pic).fontSize)>=16,'tiny art '+pic.innerText);
          }
        };
        layout();
        if(q.rule==='collect'){
          for(let i=0;i<3;i++)send();
          check(!solved && document.querySelector('.bank-tile.coach'),'coach: add');
          tiles.forEach((_,i)=>pick(i));
          send();
          check(!solved && clips.at(-1)==='basket-less','coach: remove');
          layout();
          for(let i=tiles.length-1;i>=q.answer;i--)pick(i);
          check(document.querySelector('.bank-check.coach'),'coach: check');
          send();
          send();
        } else {
          const incorrect=q.options.findIndex((_,i)=>!q.answer.includes(i));
          if(incorrect>=0) {
            for(let i=0;i<3;i++)pick(incorrect);
            check(!solved && document.querySelector('.bank-tile.coach'),'coach');
          }
          for (const i of q.answer) pick(i);
          pick(q.answer[0]);
        }
        check(solved===1 && view.snapshot().solved,'solve once');
      }
      return {count:bank.length,problems:[...new Set(problems)]};
    };
  `}));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/');
  await page.waitForFunction(()=>Boolean(window.exercise));
  for(const [width,height] of viewportSizes) {
    await page.setViewportSize({width,height});
    const {count,problems}=await page.evaluate(()=>window.exercise());
    console.log(width,height,count,problems.length,problems.slice(0,6));
    runs.push({width,height,count,problems});
    for(const [w,id] of cases) if(width===w){
      await page.evaluate(id=>window.mount(id),id);
      await page.locator('#hint').tap();
      await page.locator('.question-card').screenshot({path:path.join(output,id+'.png')});
    }
  }
  assert.deepEqual(errors,[]);
  assert.ok(runs.every(r=>r.count===108 && !r.problems.length),'See '+output+'/cards.json');
} finally {
  await writeFile(path.join(output,'cards.json'),JSON.stringify({runs,errors},null,2));
  await browser?.close();
  await browserServer?.close();
  await server.close();
  await rm(temp,{recursive:true,force:true});
}
