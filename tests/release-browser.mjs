// Check the two deliverables, including file://, a project path and the local launcher.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir,mkdtemp,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openChrome} from './chrome.mjs';
import {preview} from 'vite';

const root=resolve(process.env.PLAY_DIR || '.');
const dist=join(root,'dist');
const offline=join(root,process.env.PLAY_DIR?'':'offline','双击开始游戏.html');
const output=process.env.ARTIFACT_DIR || await mkdtemp(join(tmpdir(),'bunny-release-'));
await mkdir(output,{recursive:true});
const key='bunny-light-street-journey-v1';
let browserServer,browser,host,service;

async function checkFiles(base) {
  const html=await readFile(offline,'utf8');
  const media=new Map([...html.matchAll(/id="embedded-([^"]+)">data:[^;]+;base64,([^<]+)</g)]
    .map(([,name,bytes])=>[name,bytes]));
  const files=await readdir(dist,{recursive:true,withFileTypes:true});
  for (const entry of files.filter(f=>f.isFile())) {
    const file=join(entry.parentPath,entry.name);
    const name=file.slice(dist.length+1).replaceAll('\\','/');
    const response=await fetch(base+name);
    assert.equal(response.status,200,name);
    const bytes=await readFile(file);
    assert.ok(bytes.equals(Buffer.from(await response.arrayBuffer())),name);
    if (/\.(mp3|glb)$/.test(name)) {
      assert.ok(media.has(name) && bytes.equals(Buffer.from(media.get(name),'base64')),name);
      media.delete(name);
    }
    if (name.startsWith('licenses/')) assert.ok(html.includes(bytes.toString()),name);
  }
  assert.equal(media.size,0);
  const home=await fetch(base,{method:'HEAD'});
  assert.match(home.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.match(home.headers.get('permissions-policy'),/microphone=\(\)/);
  for (const name of ['package.json','src/main.js','scripts/serve.mjs','audio/']) {
    assert.equal((await fetch(base+name)).status,404,name);
  }
  const part=await fetch(base+'audio/quest-7.mp3',{headers:{Range:'bytes=0-99'}});
  assert.equal(part.status,206);
  assert.equal((await part.arrayBuffer()).byteLength,100);
  console.log('Verified web files, offline media, notices, headers and ranges');
}

async function play(name,url,width,height,deny=false) {
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
  const errors=[];
  const file=url.startsWith('file:');
  const tap=id=>page.locator('#'+id).tap();
  const ready=id=>page.locator('#'+id).waitFor({state:'visible'});
  const shot=label=>page.screenshot({path:join(output,name+'-'+label+'.png')});
  const hear=id=>page.waitForFunction(clip=>window.clips.includes(clip),id);
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,180));});
  page.on('request',req=>{
    const u=req.url();
    if(!/^(data|blob):/.test(u) && !(file ? u===url : u.startsWith(url))) errors.push(u.slice(0,140));
  });
  page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url().slice(0,100));});
  if (file) await page.context().setOffline(true);
  await page.addInitScript(blocked=>{
    if (blocked) Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError');}});
    window.clips=[];
    window.Audio=new Proxy(window.Audio,{construct(target,args){
      const el=Reflect.construct(target,args);
      el.addEventListener('playing',()=>{
        const src=el.currentSrc;
        if (src.startsWith('data:')) {
          const tag=[...document.querySelectorAll('[id^="embedded-audio/"]')].find(t=>t.textContent===src);
          window.clips.push(tag?.id.split('/').pop());
        } else window.clips.push(src.split('/').pop());
      });
      return el;
    }});
  },deny);
  try {
    await page.goto(url);
    await ready('journey');
    assert.equal(page.url(),url);
    assert.equal(await page.title(),'小兔的光波大街');
    assert.equal(await page.locator('vite-error-overlay,#startup-help').count(),0);
    assert.match(await page.locator('#journey-title').innerText(),/开始探险/);
    assert.equal(await page.locator('#storage-notice').isVisible(),deny);
    await shot('home');
    if (!deny) await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({round:21,step:1})),key);
    await tap('journey');
    await tap('go');
    await ready('question');
    assert.equal(await page.locator('#storage-notice').isVisible(),false);
    if (deny) {
      assert.match(await page.locator('#prompt').innerText(),/哪些花/);
      await tap('replay');
      await shot('card');
      await tap('home');
      await ready('storage-notice');
    } else {
      await hear('quest-7.mp3');
      assert.match(await page.locator('#prompt').innerText(),/小兔/);
      await tap('hint');
      await hear('hquest-7.mp3');
      await shot('card');
      await page.locator('#choices').getByRole('button',{name:/5/}).tap();
      await tap('fire');
      await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).step===2,key);
      await page.reload();
      await ready('journey');
      assert.match(await page.locator('#journey-note').innerText(),/107\s*\/\s*150/);
      await shot('resume');
    }
    assert.deepEqual(errors,[]);
    console.log('Passed',name,width,height);
  } catch(error) {
    await shot('failure').catch(()=>{});
    console.error(errors.slice(0,5));
    throw error;
  } finally { await page.close(); }
}

try {
  service=spawn(process.execPath,['scripts/serve.mjs'],{cwd:root,env:{...process.env,PORT:'0'}});
  const first=await Promise.race([once(service.stdout,'data'),once(service,'exit')]);
  const local=String(first[0]).match(/http:\/\/localhost:\d+\//)?.[0];
  assert.ok(local,'Static service did not start');
  await checkFiles(local);
  host=await preview({base:'/light-street/',build:{outDir:dist},preview:{port:0,host:'127.0.0.1'}});
  const url='http://127.0.0.1:'+host.httpServer.address().port+'/light-street/';
  ({browser,browserServer}=await openChrome());
  await play('offline',pathToFileURL(offline).href,390,844);
  await play('site',url,768,1024);
  await play('local',local,1024,768);
  await play('storage-blocked',url,568,320,true);
} finally {
  service?.kill();
  host?.httpServer.closeAllConnections();
  await host?.close();
  await browser?.close();
  await browserServer?.close();
  console.log('Evidence',output);
}
