import http from 'http';import fs from 'fs';import path from 'path';
const [web,npm,port]=process.argv.slice(2);const T={js:'text/javascript',html:'text/html',json:'application/json',woff2:'font/woff2'};
http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u.startsWith('/npm/')?path.join(npm,u.slice(5)):path.join(web,u=='/'?'index.html':u);fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[f.split('.').pop()]||'application/octet-stream'});r.end(b)})}).listen(+port,'127.0.0.1');
