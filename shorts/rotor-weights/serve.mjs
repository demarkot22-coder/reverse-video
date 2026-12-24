import http from'http';import fs from'fs';import path from'path';
const T={'.js':'text/javascript','.html':'text/html','.woff2':'font/woff2','.json':'application/json'};
export const serve=root=>new Promise(r=>{const s=http.createServer((q,a)=>{const f=path.join(root,path.normalize(decodeURIComponent(q.url.split('?')[0])));fs.readFile(f,(e,d)=>{if(e){a.writeHead(404);return a.end()}a.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});a.end(d)})}).listen(0,'127.0.0.1',()=>r(s))});
