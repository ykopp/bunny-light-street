// Build an offline edition from the same assets and code as the website.
import {createHash} from 'node:crypto';
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {webPolicy} from './policy.mjs';

const root = new URL('../dist/',import.meta.url);
const read = (file, encoding='utf8') => readFile(new URL(file,root),encoding);
const list = async dir => (await readdir(new URL(dir+'/',root))).sort();
let html = await read('index.html');
const script = /<script type="module" crossorigin src="\.\/(assets\/[\w-]+\.js)"><\/script>/;
const sheet = /<link rel="stylesheet" crossorigin href="\.\/(assets\/[\w-]+\.css)">/;
const jsFile = html.match(script)?.[1], cssFile = html.match(sheet)?.[1];
if (!jsFile || !cssFile || (await list('assets')).length !== 2) {
  throw new Error('Expected one JS and one CSS bundle. Check the offline builder.');
}
const js = (await read(jsFile)).replace(/\r\n?/g,'\n').replace(/<\/script/gi,'<\\/script');
const css = (await read(cssFile)).replace(/<\/style/gi,'<\\/style');
const hash = createHash('sha256').update(js).digest('base64');
const policy = "default-src 'none'; base-uri 'none'; form-action 'none'; " +
  "script-src 'sha256-"+hash+"'; style-src 'unsafe-inline'; img-src data: blob:; " +
  "media-src data: blob:; connect-src data: blob:";
if (!html.includes(webPolicy)) throw new Error('Missing website policy');
html = html.replace(webPolicy,policy).replace(script,'').replace(sheet,()=>'<style>'+css+'</style>');
const data = [];
for (const [dir,extension,type] of [['models','glb','model/gltf-binary'],['audio','mp3','audio/mpeg']]) {
  for (const file of await list(dir)) {
    if (!/^[\w-]+\.\w+$/.test(file) || !file.endsWith('.'+extension)) throw new Error('Unexpected asset in '+dir);
    const name = dir+'/'+file;
    data.push('<script type="application/octet-stream" id="embedded-'+name+'">data:'+
      type+';base64,'+await read(name,'base64')+'</script>');
  }
}
for (const file of await list('licenses')) {
  const notice = await read('licenses/'+file);
  data.push('<script type="text/plain">'+file+'\n'+notice.replace(/<\/script/gi,'<\\/script')+'</script>');
}
html = html.replace('</body>',()=>data.join('\n')+'\n<script type="module">'+js+'</script>\n</body>');
const output = new URL('../offline/',import.meta.url);
await mkdir(output,{recursive:true});
await writeFile(new URL('双击开始游戏.html',output),html);
console.log('已生成 offline/双击开始游戏.html');
