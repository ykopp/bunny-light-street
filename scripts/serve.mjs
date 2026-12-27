// Serve only the built game. No Vite, package manager or network dependency.
import {createServer} from 'node:http';
import {createReadStream, realpathSync, statSync} from 'node:fs';
import {join, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pipeline} from 'node:stream';
import {webPolicy} from './policy.mjs';

let root;
try {
  root = realpathSync(fileURLToPath(new URL('../dist/',import.meta.url)));
  if (!statSync(join(root,'index.html')).isFile()) throw new Error();
} catch {
  console.error('缺少游戏网页。源码版请先运行 npm run build，试玩版请完整解压。');
  process.exit(1);
}
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.mp3':'audio/mpeg','.glb':'model/gltf-binary',
  '.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'};
const port = Number(process.env.PORT || 5214);
const host = process.argv.includes('--lan') ? '0.0.0.0' : '127.0.0.1';
const server=createServer((req,res)=>{
  res.setHeader('Content-Security-Policy',webPolicy+"; frame-ancestors 'none'");
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  const fail = n => res.writeHead(n).end();
  if (!['GET','HEAD'].includes(req.method)) return fail(405);
  const path = req.url.split('?')[0];
  const name = path==='/' ? 'index.html' : path.slice(1);
  // All packaged asset names are ASCII and have exactly one directory level.
  if (!/^index\.html$|^(assets|models|audio|licenses)\/[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(name)) return fail(404);
  const type=types[extname(name)];
  if (!type) return fail(404);
  let file, size;
  try {
    file=realpathSync(join(root,name));
    if(!file.startsWith(root+sep)) return fail(404);
    const stat=statSync(file);
    if(!stat.isFile() || stat.size===0) return fail(404);
    size=stat.size;
  } catch { return fail(404); }
  res.setHeader('Content-Type',type);
  res.setHeader('Cache-Control','no-cache');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Accept-Ranges','bytes');
  let start=0,end=size-1;
  if(req.headers.range){
    const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if(m && m[1]) start=Number(m[1]);
    if(m && m[2]) {
      if(m[1]) end=Math.min(end,Number(m[2]));
      else start=Math.max(0,size-Number(m[2]));
    }
    if(!m || !(m[1]||m[2]) || start>end) {
      res.setHeader('Content-Range','bytes */'+size);
      return fail(416);
    }
    res.statusCode=206;
    res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
  }
  res.setHeader('Content-Length',end-start+1);
  if(req.method==='HEAD') return res.end();
  pipeline(createReadStream(file,{start,end}),res,()=>{});
});
server.on('error',error=>{
  console.error(error.code==='EADDRINUSE' ? '端口已占用，请先在原窗口按 Control+C 停止旧服务。' : '无法启动光波大街 '+error.code);
  process.exitCode=1;
});
if (host==='0.0.0.0') console.log('已允许局域网设备访问。请仅在可信网络使用，按 Control+C 停止。');
server.listen(port,host,()=>console.log('光波大街已启动 http://localhost:'+server.address().port+'/'));
